import { formatSpokenNumbers } from './vietnamese-numbers.js'
import { defaultAspect,videoFormats } from './video-formats.js'
import { postcardCaptionParts } from './postcard-captions.js'
import { presets, defaultPreset, resolveStyle, captionParts, fontFamily } from './edit-styles.js'

const paths = {
  logo: '<path d="m9 6 9 6-9 6z" fill="currentColor"/><path d="M4 7v10"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 14a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1" transform="translate(1 0) scale(.92)"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  play: '<path d="m9 5 11 7-11 7z" fill="currentColor"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  yt: '<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" stroke="none"/><path d="m10 9 5 3-5 3z" fill="#292b35" stroke="none"/>',
  fb: '<path d="M14 21v-8h3l.5-3H14V8c0-1 .4-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8" fill="currentColor" stroke="none"/>',
  tt: '<path d="M14 3v12a4 4 0 1 1-4-4m4-8a6 6 0 0 0 6 6" stroke-width="2.7"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/>'
}
const icon = name => '<i data-icon="' + name + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg></i>'
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char])
const $ = selector => document.querySelector(selector)
const main = $('#main')
const dialog = $('#dialog')
const platform = { yt:'YouTube Shorts', fb:'Facebook Reels', tt:'TikTok', ig:'Instagram Reels' }
const developerConsole = { yt:'https://console.cloud.google.com/apis/credentials', fb:'https://developers.facebook.com/apps/', tt:'https://developers.tiktok.com/apps/', ig:'https://developers.facebook.com/apps/' }
const platformIcon = key => '<span class="platform ' + key + '" title="' + platform[key] + '">' + icon(key) + '</span>'
const statuses = { bufferSending:'Buffer đang đăng', bufferPending:'Chờ gửi lịch sang Buffer', manual:'Cần đăng thủ công', approval:'Chờ duyệt trong Buffer', all:'Tất cả', draft:'Bản nháp', scheduled:'Đã lên lịch', published:'Đã đăng', failed:'Cần xử lý', sending:'Đang gửi', canceled:'Đã hủy' }
const pages = {
  library:['grid','Thư viện video','Quản lý, chỉnh sửa và phân phối video ngắn từ một nơi.'],
  schedule:['calendar','Lịch đăng','Theo dõi lịch và kết quả đăng của từng nền tảng.'],
  artwork:['image','Tạo ảnh bìa','Thiết kế ảnh bìa dọc hoặc lấy khung hình từ video của bạn.'],
  channels:['link','Kênh kết nối','Xem các kênh đã cấu hình để đăng video từ Studio.']
}
const sample = [
  ['Một buổi sáng ở Đà Lạt','photo-1470252649378-9c29740c9fa8','0:38','scheduled',['tt','ig']],
  ['Góc làm việc tối giản','photo-1499951360447-b19be8fe80f5','0:52','draft',[]],
  ['Chuyện ở một quán cà phê','photo-1442512595331-e89e73853f31','0:29','published',['yt','fb','ig']],
  ['Một ngày bên biển','photo-1507525428034-b723cf961d3e','0:46','draft',[]],
  ['Thành phố khi lên đèn','photo-1519608487953-e999c86e7455','0:33','scheduled',['yt','tt']],
  ['Cuối tuần trên núi','photo-1464822759023-fed622ff2c3b','0:41','published',['fb','ig']]
].map(([title, photo, time, status, channels], index) => ({ title, photo, time, status, channels, id:'demo-' + index }))
let store = { videos: [], jobs: [], channels: [] }
let current = 'library'
let filter = 'all'
let query = ''
let toastTimer
let ready = false
const webEditors = { chatgpt:'https://chatgpt.com/', claude:'https://claude.ai/new' }
const sessionsKey = 'clipflow-short-sessions-v1'
let shortSessions
try { shortSessions = new Map(Object.entries(JSON.parse(localStorage.getItem(sessionsKey) || '{}'))) }
catch { shortSessions = new Map() }
const renderingShorts = new Set()
const localShortRuns = new Map()
function updateShortSession(id, session) {
  if (session) shortSessions.set(id,session)
  else shortSessions.delete(id)
  try { localStorage.setItem(sessionsKey,JSON.stringify(Object.fromEntries(shortSessions))) } catch {}
  if (current === 'library') drawCards()
}
const sizeNumber = new Intl.NumberFormat('vi-VN',{ maximumFractionDigits:1 })
function videoSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  const units = ['B','KB','MB','GB']
  const unit = Math.min(units.length-1,Math.floor(Math.log10(Math.max(1,bytes))/3))
  return ' · ' + sizeNumber.format(bytes/1000**unit) + ' ' + units[unit]
}
const date = value => new Intl.DateTimeFormat('vi-VN', { timeZone:'Asia/Ho_Chi_Minh', dateStyle:'short', timeStyle:'short' }).format(value)
const badge = status => '<span class="badge ' + status + '">' + statuses[status] + '</span>'
async function api(path, options) {
  const response = await fetch(path, options)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}
