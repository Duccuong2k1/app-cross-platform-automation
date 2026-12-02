export const defaultAspect = '9:16'
export const videoFormats = {
  '9:16': { label:'Dọc 9:16', width:720, height:1280 },
  '4:5': { label:'Dọc 4:5', width:864, height:1080 },
  '3:4': { label:'Dọc 3:4', width:810, height:1080 },
  '1:1': { label:'Vuông 1:1', width:1080, height:1080 },
  '4:3': { label:'Ngang 4:3', width:960, height:720 },
  '16:9': { label:'Ngang 16:9', width:1280, height:720 },
  '21:9': { label:'Siêu rộng 21:9', width:1260, height:540 },
  original: { label:'Giữ tỷ lệ gốc' }
}

export function resolveAspect(aspect, legacyVertical, fallback) {
  if (aspect === undefined) {
    if (typeof legacyVertical === 'boolean') return legacyVertical ? defaultAspect : 'original'
    return fallback
  }
  if (typeof aspect !== 'string' || !Object.hasOwn(videoFormats,aspect)) {
    throw Object.assign(new Error('Tỷ lệ video không hợp lệ.'),{ status:400 })
  }
  return aspect
}
