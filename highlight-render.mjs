import path from 'node:path'
import { videoFormats } from './video-formats.js'
import { displayCaptions } from './edit-styles.js'
import { randomUUID } from 'node:crypto'
import { access, stat, unlink } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const execute = promisify(execFile)
let bundled
async function renderBundle() {
  const { bundle } = await import('@remotion/bundler')
  if (!bundled) {
    bundled = bundle({ entryPoint:fileURLToPath(new URL('./remotion-highlight.jsx',import.meta.url)) })
      .catch(error => { bundled = undefined; throw error })
  }
  return bundled
}
async function originalSize(file) {
  const { stdout } = await execute(process.env.FFPROBE_PATH || 'ffprobe',[
    '-v','error','-select_streams','v:0','-show_entries','stream=width,height:stream_side_data=rotation','-of','json',file
  ])
  const stream = JSON.parse(stdout).streams[0]
  const rotation = stream.side_data_list?.[0]?.rotation || 0
  let { width,height } = stream
  if (Math.abs(rotation)%180 === 90) [width,height] = [height,width]
  const scale = Math.min(1,1280/Math.max(width,height))
  return {width:Math.max(2,Math.round(width*scale/2)*2),height:Math.max(2,Math.round(height*scale/2)*2)}
}
async function findChrome() {
  if (process.env.CLIPFLOW_CHROME_PATH) return process.env.CLIPFLOW_CHROME_PATH
  if (process.platform !== 'win32' || !process.env.ProgramFiles) return undefined
  const chrome = path.join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe')
  return access(chrome).then(()=>chrome,()=>undefined)
}

export async function renderHighlights(plan,file,source,data,aspect,preset,style) {
  const clips = []
  try {
    const { selectComposition,renderMedia } = await import('@remotion/renderer')
    const serveUrl = await renderBundle()
    const browserExecutable = await findChrome()
    const {width,height} = videoFormats[aspect]
    const size = width ? {width,height} : await originalSize(file)
    for (const segment of plan) {
      const id = randomUUID()
      const asset = id+'.mp4'
      const outputLocation = path.join(data,asset)
      const length = segment.end-segment.start
      const inputProps = { ...size,source,start:segment.start,length,hook:segment.hook,captions:displayCaptions(segment.captions,preset),preset,style,peak:segment.peak,effect:segment.effect,reaction:segment.reaction }
      const clip = { id,asset,title:segment.title,type:'video/mp4',created:Date.now(),duration:length }
      clips.push(clip)
      const composition = await selectComposition({serveUrl,id:'ClipflowHighlight',inputProps,browserExecutable})
      await renderMedia({serveUrl,composition,codec:'h264',outputLocation,inputProps,browserExecutable,concurrency:2,logLevel:'error'})
      if (!(await stat(outputLocation)).size) throw Error('Empty output')
    }
    return clips
  } catch (error) {
    await Promise.allSettled(clips.map(clip => unlink(path.join(data,clip.asset))))
    console.error(error.message)
    throw new Error('Remotion không xuất được clip. Kiểm tra cài đặt Remotion và trình duyệt render.')
  }
}
