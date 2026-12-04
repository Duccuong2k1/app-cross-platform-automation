import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, open, readFile, realpath, stat, symlink, unlink, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { durationOf } from './shorts.mjs'
import { transcribe } from './highlight-analysis.mjs'
import { displayCaptions, presets } from './edit-styles.js'
import { videoFormats } from './video-formats.js'
import { originalSize } from './highlight-render.mjs'
import { buildReferenceAccents, buildSalePops } from './sale-pops.js'
import { keywordFor } from './subtitle-quality.js'

const invalid = (status,message) => Object.assign(new Error(message),{status})
const compositionFiles = ['highlight-composition.jsx','edit-styles.js','subtitle-quality.js','remotion-loopback.cjs']
const editorLabel = { codex:'Codex', 'claude-code':'Claude Code' }
const initialPrompt = 'Đọc EDIT-BRIEF.md và chỉnh composition Remotion theo phong cách đã chọn. Trao đổi với tôi trong phiên này trước khi xuất file cuối.'
const probe = promisify(execFile)

function loopbackPort() {
  return new Promise((resolve,reject)=>{
    const server=createServer()
    server.once('error',reject)
    server.listen(0,'127.0.0.1',()=>{
      const {port}=server.address()
      server.close(error=>error?reject(error):resolve(port))
    })
  })
}

