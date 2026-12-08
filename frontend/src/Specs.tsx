import {useState} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {actors,poses} from './Cast'
import {VectorFigure} from './VectorCharacter'
import './specs.css'

export const pipeline=['Research','Script','Scene plan','Assets','Render','Titles and captions'] as const
export const stateNames=['working','review','posting','published','rejected'] as const
export const workflowState={ 'In production':'working','Changes requested':'working','Waiting for approval':'review',Posted:'published',Rejected:'rejected'} as const
const frames=Object.entries(poses).flatMap(([pose,count])=>Array.from({length:count},(_,i)=>({pose,frame:i+1})))
const columns=6, cell=[90,126] as const

function download(filename:string,value:string,mime:string){
  const url=URL.createObjectURL(new Blob([value],{type:mime}))
  const a=document.createElement('a')
  a.href=url;a.download=filename
  document.body.append(a);a.click();a.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function sheet(actor:typeof actors[number],scale:number){
  const width=cell[0]*columns,height=cell[1]*Math.ceil(frames.length/columns)
  const svg=renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width={width*scale} height={height*scale} viewBox={`0 0 ${width} ${height}`}><title>{actor.name} animation sheet</title>{frames.map(({pose,frame},i)=><svg key={i} x={i%columns*cell[0]} y={Math.floor(i/columns)*cell[1]} width={cell[0]} height={cell[1]} viewBox="0 0 64 90"><VectorFigure actor={actor} pose={pose} frame={frame}/></svg>)}</svg>)
  download(`${actor.role.toLowerCase().replace(/ /g,'-')}-${scale}x.svg`,svg,'image/svg+xml')
}
const notes=frames.map(({pose,frame},i)=>`${i+1}. ${pose} ${frame} — row ${Math.floor(i/columns)+1}, column ${i%columns+1}`).join('\n')

export default function Specs(){
  const [index,setIndex]=useState(0)
  return <div className="spec-grid">
    <section className="card production-form"><div className="production-heading"><h2>Shared styles</h2><p>CSS variables supply the light and dark variants. Toggle night mode to inspect the current values.</p></div>
      <div className="spec-swatches">{[['Floor','--floor'],['Floor alternate','--tile'],['Wall','--wall'],['Ink','--ink'],['Desk wood','--wood'],['Blue','--blue'],['Amber','--amber'],['Green','--green'],['Red','--red']].map(([label,token])=><div key={token}><span style={{background:`var(${token})`}}/><b>{label}</b><code>{token}</code></div>)}</div>
      <div><p className="spec-title">Display · Bricolage Grotesque, 48 / 800</p><p className="spec-heading">Heading · 22 / 800</p><p className="spec-body">Body and controls · 14 / 400–800</p></div>
      <p className="spec-body">Effects: <code>--effect-card</code> for surface elevation, SVG <code>#ambient</code> for furniture shadows, and <code>#window-light</code> / <code>#vignette</code> for scene lighting.</p>
    </section>
    <section className="card production-form"><div className="production-heading"><h2>Workflow naming</h2><p>Use these keys for states and these labels for production stages.</p></div><div className="flex flex-wrap gap-2">{stateNames.map(s=><code key={s} className="board-count">{s}</code>)}</div><ol className="list-decimal space-y-1 pl-5">{pipeline.map(s=><li key={s}>{s}</li>)}</ol></section>
    <section className="card production-form"><div className="production-heading"><h2>Character exports</h2><p>Transparent SVG sheets, left to right then top to bottom. Six columns; 90 × 126 px cells at 1× and 180 × 252 px at 2×.</p></div>
      <label>Character<select value={index} onChange={e=>setIndex(Number(e.target.value))}>{actors.map((a,i)=><option value={i} key={a.role}>{a.name} · {a.role}</option>)}</select></label>
      <div className="flex flex-wrap gap-2"><button className="action primary" onClick={()=>sheet(actors[index],1)}>Download 1× SVG</button><button className="action" onClick={()=>sheet(actors[index],2)}>Download 2× SVG</button><button className="action" onClick={()=>download('nightshift-frame-order.txt',`Six columns · 90 × 126 px at 1× · 180 × 252 px at 2×\nTalking: closed, open. Typing: left, right.\n\n${notes}\n`,'text/plain')}>Download frame order</button></div>
      <details><summary className="history-summary">View frame order</summary><ol className="list-decimal pl-5 text-sm">{frames.map(({pose,frame},i)=><li key={i}>{pose} {frame}</li>)}</ol></details>
    </section>
    <section className="card production-form"><div className="production-heading"><h2>Motion</h2><p>Timing refers to the 1280 × 720 office coordinate space.</p></div><dl className="spec-motion">
      <div><dt>Walk speed</dt><dd>Constant along each route: path length ÷ travel time. New brief is about 194 px/s; scenario walks run for 2.15–2.90 seconds.</dd></div>
      <div><dt>Frame rate</dt><dd>Walk: one frame every 95 ms (≈10.5 fps). Talk: one frame every 220 ms (≈4.5 fps). Position updates use requestAnimationFrame.</dd></div>
      <div><dt>Blink interval</dt><dd>Office idle: every 5 seconds, with a 120 ms closed-eye frame. Cast previews are frame-selectable.</dd></div>
      <div><dt>Bubble duration</dt><dd>New brief: 850 ms. Handoffs: 1,850 ms. Ready for review: 3,200 ms. Posted: 2,000 ms. Idle chat: 1,700–1,900 ms.</dd></div>
      <div><dt>Reduced motion</dt><dd>Characters snap to their destination. No bobbing, blinking, badge pulsing, or icon flight; dialogue and static status cues remain.</dd></div>
    </dl></section>
  </div>
}
