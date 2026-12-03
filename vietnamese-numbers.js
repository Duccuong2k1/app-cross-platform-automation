const digits = { không:0, một:1, mốt:1, hai:2, ba:3, bốn:4, tư:4, năm:5, lăm:5, sáu:6, bảy:7, tám:8, chín:9 }
const digit = '(?:'+Object.keys(digits).join('|')+')'
const tens = '(?:mười(?: '+digit+')?|'+digit+' mươi(?: '+digit+')?)'
const whole = '(?:'+digit+' trăm(?: (?:lẻ|linh) '+digit+'| '+tens+')?|'+tens+'|'+digit+')'
const phrase = new RegExp('(?<![\\p{L}\\p{N}])('+whole+')(?: phẩy ('+digit+'(?: '+digit+')*))?(?![\\p{L}\\p{N}])','giu')
const unit = /^\s+(phần trăm|nghìn|ngàn|triệu|tỷ|đồng|k|ký|kg|gam|cm|mm|mét|ml|lít|giây|phút|giờ|ngày|tuần|tháng|năm|tuổi|màu|size|gói|bịch|mẫu|chiếc|cái|lớp|lần)(?![\p{L}])/iu
const afterLabel = /(?:^|[^\p{L}])(?:giá|giảm|combo|size|mã|số|ngày|tháng|tặng|chỉ còn|còn)\s+$/iu

export function formatSpokenNumbers(text) {
  return text.replace(phrase,(match,integer,decimal,index) => {
    const words = integer.toLocaleLowerCase('vi').split(' ')
    const following = unit.exec(text.slice(index+match.length))
    if (words.length===1 && !decimal && !following && !afterLabel.test(text.slice(0,index)) && text.trim()!==match) return match
    let value = 0
    for (let i=0;i<words.length;i++) {
      const word = words[i]
      if (words[i+1]==='trăm') { value += digits[word]*100; i++ }
      else if (words[i+1]==='mươi') { value += digits[word]*10; i++ }
      else if (word==='mười') value += 10
      else value += digits[word] ?? 0
    }
    const fraction = decimal ? ','+decimal.toLocaleLowerCase('vi').split(' ').map(word=>digits[word]).join('') : ''
    return value+fraction
  }).replace(/(\d)\s+phần trăm(?!\p{L})/giu,'$1%')
}
