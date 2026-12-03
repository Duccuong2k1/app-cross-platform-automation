const MAX_TITLE = 100
const MAX_DESCRIPTION = 1500
const max = (text,length) => [...String(text || '').trim()].slice(0,length).join('')
const genericTags = new Set(['fyp','viral','trend','trending','xuhuong','foryou'])

export function normalizeHashtags(value) {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[\s,]+/u) : []
  const seen = new Set()
  return list.flatMap(raw => {
    if (typeof raw !== 'string') return []
    const word = raw.trim().replace(/^#+/u,'').normalize('NFC')
    if (!/^[\p{L}\p{N}_]{2,45}$/u.test(word)) return []
    const lower = word.toLocaleLowerCase('vi')
    if (seen.has(lower)) return []
    seen.add(lower)
    return ['#'+word]
  }).slice(0,8)
}

export function localMetadata(title,captions,keywords) {
  const transcript = captions.map(cue=>cue.text).join(' ').replace(/\s+/gu,' ').trim()
  const description = max(transcript.split(/(?<=[.!?。])\s+/u).slice(0,2).join(' '),240)
  const tags = keywords.map(word=>word.normalize('NFC').replace(/[^\p{L}\p{N}_]+/gu,'')).filter(word=>word.length>=4 && !/^\d+$/u.test(word))
  const firstSentence = transcript.split(/(?<=[.!?。])\s+/u)[0] || ''
  const excerpt = firstSentence.length > 76 ? firstSentence.slice(0,77).replace(/\s+\S*$/u,'') : firstSentence
  return {
    title:max(excerpt.replace(/[.!?。]+$/u,'') || title,MAX_TITLE),
    description,
    hashtags:normalizeHashtags(tags).slice(0,4),
    source:'local'
  }
}

export function applyMetadata(fallback,candidate,editor) {
  if (!candidate || typeof candidate.title!=='string' || !candidate.title.trim() ||
      typeof candidate.description!=='string' || !candidate.description.trim()) return fallback
  const hashtags=normalizeHashtags(candidate.hashtags).filter(tag=>!genericTags.has(tag.slice(1).toLocaleLowerCase('vi')))
  return {title:max(candidate.title,MAX_TITLE),description:max(candidate.description,MAX_DESCRIPTION),hashtags:hashtags.length?hashtags:fallback.hashtags,source:editor}
}
