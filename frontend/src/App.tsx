import { useEffect,useState } from 'react'
import Cast, {actors, Character} from './Cast'
import {FlowActors, FlowControls, pathData, reviewTitle, routes, useOfficeFlow, type Flow, type Playback} from './OfficeFlows'
import './office.css'
import './office-architecture.css'
import {Approval, Brief, History, TaskBoard, demoVideo, event, type Stage, type Video} from './Production'
import Specs, {pipeline} from './Specs'
import {LiveActors,applyEvent,owner,stages,useOfficeJob,type OfficeEvent,type Shift,type StudioJob} from './LiveOffice'
import './live-office.css'
import {Inbox,JobBoard,NewBrief,PostedHistory} from './StudioScreens'
import './production.css'
import {connectToEventStream,getJob,type ApiEvent,type ApiJob,type StreamStatus} from './api'

const crew = [
  {task:'Exploring video topics',status:'Researching',x:88,y:129},
  {task:'Drafting the opening hook',status:'Writing',x:256,y:129},
  {task:'Cutting the first assembly',status:'Editing',x:176,y:249},
  {task:'Planning the launch posts',status:'Scheduling',x:526,y:386},
  {task:'Waiting for final approval',status:'On standby',x:665,y:386},
].map(({task,status},i)=>({task,status,...actors[i],x:65+i*240}))
const approvalSeed=['The Midnight Edit','After Hours — teaser','Studio reel — cut 01']
function Plant({x,y}:{x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`} data-layer="Furniture/Plant/Potted"><ellipse cx="16" cy="29" rx="15" ry="5" fill="#263746" opacity=".15"/><path fill="#cd876b" d="M6 16h21l-3 11q-8 6-15 0z"/><ellipse cx="16.5" cy="16" rx="11" ry="4" fill="#a26d53"/><path fill="#2f9b72" d="M16 19Q0 16 1 5Q12 2 16 14Q11-1 21-3Q28 4 20 15Q25 4 33 7Q33 17 16 19Z"/><path d="M16 16q2-11 4-15" stroke="#8fc9a4" fill="none" strokeLinecap="round"/></g>
}
function Desk({x,y,variant,wood='wood'}:{x:number;y:number;variant:number;wood?:string}) {
  return <g transform={`translate(${x} ${y})`} data-layer={`Furniture/Desk/${['Research','Writing','Editing','Social','Publishing'][variant]}`}>
    <rect x="0" y="28" width="134" height="32" rx="16" fill="#253746" opacity=".16" filter="url(#ambient)"/>
    <path stroke="#896647" strokeWidth="6" strokeLinecap="round" d="M13 38v15m103-15v15"/>
    <path fill="#af8258" d="M5 29h126v9q0 8-9 8H11q-9 0-9-8z"/>
    <path fill={`url(#${wood}) var(--wood)`} d="M18 11h110q10 0 5 8l-10 17q-3 5-10 5H9q-11 0-7-7l9-17q3-6 7-6Z"/>
    {(variant===2?[36,73]:[52]).map((m)=><g key={m} transform={`translate(${m} 0)`}><path stroke="#63768a" strokeWidth="4" strokeLinecap="round" d="M16 17v9m-7 1h14"/><rect width="33" height="23" rx="4" fill="#2a3947"/><rect x="3" y="3" width="27" height="16" rx="2" fill={variant===2?'#7b9ff0':'#8bc8cf'}/><path stroke="#e7f6ff" strokeWidth="2" strokeLinecap="round" d="M7 8h12m-12 5h17"/></g>)}
    <rect x="17" y="24" width="16" height="11" rx="2" fill="#fff7e8"/><path stroke="#b7a895" strokeLinecap="round" d="M20 28h10m-10 3h6"/>
    <rect x="111" y="21" width="10" height="13" rx="4" fill={['#f0b848','#a2acf2','#ad8bd7','#82cfab','#ef8592'][variant]}/>
  </g>
}
function Sofa({x,y,width=128}:{x:number;y:number;width?:number}) {
  return <g transform={`translate(${x} ${y})`} data-layer={`Furniture/Sofa/${width===128?'Three-seat':'Two-seat'}`}>
    <rect y="17" width={width} height="32" rx="13" fill="#344458" opacity=".18" filter="url(#ambient)"/>
    <rect y="5" width={width} height="39" rx="12" fill="#ad837f"/>
    <rect x="3" width={width-6} height="33" rx="12" fill="url(#upholstery)"/>
    {Array.from({length:width===128?3:2},(_,i)=><rect key={i} x={10+i*37} y="17" width="34" height="19" rx="7" fill="#f5ccc4"/>)}
    <rect x="2" y="14" width="10" height="25" rx="5" fill="#d69f99"/><rect x={width-12} y="14" width="10" height="25" rx="5" fill="#d69f99"/>
  </g>
}
function Shelf({x,y}:{x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`} data-layer="Furniture/Shelf/Books"><rect width="66" height="55" rx="9" fill="#81939e"/><rect x="4" y="6" width="58" height="43" rx="5" fill="#516778"/><path stroke="#b5c4ca" strokeWidth="4" d="M4 28h58"/>{[8,29,48].map((b,i)=><g key={b} fill={['#84c6b1','#e5b282','#8db9ea'][i]}><rect x={b} y="11" width="10" height="15" rx="2"/><rect x={b} y="34" width="13" height="12" rx="2"/></g>)}</g>
}
function Lamp({x,y}:{x:number;y:number}){
  return <g transform={`translate(${x} ${y})`} data-layer="Lighting/Lamp/Day-Night"><ellipse className="lamp-glow" cx="0" cy="15" rx="83" ry="58" fill="url(#lamplight)"/><ellipse cy="23" rx="14" ry="5" fill="#655448"/><path d="M0 22v-40" stroke="#75624e" strokeWidth="4"/><path d="M-9-30H9L18-9H-18Z" fill="#f1bf7b"/><ellipse cy="-9" rx="17" ry="4" fill="#ffdfa1"/></g>
}
function Partition({x,y,length,axis='horizontal',variant='solid'}:{x:number;y:number;length:number;axis?:'horizontal'|'vertical';variant?:'solid'|'glass'|'cubicle'}){
  const vertical=axis==='vertical', w=vertical?15:length, h=vertical?length:13, rise=variant==='cubicle'?17:variant==='glass'?31:37
  return <g transform={`translate(${x} ${y})`} data-layer={`Architecture/Partition/${variant}`} pointerEvents="none">
    <rect x="5" y="3" width={w+5} height={h+8} rx="5" fill="#172736" opacity=".23" filter="url(#ambient)"/>
    <path d={`M0 ${h-rise}h${w}V${h}H0Z`} fill={variant==='glass'?'var(--glass-wall)':'var(--partition-face)'}/>
    <path d={`M${w} ${h-rise}l5-5v${rise}l-5 5Z`} fill="var(--partition-end)"/>
    {!vertical&&<path d={`M0 ${h-rise}h${w}l5-5H5Z`} fill="var(--partition-cap)"/>}
    <path d={`M0 ${h-3}h${w}`} stroke="var(--partition-end)" strokeWidth="3"/>
    {variant==='glass'&&<path d={`M0 ${h-rise}h${w}V${h}H0ZM${w/2} ${h-rise}V${h}`} fill="none" stroke="var(--partition-end)" strokeWidth="2.5"/>}
    {vertical&&<><path d={`M${w} ${-rise}v${h}l5-5v${-h}Z`} fill="var(--partition-end)"/><path d={`M0 ${-rise}v${h}h${w}v${-h}Z`} fill={variant==='glass'?'var(--glass-wall)':'var(--partition-cap)'} stroke="var(--partition-end)" strokeWidth="1.5"/></>}
  </g>
}
function Door({x,y,width=72}:{x:number;y:number;width?:number}){
  return <g transform={`translate(${x} ${y})`} data-layer="Architecture/Door/Open" pointerEvents="none">
    <rect width={width} height="12" rx="2" fill="var(--threshold)"/>
    <path d={`M0 12v${width}A${width} ${width} 0 0 0 ${width} 12`} fill="none" stroke="var(--partition-end)" strokeWidth="1.5" strokeDasharray="4 5" opacity=".58"/>
    <path d={`M0 12v${width-10}l8-4V8Z`} fill="var(--partition-cap)" stroke="var(--partition-end)" strokeWidth="2"/>
    <circle cx="5" cy={width-6} r="2.2" fill="var(--partition-end)"/>
  </g>
}
function Office({active,onSelect,pending,onInbox,play,shift}:{active:number;onSelect:(i:number)=>void;pending:number;onInbox:()=>void;play?:Playback;shift?:Shift}) {
  return <svg viewBox="0 0 1280 720" className="office-scene block w-full" aria-label="Illustrated office with five workstations, a lounge, a meeting area and your approval desk">
    <defs>
      <pattern id="floor" width="280" height="60" patternUnits="userSpaceOnUse" patternTransform="skewX(-18)"><rect width="280" height="60" className="office-plank"/><path className="office-grain" d="M0 0h280M0 20h280M0 40h280M78 0v20m114 0v20M37 40v20M27 9h36m87 21h25m30 21h52" fill="none"/></pattern>
      <linearGradient id="wood" x2="0" y2="1"><stop stopColor="#e3ba8b"/><stop offset="1" stopColor="#d2a674"/></linearGradient>
      <linearGradient id="upholstery" x2="0" y2="1"><stop stopColor="#f5ccc4"/><stop offset="1" stopColor="#db9d98"/></linearGradient>
      <linearGradient id="window-light" x2=".4" y2="1"><stop className="beam-stop" stopOpacity=".7"/><stop offset="1" className="beam-stop" stopOpacity="0"/></linearGradient>
      <linearGradient id="glass" x2="0" y2="1"><stop stopColor="#e1f3f7"/><stop offset="1" stopColor="#87b4c3"/></linearGradient>
      <radialGradient id="lamplight"><stop stopColor="#ffc46b" stopOpacity=".5"/><stop offset="1" stopColor="#ffc46b" stopOpacity="0"/></radialGradient>
      <radialGradient id="vignette" r=".68"><stop offset=".52" stopColor="#111b29" stopOpacity="0"/><stop offset="1" stopColor="#111b29" stopOpacity=".27"/></radialGradient>
      <filter id="ambient" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <g>
      <rect width="1280" height="720" fill="url(#floor)"/>
      <path d="M20 322h1240v56H20z" fill="var(--corridor)"/>
      <path d="M20 322h1240M20 378h1240" stroke="var(--threshold)" strokeWidth="2"/>
      <rect width="1280" height="118" fill="var(--wall)"/><path d="M0 118h1280" stroke="var(--tile)" strokeWidth="8"/>
      {[64,304,544,784,1024].map(x=><g key={x} data-layer="Architecture/Window/Double"><rect x={x} y="17" width="192" height="82" rx="11" fill="#7f99ad"/><rect className="window-glass" x={x+6} y="23" width="180" height="70" rx="7"/><path d={`M${x+96} 23v70m-90-22h180`} stroke="#7f99ad" strokeWidth="4"/><path d={`M${x+27} 54l22-23m3 23 20-21`} stroke="white" opacity=".35" strokeWidth="4" strokeLinecap="round"/><path fill="url(#window-light)" d={`M${x+6} 122h180L${x+108} 350H${x-65}Z`}/></g>)}
      <g data-layer="Zone/Lounge">
        <rect x="49" y="391" width="375" height="271" rx="42" fill="var(--lounge)"/><rect x="62" y="404" width="349" height="245" rx="34" stroke="#fff" opacity=".25" fill="none" strokeWidth="2"/>
        <g transform="translate(112 465) scale(1.62)"><Sofa x={0} y={0}/></g>
        <ellipse cx="215" cy="588" rx="77" ry="28" fill="#263746" opacity=".21" filter="url(#ambient)"/><ellipse cx="215" cy="578" rx="72" ry="30" fill="#af8258"/><ellipse cx="215" cy="568" rx="72" ry="30" fill="url(#wood)"/><rect x="193" y="558" width="30" height="17" rx="4" fill="#fff2dc"/><circle cx="239" cy="561" r="7" fill="#7b67a8"/>
        <g data-layer="Furniture/Water-Cooler" transform="translate(367 446)"><ellipse cx="14" cy="61" rx="25" ry="9" fill="#263746" opacity=".2" filter="url(#ambient)"/><rect y="18" width="29" height="46" rx="7" fill="#b5cad8"/><rect x="4" y="-5" width="21" height="27" rx="7" fill="#80bbd9"/><path d="M9 2v12" stroke="#d2efff" strokeWidth="3" strokeLinecap="round"/><rect x="6" y="30" width="17" height="14" rx="4" fill="#647f92"/><circle cx="14" cy="33" r="2" fill="#dcefff"/></g>
        <Plant x={73} y={609}/><Plant x={370} y={608}/><Lamp x={87} y={483}/>
        <foreignObject x="307" y="525" width="66" height="80"><button className="map-hit" aria-label="Select Rook in the lounge" onClick={()=>onSelect(4)}/></foreignObject>
      </g>
      <g data-layer="Zone/Handoff">
        <rect x="459" y="391" width="361" height="271" rx="42" fill="var(--rug)"/><rect x="472" y="404" width="335" height="245" rx="34" stroke="#fff" opacity=".25" fill="none" strokeWidth="2"/>
        <Shelf x={726} y={460}/><Plant x={482} y={602}/><Lamp x={759} y={614}/>
        {[[571,481],[663,481],[571,585],[663,585]].map(([x,y])=><g key={`${x}-${y}`}><ellipse cx={x} cy={y+10} rx="23" ry="12" fill="#263746" opacity=".19" filter="url(#ambient)"/><rect x={x-21} y={y-16} width="42" height="34" rx="12" fill="#6e9f9c"/><rect x={x-17} y={y-15} width="34" height="18" rx="8" fill="#9ac1b8"/></g>)}
        <rect x="534" y="509" width="166" height="76" rx="34" fill="#263746" opacity=".2" filter="url(#ambient)"/><rect x="534" y="507" width="166" height="69" rx="31" fill="#af8258"/><rect x="534" y="500" width="166" height="68" rx="30" fill="url(#wood)"/><rect x="597" y="517" width="40" height="26" rx="5" fill="#f8efe4"/><path d="M606 525h22m-22 7h15" stroke="#8b9eac" strokeWidth="3" strokeLinecap="round"/>
      </g>
      <g data-layer="Zone/Your-Desk">
        <rect x="855" y="391" width="377" height="271" rx="42" fill="var(--rug)"/><Plant x={1180} y={610}/><Lamp x={1181} y={485}/>
        <ellipse cx="1040" cy="593" rx="131" ry="38" fill="#263746" opacity=".23" filter="url(#ambient)"/><path d="M930 552v50m219-50v50" stroke="#64818f" strokeWidth="9" strokeLinecap="round"/>
        <path d="M945 487h208q24 0 12 21l-28 52q-6 10-21 10H919q-22 0-13-18l27-54q5-11 12-11Z" fill="url(#glass)" stroke="#e3f3f8" strokeWidth="3"/>
        <g data-layer="Furniture/Laptop"><rect x="1011" y="480" width="72" height="43" rx="6" fill="#31465b"/><rect x="1017" y="486" width="60" height="30" rx="3" fill="#83b7dc"/><path d="M1011 523h72l14 16h-98z" fill="#607f94"/><path d="M1040 531h17" stroke="#b8cfdd" strokeWidth="3" strokeLinecap="round"/></g>
        <g data-layer="Furniture/Inbox-Tray"><rect x="1100" y="515" width="43" height="30" rx="6" fill="#516979"/><rect x="1106" y="509" width="31" height="26" rx="3" fill="#faf3e5"/><path d="M1112 517h19m-19 6h13" stroke="#8293a2" strokeWidth="2" strokeLinecap="round"/></g>
        <foreignObject x="941" y="595" width="202" height="60"><button className={`approval-badge${pending?' is-pulsing':''}`} onClick={onInbox}>{pending} waiting for approval</button></foreignObject>
      </g>
      <g data-layer="Architecture/Cutaway">
        <Partition x={17} y={119} length={566} axis="vertical"/><Partition x={1245} y={119} length={566} axis="vertical"/>
        <Partition x={28} y={682} length={1217}/>
        <Partition x={431} y={382} length={300} axis="vertical"/>
        <Partition x={830} y={382} length={300} axis="vertical" variant="glass"/>
        <Partition x={32} y={382} length={237}/><Door x={269} y={382}/><Partition x={341} y={382} length={90}/>
        <Partition x={446} y={382} length={136} variant="glass"/><Door x={582} y={382}/><Partition x={654} y={382} length={176} variant="glass"/>
        <Partition x={845} y={382} length={158} variant="glass"/><Door x={1003} y={382}/><Partition x={1075} y={382} length={170} variant="glass"/>
      </g>
      <rect width="1280" height="720" fill="url(#vignette)" pointerEvents="none"/>
      <g fill="var(--ink)" fontSize="23" fontWeight="800"><text x="76" y="452">Staff lounge</text><text x="486" y="452">Meeting room</text><text x="883" y="452">Your desk</text></g>
      {crew.map((a,i)=><g className="live-workstation" key={a.role} transform={`translate(${a.x} 154)`}>
        <rect className="workstation-floor" width="190" height="158" rx="6" fill="var(--rug)" opacity=".8" strokeWidth="3"/>
        <Partition x={-19} y={-5} length={150} axis="vertical" variant="cubicle"/>
        <g transform="translate(14 12) scale(1.2)"><Desk x={0} y={0} variant={i}/></g>
        <g data-layer="Furniture/Task chair" transform="translate(95 111)"><ellipse cy="9" rx="26" ry="11" fill="#243746" opacity=".18"/><path d="M-17 11h34m-17-2v10" stroke="#54687b" strokeWidth="4" strokeLinecap="round"/><rect x="-21" y="-13" width="42" height="26" rx="11" fill="#526c83"/><rect x="-17" y="3" width="34" height="12" rx="6" fill="#7893a7"/></g>
        <text x="95" y="149" textAnchor="middle" fill="var(--ink)" fontSize="18" fontWeight="800">{a.name} · {a.role}</text>
        <foreignObject width="190" height="158"><button className="map-hit" aria-label={`Select ${a.name}, ${a.role}`} aria-pressed={active===i} onClick={()=>onSelect(i)}/></foreignObject>
      </g>)}
      <Partition x={1225} y={149} length={150} axis="vertical" variant="cubicle"/>
      {shift?<LiveActors shift={shift}/>:play&&<FlowActors play={play}/>}
      <g id="Paths" data-layer="Paths" display="none" aria-hidden="true" fill="none" stroke="#1b5fd1" strokeWidth="4">
        {routes.map((route,i)=><path key={crew[i].role} data-layer={`Paths/Lounge-To-${crew[i].role}`} d={pathData(route)}/>)}
        {crew.map(a=><path key={a.role} data-layer={`Paths/${a.role}/To-Corridor`} d={`M${a.x+95} 313V350`}/>)}
        <path data-layer="Paths/Main-Corridor" d="M160 350H1120"/><path data-layer="Paths/Corridor-To-Lounge" d="M310 350v68q0 24 24 32v62"/><path data-layer="Paths/Corridor-To-Handoff" d="M624 350v92"/><path data-layer="Paths/Corridor-To-Your-Office" d="M1044 350v103"/>
      </g>
    </g>
  </svg>
}

export function HandoffReference() {
  const [active,setActive]=useState(-1)
  const [tab,setTab]=useState('Dashboard')
  const [page,setPage]=useState('App Screens')
  const [zoom,setZoom]=useState(100)
  const [dark,setDark]=useState(false)
  const [videos,setVideos]=useState(()=>[...approvalSeed.map(title=>demoVideo(title)),demoVideo('An office after dark','Posted')])
  const pending=videos.filter(v=>v.stage==='Waiting for approval')
  const play=useOfficeFlow(()=>setVideos(list=>list.some(v=>v.id===reviewTitle)?list.map(v=>v.id===reviewTitle&&v.stage!=='Waiting for approval'?{...v,stage:'Waiting for approval',log:[...v.log,event('Demo cut submitted for review')]}:v):[...list,demoVideo(reviewTitle)]))
  function decide(id:string,stage:Stage,notes=''){
    const video=videos.find(v=>v.id===id)
    if(!video||(stage==='Posted'&&video.cost>video.cap))return
    setVideos(list=>list.map(v=>v.id===id?{...v,stage,log:[...v.log,event(`${stage==='Posted'?'Approved and posted (demo)':stage}${notes?`: ${notes}`:''}`)]}:v))
    if(stage==='Posted'){if(page==='App Screens')setTab('Dashboard');play.start('Approved And Posted')}
  }
  function create(video:Video){
    setVideos(list=>[...list,video])
    setTab('Dashboard')
    play.start('New Brief')
  }
  function startFlow(name:Flow){
    if(name==='Approved And Posted'&&pending.length)decide((pending.find(v=>v.id===reviewTitle)??pending[0]).id,'Posted')
    else play.start(name)
  }
  const agent=crew[active]
  const officeMap=<section className="card min-w-0" aria-label="Office map">
    <div className="panel-head"><div><h2>Office map</h2><p>Select a workstation to meet the crew.</p></div><span className="tag">Floor 01</span></div>
    <div className="map office-map"><div style={{width:`${zoom}%`}}><Office active={active} onSelect={setActive} pending={pending.length} onInbox={()=>{setPage('App Screens');setTab('Approval inbox')}} play={play}/></div></div>
    <div className="map-foot"><span>1280 × 720 office frame</span><div className="flex items-center gap-2"><button aria-label="Zoom out" disabled={zoom<=100} onClick={()=>setZoom(z=>z-25)}>−</button><span>{zoom}%</span><button aria-label="Zoom in" disabled={zoom>=150} onClick={()=>setZoom(z=>z+25)}>+</button></div></div>
  </section>
  return <div className="studio min-h-screen" data-theme={dark?'dark':'light'}>
    <header className="top"><div className="shell flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><div className="brand-icon" aria-hidden="true">▦</div><div className="text-xl font-extrabold tracking-tight">Nightshift Studio</div></div>
      <nav aria-label="Handoff pages" className="flex flex-wrap gap-1">{['Cast','Workstations','Office','Prototype','App Screens','Specs'].map(t=><button key={t} className="nav" aria-pressed={page===t} onClick={()=>setPage(t)}>{t}</button>)}</nav>
      <div className="flex items-center gap-2"><span className="pill"><i/> Studio online</span><button className="nav theme-toggle" aria-pressed={dark} onClick={()=>setDark(d=>!d)}>Night mode</button></div>
    </div></header>
    <main className="shell py-8">
      {page==='App Screens'&&<nav aria-label="App screens" className="card mb-5 flex flex-wrap gap-1 p-2">{['Dashboard','New brief','Approval inbox','Posted history'].map(t=><button key={t} className="nav" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>}
      <div className="mb-6"><p className="eyebrow">Nightshift HQ / {page}</p><h1 className="mt-1 spec-title tracking-tight">{page==='App Screens'?tab:page}</h1></div>
      {page==='Specs'?<Specs/>:page==='Cast'?<Cast/>:page==='Office'?officeMap:page==='Prototype'?<><FlowControls play={play} onStart={startFlow}/>{officeMap}</>:page==='Workstations'?<div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-3">{crew.map((a,i)=><article className="card production-form" key={a.role}><h2 className="font-extrabold">{a.role}</h2><svg viewBox="0 -6 145 78" className="w-full" aria-label={`${a.role} desk`}><defs><linearGradient id={`wood-${i}`}><stop stopColor="#e3ba8b"/><stop offset="1" stopColor="#d2a674"/></linearGradient></defs><Desk x={5} y={1} variant={i} wood={`wood-${i}`}/></svg><p className="text-sm">{a.name} · {a.task}</p></article>)}</div>:tab==='New brief'?<Brief onCreate={create}/>:tab==='Approval inbox'?<Approval videos={pending} onDecide={decide}/>:tab==='Posted history'?<History videos={videos.filter(v=>v.stage==='Posted')}/>:<div className="dashboard-layout">
        <aside className="flex min-w-0 flex-col gap-4">
          <section className="card"><div className="panel-head"><div><h2>Your team</h2><p>{crew.length} online</p></div></div>
          <div className="px-3 pb-3">{crew.map((a,i)=><button key={a.name} className="person" aria-pressed={active===i} onClick={()=>setActive(active===i?-1:i)}><span className="avatar" style={{background:`${a.shirt}45`}}><Character actor={a} size={34}/></span><span className="grow"><b>{a.name}</b><small>{a.role} · {a.status}</small></span></button>)}</div></section>
          {agent&&<section className="card p-4" aria-live="polite"><h2 className="font-extrabold">{agent.name} · {agent.role}</h2><p className="mt-1 text-sm text-[#535e68]">{agent.task}</p></section>}
          <button className="action" onClick={()=>setTab('Approval inbox')}>Open inbox · {pending.length} waiting</button>
        </aside>
        <div className="dashboard-main">
        {officeMap}
        <section className="card p-4" aria-label="Pipeline stages"><h2 className="mb-2 font-extrabold">Pipeline stages</h2><ol className="flex flex-wrap gap-2">{pipeline.map((stage,i)=><li className="board-count" key={stage}>{i+1}. {stage}</li>)}</ol></section>
        <TaskBoard videos={videos} onBrief={()=>setTab('New brief')} onReview={()=>setTab('Approval inbox')} onSubmit={id=>decide(id,'Waiting for approval')}/>
        <FlowControls play={play} onStart={startFlow}/>
        </div>
      </div>}
      <footer className="mt-5 flex flex-wrap justify-between gap-2 text-sm text-[#535e68]"><span>Nightshift Studio · Office simulation</span><span>Demo workspace · Session only</span></footer>
    </main>
  </div>
}

function toStudioJob(job:ApiJob):StudioJob{
  const format=job.length_seconds===30?'Short clip':job.length_seconds===45?'Product promo':job.length_seconds===60?'Explainer':`${job.length_seconds}s video`
  return {
    id:String(job.id),
    topic:job.topic,
    nicheLink:job.reference_url??'',
    format,
    lengthSeconds:job.length_seconds,
    budgetCap:job.budget_cap_usd,
    platforms:job.platforms,
    status:job.status,
    stage:Math.min(job.stage,stages.length-1),
    cost:job.cost_usd,
    title:job.title??job.topic,
    scenes:job.scenes??[],
    captions:job.copy??{},
    notes:job.notes??'',
    log:(job.logs??[]).slice().reverse().map(entry=>({text:entry.message,at:entry.ts*1000})),
  }
}

function toOfficeEvent(event:ApiEvent,job?:ApiJob):OfficeEvent|undefined{
  const common={jobId:String(event.job_id),...(event.role?{role:event.role}:{}),...(event.text?{text:event.text}:{})}
  const stage=event.stage===undefined?undefined:Math.min(event.stage,stages.length-1)
  switch(event.type){
    case 'brief_received':
      if(!job)return undefined
      return {type:'brief_received',...common,job:toStudioJob(job)}
    case 'stage_done':
      return event.stage===stages.length
        ?{type:'stage_done',...common}
        :{type:'stage_done',...common,status:'working',stage:event.stage}
    case 'ready_for_review':
      return {type:'ready_for_review',...common,status:'review',stage:stages.length-1}
    case 'approved':
      return {type:'approved',...common,status:'posting',stage}
    case 'changes_requested':
      return {type:'changes_requested',...common,status:'working',stage:1,notes:event.text}
    case 'rejected':
      return {type:'rejected',...common,status:'rejected',stage}
    case 'budget_stop':
      return {type:'budget_stop',...common,status:'rejected',stage}
    case 'posted':
    case 'post_failed':
      return {type:'posted',...common,status:'posting',stage}
    case 'published':
      return {type:'published',...common,status:'published',stage}
    case 'error':
      return {type:'error',...common,status:'rejected',stage}
    default:
      return undefined
  }
}

export default function App(){
  const [dark,setDark]=useState(false)
  const [active,setActive]=useState(-1)
  const [auto,setAuto]=useState(false)
  const [demoMode,setDemoMode]=useState(false)
  const [streamStatus,setStreamStatus]=useState<StreamStatus>('connecting')
  const [streamError,setStreamError]=useState('')
  const [tab,setTab]=useState('Dashboard')
  const {shift,jobs}=useOfficeJob(demoMode&&auto)
  useEffect(()=>{
    if(demoMode){
      setStreamStatus('connecting')
      return
    }

    let eventQueue=Promise.resolve()
    const reportError=(cause:unknown)=>{
      setStreamError(cause instanceof Error?cause.message:'Unexpected backend error.')
    }
    let close=()=>{}
    try{
      close=connectToEventStream((event)=>{
        eventQueue=eventQueue.then(async()=>{
          const job=event.type==='brief_received'?await getJob(event.job_id):undefined
          const officeEvent=toOfficeEvent(event,job)
          if(officeEvent)applyEvent(officeEvent)
        }).catch(reportError)
      },status=>{
        setStreamStatus(status)
        if(status==='connected')setStreamError('')
      },reportError)
    }catch(cause){
      setStreamStatus('reconnecting')
      reportError(cause)
    }
    return close
  },[demoMode])
  const {job}=shift
  const reviews=jobs.filter(j=>j.status==='review')
  const pending=reviews.length
  const worker=crew[owner(job)]
  const posting=jobs.some(j=>j.status==='posting')
  const dashboard=()=>setTab('Dashboard')
  const brief=()=>setTab('New brief')
  const inbox=()=>setTab('Approval inbox')
  return <div className="studio min-h-screen" data-theme={dark?'dark':'light'}>
    <header className="top"><div className="shell flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><div className="brand-icon" aria-hidden="true">▦</div><span className="text-xl font-extrabold tracking-tight">Nightshift Studio</span></div>
      <nav className="flex flex-wrap gap-1" aria-label="Studio pages">{['Dashboard','New brief','Approval inbox','Posted history','Cast'].map(page=><button key={page} className="nav" aria-current={page===tab?'page':undefined} aria-pressed={page===tab} onClick={()=>setTab(page)}>{page}</button>)}</nav>
      <div className="flex flex-wrap items-center gap-2"><span className="pill" role="status" aria-live="polite"><i/>{demoMode?'Demo mode':streamStatus==='connected'?'Backend connected':streamStatus==='reconnecting'?'Reconnecting...':'Connecting...'}</span><label className="nav flex cursor-pointer items-center gap-2"><input type="checkbox" checked={demoMode} onChange={e=>{setDemoMode(e.target.checked);setAuto(false);applyEvent({type:'reset'})}}/>Demo mode</label><button className="nav theme-toggle" aria-pressed={dark} onClick={()=>setDark(v=>!v)}>Night mode</button></div>
    </div></header>
    <main className="shell py-6">
      <div className="mb-4"><p className="eyebrow">Nightshift HQ</p><h1 className="spec-title mt-1 tracking-tight">{tab}</h1>{tab==='Dashboard'&&<p className="mt-2 max-w-2xl text-sm opacity-80">I'm building Nightshift Studio to take my video ideas from brief to review, with final approval always in my hands.</p>}</div>
      {streamError&&!demoMode&&<p role="alert" className="workspace-state mb-4">{streamError}</p>}
      {tab==='New brief'?<NewBrief demoMode={demoMode} onSent={dashboard}/>:tab==='Approval inbox'?<Inbox jobs={reviews} busy={posting} onApproved={dashboard} onBrief={brief}/>:tab==='Posted history'?<PostedHistory jobs={jobs.filter(j=>j.status==='published'||j.status==='rejected')}/>:tab==='Cast'?<Cast/>:
      <div className="dashboard-layout">
        <aside className="card min-w-0"><div className="panel-head"><div><h2>Your team</h2><p>{crew.length} online</p></div></div><div className="px-3 pb-3">{crew.map((a,i)=>{
          const working=owner(job)===i, reviewing=job.status==='review'&&i===3
          return <button key={a.name} className="person" aria-pressed={active===i} onClick={()=>setActive(i)}><span className="avatar" style={{background:`${a.shirt}45`}}><Character actor={a} size={34}/></span><span className="min-w-0 grow"><b>{a.name}</b><small>{a.role}</small><small>{working?posting?'Upload video':stages[job.stage].name:reviewing?'Deliver final cut':'On break'}</small></span><span className="team-chip">{working?posting?'Posting':'Working':reviewing?'Review':'Idle'}</span></button>
        })}</div></aside>
        <div className="dashboard-main">
      <section className="card py-3" aria-label="Live office">
        <div className="panel-head pt-0"><div><h2>Office</h2><p>Floor 01 · {pending} waiting for approval</p></div><button className="action" onClick={inbox}>Open inbox</button></div>
        <div className="map office-map"><div><Office active={active} onSelect={i=>setActive(a=>a===i?-1:i)} pending={pending} onInbox={inbox} shift={shift}/></div></div>
        <p className="px-4 pt-3 text-sm">{active<0?'Select a workstation to identify its employee.':`${crew[active].name} · ${crew[active].role}`}</p>
      </section>
      {demoMode&&<details className="card px-3 pb-2">
        <summary className="history-summary">Demo controls</summary>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-extrabold">Studio controls</h2><p className="text-sm" role="status"><span className="font-bold capitalize">{job.status}</span> · {job.stage+1}/6 {stages[job.stage].name}{worker?` · ${worker.name}`:''}</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="action primary" disabled={!['idle','published','rejected'].includes(job.status)} onClick={()=>applyEvent({type:'brief_received'})}>New brief</button>
          <button className="action" disabled={job.status!=='working'} onClick={()=>applyEvent({type:'stage_done'})}>Next stage</button>
          <button className="action" disabled={!pending||posting} onClick={()=>applyEvent({type:'approved',jobId:reviews[0]?.id})}>Approve</button>
          <button className="action" disabled={!pending} onClick={()=>applyEvent({type:'changes_requested',jobId:reviews[0]?.id})}>Request changes</button>
          <button className="action danger" disabled={!pending} onClick={()=>applyEvent({type:'rejected',jobId:reviews[0]?.id})}>Reject</button>
          <button className="action" disabled={job.status==='idle'&&!auto} onClick={()=>{setAuto(false);applyEvent({type:'reset'})}}>Reset</button>
          <label className="auto-control"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Auto-play</label>
        </div>
      </details>}
      <JobBoard jobs={jobs} onInbox={inbox} onBrief={brief}/>
        </div>
      </div>}
      <footer className="mt-5 text-sm">{demoMode?'Demo workspace · Session only · No videos are generated or published externally.':'Backend-connected workspace · Nothing posts without recorded approval.'}</footer>
    </main>
  </div>
}