export function createRemotionProjects(root,data) {
  const base = path.join(data,'remotion-projects')
  const studios = new Map()
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !/^(CLIPFLOW_|ANTHROPIC_API_KEY$|OPENAI_API_KEY$|AWS_|NODE_OPTIONS$)/i.test(name)))
  process.once('exit',()=>{ for(const {child} of studios.values()) child.kill() })
  const folder = project => path.join(base,project.id)

  async function create(video,{editor,preset,style,start,seconds,aspect}) {
    if (!Object.hasOwn(editorLabel,editor)) throw invalid(400,'Chọn Codex hoặc Claude Code.')
    if (!Number.isFinite(start) || start<0 || !Number.isFinite(seconds) || seconds<1 || seconds>180) throw invalid(400,'Chọn mốc bắt đầu hợp lệ và thời lượng từ 1 đến 180 giây.')
    const file = path.join(data,video.asset)
    const duration = await durationOf(file)
    const alignedStart = Math.round(start*30)/30
    const length = Math.min(seconds,duration-alignedStart)
    if (length<1) throw invalid(400,'Đoạn đã chọn nằm ngoài video hoặc còn dưới một giây.')
    const format = videoFormats[aspect]
    const size = format.width ? {width:format.width,height:format.height} : await originalSize(file)
    const speech = await transcribe(file,data,alignedStart,length)
    const captions = displayCaptions(speech.filter(cue=>cue.start<length).map(cue=>({...cue,end:Math.min(length,cue.end)})),preset)
      .map(cue=>({...cue,keyword:style.captionMode==='keyword'||preset==='postcard'?keywordFor(cue.text):''}))
    const pops = preset==='saleV2' ? buildReferenceAccents(captions,length) : preset==='sale' ? buildSalePops(captions,[],length) : []
    return writeProject(video,{editor,preset,props:{ ...size,start:alignedStart,length,sections:[],hook:video.title.slice(0,72),captions,pops,peak:length/2,effect:'none',reaction:'none',preset,style }})
  }

  async function writeProject(video,{editor,preset,props,clip,skill}) {
    const file=path.join(data,video.asset)
    const project = { id:randomUUID(),videoId:video.id,title:clip?.title || video.title,preset,editor,created:Date.now(),outputId:clip?.id }
    const dir = folder(project)
    const ext = path.extname(video.asset)
    if (!['.mp4','.mov','.webm','.m4v'].includes(ext)) throw invalid(400,'Định dạng video nguồn không được hỗ trợ.')
    const source = 'source'+ext
    const savedProps={...props,source}
    const appPackage = JSON.parse(await readFile(path.join(root,'package.json'),'utf8'))
    const dependencyNames = ['@remotion/cli','remotion','react','react-dom']
    const packageInfo = { name:'clipflow-remotion-edit',private:true,type:'module',
      scripts:{ studio:'node --require ./remotion-loopback.cjs ./node_modules/@remotion/cli/remotion-cli.js studio index.jsx',
        render:'remotion render index.jsx ClipflowHighlight out/clip.mp4' },
      dependencies:Object.fromEntries(dependencyNames.map(name=>[name,appPackage.dependencies[name]])),overrides:appPackage.overrides }
    const brief = [
      '# Yêu cầu chỉnh sửa Remotion',
      '',
      'Phong cách: '+presets[preset].label,
      presets[preset].guidance,
      '',
      '- Đọc composition.json và highlight-composition.jsx. Dùng chính video trong public và phụ đề có sẵn để chỉnh clip.',
      '- composition.json lưu mốc cắt, tỷ lệ, câu mở đầu, phụ đề và hiệu ứng. Mốc phụ đề tính từ đầu đoạn cắt.',
      '- Duyệt bố cục, chính tả và đồng bộ với lời thoại. Không suy diễn giá, sản phẩm hoặc lời thoại.',
      skill ? '- Dùng STYLE-SKILL.md làm hướng dẫn bổ sung.':'',
      '- Chỉ thay đổi các tệp thuộc dự án này.',
      '- Khi được yêu cầu xuất, dùng npm run render để ghi out/clip.mp4. Clipflow nhập file MP4 này về thư viện.',
      ''
    ].join('\n')
    await mkdir(path.join(dir,'public'),{recursive:true})
    await mkdir(path.join(dir,'out'))
    await Promise.all([
      ...compositionFiles.map(name=>copyFile(path.join(root,name),path.join(dir,name))),
      copyFile(file,path.join(dir,'public',source)),
      writeFile(path.join(dir,'package.json'),JSON.stringify(packageInfo,null,2)+'\n'),
      writeFile(path.join(dir,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',jsx:'react-jsx',allowJs:true,resolveJsonModule:true,noEmit:true},include:['*.jsx','*.js','remotion.config.ts']},null,2)+'\n'),
      writeFile(path.join(dir,'composition.json'),JSON.stringify(savedProps,null,2)+'\n'),
      ...(skill ? [writeFile(path.join(dir,'STYLE-SKILL.md'),skill)] : []),
      ...(clip ? [copyFile(path.join(data,clip.asset),path.join(dir,'out','clip.mp4'))] : []),
      writeFile(path.join(dir,'EDIT-BRIEF.md'),brief),
      writeFile(path.join(dir,'.gitignore'),'node_modules/\nout/\n'),
      writeFile(path.join(dir,'remotion.config.ts'),"import { Config } from '@remotion/cli/config'\nConfig.setOutputLocation('out/clip.mp4')\n"),
      writeFile(path.join(dir,'index.jsx'),[
        "import React from 'react'",
        "import { Composition,registerRoot,staticFile } from 'remotion'",
        "import { Highlight } from './highlight-composition.jsx'",
        "import props from './composition.json'",
        "function Root() {",
        "  return <Composition id=\"ClipflowHighlight\" component={Highlight} width={props.width} height={props.height} fps={30}",
        "    durationInFrames={Math.max(1,Math.ceil(props.length*30))}",
        "    defaultProps={{ ...props,source:staticFile(props.source) }} />",
        "}",
        "registerRoot(Root)",
        ""
      ].join('\n'))
    ])
    await symlink(path.join(root,'node_modules'),path.join(dir,'node_modules'),process.platform==='win32'?'junction':'dir')
    return project
  }

  async function openStudio(project) {
    const existing = studios.get(project.id)
    if (existing) return existing.ready
    const dir=folder(project)
    await stat(path.join(dir,'index.jsx'))
    const existingAfterRead=studios.get(project.id)
    if(existingAfterRead)return existingAfterRead.ready
    const port=await loopbackPort()
    const existingAfterPort=studios.get(project.id)
    if(existingAfterPort)return existingAfterPort.ready
    const url='http://127.0.0.1:'+port
    const child=spawn(process.execPath,[
      '--require',path.join(dir,'remotion-loopback.cjs'),
      path.join(root,'node_modules','@remotion','cli','remotion-cli.js'),
      'studio','index.jsx','--port='+port,'--no-open'
    ],{cwd:dir,env,windowsHide:true,stdio:['ignore','pipe','pipe']})
    let log=''
    for(const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{log=(log+chunk.toString()).slice(-2400)})
    const record={child,url,error:null}
    child.once('error',error=>{record.error=error})
    child.once('close',()=>{ if(studios.get(project.id)===record)studios.delete(project.id) })
    record.ready=(async()=>{
      for(let attempt=0;attempt<90;attempt++){
        if(record.error||child.exitCode!==null)break
        const response=await fetch(url,{signal:AbortSignal.timeout(1500)}).catch(()=>null)
        if(response) {
          const page=await response.text().catch(()=> '')
          if(response.ok && /remotion/i.test(page))return url
        }
        await delay(500)
      }
      child.kill()
      if(studios.get(project.id)===record)studios.delete(project.id)
      console.error('Remotion Studio:',record.error?.message || log)
      throw invalid(502,'Không khởi động được Remotion Studio. Kiểm tra Remotion CLI trên máy chạy Clipflow.')
    })()
    studios.set(project.id,record)
    return record.ready
  }

  async function openEditor(project) {
    if (process.platform!=='win32') return false
    const cwd=folder(project)
    await stat(path.join(cwd,'EDIT-BRIEF.md'))
    const codex=project.editor==='codex'
    const binary=codex?(process.env.CLIPFLOW_CODEX_PATH||'codex'):'claude'
    const args=codex ? '--sandbox workspace-write --ask-for-approval on-request ' : ''
    const interactive='& $env:CLIPFLOW_INTERACTIVE_EDITOR '+args+'$env:CLIPFLOW_INTERACTIVE_PROMPT'
    const encoded=Buffer.from(interactive,'utf16le').toString('base64')
    const launch="Start-Process -FilePath 'powershell.exe' -WorkingDirectory (Get-Location).Path -WindowStyle Normal -ArgumentList @('-NoLogo','-NoProfile','-NoExit','-EncodedCommand','"+encoded+"') -ErrorAction Stop"
    await probe('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',launch],{
      cwd,env:{...env,CLIPFLOW_INTERACTIVE_EDITOR:binary,CLIPFLOW_INTERACTIVE_PROMPT:initialPrompt},windowsHide:true,timeout:10000
    })
    return true
  }

  async function importOutput(project) {
    const dir=await realpath(folder(project))
    const expected=path.join(dir,'out','clip.mp4')
    const file=await realpath(expected).catch(error=>{
      if(error.code==='ENOENT')throw invalid(404,'Chưa thấy out/clip.mp4. Xuất video trong Remotion Studio rồi thử lại.')
      throw error
    })
    if (path.relative(dir,file)!==path.join('out','clip.mp4')) throw invalid(400,'File xuất phải nằm trong thư mục dự án.')
    const before=await stat(file)
    if(!before.isFile() || before.size===0 || before.size>500*1024*1024) throw invalid(400,'File xuất phải là MP4 có dung lượng tối đa 500 MB.')
    const id=randomUUID()
    const asset=id+'.mp4'
    const target=path.join(data,asset)
    const lock=await open(target,'wx')
    await lock.close()
    try {
      await copyFile(file,target)
      const after=await stat(file)
      if(before.size!==after.size || before.mtimeMs!==after.mtimeMs) throw invalid(409,'Video đang được render. Hãy thử lại khi xuất xong.')
      const {stdout}=await probe(process.env.FFPROBE_PATH||'ffprobe',['-v','error','-show_entries','format=format_name:stream=codec_type','-of','json',target],{timeout:20000})
      const details=JSON.parse(stdout)
      if(!details.format?.format_name?.split(',').includes('mp4') || !details.streams.some(stream=>stream.codec_type==='video')) throw invalid(422,'File xuất không phải video MP4 hợp lệ.')
      return {id,asset,title:(project.title.slice(0,120)+' · Remotion'),type:'video/mp4',size:before.size,created:Date.now(),duration:await durationOf(target)}
    } catch(error) {
      await unlink(target).catch(()=>{})
      if(error.status)throw error
      throw invalid(422,'Chưa đọc được MP4. Chờ render xong rồi thử lại.')
    }
  }

  return {create,writeProject,openStudio,openEditor,importOutput,describe:project=>({...project,path:folder(project),studioUrl:studios.get(project.id)?.url})}
}
