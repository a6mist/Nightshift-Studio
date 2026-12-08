import {useEffect,useState} from 'react'
import {actors} from './Cast'
import {VectorFigure} from './VectorCharacter'
import './office-flows.css'

type Point=[number,number]
export const deskPoint=(i:number):Point=>[160+i*240,283]
export const routes=actors.map((_,i):Point[]=>[[334,600],[334,452],[312,418],[312,350],[deskPoint(i)[0],350],deskPoint(i)])
export const pathData=(points:Point[])=>points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ')
const lounge:Point=[334,600]
const pair:Point[]=[[259,625],[334,600]]
type Move={i:number;from:number;to:number;points:Point[];sit?:boolean}
type Line={i:number;from:number;to:number;text:string}
export const flowNames=['New Brief','Handoff','Ready For Review','Approved And Posted','Idle Chat'] as const
export type Flow=typeof flowNames[number]
export const reviewTitle='Window Light — review cut'
const handoffs=[
  {i:0,text:'Research is ready.'},
  {i:1,text:"Script’s written."},
  {i:2,text:'The edit is finished.'},
]
const plans:Record<Flow,{duration:number;moves:Move[];lines:Line[]}>={
  'New Brief':{duration:3600,moves:[{i:0,from:450,to:2900,points:routes[0],sit:true}],lines:[{i:0,from:0,to:850,text:'New brief!'}]},
  'Handoff':{duration:10800,moves:handoffs.map(({i})=>({i:i+1,from:i*3400+850,to:i*3400+3000,points:[[334+i*17,607],[334,452],...routes[i+1].slice(2)],sit:true})),lines:handoffs.map(({i,text})=>({i,from:i*3400,to:i*3400+1850,text}))},
  'Ready For Review':{duration:3300,moves:[],lines:[{i:3,from:100,to:3300,text:"Video’s ready!"}]},
  'Approved And Posted':{duration:4900,moves:[{i:4,from:0,to:2900,points:routes[4],sit:true}],lines:[{i:4,from:2900,to:4900,text:'Approved and posted!'}]},
  'Idle Chat':{duration:8100,moves:[{i:0,from:0,to:2450,points:[...routes[0]].reverse().concat([pair[0]])}],lines:[
    {i:0,from:2450,to:4200,text:'Coffee break?'},{i:4,from:4300,to:6000,text:'Good idea!'},{i:0,from:6100,to:8000,text:'How’s the next cut?'},
  ]},
}
export function useOfficeFlow(onReady:()=>void){
  const [run,setRun]=useState<{name:Flow;started:number;still:boolean}|null>(null)
  const [time,setTime]=useState(0)
  useEffect(()=>{
    if(!run)return
    let id=0
    const max=plans[run.name].duration
    const tick=(now:number)=>{
      const elapsed=Math.min(max,now-run.started)
      setTime(elapsed)
      if(elapsed<max)id=requestAnimationFrame(tick)
    }
    id=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(id)
  },[run])
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setRun(current=>current?{...current,still:media.matches}:current)
    media.addEventListener('change',change)
    return ()=>media.removeEventListener('change',change)
  },[])
  return {run,time,start(name:Flow){
    if(name==='Ready For Review')onReady()
    setTime(0)
    setRun({name,started:performance.now(),still:window.matchMedia('(prefers-reduced-motion: reduce)').matches})
  },reset(){setRun(null);setTime(0)}}
}
export type Playback=ReturnType<typeof useOfficeFlow>
function sample(points:Point[],progress:number){
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]))
  let left=progress*lengths.reduce((a,b)=>a+b,0)
  for(let i=0;i<lengths.length;i++){
    const len=lengths[i]
    if(left<=len||i===lengths.length-1){
      const [x,y]=points[i], [nx,ny]=points[i+1], t=len?Math.min(1,left/len):0
      return {x:x+(nx-x)*t,y:y+(ny-y)*t,dir:Math.abs(nx-x)>Math.abs(ny-y)?nx>x?'Right':'Left':ny>y?'Down':'Up'}
    }
    left-=len
  }
  return {x:points[0][0],y:points[0][1],dir:'Down'}
}
export function FlowActors({play}:{play:Playback}){
  const {run,time}=play, plan=run&&plans[run.name]
  const [blink,setBlink]=useState(false)
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    let end=0
    const timer=window.setInterval(()=>{
      if(media.matches)return
      setBlink(true)
      end=window.setTimeout(()=>setBlink(false),120)
    },5000)
    const change=()=>{if(media.matches)setBlink(false)}
    media.addEventListener('change',change)
    return ()=>{window.clearInterval(timer);window.clearTimeout(end);media.removeEventListener('change',change)}
  },[])
  return <g data-layer="Prototype/Actors" pointerEvents="none">
    {actors.map((a,i)=>{
      const move=plan?.moves.find(m=>m.i===i)
      const line=plan?.lines.find(l=>l.i===i&&time>=l.from&&time<l.to)
      const p=move?Math.max(0,Math.min(1,(time-move.from)/(move.to-move.from))):0
      const walking=!!move&&p>0&&p<1&&!run?.still
      const seated=!!move?.sit&&p===1
      const [dx,dy]=i===4?lounge:deskPoint(i)
      const {x,y,dir}=move?sample(move.points,run?.still?(p===1?1:0):p):{x:dx,y:dy,dir:'Down'}
      const posted=run?.name==='Approved And Posted'&&i===4&&time>=2900
      const pose=walking?`Walk ${dir}`:posted?'Celebrate':line?'Talking':seated?'Typing':blink&&!run?.still?'Blink':'Idle'
      const frame=walking?Math.floor(time/95)%6+1:line&&!run?.still?Math.floor(time/220)%2+1:1
      return <g key={a.role} data-state={run?.name==='Approved And Posted'&&i===4?(posted?'published':'posting'):run?.name==='Ready For Review'&&i===3?'review':'working'}>
        {seated&&<ellipse className="monitor-glow" cx={x} cy="179" rx="51" ry="33" fill="#66e4ff" opacity=".42" filter="url(#ambient)"/>}
        <g transform={`translate(${x-24} ${y-62}) scale(.75)`}><VectorFigure actor={a} pose={pose} frame={frame}/></g>
        {line&&<g className="flow-bubble" transform={`translate(${Math.max(112,Math.min(1168,x))} ${y-77})`}><rect x="-108" y="-35" width="216" height="35" rx="13" fill="#f9fcff" stroke="#a5b9cb"/><path d="M-8-1l8 10 9-10" fill="#f9fcff"/><text textAnchor="middle" y="-12" fill="#243746" fontSize="17" fontWeight="800">{line.text}</text></g>}
        {posted&&['YouTube','Facebook','TikTok'].map((platform,p)=>{
          const t=Math.min(1,(time-2900)/1450), lift=run?.still?78:78*t, spread=(p-1)*73
          return <g key={platform} transform={`translate(${Math.min(x,1145)+spread} ${y-99-lift})`}>
            <circle r="19" fill={['#d71926','#235dc7','#21232d'][p]}/>
            <text textAnchor="middle" y="6" fill="white" fontSize="19" fontWeight="900">{['▶','f','♪'][p]}</text>
            <text textAnchor="middle" y="-27" fill="var(--ink)" fontSize="16" fontWeight="800">{platform}</text>
          </g>
        })}
      </g>
    })}
  </g>
}
export function FlowControls({play,onStart}:{play:Playback;onStart:(name:Flow)=>void}){
  const {run,time}=play
  return <section className="card mb-4 p-4" aria-label="Office prototype flows">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-extrabold">Office flows</h2><p className="text-sm">Play a scenario in the office preview.</p></div>{run&&<button className="nav" onClick={play.reset}>Reset scene</button>}</div>
    <div className="mt-3 flex flex-wrap gap-2">{flowNames.map(name=><button key={name} className="nav flow-button" aria-pressed={run?.name===name} onClick={()=>onStart(name)}>{name}</button>)}</div>
    <p className="mt-2 text-sm" role="status">{run?`${run.name} · ${time<plans[run.name].duration?'Playing':'Complete'}`:'Choose a flow to begin.'}</p>
  </section>
}
