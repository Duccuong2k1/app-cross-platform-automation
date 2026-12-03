import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { access, readFile, unlink, mkdtemp, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'

const execute = promisify(execFile)
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
const timestamp = '(?:\\d{2,}:)?\\d{2}:\\d{2}[.,]\\d{3}'
const cue = new RegExp('^(' + timestamp + ') --> (' + timestamp + ')[^\\n]*\\n(.+)$','ms')
function seconds(value) {
  return value.replace(',','.').split(':').reduce((total,part) => total * 60 + Number(part),0)
}
function captionsFrom(text) {
  return text.replace(/\r/g,'').split(/\n\s*\n/).flatMap(block => {
    const match = cue.exec(block.trim())
    if (!match) return []
    const start = seconds(match[1])
    const end = seconds(match[2])
    const text = match[3].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
    return text && end > start ? [{start,end,text}] : []
  })
}

async function transcribeWithCli(file, model, language, start, duration) {
  const temp = await mkdtemp(path.join(tmpdir(),'clipflow-speech-'))
  const wav = path.join(temp,'audio.wav')
  const output = path.join(temp,'captions')
  try {
    await execute(ffmpeg, [
      '-nostdin','-v','error','-ss',String(start),'-i',file,'-t',String(duration),
      '-map','0:a:0','-vn','-ar','16000','-ac','1','-c:a','pcm_s16le',wav
    ], {timeout:120000})
    await execute(process.env.CLIPFLOW_WHISPER_PATH || 'whisper-cli', [
      '-m',model,'-f',wav,'-l',language,'-osrt','-of',output,'-ml','64','-sow','-np','-ng'
    ], {timeout:900000,maxBuffer:8*1024*1024})
    return captionsFrom(await readFile(output+'.srt','utf8'))
  } finally {
    await rm(temp,{recursive:true,force:true}).catch(() => {})
  }
}

export async function transcribe(file, data, start = 0, duration = 3600) {
  const candidates = process.env.CLIPFLOW_WHISPER_MODEL
    ? [process.env.CLIPFLOW_WHISPER_MODEL]
    : ['ggml-base.bin','ggml-tiny.bin'].map(name => path.join(data,name))
  const available = await Promise.all(candidates.map(file => access(file).then(() => path.resolve(file), () => null)))
  const model = available.find(Boolean)
  if (!model) return []
  const language = /^[a-z]{2}$/.test(process.env.CLIPFLOW_WHISPER_LANGUAGE || '') ? process.env.CLIPFLOW_WHISPER_LANGUAGE : 'auto'
  try {
    const captions = await transcribeWithCli(file,model,language,start,duration)
    if (captions.length) return captions
  } catch {}
  const name = path.basename(model)
  if (!/^[\w.-]+\.bin$/i.test(name)) return []
  const output = 'whisper-' + randomUUID() + '.srt'
  const target = path.join(path.dirname(model),output)
  try {
    await execute(ffmpeg, [
      '-nostdin','-v','error','-ss',String(start),'-i',file,'-map','0:a:0','-vn',
      '-af','atrim=duration='+duration+',asetpts=PTS-STARTPTS,whisper=model=' + name + ':language=' + language + ':queue=15:use_gpu=false:format=srt:destination=' + output,
      '-f','null','-'
    ], {cwd:path.dirname(model),timeout:900000})
    return captionsFrom(await readFile(target,'utf8'))
  } catch { return [] }
  finally { await unlink(target).catch(() => {}) }
}
async function readCaptions(file, data) {
  try {
    const { stdout } = await execute(ffmpeg,[
      '-nostdin','-v','error','-i',file,'-map','0:s:0','-t','3600','-f','webvtt','-'
    ], {timeout:30000,maxBuffer:4*1024*1024})
    const captions = captionsFrom(stdout)
    if (captions.length) return captions
  } catch {}
  return transcribe(file,data)
}

async function salientMoments(file, duration) {
  const timeout = 90000
  const maxBuffer = 8 * 1024 * 1024
  const limit = String(Math.min(duration,3600))
  const common = ['-nostdin','-hide_banner','-i',file,'-t',limit]
  const [sound, picture] = await Promise.allSettled([
    execute(ffmpeg,[...common,'-map','0:a:0','-vn','-af',
      'aresample=16000,asetnsamples=n=16000:p=0,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-','-f','null','-'],{timeout,maxBuffer}),
    execute(ffmpeg,[...common,'-map','0:v:0','-an','-vf',
      "fps=3,scale=160:-2,select='gt(scene,0.35)',showinfo",'-f','null','-'],{timeout,maxBuffer})
  ])
  const audio = sound.status === 'fulfilled' ? [...sound.value.stdout.matchAll(/pts_time:([\d.]+)\s+lavfi\.astats\.Overall\.RMS_level=(-?[\d.]+)/g)]
    .map(match => ({time:Number(match[1]),level:Number(match[2])})).filter(item => item.level > -45).sort((a,b) => b.level-a.level) : []
  const audioPeaks = []
  for (const item of audio) {
    if (audioPeaks.every(peak => Math.abs(peak-item.time) >= 5)) audioPeaks.push(item.time)
    if (audioPeaks.length >= 20) break
  }
  const changes = picture.status === 'fulfilled' ? [...picture.value.stderr.matchAll(/pts_time:([\d.]+)/g)].map(match => Math.round(Number(match[1])*100)/100) : []
  const stride = Math.max(1,Math.ceil(changes.length/30))
  return { audioPeaks:audioPeaks.sort((a,b)=>a-b), sceneChanges:changes.filter((_,index) => index%stride===0) }
}

export async function analyzeSource(file,data,duration) {
  const [captions,moments] = await Promise.all([readCaptions(file,data),salientMoments(file,duration)])
  return {captions,...moments}
}
