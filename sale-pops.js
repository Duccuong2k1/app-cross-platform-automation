const patterns = [
  ['gift',/(?:tặng(?: kèm)?|quà tặng|freeship|miễn phí vận chuyển|voucher|sắp hết(?: hàng)?|số lượng có hạn)/giu],
  ['gold',/(?:(?:giảm\s+)?\d+(?:[.,]\d+)?\s*%|(?:giá\s+)?chỉ\s+\d+(?:[.,]\d+)*\s*(?:k\b|nghìn|ngàn|triệu|đồng)|\d+(?:[.,]\d+)*\s*(?:k\b|nghìn|ngàn|triệu|đồng)|ngày\s+\d{1,2}(?:[./-]\d{1,2})?|mega\s*live|livestream)/giu],
  ['cta',/(?:bấm(?: vào)?\s+giỏ hàng|vào giỏ hàng|đăng ký|đặt mua|nhận(?: ngay)?\s+ưu đãi|chốt đơn)/giu],
  ['product',/(?:combo\s+\d+\s+\p{L}+|\d+\s+(?:màu|size|gói|bịch|mẫu|chiếc))/giu],
  ['mint',/(?:săn deal|xả kho|giá hời|hàng mới(?: về)?)/giu],
  ['feature',/(?:vải\s+\p{L}+|cotton(?:\s+\d+%)?|kaki|cạp chun|ống suông|dáng rộng|co giãn|không nhăn|không mủn|chống nước|\d+(?:[.,]\d+)?\s+(?:lớp|kg|gam|cm|mm|mét|ml|lít))(?!\p{L})/giu]
]

export function buildSalePops(captions,keywords,duration) {
  const candidates=[]
  for (const cue of captions) {
    const matches=patterns.flatMap(([kind,pattern],priority)=>[...cue.text.matchAll(pattern)].map(match=>({
      kind,text:match[0],index:match.index,priority
    })))
    for(const keyword of keywords || []) {
      const index=cue.text.toLocaleLowerCase('vi').indexOf(keyword.toLocaleLowerCase('vi'))
      if(index>=0) matches.push({kind:'feature',text:keyword,index,priority:patterns.length})
    }
    matches.sort((a,b)=>a.priority-b.priority||a.index-b.index)
    const match=matches[0]
    if(!match)continue
    const spokenWords=cue.text.slice(0,match.index).trim().split(/\s+/u).filter(Boolean).length
    const at=cue.words[Math.min(spokenWords,cue.words.length-1)].at
    candidates.push({...match,at})
  }
  const seen=new Set()
  const pops=[]
  for(const candidate of candidates.sort((a,b)=>a.at-b.at)) {
    const text=candidate.text.trim().toLocaleUpperCase('vi')
    const last=pops.at(-1)
    const start=Math.max(0,candidate.at-.07)
    if(!text||seen.has(text)||start+0.35>duration||(last&&start-last.start<1.2))continue
    const end=Math.min(duration,start+1.55)
    if(last&&last.end>start)last.end=start
    pops.push({start,end,text,kind:candidate.kind,side:pops.length%3})
    seen.add(text)
  }
  return pops
}

export function buildReferenceAccents(captions, duration) {
  const accents = []
  const numbers = /(?<![\p{L}\p{N}])(?:[$€₫]\s*)?\d+(?:[.,]\d+)*(?:\s?(?:%|₫|k(?!\p{L}))|\s+(?:nghìn|ngàn|triệu|tỷ|đồng|tuổi|màu|mẫu|kg|cm|mét)(?!\p{L}))?/iu
  for (const cue of captions) {
    const match = numbers.exec(cue.text)
    const text = match?.[0] || cue.keyword
    if (!text || (!match && text.length < 5)) continue
    const index = match?.index ?? cue.text.toLocaleLowerCase('vi').indexOf(text.toLocaleLowerCase('vi'))
    if (index < 0) continue
    const before = cue.text.slice(0,index).match(/\S+/gu)?.length || 0
    const start = cue.words[Math.min(before,cue.words.length-1)].at
    const last = accents.at(-1)
    if (last && start-last.start < (match ? .75 : 3)) continue
    const end = Math.min(duration, cue.end+.12, start+(match ? 1.55 : .85))
    if (end-start < .27) continue
    if (last && last.end>start) last.end=start
    accents.push({ kind:match?'number':'emphasis',text,start,end })
  }
  return accents
}
