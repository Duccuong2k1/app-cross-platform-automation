import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const fps = 30

async function silentRanges(file, start, length) {
  try {
    const { stderr } = await execute(process.env.FFMPEG_PATH || 'ffmpeg', [
      '-nostdin','-hide_banner','-ss',String(start),'-i',file,'-t',String(length),
      '-map','0:a:0','-vn','-af','asetpts=PTS-STARTPTS,silencedetect=noise=-38dB:d=0.55','-f','null','-'
    ], { timeout:60000,maxBuffer:2*1024*1024 })
    const markers = [...stderr.matchAll(/silence_(start|end): (-?[\d.]+)/g)]
    const ranges = []
    let begin
    for (const [,type,value] of markers) {
      if (type === 'start') begin = Number(value)
      else if (begin !== undefined) {
        const end = Math.min(length,Number(value))
        // Preserve short breathing room at speech boundaries.
        if (end-begin >= 0.55) ranges.push([begin <= 0.05 ? 0 : begin+0.14,end >= length-0.05 ? length : end-0.16])
        begin = undefined
      }
    }
    return ranges
  } catch { return [] }
}

export async function planSalesTimeline(file, start, length, captions, removals = [], keep = []) {
  const totalFrames = Math.ceil(length*fps)
  const silence = await silentRanges(file,start,length)
  const protectedRanges = keep.map(({start:begin,end}) => [begin-start,end-start])
  const ranges = [
    ...silence.filter(([begin,end]) => !protectedRanges.some(([a,b]) => a<end && b>begin)),
    ...removals.map(({start:begin,end}) => [begin-start,end-start]).filter(([begin,end]) =>
      !captions.some(cue => [begin,end].some(edge => edge>cue.start+.22 && edge<cue.end-.22)))
  ].sort((a,b) => a[0]-b[0])
  const sections = []
  let sourceFrame = 0
  let outputFrame = 0

  function retain(until) {
    if (until <= sourceFrame) return
    const frames = until-sourceFrame
    sections.push({ sourceFrame,outputFrame,frames })
    outputFrame += frames
  }

  for (const [begin,end] of ranges) {
    const first = Math.max(sourceFrame,Math.ceil(begin*fps))
    const last = Math.min(totalFrames,Math.floor(end*fps))
    if (last-first < 5) continue
    retain(first)
    sourceFrame = last
  }
  retain(totalFrames)

  if (outputFrame < fps || outputFrame < totalFrames*0.4) {
    return { length,captions,sections:[] }
  }

  const editedCaptions = sections.flatMap(section => {
    const begin = section.sourceFrame/fps
    const end = (section.sourceFrame+section.frames)/fps
    const shift = (section.outputFrame-section.sourceFrame)/fps
    return captions.flatMap(cue => {
      const a = Math.max(begin,cue.start)
      const b = Math.min(end,cue.end)
      return b>a ? [{...cue,start:a+shift,end:b+shift}] : []
    })
  })
  return { length:outputFrame/fps,captions:editedCaptions,sections }
}
