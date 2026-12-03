import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'

const platforms = { youtube:'yt', facebook:'fb', tiktok:'tt', instagram:'ig' }
const fields = 'id status dueAt schedulingType notificationStatus'
const config = {
  key:process.env.CLIPFLOW_BUFFER_API_KEY,
  account:process.env.CLIPFLOW_R2_ACCOUNT_ID,
  bucket:process.env.CLIPFLOW_R2_BUCKET,
  access:process.env.CLIPFLOW_R2_ACCESS_KEY_ID,
  secret:process.env.CLIPFLOW_R2_SECRET_ACCESS_KEY,
  publicUrl:process.env.CLIPFLOW_R2_PUBLIC_URL
}

export const bufferEnabled = Boolean(config.key)
export const bufferMediaReady = Boolean(/^[a-f0-9]{32}$/i.test(config.account || '') &&
  config.bucket && config.access && config.secret && isPublicBase(config.publicUrl))

function isPublicBase(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash
  } catch { return false }
}

async function graph(query,variables = {}) {
  if (!bufferEnabled) throw new Error('Chưa cấu hình Buffer API key.')
  const response = await fetch('https://api.buffer.com',{
    method:'POST', redirect:'error', signal:AbortSignal.timeout(20000),
    headers:{ Authorization:'Bearer '+config.key, 'Content-Type':'application/json' },
    body:JSON.stringify({query,variables})
  })
  if (!response.ok) throw new Error('Buffer trả về HTTP '+response.status+'.')
  const result = await response.json()
  if (result.errors?.length) throw new Error(String(result.errors[0].message || 'Buffer từ chối yêu cầu.').slice(0,400))
  return result.data
}

export async function listBufferChannels() {
  const {account} = await graph('query ClipflowOrganizations { account { organizations { id name } } }')
  const channels = new Map()
  for (const org of account.organizations) {
    const result = await graph('query ClipflowChannels($input: ChannelsInput!) { channels(input:$input) { id name displayName service descriptor isDisconnected isLocked isQueuePaused } }',{input:{organizationId:org.id}})
    for (const channel of result.channels) {
      if (!Object.hasOwn(platforms,channel.service)) continue
      channels.set(channel.id,{
        id:channel.id, name:channel.displayName || channel.name, descriptor:channel.descriptor,
        workspace:org.name, platform:platforms[channel.service],
        unavailable:channel.isDisconnected?'Mất kết nối':channel.isLocked?'Kênh bị khóa':channel.isQueuePaused?'Hàng đợi đang tạm dừng':''
      })
    }
  }
  return [...channels.values()].sort((a,b)=>a.platform.localeCompare(b.platform)||a.name.localeCompare(b.name))
}

let storage
export async function uploadBufferMedia(file,asset) {
  if (!bufferMediaReady) throw new Error('Chưa cấu hình Cloudflare R2.')
  const {S3Client,PutObjectCommand} = await import('@aws-sdk/client-s3')
  storage ??= new S3Client({
    region:'auto', endpoint:'https://'+config.account+'.r2.cloudflarestorage.com',
    forcePathStyle:true, maxAttempts:1, requestChecksumCalculation:'WHEN_REQUIRED',
    credentials:{accessKeyId:config.access,secretAccessKey:config.secret}
  })
  const key = 'publishing/'+asset
  const {size} = await stat(file)
  await storage.send(new PutObjectCommand({
    Bucket:config.bucket, Key:key, ContentType:'video/mp4', ContentLength:size, Body:createReadStream(file)
  }),{abortSignal:AbortSignal.timeout(180000)})
  const url = config.publicUrl.replace(/\/+$/,'')+'/'+key
  const response = await fetch(url,{headers:{Range:'bytes=0-0'},redirect:'error',signal:AbortSignal.timeout(15000)})
  await response.body?.cancel()
  if (!response.ok || !response.headers.get('content-type')?.startsWith('video/mp4')) {
    throw new Error('URL công khai R2 không trả về MP4. Kiểm tra Custom Domain và quyền truy cập.')
  }
  return url
}

export async function createBufferPost(job,url) {
  const metadata = job.channel === 'yt' ? { youtube:{type:'short',title:[...job.title].slice(0,100).join('')} }
    : job.channel === 'fb' ? {facebook:{type:'reel'}}
    : job.channel === 'ig' ? {instagram:{type:'reel'}} : undefined
  const input = {
    text:job.caption, channelId:job.bufferChannelId, schedulingType:job.bufferScheduling,
    mode:job.bufferImmediate?'shareNow':'customScheduled',
    dueAt:job.bufferImmediate?undefined:new Date(job.when).toISOString(),
    assets:[{video:{url}}],metadata
  }
  const data = await graph('mutation ClipflowCreate($input: CreatePostInput!) { createPost(input:$input) { ... on PostActionSuccess { post { '+fields+' } } ... on MutationError { message } } }',{input})
  if (data?.createPost?.post?.id) return data.createPost.post
  if (data?.createPost?.message) throw Object.assign(new Error(String(data.createPost.message).slice(0,400)),{rejected:true})
  throw new Error('Buffer chưa xác nhận đã tạo bài.')
}

export async function getBufferPost(id) {
  const data = await graph('query ClipflowPost($input: PostInput!) { post(input:$input) { '+fields+' } }',{input:{id}})
  if (!data?.post?.id) throw new Error('Không tìm thấy bài đăng trên Buffer.')
  return data.post
}
export async function cancelBufferPost(id) {
  const data = await graph('mutation ClipflowCancel($input: DeletePostInput!) { deletePost(input:$input) { ... on DeletePostSuccess { id } ... on MutationError { message } } }',{input:{id}})
  if (data?.deletePost?.id !== id) throw new Error(String(data?.deletePost?.message || 'Buffer chưa xác nhận hủy lịch.').slice(0,400))
}
