export const defaultPreset = 'review'
export const presets = {
  review: {
    label:'Review sản phẩm', summary:'Vàng viền xanh · mỗi cảnh một lợi ích',
    sampleHook:'THỬ NGAY / CÓ ĐÁNG TIỀN?', sampleCaption:'Thiết kế gọn, sử dụng dễ dàng',
    guidance:'Theo style-review-product: nhận diện sản phẩm → combo nếu có → một lợi ích mỗi cảnh → CTA nếu nguồn có. Chọn cảnh dùng thật hoặc so sánh có chứng cứ. Chữ in hoa, tối đa hai dòng, mỗi dòng khoảng sáu từ. Dùng dấu / để tách dòng. Không tự thêm giá, số lượng, tuyên bố an toàn hay thông số.',
    style:{ accent:'#FFE41C', text:'#FFFFFF', background:'#1F6FE0', font:'sans', captionSize:42, captionPosition:21, captionMode:'keyword', effects:'lively', reactions:false }
  },
  postcard: {
    label:'Postcard', summary:'Film ấm · phụ đề trắng và vàng cam',
    sampleHook:'HỒI NHỎ / cứ nghĩ / SẼ TỰ DO', sampleCaption:'Tôi vẫn nghĩ về tương lai.',
    guidance:'Theo style-postcard: chọn câu kể giàu cảm xúc, ưu tiên khung rộng và khoảng nghỉ. Hook tối đa tám từ, tách tối đa ba cụm bằng dấu /, xen từ khóa đậm và từ nối nhẹ. Câu cuối đủ ý và có nhịp thở. Tránh flash, sticker và reaction.',
    style:{ accent:'#F5A20F', text:'#FFFFFF', background:'#2D221C', font:'sans', captionSize:32, captionPosition:13, captionMode:'plain', effects:'soft', reactions:false }
  },
  sale: {
    label:'Kêu gọi mua hàng', summary:'Mint mở đầu · vàng kim chốt deal',
    sampleHook:'SĂN DEAL / CỰC HỜI', sampleCaption:'ĐĂNG KÝ / NHẬN ƯU ĐÃI',
    guidance:'Theo style-keu-goi-mua-hang: chọn đoạn theo nhịp hook → giá trị hoặc sự kiện → sản phẩm/quà tặng → lời kêu gọi. Hook mint, chữ ngắn in hoa, dùng dấu / để tách tối đa hai dòng. Giữ con số và lời kêu gọi đúng nội dung gốc; không bịa giá, ngày, quà, số lượng hay độ khan hiếm. Ưu tiên nhịp nhanh và không che sản phẩm.',
    style:{ accent:'#5FF2D8', text:'#FFFFFF', background:'#0B4F4A', font:'sans', captionSize:42, captionPosition:20, captionMode:'keyword', effects:'lively', reactions:false }
  }
}

export const hasPreset = key => Object.hasOwn(presets,key)
export const fontFamily = style => style.font === 'serif' ? 'Georgia, Times New Roman, serif' : 'Segoe UI, Arial, sans-serif'
const hex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
const enumOf = (...options) => value => options.includes(value)
const integer = (min,max) => value => Number.isInteger(value) && value >= min && value <= max
const validators = {
  accent:hex, text:hex, background:hex, font:enumOf('sans','serif'),
  captionSize:integer(30,48), captionPosition:integer(10,26),
  captionMode:enumOf('plain','keyword'), effects:enumOf('none','soft','lively'),
  reactions:value => typeof value === 'boolean'
}
export function resolveStyle(preset, overrides = {}) {
  if (!hasPreset(preset)) throw new Error('Phong cách không hợp lệ.')
  if (!overrides || Array.isArray(overrides) || typeof overrides !== 'object') throw new Error('style.json phải là một đối tượng JSON.')
  for (const [key,value] of Object.entries(overrides)) {
    if (!Object.hasOwn(validators,key) || !validators[key](value)) throw new Error('Trường style.json không hợp lệ: '+key)
  }
  return { ...presets[preset].style,...overrides }
}

export function captionParts(text, style) {
  const words = text.trim().split(/\s+/u)
  if (style.captionMode !== 'keyword' || words.length < 2) return [text,'']
  const emphasized = words.length > 5 ? 2 : 1
  return [words.slice(0,-emphasized).join(' ')+' ',words.slice(-emphasized).join(' ')]
}

export function displayCaptions(captions,preset) {
  return captions.flatMap(cue => {
    const words=cue.text.split(/\s+/u)
    const groups=[]
    let group=[]
    for (const word of words) {
      if (group.length && (group.length >= (preset==='postcard'?10:7) || [...group,word].join(' ').length > (preset==='postcard'?56:42))) {
        groups.push(group)
        group=[]
      }
      group.push(word)
    }
    if (group.length) groups.push(group)
    let wordIndex=0
    return groups.map(group => {
      const start=cue.start+(cue.end-cue.start)*wordIndex/words.length
      wordIndex+=group.length
      const end=cue.start+(cue.end-cue.start)*wordIndex/words.length
      return {start,end,text:group.join(' ')}
    })
  })
}
