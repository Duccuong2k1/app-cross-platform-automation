import { randomBytes, createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, writeFile, rename, stat } from 'node:fs/promises'
import path from 'node:path'

const googleToken = 'https://oauth2.googleapis.com/token'
const googleScope = 'https://www.googleapis.com/auth/'
const metaVersion = process.env.CLIPFLOW_FB_GRAPH_VERSION || 'v25.0'
const providers = {
  yt: { authorize:'https://accounts.google.com/o/oauth2/v2/auth', token:googleToken, scope:googleScope + 'youtube.readonly ' + googleScope + 'youtube.upload' },
  fb: { authorize:'https://www.facebook.com/' + metaVersion + '/dialog/oauth', token:'https://graph.facebook.com/' + metaVersion + '/oauth/access_token', scope:'public_profile' },
  tt: { authorize:'https://www.tiktok.com/v2/auth/authorize/', token:'https://open.tiktokapis.com/v2/oauth/token/', scope:'user.info.basic' },
  ig: { authorize:'https://www.instagram.com/oauth/authorize', token:'https://api.instagram.com/oauth/access_token', scope:'instagram_business_basic' }
}

async function request(url, options = {}) {
  const response = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(20000), ...options })
  if (!response.ok) throw new Error('Nền tảng trả về HTTP ' + response.status + '.')
  return response
}
async function fetchProfile(key, token) {
  const options = { headers:{ Authorization:'Bearer ' + token } }
  if (key === 'yt') {
    const profile = await (await request('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', options)).json()
    const channel = profile.items?.[0]
    return { id:channel?.id, name:channel?.snippet?.title }
  }
  if (key === 'tt') {
    const profile = await (await request('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name', options)).json()
    return { id:profile.data?.user?.open_id, name:profile.data?.user?.display_name }
  }
  const url = key === 'fb'
    ? 'https://graph.facebook.com/' + metaVersion + '/me?fields=id,name'
    : 'https://graph.instagram.com/me?fields=user_id,username'
  const profile = await (await request(url, options)).json()
  return key === 'fb' ? { id:profile.id, name:profile.name } : { id:profile.user_id, name:profile.username && '@' + profile.username }
}
async function exchange(key, config, params) {
  const url = new URL(config.token)
  if (key === 'fb') url.search = params.toString()
  const options = key === 'fb' ? {} : { method:'POST', body:params }
  return (await request(url, options)).json()
}

