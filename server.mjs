import http from 'node:http'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, readFile, writeFile, rename, stat, unlink } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { defaultAspect,resolveAspect } from './video-formats.js'
import { defaultPreset,resolveStyle } from './edit-styles.js'
import { localMetadata,normalizeHashtags } from './clip-metadata.mjs'
import { chooseHighlights,reviewRemotionEdits,suggestPublishingMetadata } from './codex-shorts.mjs'
import { analyzeSource,transcribe } from './highlight-analysis.mjs'
import { renderHighlights } from './highlight-render.mjs'
import { bufferEnabled,bufferMediaReady,listBufferChannels,uploadBufferMedia,createBufferPost,getBufferPost,cancelBufferPost } from './buffer-publish.mjs'
import { createRemotionProjects } from './remotion-projects.mjs'
import { createSocial } from './social.mjs'
import { availableEditors, durationOf, planShorts, checkSegments, exportShorts } from './shorts.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const data = path.resolve(process.env.CLIPFLOW_DATA || path.join(root, '.data'))
await mkdir(data, { recursive: true })
const database = path.join(data, 'studio.json')
const state = await readFile(database, 'utf8').then(JSON.parse, error => {
  if (error.code !== 'ENOENT') throw error
  return { videos: [], jobs: [] }
})
state.codexRuns ??= {}
state.remotionProjects ??= []
state.bufferUploads ??= {}
for (const run of Object.values(state.codexRuns)) {
  if (['analyzing','planning','exporting','reviewing','revising','metadata'].includes(run.stage)) {
    run.stage = 'failed'
    run.message = 'Studio đã khởi động lại. Hãy thử tạo Shorts lại.'
  }
}
let writes = Promise.resolve()
function save() {
  const snapshot = JSON.stringify(state)
  const next = writes.then(async () => {
    await writeFile(database + '.tmp', snapshot)
    await rename(database + '.tmp', database)
  })
  writes = next.catch(console.error)
  return next
}

const keys = ['yt', 'fb', 'tt', 'ig']
const connectors = Object.fromEntries(keys.flatMap(key => {
  const url = process.env['CLIPFLOW_' + key.toUpperCase() + '_WEBHOOK']
  if (!url) return []
  if (new URL(url).protocol !== 'https:') throw new Error('Publishing webhooks must use HTTPS')
  return [[key, { url, token: process.env['CLIPFLOW_' + key.toUpperCase() + '_TOKEN'] }]]
}))
const port = Number(process.env.PORT || 4173)
const social = await createSocial(data, port)
function canPublish(key) {
  return Boolean((key === 'yt' && social.youtubeTarget()) || Object.hasOwn(connectors, key))
}
const maxUpload = 500 * 1024 * 1024
const mediaTypes = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v' }
const fail = (status, message) => Object.assign(new Error(message), { status })
const send = (res, value, status = 200) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(value))
}
function limit(max) {
  let size = 0
  return new Transform({ transform(chunk, _, done) {
    size += chunk.length
    done(size > max ? fail(413, 'Tệp vượt quá dung lượng cho phép.') : null, chunk)
  } })
}
async function body(req, max = 32 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > max) throw fail(413, 'Dữ liệu vượt quá dung lượng cho phép.')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) }
  catch { throw fail(400, 'Dữ liệu không hợp lệ.') }
}
function titleOf(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 140) throw fail(400, 'Tên video cần từ 1 đến 140 ký tự.')
  return value.trim()
}

let bufferChannels = []
let bufferSync
function syncBuffer() {
  bufferSync ??= listBufferChannels().then(channels => { bufferChannels = channels }).finally(() => { bufferSync = undefined })
  return bufferSync
}
if (bufferEnabled) syncBuffer().catch(() => {})
function applyBufferStatus(job,post) {
  job.bufferPostId = post.id
  const due = Date.parse(post.dueAt)
  if (Number.isFinite(due)) job.when = due
  if (post.status === 'sent') {
    job.status = post.schedulingType === 'notification' && post.notificationStatus !== 'markedAsPublished' ? 'manual' : 'published'
  } else if (post.status === 'error') {
    job.status = 'failed'
    job.error = 'Buffer không đăng được. Kiểm tra và thử lại bài hiện có trong Buffer.'
  } else if (['draft','needs_approval'].includes(post.status)) job.status = 'approval'
  else job.status = post.status === 'sending' ? 'bufferSending' : 'scheduled'
  if (post.status !== 'error') delete job.error
}