const post = (path, data) => api(path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(data) })
function notice(message) {
  const box = $('#toast')
  box.textContent = message
  box.style.display = 'block'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => box.style.display = 'none', 4500)
}
async function refresh() {
  store = await api('/api/state')
  ready = true
}
function intro() {
  return '<div class="intro"><h1>' + pages[current][1] + '</h1><p>' + pages[current][2] + '</p></div>'
}
function videoStatus(video) {
  if (video.photo) return video.status
  const jobs = store.jobs.filter(job => job.videoId === video.id)
  return ['failed','sending','scheduled','approval','manual','published'].find(status => jobs.some(job => job.status === status)) || 'draft'
}
function card(video) {
  const demo = Boolean(video.photo)
  const channels = video.channels || [...new Set(store.jobs.filter(job => job.videoId === video.id && job.status !== 'canceled').map(job => job.channel))]
  const background = demo ? ' style="background-image:url(https://images.unsplash.com/' + video.photo + '?auto=format&fit=crop&w=680&q=82)"' : ''
  const length = video.time || (video.duration ? Math.floor(video.duration / 60) + ':' + String(Math.floor(video.duration % 60)).padStart(2,'0') : '')
  const status = badge(videoStatus(video))
  const preview = demo
    ? '<button class="thumb" data-edit="' + video.id + '" aria-label="Mở ' + escape(video.title) + '"' + background + '>' + icon('play') + status + '<time>' + length + '</time></button>'
    : '<video class="card-preview" controls playsinline preload="metadata" aria-label="Xem trước ' + escape(video.title) + '" src="/media/' + video.id + '#t=0.001"></video>'
  const session = shortSessions.get(video.id)
  const progress = session ? { waiting:'Chờ phản hồi', review:'Chờ duyệt', done:'Đã xuất clip' }[session.stage] : ''
  const aiStatus = progress ? '<div class="card-ai-status"><span class="badge ' + (session.stage === 'done' ? 'published' : 'scheduled') + '">' +
    (renderingShorts.has(video.id) ? 'Đang xuất clip' : progress) + ' · ' + shortEditors[session.options.editor] + '</span>' +
    (session.stage !== 'done' ? '<button class="icon-button" data-resume-short="' + video.id + '"' + (renderingShorts.has(video.id) ? ' disabled' : '') + '>Tiếp tục</button>' : '') + '</div>' : ''
  const codexRun = store.codexRuns?.[video.id]
  const editorLabel = codexRun?.editor === 'claude-code' ? 'Claude Code' : 'Codex'
  const codexProgress = codexRun && { analyzing:'Đang phân tích video', planning:'Đang chọn highlight', exporting:'Đang dựng và đối chiếu phụ đề', reviewing:'Đang đối chiếu với skill', revising:'Đang sửa theo kết quả kiểm tra', metadata:'Đang gợi ý nội dung đăng', done:(codexRun.message ? 'Cần xem lại · ' : '') + 'Đã xuất ' + codexRun.count + ' clip', failed:'Tạo Shorts gặp lỗi' }[codexRun.stage] + ' · ' + editorLabel
  const codexStatus = codexProgress ? '<div class="card-ai-status"><span class="badge ' + (codexRun.stage === 'failed' ? 'failed' : codexRun.stage === 'done' && !codexRun.message ? 'published' : 'scheduled') + '">' + codexProgress + (Object.hasOwn(presets,codexRun.preset) ? ' · ' + presets[codexRun.preset].label : '') + '</span></div>' + (codexRun.message ? '<p class="meta">' + escape(codexRun.message) + '</p>' : '') : ''
  const quality = video.subtitleQuality
  const qualityStatus = quality ? '<div class="card-ai-status"><span class="badge ' + (quality.status === 'checked' ? 'published' : 'scheduled') + '">' +
    (quality.status === 'checked' ? 'Đã đối chiếu lời thoại' : 'Phụ đề cần xem lại') + '</span><button class="icon-button" data-quality="' + video.id + '">Kết quả phụ đề</button></div>' : ''
  const localProgress = localShortRuns.get(video.id)
  const localStatus = localProgress ? '<div class="card-ai-status"><span class="badge">' + escape(localProgress) + '</span></div>' : ''
  const aiActions = demo ? '' : '<div class="card-ai" aria-label="Trợ lý tạo Shorts"><span>' + icon('bolt') + ' Tạo Shorts với AI</span>' +
    '<button data-shorts="' + video.id + '" data-codex-shorts="codex">Tạo qua Codex</button><button data-shorts="' + video.id + '" data-codex-shorts="claude-code">Tạo qua Claude Code</button></div><div class="card-ai"><button data-shorts="' + video.id + '">Tạo tự động theo thời lượng</button></div>' + codexStatus + localStatus + aiStatus + qualityStatus + (demo ? '' : '<div class="card-ai-status"><button class="icon-button" data-post-suggestions="' + video.id + '">Gợi ý nội dung đăng</button></div>')
  return '<article class="card" data-video="' + video.id + '">' + preview + '<div class="card-body"><h3>' + escape(video.title) + '</h3><div class="card-meta"><p class="meta">' + (demo ? 'Video mẫu · 9:16' : date(video.created) + videoSize(video.size)) + '</p>' + (demo ? '' : status) + '</div><div class="card-foot"><div class="brands">' + (channels.map(platformIcon).join('') || 'Chưa chọn kênh') + '</div><div class="card-actions"><button class="icon-button" data-edit="' + video.id + '">Chỉnh sửa</button>' + (demo ? '' : '<button class="icon-button" data-publish="' + video.id + '">Đăng</button><button class="icon-button delete-video" data-delete="' + video.id + '">Xóa</button>') + '</div></div>' + aiActions + '</div></article>'
}
function drawCards() {
  const collection = store.videos.length ? store.videos : sample
  const filtered = collection.filter(video => (filter === 'all' || videoStatus(video) === filter) && video.title.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')))
  $('#count').textContent = filtered.length + (store.videos.length ? ' video' : ' video mẫu')
  const cards = $('#cards')
  const visible = new Set(filtered.map(video => video.id))
  for (const child of [...cards.children]) if (!visible.has(child.dataset.video)) child.remove()
  if (!filtered.length) {
    cards.innerHTML = '<div class="empty"><p>Không tìm thấy video phù hợp.</p></div>'
    return
  }
  const existing = new Map([...cards.children].map(child => [child.dataset.video, child]))
  filtered.forEach((video, index) => {
    const markup = card(video)
    let element = existing.get(video.id)
    if (element?.dataset.markup !== markup) {
      const template = document.createElement('template')
      template.innerHTML = markup
      const updated = template.content.firstElementChild
      if (element) element.querySelector('.card-body').replaceWith(updated.querySelector('.card-body'))
      else element = updated
      element.dataset.markup = markup
    }
    if (element !== cards.children[index]) cards.insertBefore(element, cards.children[index] || null)
  })
}
function render() {
  const route = location.hash.slice(1)
  current = Object.hasOwn(pages, route) ? route : 'library'
  $('#crumb').textContent = pages[current][1]
  $('#nav').innerHTML = Object.entries(pages).map(([key,[symbol,label]]) => '<a href="#' + key + '"' + (key === current ? ' class="active" aria-current="page"' : '') + '>' + icon(symbol) + label + '</a>').join('')
  if (current === 'library') {
    main.innerHTML = intro() + '<div class="banner"><div class="banner-content">' + icon('bolt') + '<div><h3>Đăng đa nền tảng từ một nơi</h3><p>Chọn video, các kênh muốn đăng và thời điểm xuất bản.</p></div></div><button data-navigate="channels">Quản lý kênh ' + icon('arrow') + '</button></div><div class="section-head"><h2>Video của bạn</h2><div class="actions"><span id="count"></span><button data-remotion-list>Dự án Remotion</button></div></div><div class="tools"><div class="filters">' + ['all','draft','scheduled','published','failed'].map(key => '<button class="' + (filter === key ? 'active' : '') + '" data-filter="' + key + '">' + statuses[key] + '</button>').join('') + '</div><label class="search">' + icon('search') + '<input id="search" aria-label="Tìm video" placeholder="Tìm video..." value="' + escape(query) + '"></label></div><div class="grid" id="cards"></div>'
    drawCards()
    $('#search').addEventListener('input', event => { query = event.target.value; drawCards() })
  }
  if (current === 'schedule') {
    main.innerHTML = intro() + '<div class="section-head"><h2>Lịch theo kênh</h2><button class="primary" data-pick-video' + (store.videos.length ? '' : ' disabled') + '>' + icon('plus') + ' Chọn video để đăng</button></div><div class="list">' + ([...store.jobs].sort((a,b) => b.when - a.when).map(job => '<div class="schedule-row"><div><h3>' + escape(job.title) + '</h3><p>' + platform[job.channel] + (job.channelName ? ' · ' + escape(job.channelName) + ' · ' + escape(job.bufferWorkspace) : '') + ' · ' + date(job.when) + '</p>' + ((job.bufferPostId || job.postId) ? '<p>' + (job.bufferPostId ? 'Mã bài Buffer ' : 'Mã bài đăng ') + escape(job.bufferPostId || job.postId) + (job.visibility === 'private' ? ' · YouTube đang để riêng tư' : '') + '</p>' : '') + (job.error ? '<p>' + escape(job.error) + '</p>' : '') + '</div><div class="actions">' + badge(job.status === 'scheduled' && job.bufferChannelId && !job.bufferPostId ? 'bufferPending' : job.status) + (job.status === 'scheduled' ? '<button data-job="' + job.id + '" data-action="cancel">Hủy lịch</button>' : '') + (job.status === 'failed' && !job.bufferCreateStarted && !job.bufferPostId && store.videos.some(video => video.id === job.videoId) ? '<button data-job="' + job.id + '" data-action="retry">Thử lại</button>' : '') + '</div></div>').join('') || '<p>Chưa có lịch đăng. Mở video trong thư viện để tạo lịch.</p>') + '</div>'
  }
  if (current === 'channels') {
    const buffer = store.buffer || {}
    const channels = buffer.channels || []
    const rows = channels.map(channel => '<div class="channel"><div>' + platformIcon(channel.platform) + '<div><h3>' + escape(channel.name) + '</h3><p>' + escape(channel.workspace) + ' · ' + escape(channel.descriptor || platform[channel.platform]) + '</p></div></div><small>' + escape(channel.unavailable || 'Đã đồng bộ') + '</small></div>').join('')
    const message = !buffer.enabled ? 'Đặt CLIPFLOW_BUFFER_API_KEY trên máy chạy Studio để đồng bộ nhiều tài khoản.' : !buffer.mediaReady ? 'Đã cấu hình Buffer. Cần cấu hình R2 để đăng MP4.' : 'Clipflow dùng R2 để cung cấp URL video cho các kênh Buffer đã chọn.'
    const bufferPanel = '<section class="list buffer-panel"><div class="section-head"><h2>Buffer</h2><div class="actions"><a class="setup-link" href="https://publish.buffer.com/settings/channels" target="_blank" rel="noopener noreferrer">Thêm kênh trên Buffer</a><button data-buffer-sync' + (buffer.enabled ? '' : ' disabled') + '>Đồng bộ kênh</button></div></div><p>' + message + '</p>' + (rows ? '<div class="buffer-channels">' + rows + '</div>' : '') + '</section>'
    main.innerHTML = intro() + bufferPanel + '<div class="list">' + Object.entries(platform).map(([key,label]) => {
      const account = store.social?.[key]?.account
      const publish = store.channels.includes(key)
      const status = [account ? 'Đã liên kết ' + escape(account.name) : 'Chưa liên kết tài khoản', publish ? 'Có dịch vụ đăng' : 'Chưa sẵn sàng đăng'].join(' · ')
      return '<div class="channel"><div>' + platformIcon(key) + '<div><h3>' + label + '</h3><p>' + status + '</p></div></div><div class="actions">' +
        (account ? '<button data-disconnect="' + key + '">Ngắt kết nối</button>' : '') +
        '<button class="primary" data-channel="' + key + '">' + (account ? 'Kết nối lại' : 'Kết nối') + '</button></div></div>'
    }).join('') + '</div>'
  }
  if (current === 'artwork') renderArtwork()
}
function modal(title, content) {
  dialog.innerHTML = '<div class="section-head"><h2>' + escape(title) + '</h2><button class="icon-button" data-close aria-label="Đóng">' + icon('close') + '</button></div>' + content + '<p id="feedback" role="status"></p>'
  if (!dialog.open) dialog.showModal()
}
function formAction(callback) {
  dialog.querySelector('form').addEventListener('submit', async event => {
    event.preventDefault()
    const buttons = [...dialog.querySelectorAll('button')].filter(button => !button.disabled)
    buttons.forEach(button => button.disabled = true)
    try { await callback(new FormData(event.target), event.submitter?.value) }
    catch (error) { if (dialog.open) $('#feedback').textContent = error.message }
    finally { buttons.forEach(button => button.disabled = false) }
  })
}
function remotionProjectList() {
  const projects = store.remotionProjects || []
  const rows = projects.map(project=>'<div class="schedule-row"><div><h3>' + escape(project.title) + '</h3><p>' + (project.editor==='codex'?'Codex':'Claude Code') + ' · ' + date(project.created) + '</p></div><button data-remotion-project="' + escape(project.id) + '">Mở dự án</button></div>').join('')
  modal('Dự án Remotion',rows ? '<div class="list">' + rows + '</div>' : '<p>Mở một video trong thư viện, bấm Chỉnh sửa rồi chọn Chỉnh trong Remotion để tạo dự án đầu tiên.</p>')
}

function remotionSetup(id) {
  const video = store.videos.find(item=>item.id===id)
  if (!video) return
  const run = store.codexRuns?.[id]
  if (run && ['analyzing','planning','exporting','reviewing','revising','metadata'].includes(run.stage)) { notice('Video này đang được dựng.'); return }
  const presetOptions=Object.entries(presets).map(([key,preset])=>'<option value="' + key + '"' + (key===(run?.preset || defaultPreset)?' selected':'') + '>' + escape(preset.label) + '</option>').join('')
  modal('Tự dựng dự án Remotion','<p>' + escape(video.title) + '</p><form><label>Phong cách<select name="preset">' + presetOptions + '</select></label><label>Tỷ lệ video<select name="aspect">' + aspectOptions() + '</select></label><div class="split"><label>Số clip<input name="count" type="number" min="1" max="12" value="1" required></label><label>Thời lượng mục tiêu (giây)<input name="seconds" type="number" min="1" max="180" value="30" required></label></div><label>Skill biên tập bổ sung (tùy chọn)<input type="file" name="skill" accept=".md,text/markdown"></label><p>Trợ lý đã chọn nhận trích đoạn lời thoại và nội dung skill để dựng và kiểm tra. Clipflow lưu MP4 và dự án Remotion khi hoàn tất.</p><div class="actions"><button type="button" data-remotion-manual="' + id + '">Chỉnh tương tác</button><button type="submit" value="codex">Tự dựng bằng Codex</button><button type="submit" value="claude-code" class="primary">Tự dựng bằng Claude Code</button></div></form>')
  const form = dialog.querySelector('form')
  formAction(async (fields,editor='codex')=>{
    const skill = await readEditFile(form.elements.skill.files[0],20000,'.md')
    const result=await post('/api/videos/' + id + '/shorts/' + editor,{
      count:Number(fields.get('count')),seconds:Number(fields.get('seconds')),aspect:fields.get('aspect'),preset:fields.get('preset'),
      shareSubtitles:true,shareMode:'content',skill,keepRemotionProject:true
    })
    store.codexRuns ??= {}
    store.codexRuns[id]=result
    if(form.isConnected && dialog.open)dialog.close()
    if(current==='library')drawCards()
    notice('Đã bắt đầu tự dựng. Xem tiến độ trên thẻ video nguồn.')
  })
}

function interactiveRemotionSetup(id) {
  const video = store.videos.find(item=>item.id===id)
  if (!video) return
  const presetsOptions = Object.entries(presets).map(([key,preset])=>'<option value="' + key + '">' + escape(preset.label) + '</option>').join('')
  modal('Chỉnh trong Remotion','<p>' + escape(video.title) + '</p><form><label>Trợ lý<select name="editor"><option value="codex">Codex</option><option value="claude-code">Claude Code</option></select></label><label>Phong cách<select name="preset">' + presetsOptions + '</select></label><label>Tỷ lệ<select name="aspect">' + aspectOptions() + '</select></label><div class="split"><label>Bắt đầu (giây)<input name="start" type="number" min="0" step="0.1" value="0" required></label><label>Thời lượng nháp (giây)<input name="seconds" type="number" min="1" max="180" value="30" required></label></div><p>Clipflow sao chép video vào thư mục dự án riêng. Trợ lý tương tác có thể đọc và sửa các tệp trong dự án để dựng clip.</p><div class="actions"><button class="primary">Tạo và mở dự án</button></div></form>')
  const form=dialog.querySelector('form')
  formAction(async fields=>{
    const tab=window.open('about:blank','_blank')
    if (tab) tab.opener=null
    let project
    try {
      $('#feedback').textContent='Đang chuẩn bị video và phụ đề…'
      project=await post('/api/remotion-projects',{videoId:id,editor:fields.get('editor'),preset:fields.get('preset'),aspect:fields.get('aspect'),start:Number(fields.get('start')),seconds:Number(fields.get('seconds'))})
    } catch(error) { tab?.close(); throw error }
    store.remotionProjects=[project,...(store.remotionProjects||[])]
    const visible=dialog.open && form.isConnected
    if (visible) remotionProject(project,'Đang mở Studio và terminal…')
    await openRemotionTools(project,tab,true)
  })
}

async function openRemotionTools(project,tab,openEditor = false) {
  const route='/api/remotion-projects/' + project.id
  const [studio,editor]=await Promise.allSettled([post(route+'/studio',{}),openEditor ? post(route+'/editor',{}) : {opened:true}])
  if(studio.status==='fulfilled') {
    project.studioUrl=studio.value.url
    if(tab&&!tab.closed)tab.location.href=project.studioUrl
  } else tab?.close()
  const messages=[studio.status==='rejected'?studio.reason.message:'',editor.status==='rejected'?editor.reason.message:editor.value.opened?'':'Dùng lệnh trong thư mục dự án để mở trợ lý.'].filter(Boolean)
  if(dialog.open && $('#remotion-project-path')?.dataset.project===project.id) remotionProject(project,messages.join(' '))
  else notice(messages.join(' ') || 'Dự án Remotion đã sẵn sàng.')
}

function remotionProject(project,status='') {
  const editor=project.editor==='codex'?'Codex':'Claude Code'
  const command=project.editor==='codex'?'codex':'claude'
  const url=/^http:\/\/127\.0\.0\.1:\d+$/u.test(project.studioUrl||'')?project.studioUrl:''
  const route='/api/remotion-projects/' + project.id
  modal('Dự án Remotion','<p>' + escape(project.title) + ' · ' + editor + '</p><form><label id="remotion-project-path" data-project="' + escape(project.id) + '">Thư mục dự án<input readonly value="' + escape(project.path) + '"></label><p>Xuất vào <code>out/clip.mp4</code> bằng nút Render trong Studio hoặc lệnh <code>npm run render</code>. Để mở trợ lý thủ công, chạy <code>' + command + '</code> trong thư mục dự án.</p><div class="actions"><button type="button" name="editor">Mở ' + editor + '</button><button type="button" name="studio">Mở Studio</button>' + (url?'<a class="setup-link" href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">Xem Studio</a>':'') + '<button class="primary">Nhập MP4 vào thư viện</button></div></form>')
  $('#feedback').textContent=status
  const form=dialog.querySelector('form')
  form.elements.editor.onclick=async event=>{
    const button=event.currentTarget
    button.disabled=true
    try {
      const result=await post(route+'/editor',{})
      if(form.isConnected)$('#feedback').textContent=result.opened?'Đã mở terminal.':'Dùng lệnh trợ lý trong thư mục dự án.'
    } catch(error) { if(form.isConnected)$('#feedback').textContent=error.message }
    finally { button.disabled=false }
  }
  form.elements.studio.onclick=async event=>{
    const button=event.currentTarget
    const tab=window.open('about:blank','_blank')
    if(tab)tab.opener=null
    button.disabled=true
    try { await openRemotionTools(project,tab) } finally { button.disabled=false }
  }
  formAction(async()=>{
    await post(route+'/import',{})
    await refresh()
    if(form.isConnected&&dialog.open)dialog.close()
    if(current==='library'){filter='all';query='';render()}
    notice('Đã nhập MP4 từ Remotion vào thư viện.')
  })
}

function editVideo(id) {
  const video = [...store.videos, ...sample].find(item => item.id === id)
  if (!video) return
  if (video.photo) return modal(video.title, '<p>Ảnh minh họa cho thư viện. Tải video của bạn lên để phát, chỉnh sửa hoặc lên lịch.</p><div class="actions"><button class="primary" data-upload>Tải video lên</button></div>')
  modal('Chỉnh sửa video', '<video controls preload="metadata" src="/media/' + id + '"></video><form><label>Tên video<input name="title" required maxlength="140" value="' + escape(video.title) + '"></label><div class="split"><label>Bắt đầu (giây)<input type="number" name="start" min="0" step="0.01" value="0"></label><label>Kết thúc (giây)<input type="number" name="end" min="0.01" step="0.01"></label></div><div class="actions"><button type="submit" value="edit">Lưu tên</button><button type="submit" value="trim" id="trim" disabled>Cắt thành clip mới</button><button type="button" data-remotion-create="' + id + '">Chỉnh trong Remotion</button><button type="button" data-shorts="' + id + '">Tạo Shorts</button><button class="primary" type="button" data-publish="' + id + '">Đăng hoặc hẹn giờ</button></div></form>')
  const player = dialog.querySelector('video')
  player.addEventListener('loadedmetadata', () => {
    if (!player.isConnected || !Number.isFinite(player.duration)) return
    dialog.querySelector('[name=end]').value = Math.floor(player.duration * 100) / 100
    dialog.querySelectorAll('input[type=number]').forEach(input => input.max = player.duration)
    $('#trim').disabled = false
  })
  formAction(async (fields, action) => {
    await post('/api/videos/' + id + '/' + (action === 'trim' ? 'trim' : 'edit'), { title:fields.get('title'), start:Number(fields.get('start')), end:Number(fields.get('end')) })
    dialog.close()
    await refresh()
    render()
    notice(action === 'trim' ? 'Đã lưu clip mới vào thư viện.' : 'Đã lưu tên video.')
  })
}
const shortEditors = { even:'Chia theo thời lượng', chatgpt:'ChatGPT', claude:'Claude' }
function aspectOptions(selected = defaultAspect) {
  return Object.entries(videoFormats).map(([key,format]) => '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + format.label + '</option>').join('')
}

async function readEditFile(file, limit, extension) {
  if (!file) return ''
  if (!file.name.toLowerCase().endsWith(extension) || file.size > limit) throw new Error('Chọn tệp ' + extension + ' tối đa ' + limit/1000 + ' KB.')
  return (await file.text()).trim()
}
async function readEvidence(fields) {
  const file = fields.get('evidenceImage')
  if (!file?.size) return null
  const at = Number(fields.get('evidenceAt'))
  if (!fields.get('evidenceAt') || !Number.isFinite(at) || at < 0) throw new Error('Nhập giây xuất hiện cho ảnh dẫn chứng.')
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Ảnh dẫn chứng cần là PNG, JPG hoặc WebP.')
  const bitmap = await createImageBitmap(file)
  try {
    const ratio = Math.min(1,720/Math.max(bitmap.width,bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1,Math.round(bitmap.width*ratio))
    canvas.height = Math.max(1,Math.round(bitmap.height*ratio))
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff'
    context.fillRect(0,0,canvas.width,canvas.height)
    context.drawImage(bitmap,0,0,canvas.width,canvas.height)
    return { at,image:canvas.toDataURL('image/jpeg',.8) }
  } finally { bitmap.close() }
}

function codexShortSetup(id, editor) {
  const claude = editor === 'claude-code'
  const label = claude ? 'Claude Code' : 'Codex'
  const video = store.videos.find(item => item.id === id)
  if (!video) return
  const run = store.codexRuns?.[id]
  if (run && ['analyzing','planning','exporting','reviewing','revising','metadata'].includes(run.stage)) { notice('Video này đang được xử lý.'); return }
  const options = Object.entries(presets).map(([key,preset]) => '<label class="preset-option"><input type="radio" name="preset" value="' + key + '"' + (key === (presets[run?.preset] ? run.preset : defaultPreset) ? ' checked' : '') + '><span><b>' + preset.label + '</b><small>' + preset.summary + '</small></span></label>').join('')
  const shareOptions = claude ? '<label>Phạm vi dữ liệu gửi Anthropic<select name="shareMode"><option value="timing">Chỉ mốc thời gian và tín hiệu highlight</option><option value="content">Thêm phụ đề và SKILL.md</option></select></label>' : ''
  modal('Dựng Shorts qua ' + label, '<p>' + escape(video.title) + '</p><form class="style-editor"><div class="style-editor-controls"><fieldset class="preset-list"><legend>Phong cách biên tập</legend>' + options + '</fieldset><div class="split"><label>Số clip<input name="count" type="number" min="1" max="12" value="3" required></label><label>Số giây mục tiêu<input name="seconds" type="number" min="1" max="180" value="30" required></label></div><label>Tỷ lệ video<select name="aspect">' + aspectOptions() + '</select></label>' + shareOptions + '<details class="style-files"><summary>Nhập skill và kiểu chữ riêng</summary><label>Hướng dẫn biên tập (.md)<input type="file" name="skill" accept=".md,text/markdown"></label><label>Kiểu chữ, màu và phụ đề (.json)<input type="file" name="styleFile" accept=".json,application/json"></label><p id="styleFileFeedback" role="status"></p></details><details class="style-files" data-evidence><summary>Ảnh dẫn chứng</summary><label>Ảnh đánh giá, thông số hoặc sản phẩm<input type="file" name="evidenceImage" accept="image/png,image/jpeg,image/webp"></label><label>Giây xuất hiện trong video nguồn<input type="number" name="evidenceAt" min="0" step="0.01" placeholder="Ví dụ 12,5"></label></details></div><div class="style-preview-section"><h3>Xem thử phong cách</h3><div class="style-preview"><video muted playsinline preload="metadata" src="/media/' + id + '#t=0.001"></video><div class="style-preview-hook"></div><div class="style-preview-caption"><span></span></div></div><small>Chữ minh họa cho clip xuất.</small></div><p class="style-editor-consent"></p><div class="actions style-editor-actions"><button class="primary">Đồng ý và tạo Shorts</button></div></form>')
  const form = dialog.querySelector('.style-editor')
  const preview = form.querySelector('.style-preview')
  const player = preview.querySelector('video')
  const fileFeedback = form.querySelector('#styleFileFeedback')
  const skillInput = form.elements.skill
  function syncDisclosure() {
    const timing = claude && form.elements.shareMode.value === 'timing'
    skillInput.disabled = timing
    form.querySelector('.style-editor-consent').textContent = claude
      ? timing ? 'Claude Code gửi mốc thời gian, chuyển cảnh và đỉnh âm lượng tới Anthropic. Phụ đề được giữ và ghép trên máy.'
        : 'Claude Code gửi mốc highlight, trích đoạn phụ đề và nội dung SKILL.md bạn chọn tới Anthropic để dựng và gợi ý nội dung đăng. Remotion xuất MP4 trên máy.'
      : 'Clipflow gửi mốc highlight, trích đoạn phụ đề và nội dung SKILL.md bạn chọn tới OpenAI qua Codex để dựng và gợi ý nội dung đăng. Remotion xuất MP4 trên máy.'
  }
  form.elements.shareMode?.addEventListener('change',syncDisclosure)
  syncDisclosure()
  let previewRequest = 0
  async function readStyle() {
    const content = await readEditFile(form.elements.styleFile.files[0],4000,'.json')
    if (!content) return {}
    try { return JSON.parse(content) } catch { throw new Error('style.json không đúng định dạng JSON.') }
  }
  async function refreshPreview() {
    const request = ++previewRequest
    const key = form.elements.preset.value
    let style, message = ''
    try { style = resolveStyle(key,await readStyle()) }
    catch (error) { style = resolveStyle(key); message = error.message }
    if (!form.isConnected || request !== previewRequest) return
    const format = videoFormats[form.elements.aspect.value]
    const width = format.width || player.videoWidth || 720
    const height = format.height || player.videoHeight || 1280
    preview.style.aspectRatio = width + ' / ' + height
    preview.style.setProperty('--edit-short-side',Math.min(1,height/width))
    preview.dataset.preset = key
    form.querySelector('[data-evidence]').hidden = key !== 'saleV2'
    preview.style.setProperty('--edit-accent',style.accent)
    preview.style.setProperty('--edit-text',style.text)
    preview.style.setProperty('--edit-background',style.background)
    preview.style.setProperty('--edit-font',fontFamily(style))
    preview.style.setProperty('--edit-caption-bottom',style.captionPosition+'%')
    preview.style.setProperty('--edit-caption-size',(style.captionSize/7.2*Math.min(1,height/width))+'cqw')
    const hook = preview.querySelector('.style-preview-hook')
    hook.replaceChildren(...presets[key].sampleHook.split(' / ').map(text => {
      const line = document.createElement('span')
      line.textContent = text
      return line
    }))
    const [plain,emphasis] = captionParts(key === 'saleV2' ? formatSpokenNumbers(presets[key].sampleCaption) : presets[key].sampleCaption,style)
    const caption = preview.querySelector('.style-preview-caption > span')
    const accent = document.createElement('strong')
    accent.textContent = emphasis
    if (key === 'postcard') {
      caption.replaceChildren(...postcardCaptionParts(presets[key].sampleCaption).map(({text,kind})=>{
        if (kind === 'plain') return document.createTextNode(text)
        const span = document.createElement('span')
        span.className = 'postcard-caption-' + kind
        span.textContent = text
        return span
      }))
    } else caption.replaceChildren(document.createTextNode(plain),accent)
    fileFeedback.textContent = message
  }
  form.addEventListener('change',refreshPreview)
  player.addEventListener('loadedmetadata',refreshPreview)
  void refreshPreview()
  formAction(async fields => {
    const [skill,styleOverrides] = await Promise.all([readEditFile(skillInput.disabled ? null : skillInput.files[0],20000,'.md'),readStyle()])
    const preset = fields.get('preset')
    resolveStyle(preset,styleOverrides)
    if (new TextEncoder().encode(JSON.stringify(skill)).length > 23000) throw new Error('Hãy rút gọn SKILL.md để gửi qua Codex.')
    const result = await post('/api/videos/' + id + '/shorts/' + editor,{ count:Number(fields.get('count')), seconds:Number(fields.get('seconds')), aspect:fields.get('aspect'), shareSubtitles:!claude,shareMode:fields.get('shareMode'),preset,skill,styleOverrides,evidence:preset === 'saleV2' ? await readEvidence(fields) : null })
    store.codexRuns ??= {}
    store.codexRuns[id] = result
    if (form.isConnected && dialog.open) dialog.close()
    if (current === 'library') { filter = 'all'; query = ''; render() }
    notice('Đã gửi tác vụ. Xem tiến độ trên thẻ video.')
  })
}
function shortSetup(id, existing = {}) {
  const video = store.videos.find(item => item.id === id)
  if (!video) return
  modal('Tạo Shorts', '<p>' + escape(video.title) + '</p><form><div class="split"><label>Số clip<input name="count" type="number" min="1" max="12" required value="' + (existing.count || 3) + '"></label><label>Số giây mục tiêu mỗi clip<input name="seconds" type="number" min="1" max="180" required value="' + (existing.seconds || 30) + '"></label></div><label id="localAspect">Tỷ lệ video<select name="aspect">' + aspectOptions(existing.aspect) + '</select></label><label>Cách chọn đoạn<select name="editor">' + Object.entries(shortEditors).map(([key,label]) => '<option value="' + key + '">' + label + '</option>').join('') + '</select></label><p id="shortGuidance"></p><div class="short-ai" hidden><label>Bản chép lời hoặc ghi chú theo mốc thời gian<textarea name="context" maxlength="9000" rows="4" placeholder="0:00 Giới thiệu&#10;1:25 Mẹo chính…">' + escape(existing.context || '') + '</textarea></label><label>Yêu cầu biên tập<textarea name="instruction" maxlength="1000" rows="2" placeholder="Ví dụ: ưu tiên các đoạn có hướng dẫn cụ thể">' + escape(existing.instruction || '') + '</textarea></label></div><div class="actions"><button class="primary">Tạo danh sách đoạn cắt</button></div></form>')
  const form = dialog.querySelector('form')
  form.elements.editor.value = existing.editor || 'even'
  function syncEditor() {
    const selected = form.elements.editor.value
    const ai = selected !== 'even'
    form.querySelector('.short-ai').hidden = !ai
    form.querySelector('#localAspect').hidden = ai
    form.querySelector('button').textContent = ai ? 'Mở ' + shortEditors[selected] : 'Tạo danh sách đoạn cắt'
    if (!ai) form.querySelector('button').textContent = 'Tạo Shorts ngay'
    $('#shortGuidance').textContent = ai ? 'Clipflow sẽ mở trang chat và sao chép yêu cầu. Sau khi gửi, dán phản hồi vào Clipflow để duyệt.' : 'Lấy một đoạn từ đầu mỗi phần chia đều của video.'
  }
  form.elements.editor.addEventListener('change', syncEditor)
  syncEditor()
  formAction(async fields => {
    const options = { count:Number(fields.get('count')), seconds:Number(fields.get('seconds')), editor:fields.get('editor'), aspect:fields.get('aspect'), context:fields.get('context'), instruction:fields.get('instruction') }
    if (options.editor !== 'even') {
      const previous = shortSessions.get(id)
      if (previous && previous.stage !== 'done' && previous.options.editor !== options.editor &&
          !window.confirm('Thay phiên chỉnh sửa ' + shortEditors[previous.options.editor] + ' bằng ' + shortEditors[options.editor] + '?')) return
      const player = [...document.querySelectorAll('.card[data-video]')].find(card => card.dataset.video === id)?.querySelector('video')
      options.duration = Number.isFinite(player?.duration) ? Math.floor(player.duration * 100) / 100 : video.duration
      const prompt = shortPrompt(video.title,options)
      const session = { stage:'waiting',options,prompt }
      updateShortSession(id,session)
      importShorts(id,session)
      const copied = navigator.clipboard?.writeText(prompt)
      window.open(webEditors[options.editor], '_blank', 'noopener,noreferrer')
      try {
        if (copied) { await copied; if (dialog.open) notice('Đã sao chép yêu cầu. Dán vào ' + shortEditors[options.editor] + ' rồi gửi.') }
      } catch {}
      return
    }
    if (renderingShorts.has(id)) throw new Error('Video này đang được xử lý.')
    renderingShorts.add(id)
    const progress = message => {
      localShortRuns.set(id, message)
      if (current === 'library') drawCards()
    }
    if (form.isConnected && dialog.open) dialog.close()
    progress('Đang chọn đoạn theo thời lượng')
    try {
      const route = '/api/videos/' + id + '/shorts/'
      const plan = await post(route + 'plan', options)
      progress('Đang xuất clip · ' + videoFormats[options.aspect].label)
      const result = await post(route + 'export', { segments:plan.segments, aspect:options.aspect })
      await refresh()
      if (current === 'library') { filter = 'all'; query = ''; render() }
      progress('Đã xuất ' + result.clips.length + ' clip theo thời lượng')
    } catch (error) {
      progress('Tạo clip gặp lỗi')
      notice(error.message)
    } finally { renderingShorts.delete(id) }
  })
}
function shortPrompt(title, options) {
  return [
    'Hãy đề xuất đúng ' + options.count + ' đoạn cắt ngắn từ video “' + title + '”.',
    'Thời lượng mục tiêu mỗi đoạn: ' + options.seconds + ' giây. Mỗi đoạn phải từ 1 đến 180 giây, có ý trọn vẹn.',
    options.duration ? 'Thời lượng video nguồn: ' + options.duration + ' giây.' : '',
    'Dùng mốc thời gian trong ghi chú để chọn đoạn. Nếu thiếu mốc thời gian, hãy hỏi tôi thay vì đoán.',
    options.context ? 'Bản chép lời hoặc ghi chú:\n' + options.context : 'Hãy hỏi tôi bản chép lời hoặc ghi chú có mốc thời gian trước khi chọn đoạn.',
    options.instruction ? 'Yêu cầu biên tập:\n' + options.instruction : '',
    'Khi đủ thông tin, chỉ trả JSON có cấu trúc sau: {"segments":[{"title":"Tên clip","start":10.5,"end":30.5}]}. start và end là số giây, tối đa 2 chữ số thập phân.'
  ].filter(Boolean).join('\n\n')
}
function resumeShorts(id) {
  const session = shortSessions.get(id)
  if (!session || !store.videos.some(video => video.id === id)) return
  if (session.stage === 'review') reviewShorts(id,session.options,session.segments)
  else if (session.stage === 'waiting') importShorts(id,session)
}
function importShorts(id,session) {
  const label = shortEditors[session.options.editor]
  modal('Chờ phản hồi từ ' + label, '<p>Dán yêu cầu vào chat rồi gửi. Khi có kết quả, sao chép JSON và dán vào ô phản hồi bên dưới.</p><form><div class="actions"><a class="setup-link" target="_blank" rel="noopener noreferrer" href="' + webEditors[session.options.editor] + '">Mở ' + label + ' ' + icon('arrow') + '</a></div><label>Yêu cầu để dán vào chat<textarea id="shortPromptText" readonly rows="4">' + escape(session.prompt) + '</textarea></label><button type="button" id="copyShortPrompt">Sao chép yêu cầu</button><label>Phản hồi JSON<textarea name="response" required maxlength="18000" rows="5"></textarea></label><div class="actions"><button type="button" id="cancelShortSession">Hủy phiên</button><button class="primary">Duyệt đoạn cắt</button></div></form>')
  $('#copyShortPrompt').onclick = async () => {
    try { await navigator.clipboard.writeText(session.prompt); notice('Đã sao chép yêu cầu.') }
    catch { $('#shortPromptText').select(); $('#feedback').textContent = 'Nhấn Ctrl+C để sao chép yêu cầu.' }
  }
  $('#cancelShortSession').onclick = () => { updateShortSession(id,null); dialog.close() }
  formAction(async fields => {
    const response = fields.get('response').trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,'')
    let segments
    try { segments = JSON.parse(response).segments } catch { throw new Error('Hãy dán phần JSON mà trợ lý trả về.') }
    if (!Array.isArray(segments) || segments.length !== session.options.count || segments.some(item => !item ||
        typeof item.title !== 'string' || !item.title.trim() || item.title.trim().length > 140 ||
        !Number.isFinite(item.start) || !Number.isFinite(item.end) || item.start < 0 ||
        item.end - item.start < 0.99 || item.end - item.start > 180.01 || (session.options.duration && item.end > session.options.duration))) {
      throw new Error('Phản hồi cần đủ ' + session.options.count + ' đoạn, mỗi đoạn có tên và mốc cắt hợp lệ.')
    }
    const normalized = segments.map(({title,start,end}) => ({title:title.trim(),start:Math.round(start*100)/100,end:Math.round(end*100)/100}))
    updateShortSession(id,{ ...session,stage:'review',segments:normalized })
    reviewShorts(id,session.options,normalized)
  })
}
function reviewShorts(id, options, segments) {
  const rows = segments.map((segment,index) => '<fieldset class="short-segment"><legend>Clip ' + (index+1) + '</legend><label>Tên clip<input name="title" required maxlength="140" value="' + escape(segment.title) + '"></label><div class="split"><label>Bắt đầu (giây)<input name="start" type="number" min="0" step="0.01" required value="' + segment.start + '"></label><label>Kết thúc (giây)<input name="end" type="number" min="1" step="0.01" required value="' + segment.end + '"></label></div><button type="button" class="short-play">Xem đoạn</button></fieldset>').join('')
  modal('Duyệt ' + segments.length + ' đoạn cắt', '<video controls playsinline preload="metadata" src="/media/' + id + '"></video><form><label>Tỷ lệ video<select name="aspect">' + aspectOptions(options.aspect) + '</select></label>' + rows + '<div class="actions"><button type="button" id="shortBack">Quay lại</button><button class="primary">Xuất ' + segments.length + ' clip</button></div></form>')
  const player = dialog.querySelector('video')
  const form = dialog.querySelector('form')
  let stopAt
  player.addEventListener('timeupdate', () => {
    if (stopAt !== undefined && player.currentTime >= stopAt) { player.pause(); stopAt = undefined }
  })
  $('#shortBack').onclick = () => {
    const session = shortSessions.get(id)
    if (options.editor === 'even' || !session) shortSetup(id, options)
    else importShorts(id,session)
  }
  for (const row of form.querySelectorAll('fieldset')) {
    row.querySelector('.short-play').onclick = () => {
      const start = row.querySelector('[name=start]').valueAsNumber
      const end = row.querySelector('[name=end]').valueAsNumber
      if (!(start >= 0 && end > start && end <= player.duration)) { $('#feedback').textContent = 'Chọn khoảng cắt hợp lệ trong video.'; return }
      $('#feedback').textContent = ''
      stopAt = end
      player.currentTime = start
      player.play().catch(() => { if (player.isConnected) $('#feedback').textContent = 'Trình duyệt chưa phát được đoạn này.' })
    }
  }
  formAction(async fields => {
    const clips = fields.getAll('title').map((title,index) => ({ title, start:Number(fields.getAll('start')[index]), end:Number(fields.getAll('end')[index]) }))
    $('#feedback').textContent = 'Đang xuất clip. Bạn có thể xem kết quả trong thư viện khi hoàn tất.'
    if (renderingShorts.has(id)) throw new Error('Video này đang được xuất clip.')
    const session = options.editor === 'even' ? null : shortSessions.get(id)
    renderingShorts.add(id)
    if (session) updateShortSession(id,{ ...session,segments:clips })
    let result
    try {
      result = await post('/api/videos/' + id + '/shorts/export', { segments:clips, aspect:fields.get('aspect') })
    } finally { renderingShorts.delete(id); if (current === 'library') drawCards() }
    if (session) updateShortSession(id,{ stage:'done',options:{editor:options.editor} })
    if (form.isConnected && dialog.open) dialog.close()
    await refresh()
    if (current === 'library') { filter = 'all'; query = ''; render() }
    notice('Đã tạo ' + result.clips.length + ' clip trong thư viện.')
  })
}
function pickScheduledVideo(initialQuery = '') {
  const videos = [...store.videos].sort((a,b) => b.created-a.created)
  const searchable = value => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
  modal('Chọn video để đăng','<div class="schedule-picker"><div class="picker-search"><label class="search" for="schedule-video-search">' + icon('search') + '<input type="search" id="schedule-video-search" aria-label="Tìm video theo tên" placeholder="Tìm theo tên video…" value="' + escape(initialQuery) + '"></label><small id="schedule-video-count" aria-live="polite"></small></div><div id="schedule-video-grid" class="schedule-video-grid"></div></div>')
  const query = $('#schedule-video-search')
  const grid = $('#schedule-video-grid')
  const count = $('#schedule-video-count')
  const observer = new IntersectionObserver(entries => {
    for (const {isIntersecting,target} of entries) {
      if (!isIntersecting) continue
      target.src = target.dataset.preview
      observer.unobserve(target)
    }
  },{root:dialog,rootMargin:'100px'})
  function closePicker() {
    observer.disconnect()
    dialog.removeEventListener('close',closePicker)
  }
  dialog.addEventListener('close',closePicker,{once:true})
  function draw() {
    observer.disconnect()
    const term = searchable(query.value.trim())
    const matches = videos.filter(video => searchable(video.title).includes(term))
    count.textContent = matches.length + ' video'
    grid.innerHTML = matches.map(video => '<button type="button" class="schedule-video-card" data-video-id="' + escape(video.id) + '"><span class="schedule-video-frame">' + icon('play') + '<video muted playsinline preload="metadata" aria-hidden="true" data-preview="/media/' + escape(video.id) + '#t=0.1"></video></span><span class="schedule-video-details"><strong>' + escape(video.title) + '</strong><small>' + (video.subtitleQuality ? 'Clip đã dựng · ' : '') + date(video.created) + videoSize(video.size) + '</small></span></button>').join('') || '<div class="empty"><p>' + (videos.length ? 'Không tìm thấy video theo tên này.' : 'Thư viện chưa có video.') + '</p></div>'
    grid.querySelectorAll('video').forEach(player => {
      player.addEventListener('loadeddata',() => player.classList.add('ready'),{once:true})
      observer.observe(player)
    })
  }
  query.addEventListener('input',draw)
  grid.addEventListener('click',event => {
    const button = event.target.closest('[data-video-id]')
    if (!button) return
    closePicker()
    publish(button.dataset.videoId,query.value)
  })
  draw()
  query.focus()
}
function showSubtitleQuality(id) {
  const video = store.videos.find(item=>item.id===id)
  const quality = video?.subtitleQuality
  if (!quality) return
  const issues = quality.issues.map(issue=>'<div class="schedule-row"><div><h3>' + escape(issue.message) + '</h3>' +
    (issue.caption ? '<p>Phụ đề · ' + escape(issue.caption) + '</p>' : '') + (issue.heard ? '<p>Nghe lại · ' + escape(issue.heard) + '</p>' : '') +
    '</div><button data-quality-time="' + issue.time + '">' + issue.time.toFixed(1) + ' giây</button></div>').join('')
  modal('Kiểm tra lời thoại và phụ đề','<video controls playsinline preload="metadata" src="/media/' + video.id + '"></video><p>' +
    escape(quality.reason || (quality.status === 'checked' ? 'Đối chiếu tự động chưa thấy khác biệt đáng kể.' : 'Có đoạn lệch mốc hoặc nghi sai từ, dấu hay chính tả.')) + '</p>' +
    (quality.keywords.length ? '<p>Từ khóa được chọn · ' + escape(quality.keywords.join(', ')) + '</p>' : '') +
    (video.remotionReview?.length ? '<div class="list"><h3>Điểm cần kiểm tra theo skill</h3>' + video.remotionReview.map(note=>'<p>' + escape(note) + '</p>').join('') + '</div>' : '') +
    (issues ? '<div class="list">' + issues + '</div>' : '') + '<div class="actions"><button class="primary" data-publish="' + video.id + '">Chọn kênh đăng</button></div>')
  const player = dialog.querySelector('video')
  dialog.querySelectorAll('[data-quality-time]').forEach(button=>button.onclick = () => {
    player.currentTime = Number(button.dataset.qualityTime)
    player.play().catch(()=>{})
  })
}
function showPostSuggestions(id, options = {}) {
  const video = store.videos.find(item=>item.id===id)
  if (!video) return
  const suggestion = video.suggestedPost
  const editor = options.editor || (suggestion?.source === 'claude-code' ? 'claude-code' : 'codex')
  const source = suggestion ? {codex:'Codex','claude-code':'Claude Code',local:'Tạo cục bộ từ phụ đề'}[suggestion.source] : ''
  const result = suggestion ? '<div class="list"><p>Đề xuất từ ' + escape(source) + '</p><label>Tiêu đề<input readonly value="' + escape(suggestion.title) + '"></label><label>Mô tả<textarea readonly rows="3">' + escape(suggestion.description) + '</textarea></label><label>Hashtag<input readonly value="' + escape(suggestion.hashtags.join(' ')) + '"></label><div class="actions"><button type="button" id="copyPostSuggestion">Sao chép</button><button type="button" data-publish="' + id + '">Dùng để đăng</button></div></div>' : ''
  modal('Gợi ý nội dung đăng','<p>' + escape(video.title) + '</p><form><label>Trợ lý<select name="editor"><option value="codex"' + (editor === 'codex' ? ' selected' : '') + '>Codex</option><option value="claude-code"' + (editor === 'claude-code' ? ' selected' : '') + '>Claude Code</option></select></label><label>Chủ đề bổ sung (tùy chọn)<input name="topic" maxlength="400" placeholder="Ví dụ: so sánh máy xay cầm tay" value="' + escape(options.topic || '') + '"></label><p id="suggestionDisclosure"></p><div class="actions"><button class="primary">Tạo gợi ý</button></div>' + result + '</form>')
  const form = dialog.querySelector('form')
  const disclosure = $('#suggestionDisclosure')
  function showDisclosure() {
    const recipient = form.elements.editor.value === 'claude-code' ? 'Anthropic qua Claude Code' : 'OpenAI qua Codex'
    disclosure.textContent = 'Khi bấm tạo, Clipflow gửi trích đoạn lời thoại từ tối đa 3 phút đầu và chủ đề bạn nhập đến ' + recipient + '. Tệp video được giữ trên máy.'
  }
  form.elements.editor.addEventListener('change',showDisclosure)
  showDisclosure()
  if (suggestion) $('#copyPostSuggestion').onclick = async () => {
    const text = [suggestion.title,suggestion.description,suggestion.hashtags.join(' ')].filter(Boolean).join('\n\n')
    try { await navigator.clipboard.writeText(text); notice('Đã sao chép nội dung đăng.') }
    catch { notice('Không sao chép được. Bạn có thể chọn và sao chép từng trường.') }
  }
  formAction(async fields => {
    const options = {editor:fields.get('editor'),topic:fields.get('topic')}
    $('#feedback').textContent = 'Đang nghe clip và tạo nội dung theo chủ đề…'
    const result = await post('/api/videos/' + id + '/post-suggestions',{ ...options,shareTranscript:true })
    video.suggestedPost = result.suggestedPost
    if (current === 'library') drawCards()
    if (dialog.open && form.isConnected) showPostSuggestions(id,options)
    notice('Đã lưu gợi ý tiêu đề, mô tả và hashtag.')
  })
}
function publish(id, pickerQuery) {
  const video = store.videos.find(item => item.id === id)
  if (!video) return
  const bufferChannels = store.buffer?.channels || []
  const bufferReady = store.buffer?.mediaReady && video.type === 'video/mp4'
  const available = bufferReady && bufferChannels.some(channel => !channel.unavailable)
  const canSubmit = store.channels.length > 0 || available
  const bufferOptions = Object.entries(platform).map(([key,label]) => {
    const targets = bufferChannels.filter(channel => channel.platform === key)
    return targets.length ? '<fieldset class="buffer-targets"><legend>' + label + '</legend>' + targets.map(channel => '<label><input type="checkbox" name="bufferChannels" value="' + escape(channel.id) + '"' + (!bufferReady || channel.unavailable ? ' disabled' : '') + '><span>' + escape(channel.name) + ' <small>· ' + escape(channel.workspace) + (channel.unavailable ? ' · ' + escape(channel.unavailable) : '') + '</small></span></label>').join('') + '</fieldset>' : ''
  }).join('')
  const bufferFields = bufferOptions ? '<h3>Kênh qua Buffer</h3>' + bufferOptions + '<label>Cách đăng qua Buffer<select name="bufferScheduling"><option value="automatic">Đăng tự động</option><option value="notification">Nhắc đăng thủ công</option></select></label><p>Video bạn chọn đăng qua Buffer sẽ được tải lên R2 bằng URL công khai.</p>' : ''
  const suggestion = video.suggestedPost
  const title = suggestion?.title || [...video.title].slice(0,100).join('')
  const blocker = canSubmit ? '' : '<p>Clip đã chọn. Để đăng qua Buffer, cần kênh đã đồng bộ, cấu hình R2 và video MP4.</p><div class="actions"><button type="button" data-navigate="channels">Xem kết nối</button></div>'
  const back = pickerQuery === undefined ? '' : '<div class="actions"><button type="button" id="back-to-video-picker">Đổi video</button></div>'
  modal('Đăng hoặc hẹn giờ', back + '<p>' + escape(video.title) + '</p>' + blocker + '<form><div class="options">' + Object.entries(platform).map(([key,label]) => '<label><input type="checkbox" name="channels" value="' + key + '"' + (store.channels.includes(key) ? '' : ' disabled') + '>' + label + '</label>').join('') + '</div>' + bufferFields + '<label>Tiêu đề<input name="title" maxlength="100" required value="' + escape(title) + '"></label><label>Mô tả<textarea name="caption" maxlength="2200" rows="3">' + escape(suggestion?.description || '') + '</textarea></label><label>Hashtag<input name="hashtags" maxlength="370" placeholder="#ChuDe #Shorts" value="' + escape(suggestion?.hashtags.join(' ') || '') + '"></label><label>Thời gian đăng (GMT+7)<input type="datetime-local" name="when"></label><div class="actions"><button type="submit" value="schedule"' + (canSubmit ? '' : ' disabled') + '>Lên lịch</button><button class="primary" type="submit" value="now"' + (canSubmit ? '' : ' disabled') + '>Đăng ngay</button></div></form>')
  if (pickerQuery !== undefined) $('#back-to-video-picker').onclick = () => pickScheduledVideo(pickerQuery)
  formAction(async (fields, action) => {
    const when = fields.get('when')
    if (action === 'schedule' && !when) throw new Error('Chọn ngày và giờ đăng.')
    await post('/api/jobs', { videoId:id, channels:fields.getAll('channels'), bufferChannels:fields.getAll('bufferChannels'), bufferScheduling:fields.get('bufferScheduling') || undefined, title:fields.get('title'), caption:fields.get('caption'), hashtags:fields.get('hashtags'), when:action === 'schedule' ? when + ':00+07:00' : null })
    dialog.close()
    await refresh()
    location.hash = 'schedule'
    render()
    notice(action === 'schedule' ? 'Đã lên lịch đăng.' : 'Đã đưa video vào hàng đợi đăng.')
  })
}
function renderArtwork() {
  main.innerHTML = intro() + '<div class="editor"><div><form id="coverForm"><label>Nguồn video<select name="source"><option value="">Nền màu</option>' + store.videos.map(video => '<option value="' + video.id + '">' + escape(video.title) + '</option>').join('') + '</select></label><video id="coverVideo" controls hidden></video><label>Tiêu đề trên ảnh<textarea name="heading" maxlength="100" rows="2">Tiêu đề video</textarea></label><label>Màu nền<input type="color" name="color" value="#283522"></label><div class="actions"><button type="button" id="capture" disabled>Lấy khung hình hiện tại</button><button class="primary">Tải PNG</button></div></form></div><canvas id="canvas" width="1080" height="1920" aria-label="Xem trước ảnh bìa"></canvas></div>'
  const form = $('#coverForm')
  const player = $('#coverVideo')
  const canvas = $('#canvas')
  const context = canvas.getContext('2d')
  let frame
  function draw() {
    context.fillStyle = form.elements.color.value
    context.fillRect(0,0,1080,1920)
    if (frame) {
      const scale = Math.max(1080/frame.width,1920/frame.height)
      context.drawImage(frame,(1080-frame.width*scale)/2,(1920-frame.height*scale)/2,frame.width*scale,frame.height*scale)
    }
    const overlay = context.createLinearGradient(0,950,0,1920)
    overlay.addColorStop(0,'transparent')
    overlay.addColorStop(1,'#000b')
    context.fillStyle = overlay
    context.fillRect(0,950,1080,970)
    context.fillStyle = '#fff'
    context.font = 'bold 86px "Be Vietnam Pro", sans-serif'
    const lines = []
    for (const paragraph of form.elements.heading.value.split('\n')) {
      let line = ''
      for (const word of paragraph.split(/\s+/)) {
        const next = (line + ' ' + word).trim()
        if (line && context.measureText(next).width > 900) { lines.push(line); line = word }
        else line = next
      }
      lines.push(line)
    }
    lines.forEach((line,index) => context.fillText(line,90,1700-(lines.length-1-index)*108,900))
  }
  form.elements.source.addEventListener('change', event => {
    frame = null
    $('#capture').disabled = true
    player.hidden = !event.target.value
    if (event.target.value) player.src = '/media/' + event.target.value
    else { player.removeAttribute('src'); player.load() }
    draw()
  })
  player.addEventListener('loadeddata', () => { $('#capture').disabled = false })
  $('#capture').addEventListener('click', () => {
    if (!player.videoWidth || player.seeking) return
    frame = document.createElement('canvas')
    frame.width = player.videoWidth
    frame.height = player.videoHeight
    frame.getContext('2d').drawImage(player,0,0)
    draw()
  })
  form.addEventListener('input', draw)
  form.addEventListener('submit', event => {
    event.preventDefault()
    const download = document.createElement('a')
    download.href = canvas.toDataURL('image/png')
    download.download = 'clipflow-cover.png'
    download.click()
  })
  draw()
}
document.querySelectorAll('i[data-icon]').forEach(element => element.outerHTML = icon(element.dataset.icon))
$('#uploadTop').onclick = () => $('#file').click()
$('#file').onchange = async event => {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 500 * 1024 * 1024) return notice('Dung lượng tối đa là 500 MB.')
  const type = file.type || { mp4:'video/mp4', mov:'video/quicktime', webm:'video/webm', m4v:'video/x-m4v' }[file.name.split('.').at(-1).toLowerCase()]
  if (!type) return notice('Hỗ trợ MP4, MOV, M4V và WebM.')
  $('#uploadTop').disabled = true
  try {
    notice('Đang tải video lên…')
    const title = file.name.replace(/\.[^.]+$/, '').trim().slice(0,140) || 'Video mới'
    await api('/api/videos?title=' + encodeURIComponent(title), { method:'POST', headers:{ 'Content-Type':type }, body:file })
    if (dialog.open) dialog.close()
    await refresh()
    filter = 'all'
    query = ''
    location.hash = 'library'
    render()
    notice('Đã thêm video vào thư viện.')
  } catch (error) { notice(error.message) }
  finally { $('#uploadTop').disabled = false }
}
document.addEventListener('click', async event => {
  const button = event.target.closest('button')
  if (!button) return
  const data = button.dataset
  if (data.filter) { filter = data.filter; render() }
  if (data.edit) editVideo(data.edit)
  if ('remotionList' in data) remotionProjectList()
  if (data.remotionCreate) remotionSetup(data.remotionCreate)
  if (data.remotionManual) interactiveRemotionSetup(data.remotionManual)
  if (data.remotionProject) {
    try { remotionProject(await post('/api/remotion-projects/' + data.remotionProject + '/info',{})) }
    catch(error) { notice(error.message) }
  }
  if (data.codexShorts) { codexShortSetup(data.shorts,data.codexShorts); return }
  if (data.shorts) {
    const session = shortSessions.get(data.shorts)
    if (renderingShorts.has(data.shorts)) { notice('Clipflow đang xuất clip cho video này.'); return }
    if (data.editor && session?.options.editor === data.editor && session.stage !== 'done') resumeShorts(data.shorts)
    else shortSetup(data.shorts, { editor:data.editor })
  }
  if (data.resumeShort) resumeShorts(data.resumeShort)
  if (data.delete) {
    const video = store.videos.find(item => item.id === data.delete)
    if (!video || !window.confirm('Xóa vĩnh viễn video “' + video.title + '” khỏi thư viện?')) return
    button.closest('.card').querySelector('video').pause()
    button.disabled = true
    try {
      await api('/api/videos/' + video.id, { method:'DELETE' })
      store.videos = store.videos.filter(item => item.id !== video.id)
      updateShortSession(video.id,null)
      if (current === 'library') drawCards()
      notice('Đã xóa video.')
    } catch (error) {
      button.disabled = false
      notice(error.message)
    }
  }
  if ('pickVideo' in data) pickScheduledVideo()
  if (data.quality) showSubtitleQuality(data.quality)
  if (data.postSuggestions) showPostSuggestions(data.postSuggestions)
  if (data.publish) publish(data.publish)
  if ('close' in data) dialog.close()
  if ('upload' in data) $('#file').click()
  if (data.navigate) {
    if (dialog.open) dialog.close()
    location.hash = data.navigate
  }
  if (data.channel) {
    const key = data.channel
    const setup = store.social?.[key]
    const prefix = 'CLIPFLOW_' + key.toUpperCase()
    if (!setup?.configured) {
      modal('Kết nối ' + platform[key], '<p>Cần đăng ký ứng dụng với ' + platform[key] + ' trước khi mở trang cấp quyền.</p><p>Đặt <code>' + prefix + '_CLIENT_ID</code> và <code>' + prefix + '_CLIENT_SECRET</code> trên máy chạy Studio rồi khởi động lại.</p><p>' +
        (key === 'yt' ? 'Địa chỉ chuyển hướng cần đăng ký' : 'Cần một địa chỉ HTTPS cho Studio. Đặt địa chỉ chuyển hướng qua biến <code>' + prefix + '_REDIRECT_URI</code> với đường dẫn') +
        ' <code>' + escape(key === 'yt' ? setup?.redirect : '/oauth/' + key + '/callback') + '</code>.</p><div class="actions"><a class="setup-link" href="' + developerConsole[key] + '" target="_blank" rel="noopener noreferrer">Mở trang đăng ký ứng dụng ' + icon('arrow') + '</a></div>')
    } else {
      const origin = new URL(setup.redirect).origin
      if (origin !== location.origin) {
        modal('Kết nối ' + platform[key], '<p>Mở Studio tại địa chỉ đã đăng ký để tiếp tục.</p><p><a class="setup-link" href="' + escape(origin) + '/#channels">' + escape(origin) + '</a></p>')
        return
      }
      button.disabled = true
      try {
        const result = await post('/oauth/' + key + '/start', {})
        location.assign(result.authorize)
      } catch (error) { notice(error.message); button.disabled = false }
    }
  }
  if (data.disconnect) {
    if (!window.confirm('Ngắt liên kết tài khoản ' + platform[data.disconnect] + ' khỏi Studio?')) return
    button.disabled = true
    try {
      await post('/oauth/' + data.disconnect + '/disconnect', {})
      await refresh()
      render()
      notice('Đã ngắt kết nối.')
    } catch (error) { notice(error.message); button.disabled = false }
  }
  if ('bufferSync' in data) {
    button.disabled = true
    try {
      const result = await post('/api/buffer/sync',{})
      await refresh()
      render()
      notice('Đã đồng bộ ' + result.channels.length + ' kênh Buffer.')
    } catch (error) { button.disabled = false; notice(error.message) }
  }
  if (data.job) {
    if (data.action === 'retry' && !window.confirm('Hãy kiểm tra kênh trước để tránh đăng trùng. Bạn muốn thử lại?')) return
    button.disabled = true
    try {
      await post('/api/jobs/' + data.job + '/' + data.action, {})
      await refresh()
      render()
    } catch (error) { button.disabled = false; notice(error.message) }
  }
})
window.addEventListener('hashchange', render)
try { await refresh() } catch (error) { notice(error.message) }
render()
const connection = new URLSearchParams(location.search).get('connection')
const connectionMessages = {
  connected:'Đã liên kết tài khoản.',
  declined:'Bạn đã hủy hoặc chưa cấp quyền.',
  expired:'Phiên kết nối đã hết hạn. Hãy bấm Kết nối lại.',
  profile:'Không tìm thấy hồ sơ hoặc kênh trên tài khoản đã chọn.',
  failed:'Không thể xác nhận tài khoản. Hãy kiểm tra cấu hình ứng dụng rồi thử lại.'
}
if (Object.hasOwn(connectionMessages, connection)) {
  history.replaceState(null, '', location.pathname + location.hash)
  notice(connectionMessages[connection])
}
setInterval(async () => {
  if (dialog.open || current === 'artwork') return
  const previous = JSON.stringify(store)
  try {
    await refresh()
    if (previous === JSON.stringify(store)) return
    if (current === 'library') drawCards()
    else if (!main.contains(document.activeElement) || !ready || current === 'schedule') render()
  } catch {}
}, 5000)
