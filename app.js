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
const statuses = { all:'Tất cả', draft:'Bản nháp', scheduled:'Đã lên lịch', published:'Đã đăng', failed:'Cần xử lý', sending:'Đang gửi', canceled:'Đã hủy' }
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
  return ['failed','sending','scheduled','published'].find(status => jobs.some(job => job.status === status)) || 'draft'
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
  const codexProgress = codexRun && { analyzing:'Đang phân tích video', planning:'Đang chọn highlight', exporting:'Remotion đang dựng MP4', done:'Đã xuất ' + codexRun.count + ' clip', failed:'Tạo Shorts gặp lỗi' }[codexRun.stage] + ' · ' + editorLabel
  const codexStatus = codexProgress ? '<div class="card-ai-status"><span class="badge ' + (codexRun.stage === 'failed' ? 'failed' : codexRun.stage === 'done' ? 'published' : 'scheduled') + '">' + codexProgress + (Object.hasOwn(presets,codexRun.preset) ? ' · ' + presets[codexRun.preset].label : '') + '</span></div>' + (codexRun.message ? '<p class="meta">' + escape(codexRun.message) + '</p>' : '') : ''
  const localProgress = localShortRuns.get(video.id)
  const localStatus = localProgress ? '<div class="card-ai-status"><span class="badge">' + escape(localProgress) + '</span></div>' : ''
  const aiActions = demo ? '' : '<div class="card-ai" aria-label="Trợ lý tạo Shorts"><span>' + icon('bolt') + ' Tạo Shorts với AI</span>' +
    '<button data-shorts="' + video.id + '" data-codex-shorts="codex">Tạo qua Codex</button><button data-shorts="' + video.id + '" data-codex-shorts="claude-code">Tạo qua Claude Code</button></div><div class="card-ai"><button data-shorts="' + video.id + '">Tạo tự động theo thời lượng</button></div>' + codexStatus + localStatus + aiStatus
  return '<article class="card" data-video="' + video.id + '">' + preview + '<div class="card-body"><h3>' + escape(video.title) + '</h3><div class="card-meta"><p class="meta">' + (demo ? 'Video mẫu · 9:16' : date(video.created)) + '</p>' + (demo ? '' : status) + '</div><div class="card-foot"><div class="brands">' + (channels.map(platformIcon).join('') || 'Chưa chọn kênh') + '</div><div class="card-actions"><button class="icon-button" data-edit="' + video.id + '">Chỉnh sửa</button>' + (demo ? '' : '<button class="icon-button delete-video" data-delete="' + video.id + '">Xóa</button>') + '</div></div>' + aiActions + '</div></article>'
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
    main.innerHTML = intro() + '<div class="banner"><div class="banner-content">' + icon('bolt') + '<div><h3>Đăng đa nền tảng từ một nơi</h3><p>Chọn video, các kênh muốn đăng và thời điểm xuất bản.</p></div></div><button data-navigate="channels">Quản lý kênh ' + icon('arrow') + '</button></div><div class="section-head"><h2>Video của bạn</h2><span id="count"></span></div><div class="tools"><div class="filters">' + ['all','draft','scheduled','published','failed'].map(key => '<button class="' + (filter === key ? 'active' : '') + '" data-filter="' + key + '">' + statuses[key] + '</button>').join('') + '</div><label class="search">' + icon('search') + '<input id="search" aria-label="Tìm video" placeholder="Tìm video..." value="' + escape(query) + '"></label></div><div class="grid" id="cards"></div>'
    drawCards()
    $('#search').addEventListener('input', event => { query = event.target.value; drawCards() })
  }
  if (current === 'schedule') {
    main.innerHTML = intro() + '<div class="list">' + ([...store.jobs].sort((a,b) => b.when - a.when).map(job => '<div class="schedule-row"><div><h3>' + escape(job.title) + '</h3><p>' + platform[job.channel] + ' · ' + date(job.when) + '</p>' + (job.postId ? '<p>Mã bài đăng ' + escape(job.postId) + (job.visibility === 'private' ? ' · YouTube đang để riêng tư' : '') + '</p>' : '') + (job.error ? '<p>' + escape(job.error) + '</p>' : '') + '</div><div class="actions">' + badge(job.status) + (job.status === 'scheduled' ? '<button data-job="' + job.id + '" data-action="cancel">Hủy lịch</button>' : '') + (job.status === 'failed' && store.videos.some(video => video.id === job.videoId) ? '<button data-job="' + job.id + '" data-action="retry">Thử lại</button>' : '') + '</div></div>').join('') || '<p>Chưa có lịch đăng. Mở video trong thư viện để tạo lịch.</p>') + '</div>'
  }
  if (current === 'channels') {
    main.innerHTML = intro() + '<div class="list">' + Object.entries(platform).map(([key,label]) => {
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
function editVideo(id) {
  const video = [...store.videos, ...sample].find(item => item.id === id)
  if (!video) return
  if (video.photo) return modal(video.title, '<p>Ảnh minh họa cho thư viện. Tải video của bạn lên để phát, chỉnh sửa hoặc lên lịch.</p><div class="actions"><button class="primary" data-upload>Tải video lên</button></div>')
  modal('Chỉnh sửa video', '<video controls preload="metadata" src="/media/' + id + '"></video><form><label>Tên video<input name="title" required maxlength="140" value="' + escape(video.title) + '"></label><div class="split"><label>Bắt đầu (giây)<input type="number" name="start" min="0" step="0.01" value="0"></label><label>Kết thúc (giây)<input type="number" name="end" min="0.01" step="0.01"></label></div><div class="actions"><button type="submit" value="edit">Lưu tên</button><button type="submit" value="trim" id="trim" disabled>Cắt thành clip mới</button><button type="button" data-shorts="' + id + '">Tạo Shorts</button><button class="primary" type="button" data-publish="' + id + '">Đăng hoặc hẹn giờ</button></div></form>')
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
function codexShortSetup(id, editor) {
  const claude = editor === 'claude-code'
  const label = claude ? 'Claude Code' : 'Codex'
  const video = store.videos.find(item => item.id === id)
  if (!video) return
  const run = store.codexRuns?.[id]
  if (run && ['analyzing','planning','exporting'].includes(run.stage)) { notice('Video này đang được xử lý.'); return }
  const options = Object.entries(presets).map(([key,preset]) => '<label class="preset-option"><input type="radio" name="preset" value="' + key + '"' + (key === (presets[run?.preset] ? run.preset : defaultPreset) ? ' checked' : '') + '><span><b>' + preset.label + '</b><small>' + preset.summary + '</small></span></label>').join('')
  const shareOptions = claude ? '<label>Phạm vi dữ liệu gửi Anthropic<select name="shareMode"><option value="timing">Chỉ mốc thời gian và tín hiệu highlight</option><option value="content">Thêm phụ đề và SKILL.md</option></select></label>' : ''
  modal('Dựng Shorts qua ' + label, '<p>' + escape(video.title) + '</p><form class="style-editor"><div class="style-editor-controls"><fieldset class="preset-list"><legend>Phong cách biên tập</legend>' + options + '</fieldset><div class="split"><label>Số clip<input name="count" type="number" min="1" max="12" value="3" required></label><label>Số giây mục tiêu<input name="seconds" type="number" min="1" max="180" value="30" required></label></div><label>Tỷ lệ video<select name="aspect">' + aspectOptions() + '</select></label>' + shareOptions + '<details class="style-files"><summary>Nhập skill và kiểu chữ riêng</summary><label>Hướng dẫn biên tập (.md)<input type="file" name="skill" accept=".md,text/markdown"></label><label>Kiểu chữ, màu và phụ đề (.json)<input type="file" name="styleFile" accept=".json,application/json"></label><p id="styleFileFeedback" role="status"></p></details></div><div class="style-preview-section"><h3>Xem thử phong cách</h3><div class="style-preview"><video muted playsinline preload="metadata" src="/media/' + id + '#t=0.001"></video><div class="style-preview-hook"></div><div class="style-preview-caption"><span></span></div></div><small>Chữ minh họa cho clip xuất.</small></div><p class="style-editor-consent"></p><div class="actions style-editor-actions"><button class="primary">Đồng ý và tạo Shorts</button></div></form>')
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
        : 'Claude Code gửi mốc highlight, trích đoạn phụ đề và nội dung SKILL.md bạn chọn tới Anthropic. Remotion xuất MP4 trên máy.'
      : 'Clipflow gửi mốc highlight, trích đoạn phụ đề và nội dung SKILL.md bạn chọn tới OpenAI qua Codex. Remotion xuất MP4 trên máy.'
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
    const [plain,emphasis] = captionParts(presets[key].sampleCaption,style)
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
    const result = await post('/api/videos/' + id + '/shorts/' + editor,{ count:Number(fields.get('count')), seconds:Number(fields.get('seconds')), aspect:fields.get('aspect'), shareSubtitles:!claude,shareMode:fields.get('shareMode'),preset,skill,styleOverrides })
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
function publish(id) {
  const video = store.videos.find(item => item.id === id)
  if (!video) return
  if (!store.channels.length) return modal('Đăng đa nền tảng', '<p>Hãy kết nối YouTube và cấp quyền tải video lên, hoặc cấu hình dịch vụ đăng cho kênh trong mục Kênh kết nối.</p><div class="actions"><button data-navigate="channels">Xem kênh kết nối</button></div>')
  modal('Đăng hoặc hẹn giờ', '<p>' + escape(video.title) + '</p><form><div class="options">' + Object.entries(platform).map(([key,label]) => '<label><input type="checkbox" name="channels" value="' + key + '"' + (store.channels.includes(key) ? '' : ' disabled') + '>' + label + '</label>').join('') + '</div><label>Mô tả<textarea name="caption" maxlength="2200" rows="3"></textarea></label><label>Thời gian đăng (GMT+7)<input type="datetime-local" name="when"></label><div class="actions"><button type="submit" value="schedule">Lên lịch</button><button class="primary" type="submit" value="now">Đăng ngay</button></div></form>')
  formAction(async (fields, action) => {
    const when = fields.get('when')
    if (action === 'schedule' && !when) throw new Error('Chọn ngày và giờ đăng.')
    await post('/api/jobs', { videoId:id, channels:fields.getAll('channels'), caption:fields.get('caption'), when:action === 'schedule' ? when + ':00+07:00' : null })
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