let running = false
let nextBufferPoll = 0
async function runQueue() {
  if (running) return
  running = true
  try {
    for (const job of state.jobs.filter(item => item.status === 'scheduled' && (item.bufferChannelId ? !item.bufferPostId : item.when <= Date.now()))) {
      if (job.status !== 'scheduled') continue
      job.status = 'sending'
      await save()
      try {
        if (job.bufferChannelId) {
          if (!bufferEnabled || !bufferMediaReady) throw new Error('Chưa cấu hình Buffer và Cloudflare R2.')
          if (!job.bufferImmediate && job.when <= Date.now()) throw new Error('Đã qua giờ hẹn. Tạo lịch mới.')
          let url = state.bufferUploads[job.asset]
          if (!url) {
            url = await uploadBufferMedia(path.join(data,job.asset),job.asset)
            state.bufferUploads[job.asset] = url
            await save()
          }
          job.bufferCreateStarted = true
          await save()
          applyBufferStatus(job,await createBufferPost(job,url))
          delete job.bufferCreateStarted
          await save()
          continue
        }
        if (job.accountId) {
          const result = await social.publishYouTube(job)
          job.status = 'published'
          job.postId = result.id
          job.visibility = result.privacy
          delete job.error
          await save()
          continue
        }
        const connector = connectors[job.channel]
        if (!connector) throw new Error('Chưa cấu hình webhook.')
        const video = await stat(path.join(data, job.asset))
        const headers = {
          'Content-Type': job.type,
          'Content-Length': String(video.size),
          'Idempotency-Key': job.id,
          'X-Clipflow-Metadata': Buffer.from(JSON.stringify({ title: job.title, caption: job.caption, channel: job.channel })).toString('base64url')
        }
        if (connector.token) headers.Authorization = 'Bearer ' + connector.token
        const response = await fetch(connector.url, {
          method: 'POST', headers, body: createReadStream(path.join(data, job.asset)),
          duplex: 'half', redirect: 'error', signal: AbortSignal.timeout(120000)
        })
        if (!response.ok) throw new Error('Webhook trả về HTTP ' + response.status)
        const result = await response.json()
        if (result.status !== 'published' || typeof result.postId !== 'string' || !result.postId.trim()) {
          throw new Error('Webhook chưa xác nhận bài đăng. Kiểm tra bên đăng trước khi thử lại.')
        }
        job.status = 'published'
        job.postId = result.postId.slice(0, 300)
        delete job.error
      } catch (error) {
        job.status = 'failed'
        job.error = error.message
        if (error.rejected) delete job.bufferCreateStarted
        if (job.bufferCreateStarted) job.error += ' Kiểm tra Buffer trước khi tạo lại để tránh bài trùng.'
      }
      await save()
    }
    if (bufferEnabled && Date.now() >= nextBufferPoll) {
      nextBufferPoll = Date.now()+30000
      for (const job of state.jobs.filter(item => item.bufferPostId && ['scheduled','bufferSending','manual','approval'].includes(item.status))) {
        const previous = job.status
        try {
          const post = await getBufferPost(job.bufferPostId)
          if (job.status !== previous) continue
          applyBufferStatus(job,post)
          if (job.status !== previous) await save()
        } catch { /* Retain the last confirmed state if Buffer cannot be reached. */ }
      }
    }
  } finally { running = false }
}
for (const job of state.jobs.filter(item => item.status === 'sending')) {
  job.status = 'failed'
  job.error = 'Server đã khởi động lại. Kiểm tra bài đăng trước khi thử lại.'
}
await save()
setInterval(() => runQueue().catch(console.error), 3000).unref()

