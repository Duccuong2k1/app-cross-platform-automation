import React from 'react'
import { postcardCaptionParts } from './postcard-captions.js'
import { AbsoluteFill, Composition, OffthreadVideo, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from 'remotion'
import { captionParts, defaultPreset, fontFamily, resolveStyle } from './edit-styles.js'

const reactionText = { surprise:'😮', laugh:'😂', fire:'🔥', applaud:'👏' }
const clamp = {extrapolateLeft:'clamp',extrapolateRight:'clamp'}
const stroke = (color,px) => ({ WebkitTextStroke:px+'px '+color,paintOrder:'stroke fill',textShadow:'0 4px 9px #000a' })

function Hook({hook, time, preset, style, base}) {
  const groups=hook.split(/\s*\/\s*|\n/u).filter(Boolean).slice(0,preset==='postcard'?3:2)
  const postcard=preset==='postcard'
  const sale=preset==='sale'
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

function Highlight({source,start,length,hook,captions,peak,effect,reaction,preset,style}) {
  const frame=useCurrentFrame()
  const {fps,width,height}=useVideoConfig()
  const time=frame/fps
  const base=Math.min(width,height)
  const relative=time-peak
  const postcard=preset==='postcard'
  const sale=preset==='sale'
  const cue=captions.find(item=>time>=item.start&&time<item.end)
  const emphasis=Math.max(0,1-Math.abs(relative)/.38)
  const scale=effect==='zoom'&&style.effects!=='none'?1+(style.effects==='soft'?.035:.12)*emphasis:1
  const [plain,accented]=cue?captionParts(cue.text,style):['','']
  const kind=sale&&cue ? (/tặng|quà|freeship/iu.test(cue.text)?'gift':/\b\d|voucher|livestream|sự kiện/iu.test(cue.text)?'gold':'sticker') : ''
  const gold=kind==='gold'
  const gift=kind==='gift'
  const motion=cue&&style.effects!=='none'?interpolate(time-cue.start,[0,.18],[0,1],clamp):1
  const captionColor=postcard?style.text:gift?style.text:gold?'#F7C531':sale?'#FFE41C':style.accent
  const cueFrame=cue?frame-Math.round(cue.start*fps):0
  const captionFade=style.effects==='none'?1:interpolate(cueFrame,[0,3],[0,1],clamp)
  const keyword=style.effects==='none'?1:interpolate(cueFrame,[3,9],[0,1],clamp)
  return <AbsoluteFill style={{backgroundColor:'#151518',overflow:'hidden',fontFamily:fontFamily(style),color:style.text}}>
    <OffthreadVideo src={source} trimBefore={Math.round(start*fps)} style={{width:'100%',height:'100%',objectFit:'cover',transform:'scale('+scale+')',filter:postcard?'sepia(.14) saturate(.88) contrast(.96) brightness(1.03)':undefined}} />
    {effect==='flash'&&style.effects==='lively' && <AbsoluteFill style={{background:style.accent,opacity:emphasis*.16}} />}
    {time<Math.min(2.7,length*.66) && <Hook {...{hook,time,preset,style,base}} />}
    {style.reactions&&reactionText[reaction]&&relative>=-.1&&relative<1.05 && <div style={{position:'absolute',top:'33%',right:'11%',fontSize:base*.10,filter:'drop-shadow(0 5px 12px #000b)',transform:'scale('+(.87+.23*emphasis)+') rotate(-8deg)'}}>{reactionText[reaction]}</div>}
    {cue && <div style={{position:'absolute',bottom:style.captionPosition+'%',left:'9%',right:'9%',textAlign:'center',fontSize:base*style.captionSize/720,fontWeight:postcard?700:900,lineHeight:1.14,color:captionColor,
      transform:gold?'scale('+(1.14-.14*motion)+')':sale&&!gift?'skewX(-7deg) scale('+(.9+.1*motion)+')':undefined,
      ...(postcard?{textShadow:'0 2px 9px #000b',opacity:captionFade}:stroke(gold?'#6B3A06':gift?'#5A0A14':sale?'#1F6FE0':style.background,base*(gold?.009:.010))),
      ...(gold?{filter:'drop-shadow(0 3px 0 #8A5208)'}:{})}}>
      {postcard ? postcardCaptionParts(cue.text).map(({text,kind},index)=>{
        if (kind==='key') return <span key={index} style={{display:'inline-block',color:style.accent,fontSize:'1.35em',fontWeight:900,opacity:keyword,transform:'scale('+(1.2-.2*keyword)+')'}}>{text}</span>
        if (kind==='accent') return <span key={index} style={{color:style.accent,fontWeight:800}}>{text}</span>
        return text
      }) : <>{plain.toLocaleUpperCase('vi')}<span style={{color:gift?'#FFD23F':style.text}}>{accented.toLocaleUpperCase('vi')}</span></>}
    </div>}
  </AbsoluteFill>
}
function Root() {
  return <Composition id="ClipflowHighlight" component={Highlight} width={720} height={1280} fps={30} durationInFrames={30}
    defaultProps={{source:'',start:0,length:1,hook:'',captions:[],peak:0,effect:'none',reaction:'none',width:720,height:1280,preset:defaultPreset,style:resolveStyle(defaultPreset)}}
    calculateMetadata={({props})=>({durationInFrames:Math.max(1,Math.ceil(props.length*30)),width:props.width,height:props.height})} />
}
registerRoot(Root)
