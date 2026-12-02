export function postcardCaptionParts(text) {
  const words = text.trim().split(/\s+/u)
  const normalized = words.map(word => word.toLocaleLowerCase('vi').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,''))
  const budget = Math.floor(words.length/2)
  if (!budget) return [{text,kind:'plain'}]
  const themes = ['tổn thương','tương lai','tự do','nỗi lo','hạnh phúc','tuổi thơ','gia đình','bố mẹ','một ngày','lớn lên','hồi nhỏ','cô đơn','bình yên','ước mơ','hy vọng','tiền','buồn','đổi','nhớ']
  const fillers = new Set('ai anh chị bạn tôi mình họ nó ta là đã đang sẽ rồi có vẫn chỉ còn thì và hay mà của để về đến một những các cũng vì rằng với trong không này đó lại'.split(' '))
  const meaningful = normalized.map((word,index)=>({word,index})).filter(({word})=>word && !fillers.has(word))
  let start = -1
  let count = 1
  for (const theme of themes) {
    const size = theme.split(' ').length
    if (size > budget) continue
    const index = normalized.findIndex((_,i)=>normalized.slice(i,i+size).join(' ')===theme)
    if (index === -1) continue
    start = index
    count = size
    break
  }
  if (start === -1) start = meaningful.find(({word})=>/\d/u.test(word))?.index ?? meaningful.at(-1)?.index ?? -1
  if (start === -1) return [{text,kind:'plain'}]
  const accent = count < budget && words.length >= 6
    ? meaningful.find(({index})=>index < start || index >= start+count)?.index
    : undefined
  const parts = []
  words.forEach((word,index)=>{
    const kind = index >= start && index < start+count ? 'key' : index === accent ? 'accent' : 'plain'
    if (index && parts.at(-1).kind === kind) parts.at(-1).text += ' '+word
    else {
      if (index) parts.push({text:' ',kind:'plain'})
      parts.push({text:word,kind})
    }
  })
  return parts
}
