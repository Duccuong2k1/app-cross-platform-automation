export const defaultPreset = 'saleV2'
export const isSalesPreset = preset => preset === 'sale' || preset === 'saleV2'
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
  },
  saleV2: {
    label:'Kêu gọi mua hàng V2', summary:'Chữ trắng động · số xanh thép · thẻ dẫn chứng',
    sampleHook:'24% / Co giãn tốt', sampleCaption:'Mức giảm là hai mươi bốn phần trăm',
    guidance:'Theo skill Kêu gọi mua hàng: mở bằng lợi ích hoặc số liệu thật, giữ các cảnh chứng minh và chọn chỗ đổi góc tự nhiên. Gợi ý từ nhấn ngắn có trong lời thoại. Ưu tiên zoom nhẹ hoặc chuyển cảnh có sẵn trong nguồn; hạn chế flash và bỏ reaction.',
    style:{ accent:'#91D8E4', text:'#FFFFFF', background:'#263D4D', font:'sans', captionSize:39, captionPosition:42, captionMode:'keyword', effects:'lively', reactions:false }
  }
}

export const hasPreset = key => Object.hasOwn(presets,key)
export const fontFamily = style => style.font === 'serif' ? 'Georgia, Times New Roman, serif' : 'Segoe UI, Arial, sans-serif'
const hex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
const enumOf = (...options) => value => options.includes(value)
const integer = (min,max) => value => Number.isInteger(value) && value >= min && value <= max
const validators = {
  accent:hex, text:hex, background:hex, font:enumOf('sans','serif'),
  captionSize:integer(30,48), captionPosition:integer(10,48),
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
  const charLimit = preset === 'postcard' ? 56 : 48
  return captions.flatMap(cue => {
    const words = cue.text.trim().match(/\S+/gu) || []
    if (!words.length) return []
    const weights = words.map(word => Math.max(2,Math.sqrt([...word].length)*2) + (/[.,!?;:]$/u.test(word)?1:0))
    const total = weights.reduce((sum,weight)=>sum+weight,0)
    const offset = (weight) => cue.start+(cue.end-cue.start)*weight/total
    const groups = []
    let elapsed = 0
    let group = []
    let chars = 0
    function finish(end) {
      groups.push({ start:group[0].at,end,text:group.map(word=>word.text).join(' '),words:group })
      group = []
      chars = 0
    }
    words.forEach((text,index)=>{
      const at = offset(elapsed)
      if (group.length && (/[.!?…]$/u.test(group.at(-1).text) || chars+text.length+1 > charLimit)) finish(at)
      group.push({text,at})
      chars += text.length+1
      elapsed += weights[index]
    })
    if (group.length) finish(cue.end)
    return groups
  })
}
