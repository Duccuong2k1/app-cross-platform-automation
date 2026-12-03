const stop = new Set('ai anh chị bạn tôi mình họ nó ta là đã đang sẽ rồi có vẫn chỉ còn thì và hay mà của để về đến một những các cũng vì rằng với trong không này đó lại được rất'.split(' '))
const tokens = value => String(value).normalize('NFC').toLocaleLowerCase('vi').match(/[\p{L}\p{N}]+/gu) || []
const normalized = value => tokens(value).join(' ')

export function keywordFor(text, suggestions = []) {
  const line = normalized(text)
  const words = line.split(' ')
  const max = Math.max(1,Math.floor(words.length/2))
  return suggestions.find(word => {
    const key = normalized(word)
    return key && key.split(' ').length <= max && (' '+line+' ').includes(' '+key+' ')
  }) || words.find(word=>/\d/u.test(word)) || words.filter(word=>word.length>=4 && !stop.has(word)).sort((a,b)=>b.length-a.length)[0] || ''
}

export function keywordParts(text, keyword) {
  const key = normalized(keyword)
  if (!key) return [text,'','']
  const matches = [...text.matchAll(/[\p{L}\p{N}]+/gu)]
  const count = key.split(' ').length
  const index = matches.findIndex((_,i)=>normalized(matches.slice(i,i+count).map(item=>item[0]).join(' '))===key)
  if (index === -1) return [text,'','']
  const start=matches[index].index
  const tail=matches[index+count-1]
  const end=tail.index+tail[0].length
  return [text.slice(0,start),text.slice(start,end),text.slice(end)]
}

function matchScore(left,right) {
  const counts=new Map()
  for(const word of right) counts.set(word,(counts.get(word)||0)+1)
  let matches=0
  for(const word of left) if(counts.get(word)>0) { matches++; counts.set(word,counts.get(word)-1) }
  return 2*matches/Math.max(1,left.length+right.length)
}

export function assessCaptions(expected, heard) {
  if (!expected.length || !heard.length) return { status:'review',reason:'Chưa xác minh được phụ đề với lời thoại trong MP4.',issues:[] }
  const issues=[]
  for (const cue of expected) {
    const nearby=heard.filter(item=>item.start<cue.end+.35 && item.end>cue.start-.35)
    const same=nearby.some(item=>normalized(item.text)===normalized(cue.text))
    const score=matchScore(tokens(cue.text),nearby.flatMap(item=>tokens(item.text)))
    const matching=heard.filter(item=>item.start<cue.end+2 && item.end>cue.start-2)
      .find(item=>normalized(item.text)===normalized(cue.text))
    let message
    if (matching && Math.abs(matching.start-cue.start)>.55) message='Mốc xuất hiện phụ đề có thể lệch lời thoại.'
    else if (!same && score<.99) message='Lời thoại nhận dạng lại khác phụ đề. Kiểm tra từ ngữ, dấu và chính tả.'
    if (message) issues.push({ time:cue.start,message,caption:cue.text,heard:(nearby.map(item=>item.text).join(' ') || matching?.text || '').slice(0,240) })
  }
  const missing=heard.find(item=>!expected.some(cue=>cue.start<item.end+.35 && cue.end>item.start-.35))
  if (missing) issues.push({time:missing.start,message:'Có lời thoại chưa có phụ đề.',heard:missing.text.slice(0,240)})
  return {status:issues.length?'review':'checked',issues:issues.slice(0,20)}
}