async function serveMedia(req, res, video) {
  const file = path.join(data, video.asset)
  const { size } = await stat(file)
  const headers = { 'Content-Type': video.type, 'Accept-Ranges': 'bytes' }
  if (!req.headers.range) {
    res.writeHead(200, { ...headers, 'Content-Length': size })
    return pipeline(createReadStream(file), res)
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
  const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]))
  const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (!match || start > end || !Number.isSafeInteger(start)) {
    res.writeHead(416, { 'Content-Range': 'bytes */' + size })
    return res.end()
  }
  res.writeHead(206, { ...headers, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': end - start + 1 })
  await pipeline(createReadStream(file, { start, end }), res)
}

const staticFiles = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'], '/edit-styles.js': ['edit-styles.js', 'text/javascript'], '/postcard-captions.js': ['postcard-captions.js', 'text/javascript'], '/video-formats.js': ['video-formats.js', 'text/javascript'], '/vietnamese-numbers.js': ['vietnamese-numbers.js', 'text/javascript'] }
const origins = [
  'http://127.0.0.1:' + port, 'http://localhost:' + port,
  ...Object.values(social.view()).filter(item => item.configured).map(item => new URL(item.redirect).origin)
]
const remotionProjects = createRemotionProjects(root,data)
const importsInProgress = new Set()
const deleting = new Set()
const editing = new Set()
const allowedHosts = origins.map(origin => new URL(origin).host)
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const route = url.pathname
    if (!allowedHosts.includes(req.headers.host)) throw fail(403, 'Địa chỉ Studio không hợp lệ.')
    if (req.method !== 'GET' && req.headers.origin && !origins.includes(req.headers.origin)) {
      throw fail(403, 'Nguồn yêu cầu không hợp lệ.')
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.method === 'GET' && staticFiles[route]) {
      const [name, type] = staticFiles[route]
      const content = await readFile(path.join(root, name))
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' })
      return res.end(content)
    }
    if (req.method === 'POST' && route.startsWith('/api/remotion-projects')) {
      if (!['http://localhost:'+port,'http://127.0.0.1:'+port].includes(req.headers.origin)) throw fail(403,'Mở Clipflow trên máy này để sử dụng Remotion.')
      if (route === '/api/remotion-projects') {
        const input = await body(req)
        const video = state.videos.find(item=>item.id===input.videoId)
        if (!video || deleting.has(video.id)) throw fail(404,'Không tìm thấy video.')
        if (editing.has(video.id)) throw fail(409,'Video đang được xử lý.')
        const preset=input.preset ?? defaultPreset
        const aspect=resolveAspect(input.aspect,undefined,defaultAspect)
        let style
        try { style=resolveStyle(preset) } catch(error) { throw fail(400,error.message) }
        editing.add(video.id)
        try {
          const project=await remotionProjects.create(video,{...input,preset,aspect,style})
          state.remotionProjects.unshift(project)
          await save()
          return send(res,remotionProjects.describe(project),201)
        } finally { editing.delete(video.id) }
      }
      const match=/^\/api\/remotion-projects\/([a-f0-9-]+)\/(info|studio|editor|import)$/.exec(route)
      const project=match && state.remotionProjects.find(item=>item.id===match[1])
      if (!project) throw fail(404,'Không tìm thấy dự án Remotion.')
      const action=match[2]
      if (action==='info') return send(res,remotionProjects.describe(project))
      if (action==='studio') return send(res,{ url:await remotionProjects.openStudio(project) })
      if (action==='editor') {
        try { return send(res,{ opened:await remotionProjects.openEditor(project) }) }
        catch { throw fail(502,'Không mở được terminal. Dùng lệnh trợ lý trong thư mục dự án.') }
      }
      if (importsInProgress.has(project.id)) throw fail(409,'Clip đang được nhập.')
      importsInProgress.add(project.id)
      try {
        const clip=await remotionProjects.importOutput(project)
        state.videos.unshift(clip)
        try { await save() } catch(error) {
          state.videos=state.videos.filter(item=>item!==clip)
          await unlink(path.join(data,clip.asset)).catch(()=>{})
          throw error
        }
        return send(res,clip,201)
      } finally { importsInProgress.delete(project.id) }
    }

    if (req.method === 'POST' && route === '/api/buffer/sync') {
      if (!bufferEnabled) throw fail(400,'Chưa cấu hình Buffer API key.')
      try { await syncBuffer() } catch (error) { throw fail(502,error.message) }
      return send(res,{channels:bufferChannels})
    }
    if (req.method === 'GET' && route === '/api/state') {
      await Promise.all(state.videos.filter(video => video.size === undefined).map(async video => {
        try { video.size = (await stat(path.join(data,video.asset))).size }
        catch (error) { if (error.code !== 'ENOENT') throw error }
      }))
      return send(res, { ...state, channels: keys.filter(canPublish), social: social.view(), editors: availableEditors, buffer:{ enabled:bufferEnabled, mediaReady:bufferMediaReady, channels:bufferChannels } })
    }
    const oauth = /^\/oauth\/(yt|fb|tt|ig)\/(start|callback|disconnect)$/.exec(route)
    if (oauth) {
      const [, key, action] = oauth
      if (req.method === 'POST' && action === 'start') {
        const authorize = social.start(key, res, req.headers.origin)
        if (!authorize) throw fail(400, 'Hãy cấu hình ứng dụng và mở Studio từ đúng địa chỉ đăng ký.')
        return send(res, { authorize })
      }
      if (req.method === 'GET' && action === 'callback') {
        const result = await social.callback(key, req, res, url.searchParams)
        res.writeHead(303, { Location:'/?connection=' + result + '#channels', 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer' })
        return res.end()
      }
      if (req.method === 'POST' && action === 'disconnect') {
        if (!origins.includes(req.headers.origin)) throw fail(403, 'Nguồn yêu cầu không hợp lệ.')
        await social.disconnect(key)
        return send(res, { ok:true })
      }
    }
    if (req.method === 'POST' && route === '/api/videos') {
      const type = req.headers['content-type']
      if (!Object.hasOwn(mediaTypes, type)) throw fail(415, 'Hỗ trợ MP4, MOV, M4V và WebM.')
      const title = titleOf(url.searchParams.get('title'))
      const id = randomUUID()
      const asset = id + '.' + mediaTypes[type]
      const file = path.join(data, asset)
      const digest = createHash('sha256')
      try {
        await pipeline(req, limit(maxUpload), new Transform({ transform(chunk, _, done) {
          digest.update(chunk)
          done(null, chunk)
        } }), createWriteStream(file, { flags: 'wx' }))
        if (!(await stat(file)).size) throw fail(400, 'Video trống.')
      } catch (error) {
        await unlink(file).catch(() => {})
        throw error
      }
      const video = { id, title, type, asset, hash: digest.digest('hex'), created: Date.now() }
      state.videos.unshift(video)
      await save()
      return send(res, video, 201)
    }
    const codexShorts = /^\/api\/videos\/([a-f0-9-]+)\/shorts\/(codex|claude-code)$/.exec(route)
    if (req.method === 'POST' && codexShorts) {
      const input = await body(req, 320 * 1024)
      const video = state.videos.find(item => item.id === codexShorts[1])
      if (!video || deleting.has(video.id)) throw fail(404, 'Không tìm thấy video.')
      if (editing.has(video.id)) throw fail(409, 'Video đang được xử lý.')
      const editor = codexShorts[2]
      const shareMode = editor === 'claude-code' ? input.shareMode : 'content'
      if (editor === 'claude-code' ? !['timing','content'].includes(shareMode) : input.shareSubtitles !== true) {
        throw fail(400, 'Hãy xác nhận phạm vi dữ liệu gửi tới trợ lý đã chọn.')
      }
      if (!Number.isInteger(input.count) || input.count < 1 || input.count > 12 ||
          !Number.isInteger(input.seconds) || input.seconds < 1 || input.seconds > 180) {
        throw fail(400, 'Chọn 1–12 clip và thời lượng từ 1 đến 180 giây.')
      }
      const aspect = resolveAspect(input.aspect,input.vertical,defaultAspect)
      const preset = input.preset ?? defaultPreset
      const evidence = input.evidence ?? null
      if (evidence && (preset !== 'saleV2' || !Number.isFinite(evidence.at) || evidence.at < 0 ||
          typeof evidence.image !== 'string' || evidence.image.length > 280000 ||
          !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(evidence.image))) {
        throw fail(400,'Ảnh dẫn chứng hoặc mốc xuất hiện không hợp lệ.')
      }
      const skill = shareMode === 'timing' ? '' : input.skill ?? ''
      let style
      if (typeof skill !== 'string' || Buffer.byteLength(skill,'utf8') > 20000) throw fail(400, 'SKILL.md tối đa 20 KB.')
      try { style = resolveStyle(preset,input.styleOverrides) } catch (error) { throw fail(400,error.message) }
      editing.add(video.id)
      const keepProject = input.keepRemotionProject === true
      const run = { stage:'analyzing',preset,editor,shareMode }
      state.codexRuns[video.id] = run
      void (async () => {
        let clips = []
        const projects = []
        const discard = list=>Promise.allSettled(list.map(clip=>unlink(path.join(data,clip.asset))))
        try {
          await save()
          const file = path.join(data,video.asset)
          const duration = await durationOf(file)
          const analysis = await analyzeSource(file,data,duration)
          const settings={ ...input,preset,skill,editor,shareMode }
          const mediaUrl = 'http://127.0.0.1:' + port + '/media/' + video.id
          async function renderPass(revision) {
            run.stage = revision ? 'revising' : 'planning'
            await save()
            const segments = await chooseHighlights({...settings,revision},video,duration,analysis)
            run.stage = 'exporting'
            await save()
            return renderHighlights(segments,file,mediaUrl,data,aspect,preset,style,evidence,keepProject)
          }
          async function review(pass) {
            run.stage = 'reviewing'
            await save()
            return reviewRemotionEdits(settings,pass)
          }
          clips = await renderPass()
          if (keepProject) {
            let issues = await review(clips)
            if (issues.some(issue=>issue.index>=0)) {
              let revised = []
              try {
                revised = await renderPass(issues.filter(issue=>issue.index>=0))
                const updatedIssues = await review(revised)
                if (updatedIssues.length < issues.length) {
                  await discard(clips)
                  clips = revised
                  revised = []
                  issues = updatedIssues
                }
              } catch {
                run.message = 'Không hoàn tất lượt dựng lại. Clipflow giữ bản dựng đã có.'
              } finally { await discard(revised) }
            }
            if (issues.length) run.message = [run.message,'Bản dựng cần xem lại.',...issues.slice(0,3).map(issue=>issue.message)].filter(Boolean).join(' ')
            for(const [index,clip] of clips.entries()) {
              clip.remotionReview = issues.filter(issue=>issue.index===index||issue.index===-1).map(issue=>issue.message)
              const project = await remotionProjects.writeProject(video,{editor,preset,props:clip.remotionProps,clip,skill})
              delete clip.remotionProps
              projects.push(project)
            }
          }
          run.stage = 'metadata'
          await save()
          await suggestPublishingMetadata({editor,shareMode},clips)
          state.remotionProjects.unshift(...projects)
          state.videos.unshift(...clips)
          run.stage = 'done'
          run.count = clips.length
          await save()
        } catch (error) {
          state.remotionProjects = state.remotionProjects.filter(item=>!projects.includes(item))
          state.videos=state.videos.filter(item=>!clips.includes(item))
          await discard(clips)
          run.stage = 'failed'
          run.message = error.message
          await save().catch(console.error)
        } finally { editing.delete(video.id) }
      })()
      return send(res,run,202)
    }
    const shorts = /^\/api\/videos\/([a-f0-9-]+)\/shorts\/(plan|export)$/.exec(route)
    if (req.method === 'POST' && shorts) {
      const input = await body(req)
      const video = state.videos.find(item => item.id === shorts[1])
      if (!video || deleting.has(video.id)) throw fail(404, 'Không tìm thấy video.')
      if (editing.has(video.id)) throw fail(409, 'Video đang được cắt.')
      const file = path.join(data, video.asset)
      editing.add(video.id)
      try {
        const duration = await durationOf(file)
        if (shorts[2] === 'plan') return send(res, { segments:await planShorts(input,video,duration) })
        const segments = checkSegments(input.segments,duration)
        const aspect = resolveAspect(input.aspect,input.vertical,'original')
        const clips = await exportShorts(segments,file,data,aspect)
        state.videos.unshift(...clips)
        try { await save() } catch (error) {
          state.videos = state.videos.filter(item => !clips.includes(item))
          await Promise.allSettled(clips.map(clip => unlink(path.join(data,clip.asset))))
          throw error
        }
        return send(res, { clips }, 201)
      } finally { editing.delete(video.id) }
    }
    const suggestions = /^\/api\/videos\/([a-f0-9-]+)\/post-suggestions$/.exec(route)
    if (req.method === 'POST' && suggestions) {
      const input = await body(req)
      const video = state.videos.find(item => item.id === suggestions[1])
      if (!video || deleting.has(video.id)) throw fail(404,'Không tìm thấy video.')
      if (!['codex','claude-code'].includes(input.editor) || input.shareTranscript !== true) throw fail(400,'Chọn trợ lý và xác nhận phạm vi dữ liệu gửi đi.')
      const topic = typeof input.topic === 'string' ? input.topic.trim() : ''
      if (topic.length > 400) throw fail(400,'Chủ đề tối đa 400 ký tự.')
      if (editing.has(video.id)) throw fail(409,'Video đang được xử lý.')
      editing.add(video.id)
      try {
        const file = path.join(data,video.asset)
        const duration = await durationOf(file)
        const captions = await transcribe(file,data,0,Math.min(duration,180))
        if (!captions.length && !topic) throw fail(422,'Chưa nhận dạng được lời thoại. Nhập chủ đề của video rồi thử lại.')
        const keywords = video.subtitleQuality?.keywords || []
        const draft = {
          metadataContext:captions.map(cue=>cue.text).join(' ').slice(0,1800),
          subtitleQuality:{keywords},
          suggestedPost:localMetadata(video.title,captions,keywords)
        }
        try {
          await suggestPublishingMetadata({editor:input.editor,shareMode:'content',topic,strict:true},[draft])
        } catch (error) { throw fail(502,error.message) }
        video.suggestedPost = draft.suggestedPost
        await save()
        return send(res,{suggestedPost:video.suggestedPost})
      } finally { editing.delete(video.id) }
    }
    const deletion = /^\/api\/videos\/([a-f0-9-]+)$/.exec(route)
    if (deletion && req.method === 'DELETE') {
      const video = state.videos.find(item => item.id === deletion[1])
      if (!video) throw fail(404, 'Không tìm thấy video.')
      const active = state.jobs.some(job => job.videoId === video.id && ['scheduled', 'sending'].includes(job.status))
      if (active) throw fail(409, 'Video còn lịch đăng hoặc đang được gửi. Hãy hủy lịch hoặc chờ gửi xong rồi xóa.')
      if (editing.has(video.id)) throw fail(409, 'Hãy chờ cắt clip xong rồi xóa video.')
      if (deleting.has(video.id)) throw fail(409, 'Video đang được xóa.')
      deleting.add(video.id)
      try {
        await unlink(path.join(data, video.asset)).catch(error => { if (error.code !== 'ENOENT') throw error })
        state.videos.splice(state.videos.indexOf(video), 1)
        delete state.codexRuns[video.id]
        await save()
      } finally { deleting.delete(video.id) }
      return send(res, { ok:true })
    }
    const media = /^\/media\/([a-f0-9-]+)$/.exec(route)
    const edit = /^\/api\/videos\/([a-f0-9-]+)\/(edit|trim)$/.exec(route)
    if (media || edit) {
      const video = state.videos.find(item => item.id === (media || edit)[1])
      if (!video || deleting.has(video.id)) throw fail(404, 'Không tìm thấy video.')
      if (media && req.method === 'GET') return await serveMedia(req, res, video)
      if (edit && req.method === 'POST') {
        const input = await body(req)
        const title = titleOf(input.title)
        if (deleting.has(video.id) || !state.videos.includes(video)) throw fail(404, 'Không tìm thấy video.')
        if (edit[2] === 'edit') {
          video.title = title
          await save()
          return send(res, video)
        }
        const { start, end } = input
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > 86400) throw fail(400, 'Khoảng cắt không hợp lệ.')
        const id = randomUUID()
        const asset = id + '.mp4'
        const output = path.join(data, asset)
        if (editing.has(video.id)) throw fail(409, 'Video đang được cắt.')
        editing.add(video.id)
        try {
          await promisify(execFile)(process.env.FFMPEG_PATH || 'ffmpeg', [
            '-nostdin', '-hide_banner', '-loglevel', 'error', '-ss', String(start), '-i', path.join(data, video.asset),
            '-t', String(end - start), '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264',
            '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:a', 'aac', '-movflags', '+faststart', output
          ], { timeout: 180000 })
          if (!(await stat(output)).size) throw new Error('Empty output')
        } catch (error) {
          await unlink(output).catch(() => {})
          console.error(error.message)
          throw fail(422, 'Không thể cắt clip. Kiểm tra tệp nguồn và FFmpeg trên máy chạy server.')
        } finally { editing.delete(video.id) }
        const clip = { id, asset, title, type: 'video/mp4', created: Date.now(), duration: end - start }
        state.videos.unshift(clip)
        await save()
        return send(res, clip, 201)
      }
    }
    if (req.method === 'POST' && route === '/api/jobs') {
      const input = await body(req)
      const video = state.videos.find(item => item.id === input.videoId)
      if (!video || deleting.has(video.id)) throw fail(404, 'Hãy tải video lên trước khi đăng.')
      const postTitle = input.title === undefined ? video.title : titleOf(input.title)
      const description = typeof input.caption === 'string' ? input.caption.trim() : ''
      const hashtags = normalizeHashtags(input.hashtags)
      const caption = [description,hashtags.join(' ')].filter(Boolean).join('\n\n')
      if (caption.length > 2200) throw fail(400, 'Mô tả vượt quá 2.200 ký tự.')
      const when = input.when === null ? Date.now() : Date.parse(input.when)
      if (!Number.isFinite(when) || when < Date.now() - 1000) throw fail(400, 'Chọn thời điểm trong tương lai.')
      const channels = Array.isArray(input.channels) ? [...new Set(input.channels)] : []
      const bufferIds = Array.isArray(input.bufferChannels) ? [...new Set(input.bufferChannels)] : []
      const targets = bufferIds.map(id => bufferChannels.find(channel => channel.id === id))
      if ((!channels.length && !targets.length) || channels.some(channel => !canPublish(channel)) || targets.some(target => !target || target.unavailable)) {
        throw fail(400,'Chọn ít nhất một kênh sẵn sàng đăng.')
      }
      if (targets.length && (!bufferEnabled || !bufferMediaReady || video.type !== 'video/mp4')) {
        throw fail(400,'Đăng qua Buffer cần cấu hình R2 và chọn video MP4.')
      }
      if (targets.length && !['automatic','notification'].includes(input.bufferScheduling ?? 'automatic')) throw fail(400,'Chế độ đăng Buffer không hợp lệ.')
      if (targets.some(target => state.jobs.some(job => job.videoId === video.id && job.bufferChannelId === target.id &&
        (job.bufferCreateStarted || ['scheduled','sending','bufferSending','approval','manual'].includes(job.status))))) {
        throw fail(409,'Kênh Buffer này đã có bài đang xử lý hoặc chưa xác nhận. Kiểm tra lịch đăng trước khi tạo lại.')
      }
      if (channels.some(channel => state.jobs.some(job => job.videoId === video.id && job.channel === channel && !job.bufferChannelId && ['scheduled', 'sending'].includes(job.status)))) {
        throw fail(409, 'Video đã có lịch đang chạy trên ít nhất một kênh đã chọn.')
      }
      const jobs = channels.map(channel => ({
        id: randomUUID(), videoId: video.id, asset: video.asset, type: video.type, title: postTitle, caption, channel, when, status: 'scheduled',
        accountId: channel === 'yt' ? social.youtubeTarget() || undefined : undefined
      }))
      jobs.push(...targets.map(target => ({
        id:randomUUID(),videoId:video.id,asset:video.asset,type:video.type,title:postTitle,caption,
        channel:target.platform,bufferChannelId:target.id,channelName:target.name,bufferWorkspace:target.workspace,
        bufferImmediate:input.when === null,bufferScheduling:input.bufferScheduling ?? 'automatic',when,status:'scheduled'
      })))
      state.jobs.push(...jobs)
      await save()
      return send(res, jobs, 201)
    }
    const change = /^\/api\/jobs\/([a-f0-9-]+)\/(cancel|retry)$/.exec(route)
    if (req.method === 'POST' && change) {
      const job = state.jobs.find(item => item.id === change[1])
      const cancel = change[2] === 'cancel'
      if (!job || job.status !== (cancel ? 'scheduled' : 'failed')) throw fail(409, 'Tác vụ đã thay đổi trạng thái.')
      if (job.bufferChannelId) {
        if (!cancel && (job.bufferPostId || job.bufferCreateStarted)) throw fail(409,'Hãy xử lý bài hiện có trong Buffer trước khi thử lại.')
        if (!cancel && !state.videos.some(video => video.id === job.videoId && !deleting.has(video.id))) throw fail(404,'Video gốc đã bị xóa.')
        if (!cancel && !job.bufferImmediate && job.when <= Date.now()) throw fail(409,'Đã qua giờ đăng. Hãy tạo lịch mới.')
        if (!cancel && state.jobs.some(item => item !== job && item.videoId === job.videoId && item.bufferChannelId === job.bufferChannelId && ['scheduled','sending','bufferSending','approval','manual'].includes(item.status))) throw fail(409,'Đã có bài đang xử lý cho kênh này.')
        if (cancel && job.bufferPostId) {
          job.status = 'sending'
          try {
            const post = await getBufferPost(job.bufferPostId)
            if (post.status !== 'scheduled') {
              applyBufferStatus(job,post)
              await save()
              throw fail(409,'Bài Buffer đã đổi trạng thái. Hãy tải lại lịch.')
            }
            await cancelBufferPost(job.bufferPostId)
          } catch (error) {
            if (error.status) throw error
            job.status = 'scheduled'
            throw fail(502,error.message)
          }
        }
        job.status = cancel ? 'canceled' : 'scheduled'
        delete job.error
        await save()
        return send(res,job)
      }
      if (!cancel && (deleting.has(job.videoId) || !state.videos.some(video => video.id === job.videoId))) {
        throw fail(404, 'Video gốc đã bị xóa.')
      }
      if (!cancel && (job.accountId ? social.youtubeTarget() !== job.accountId : !Object.hasOwn(connectors, job.channel))) {
        throw fail(400, 'Kênh đã thay đổi hoặc chưa sẵn sàng đăng.')
      }
      if (!cancel && state.jobs.some(item => item.videoId === job.videoId && item.channel === job.channel && !item.bufferChannelId && ['scheduled', 'sending'].includes(item.status))) {
        throw fail(409, 'Kênh này đã có một lịch đang chạy cho video.')
      }
      job.status = cancel ? 'canceled' : 'scheduled'
      if (!cancel) job.when = Date.now()
      delete job.error
      await save()
      return send(res, job)
    }
    throw fail(404, 'Không tìm thấy nội dung.')
  } catch (error) {
    if (res.headersSent || res.destroyed) return res.destroy()
    if (!error.status) console.error(error)
    send(res, { error: error.status ? error.message : 'Có lỗi khi xử lý yêu cầu.' }, error.status || 500)
  }
})
server.listen(port, '127.0.0.1', () => console.log('Clipflow Studio: http://127.0.0.1:' + server.address().port))
