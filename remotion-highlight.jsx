import React from 'react'
import { keywordParts } from './subtitle-quality.js'
import { AbsoluteFill, Composition, OffthreadVideo, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from 'remotion'
import { defaultPreset, fontFamily, resolveStyle } from './edit-styles.js'

const reactionText = { surprise:'😮', laugh:'😂', fire:'🔥', applaud:'👏' }
const clamp = {extrapolateLeft:'clamp',extrapolateRight:'clamp'}
const stroke = (color,px) => ({ WebkitTextStroke:px+'px '+color,paintOrder:'stroke fill',textShadow:'0 4px 9px #000a' })

function Hook({hook, time, preset, style, base}) {
  const groups=hook.split(/\s*\/\s*|\n/u).filter(Boolean).slice(0,preset==='postcard'?3:2)
  const postcard=preset==='postcard'
  const sale=preset==='sale'||preset==='saleV2'
  const progress=style.effects==='none'?1:interpolate(time,[0,0.24],[0,1],clamp)
  return <div style={{position:'absolute',top:postcard?'24%':sale?'14%':undefined,bottom:preset==='review'?'32%':undefined,left:'8%',right:'8%',textAlign:postcard?'left':'center',lineHeight:1.02,fontWeight:900,fontSize:base*(postcard?0.095:0.074)}}>
    {groups.map((group,index)=>{
      const pop=style.effects==='none'?1:interpolate(time-index*(postcard?.22:.08),[0,.23],[0,1],clamp)
      return <div key={index} style={{opacity:pop,marginLeft:postcard?index*12+'%':undefined,overflowWrap:'anywhere',
        transform:'scale('+(0.9+0.1*pop)+')'+(sale?' rotate(-3deg)':''),
        color:postcard?(index===1?style.text:style.accent):index===0?style.accent:style.text,
        fontFamily:postcard&&index===1?'Georgia, serif':fontFamily(style),
        fontStyle:postcard&&index===1?'italic':undefined,
        fontSize:postcard&&index===1?'0.63em':undefined,
        ...(postcard ? {textShadow:'0 3px 12px #000c'} : stroke(style.background,base*.011)),
        ...(preset==='review'&&progress<1?{filter:'blur('+((1-progress)*4)+'px)',textShadow:((1-progress)*10)+'px 0 #FF5FD2, '+((progress-1)*10)+'px 0 #5FC8FF'}:{})
      }}>{postcard&&index===1?group:group.toLocaleUpperCase('vi')}</div>
    })}
  </div>
}

const salePalette = {
  mint:{color:'#5FF2D8',edge:'#0B4F4A'},
  gold:{color:'#FFD568',edge:'#6B3A06'},
  product:{color:'#FFE41C',edge:'#1F6FE0'},
  cta:{color:'#FFE41C',edge:'#1F6FE0'},
  gift:{color:'#FFFFFF',edge:'#5A0A14'},
  feature:{color:'#FFE41C',edge:'#1B190F'}
}
function SaleKeyword({pop,time,base,style}) {
  const palette=salePalette[pop.kind]
  const progress=style.effects==='none'?1:interpolate(time-pop.start,[0,.24],[0,1],clamp)
  const gold=pop.kind==='gold'
  const bottom=['cta','gift'].includes(pop.kind)
  const horizontal=pop.side===0?{left:'7%'}:pop.side===1?{right:'7%'}:{left:'21%'}
  const scale=gold?1+.58*(1-progress):.76+.24*progress
  const shadow=gold?'0 4px 0 #8A5208, 0 8px 0 #5A3305, 0 11px 14px #000a':
    pop.kind==='feature'?'2px 2px #000b, 4px 4px #000b, 6px 6px #000b, 8px 8px #000b':'0 4px 14px #000c'
  return <div style={{position:'absolute',...(bottom?{left:'12%',right:'12%',bottom:'21%'}:{...horizontal,top:pop.side===2?'12%':'24%',maxWidth:'58%'}),
    fontFamily:fontFamily(style),fontWeight:900,fontSize:base*(pop.text.length>20?.069:.093),color:palette.color,textAlign:'center',lineHeight:1.02,
    opacity:Math.min(1,progress*2),transform:'scale('+scale+')'+(['product','cta'].includes(pop.kind)?' skewX(-7deg)':''),
    ...stroke(palette.edge,base*.009),textShadow:shadow,overflowWrap:'anywhere'}}>
    {pop.text}{pop.kind==='cta'&&<span style={{color:'#E5261C',marginLeft:base*.02}}>↓</span>}
  </div>
}

function Highlight({source,start,length,hook,captions,pops,peak,effect,reaction,preset,style}) {
  const frame=useCurrentFrame()
  const {fps,width,height}=useVideoConfig()
  const time=frame/fps
  const base=Math.min(width,height)
  const relative=time-peak
  const postcard=preset==='postcard'
  const sale=preset==='sale'
  const saleV2=preset==='saleV2'
  const activePop=saleV2 ? pops.find(pop=>time>=pop.start&&time<pop.end) : null
  const anchor=saleV2 ? pops.filter(pop=>pop.kind==='gold'&&time>=pop.end&&/\d/u.test(pop.text)).at(-1) : null
  const cue=activePop && ['gift','cta'].includes(activePop.kind) ? null : captions.find(item=>time>=item.start&&time<item.end)
  const emphasis=Math.max(0,1-Math.abs(relative)/.38)
  const scale=effect==='zoom'&&style.effects!=='none'?1+(style.effects==='soft'?.035:.12)*emphasis:1
  const [before,keyword] = cue ? keywordParts(cue.text,cue.keyword) : ['','']
  const keywordStart = before.trim().match(/\S+/gu)?.length || 0
  const keywordEnd = keywordStart + (keyword.match(/\S+/gu)?.length || 0)
  const kind=sale&&cue ? (/tặng|quà|freeship/iu.test(cue.text)?'gift':/\b\d|voucher|livestream|sự kiện/iu.test(cue.text)?'gold':'sticker') : ''
  const gold=kind==='gold'
  const gift=kind==='gift'
  const motion=cue&&style.effects!=='none'?interpolate(time-cue.start,[0,.18],[0,1],clamp):1
  const captionColor=postcard||saleV2?style.text:gift?style.text:gold?'#F7C531':sale?'#FFE41C':style.accent
  const cueFrame=cue?frame-Math.round(cue.start*fps):0
  const captionFade=style.effects==='none'?1:interpolate(cueFrame,[0,3],[0,1],clamp)
  const captionScale=cue?.text.length>100?.78:cue?.text.length>65?.9:1
  return <AbsoluteFill style={{backgroundColor:'#151518',overflow:'hidden',fontFamily:fontFamily(style),color:style.text}}>
    <OffthreadVideo src={source} trimBefore={Math.round(start*fps)} style={{width:'100%',height:'100%',objectFit:'cover',transform:'scale('+scale+')',filter:postcard?'sepia(.14) saturate(.88) contrast(.96) brightness(1.03)':undefined}} />
    {effect==='flash'&&style.effects==='lively' && <AbsoluteFill style={{background:style.accent,opacity:emphasis*.16}} />}
    {time<Math.min(2.7,length*.66) && (!saleV2 || !pops.length) && <Hook {...{hook,time,preset,style,base}} />}
    {activePop&&<SaleKeyword pop={activePop} {...{time,base,style}} />}
    {anchor&&(!activePop||['gift','cta'].includes(activePop.kind))&&<div style={{position:'absolute',right:'7%',top:'8%',fontSize:base*.042,fontWeight:900,color:'#FFD568',...stroke('#6B3A06',base*.005)}}>{anchor.text}</div>}
    {style.reactions&&reactionText[reaction]&&relative>=-.1&&relative<1.05 && <div style={{position:'absolute',top:'33%',right:'11%',fontSize:base*.10,filter:'drop-shadow(0 5px 12px #000b)',transform:'scale('+(.87+.23*emphasis)+') rotate(-8deg)'}}>{reactionText[reaction]}</div>}
    {cue && <div style={{position:'absolute',bottom:style.captionPosition+'%',left:'9%',right:'9%',textAlign:'center',fontSize:base*style.captionSize/720*captionScale,fontWeight:postcard?700:900,lineHeight:1.14,color:captionColor,
      transform:gold?'scale('+(1.14-.14*motion)+')':sale&&!gift?'skewX(-7deg) scale('+(.9+.1*motion)+')':undefined,
      ...(postcard||saleV2?{textShadow:'0 2px 9px #000b',opacity:captionFade}:stroke(gold?'#6B3A06':gift?'#5A0A14':sale?'#1F6FE0':style.background,base*(gold?.009:.010))),
      ...(gold?{filter:'drop-shadow(0 3px 0 #8A5208)'}:{})}}>
      {cue.words.map(({text,at},index)=>{
        const marked=index>=keywordStart && index<keywordEnd
        const elapsed=time-at
        const pop=style.effects==='none'?0:Math.max(0,1-elapsed/0.14)
        return <React.Fragment key={index}>{index>0?' ':''}<span style={{
          display:'inline-block',visibility:elapsed>=0?'visible':'hidden',
          color:marked?(postcard||saleV2?style.accent:gift?'#FFD23F':style.text):undefined,
          fontWeight:marked?900:undefined,fontSize:marked?(postcard?'1.35em':'1.14em'):undefined,
          transform:elapsed>=0?'translateY('+(-3*pop)+'px) scale('+(1+0.08*pop)+')':undefined
        }}>{postcard?text:text.toLocaleUpperCase('vi')}</span></React.Fragment>
      })}
    </div>}
  </AbsoluteFill>
}
function Root() {
  return <Composition id="ClipflowHighlight" component={Highlight} width={720} height={1280} fps={30} durationInFrames={30}
    defaultProps={{source:'',start:0,length:1,hook:'',captions:[],pops:[],peak:0,effect:'none',reaction:'none',width:720,height:1280,preset:defaultPreset,style:resolveStyle(defaultPreset)}}
    calculateMetadata={({props})=>({durationInFrames:Math.max(1,Math.ceil(props.length*30)),width:props.width,height:props.height})} />
}
registerRoot(Root)