export async function createSocial(data, port) {
  const file = path.join(data, 'social.json')
  const accounts = await readFile(file,'utf8').then(JSON.parse, error => {
    if (error.code !== 'ENOENT') throw error
    return {}
  })
  let writes = Promise.resolve()
  function save() {
    const snapshot = JSON.stringify(accounts)
    const next = writes.then(async () => {
      await writeFile(file + '.tmp', snapshot, { mode:0o600 })
      await rename(file + '.tmp', file)
    })
    writes = next.catch(() => {})
    return next
  }
  const config = Object.fromEntries(Object.entries(providers).map(([key, provider]) => {
    const prefix = 'CLIPFLOW_' + key.toUpperCase()
    const redirect = process.env[prefix + '_REDIRECT_URI'] || 'http://127.0.0.1:' + port + '/oauth/' + key + '/callback'
    const uri = new URL(redirect)
    const valid = uri.pathname === '/oauth/' + key + '/callback' && !uri.search && !uri.hash && !uri.username && !uri.password &&
      (uri.protocol === 'https:' || (key === 'yt' && uri.protocol === 'http:' && ['127.0.0.1','localhost'].includes(uri.hostname)))
    return [key, { ...provider, redirect, id:process.env[prefix + '_CLIENT_ID'], secret:process.env[prefix + '_CLIENT_SECRET'], valid }]
  }))
  const canConnect = key => Boolean(config[key]?.id && config[key]?.secret && config[key]?.valid)
  const pending = new Map()
  const ttl = 600
  const cookieName = key => 'clipflow_oauth_' + key
  const cookie = (key, value, maxAge) => cookieName(key) + '=' + value + '; Path=/oauth/' + key + '/callback; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + (config[key].redirect.startsWith('https:') ? '; Secure' : '')

  return {
    view() {
      return Object.fromEntries(Object.keys(config).map(key => {
        const account = accounts[key]
        return [key, { configured:canConnect(key), redirect:config[key].redirect, account:account && { id:account.id, name:account.name } }]
      }))
    },
    start(key, res, origin) {
      if (!canConnect(key) || new URL(config[key].redirect).origin !== origin) return null
      const item = config[key]
      const nonce = randomBytes(32).toString('base64url')
      const verifier = randomBytes(32).toString('base64url')
      for (const [id, entry] of pending) if (entry.expires < Date.now()) pending.delete(id)
      pending.set(nonce, { key, verifier, expires:Date.now() + ttl * 1000 })
      const url = new URL(item.authorize)
      url.search = new URLSearchParams({
        [key === 'tt' ? 'client_key' : 'client_id']:item.id,
        response_type:'code', redirect_uri:item.redirect, scope:item.scope, state:nonce
      })
      if (key === 'yt') {
        url.searchParams.set('access_type','offline')
        url.searchParams.set('prompt','consent select_account')
        url.searchParams.set('code_challenge',createHash('sha256').update(verifier).digest('base64url'))
        url.searchParams.set('code_challenge_method','S256')
      }
      if (key === 'ig') url.searchParams.set('force_authentication','1')
      res.setHeader('Set-Cookie',cookie(key, nonce, ttl))
      return url.href
    },
    async callback(key, req, res, params) {
      const nonce = params.get('state')
      const entry = pending.get(nonce)
      const received = req.headers.cookie?.split(';').map(pair => pair.trim()).find(pair => pair.startsWith(cookieName(key) + '='))?.slice(cookieName(key).length + 1)
      if (!entry || entry.key !== key || nonce !== received || entry.expires < Date.now()) return 'expired'
      pending.delete(nonce)
      res.setHeader('Set-Cookie',cookie(key, '', 0))
      if (params.has('error') || !params.get('code')) return 'declined'
      const item = config[key]
      const fields = new URLSearchParams({
        [key === 'tt' ? 'client_key' : 'client_id']:item.id, client_secret:item.secret,
        redirect_uri:item.redirect, code:params.get('code'), grant_type:'authorization_code'
      })
      if (key === 'yt') fields.set('code_verifier',entry.verifier)
      try {
        const token = await exchange(key, item, fields)
        if (typeof token.access_token !== 'string' || !token.access_token) return 'failed'
        const profile = await fetchProfile(key, token.access_token)
        if (!profile.id || !profile.name) return 'profile'
        const account = { id:String(profile.id), name:profile.name }
        if (key === 'yt' && token.scope?.split(' ').includes(googleScope + 'youtube.upload')) {
          const refreshToken = token.refresh_token || (accounts.yt?.id === account.id && accounts.yt.refreshToken)
          if (refreshToken) account.refreshToken = refreshToken
        }
        accounts[key] = account
        await save()
        return 'connected'
      } catch { return 'failed' }
    },
    async disconnect(key) {
      delete accounts[key]
      for (const [id, entry] of pending) if (entry.key === key) pending.delete(id)
      await save()
    },
    youtubeTarget() { return canConnect('yt') && accounts.yt?.refreshToken ? accounts.yt.id : null },
    async publishYouTube(job) {
      const account = accounts.yt
      if (!account?.refreshToken || account.id !== job.accountId || !canConnect('yt')) {
        throw new Error('Tài khoản YouTube đã thay đổi. Hãy kiểm tra rồi tạo lịch mới.')
      }
      const client = config.yt
      const token = await exchange('yt',client,new URLSearchParams({
        client_id:client.id, client_secret:client.secret, grant_type:'refresh_token', refresh_token:account.refreshToken
      }))
      if (!token.access_token) throw new Error('Cần cấp lại quyền đăng trên YouTube.')
      const file = path.join(data,job.asset)
      const { size } = await stat(file)
      const auth = { Authorization:'Bearer ' + token.access_token }
      const session = await request('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
        method:'POST',
        headers:{ ...auth, 'Content-Type':'application/json', 'X-Upload-Content-Length':String(size), 'X-Upload-Content-Type':job.type },
        body:JSON.stringify({ snippet:{ title:[...job.title].slice(0,100).join(''), description:job.caption, categoryId:'22' }, status:{ privacyStatus:'public' } })
      })
      const location = new URL(session.headers.get('location'))
      if (location.origin !== 'https://www.googleapis.com') throw new Error('Địa chỉ tải lên của YouTube không hợp lệ.')
      const response = await request(location, {
        method:'PUT', headers:{ ...auth, 'Content-Type':job.type, 'Content-Length':String(size) },
        body:createReadStream(file), duplex:'half', signal:AbortSignal.timeout(180000)
      })
      const video = await response.json()
      if (!video.id) throw new Error('YouTube chưa trả mã video. Kiểm tra kênh trước khi thử lại.')
      return { id:video.id, privacy:video.status?.privacyStatus }
    }
  }
}
