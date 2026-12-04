import React from 'react'
import { Composition,registerRoot } from 'remotion'
import { Highlight } from './highlight-composition.jsx'
import { defaultPreset,resolveStyle } from './edit-styles.js'

function Root() {
  return <Composition id="ClipflowHighlight" component={Highlight} width={720} height={1280} fps={30} durationInFrames={30}
    defaultProps={{source:'',start:0,length:1,sections:[],hook:'',captions:[],pops:[],peak:0,effect:'none',reaction:'none',width:720,height:1280,preset:defaultPreset,style:resolveStyle(defaultPreset)}}
    calculateMetadata={({props})=>({durationInFrames:Math.max(1,Math.ceil(props.length*30)),width:props.width,height:props.height})} />
}
registerRoot(Root)
