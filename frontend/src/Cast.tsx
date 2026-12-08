import {useState} from 'react'
import {VectorFigure} from './VectorCharacter'

export const actors=[
  {name:'Milo',role:'Researcher',shirt:'#f18547',hair:'#633c29',skin:'#efb994',accessory:'Glasses',stage:'#f9e9da'},
  {name:'Pip',role:'Scriptwriter',shirt:'#4c8ef4',hair:'#f4ce55',skin:'#f8d1ae',accessory:'Notebook',stage:'#e6eefb'},
  {name:'Nova',role:'Editor',shirt:'#a477db',hair:'#242940',skin:'#bc7955',accessory:'Headphones',stage:'#eee6f7'},
  {name:'Jun',role:'Social manager',shirt:'#2f9b72',hair:'#a34c38',skin:'#794631',accessory:'Phone',stage:'#e2f0e8'},
  {name:'Rook',role:'Publisher',shirt:'#d1495b',hair:'#704630',skin:'#efbf9f',accessory:'Cap & lanyard',stage:'#f8e5e5'},
] as const
export const poses={'Idle':2,'Walk Down':6,'Walk Up':6,'Walk Left':6,'Walk Right':6,'Talking':2,'Typing':2,'Thinking':1,'Celebrate':1,'Blink':1}
const frameTotal=Object.values(poses).reduce((total,count)=>total+count,0)
type Pose=keyof typeof poses
type Actor=typeof actors[number]
const statuses={
  Idle:['#edf0f2','#40505e','#617280'],
  Working:['#e4edff','#184a9e','#1b5fd1'],
  'Waiting for approval':['#fff1cd','#694809','#a6700c'],
  Done:['#e2f2e8','#215b3c','#1f7a4d'],
} as const
type Status=keyof typeof statuses

export function NameTag({name}:{name:string}){
  return <span data-layer="UI/NameTag/Default" className="rounded-md bg-[#22303d] px-3 py-1 text-sm font-bold text-white">{name}</span>
}
export function StatusChip({status}:{status:Status}){
  const [background,color,dot]=statuses[status]
  return <span data-layer={`UI/StatusChip/${status}`} style={{background,color}} className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-bold"><span className="size-2 shrink-0 rounded-full" style={{background:dot}}/>{status}</span>
}
export function Character({actor,pose='Idle',frame=1,size=72}:{actor:Actor;pose?:Pose;frame?:number;size?:number}){
  return <svg width={size} height={size} viewBox="0 0 64 90" role="img" aria-label={`${actor.name}, ${pose}, frame ${frame}`}><VectorFigure actor={actor} pose={pose} frame={frame}/></svg>
}

export default function Cast(){
  const [pose,setPose]=useState<Pose>('Idle')
  const [frame,setFrame]=useState(1)
  const [status,setStatus]=useState<Status>('Working')
  return <section aria-label="Cast sprite library" className="space-y-5">
    <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
      <div><h2 className="text-xl font-extrabold">Character library</h2><p className="text-sm text-[#535e68]">Five vector characters · {frameTotal} frames each</p></div>
      <label className="flex flex-wrap items-center gap-2 text-sm font-bold">Preview status
        <select value={status} onChange={e=>setStatus(e.target.value as Status)} className="min-h-11 rounded-lg border border-[#a7b1b7] bg-white px-3 focus-visible:outline-2 focus-visible:outline-[#1b5fd1]">{Object.keys(statuses).map(s=><option key={s}>{s}</option>)}</select>
      </label>
    </div>
    <div className="card p-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Sprite pose">{(Object.keys(poses) as Pose[]).map(p=><button key={p} className="nav border border-[#d9ddd9]" aria-pressed={pose===p} onClick={()=>{setPose(p);setFrame(1)}}>{p}</button>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Sprite frame"><span className="mr-2 text-sm font-bold">Frame</span>{Array.from({length:poses[pose]},(_,i)=><button key={i} className="nav min-w-11 border border-[#d9ddd9]" aria-label={`Frame ${i+1}${pose==='Talking'?i===0?', mouth closed':', mouth open':''}`} aria-pressed={frame===i+1} onClick={()=>setFrame(i+1)}>{String(i+1).padStart(2,'0')}</button>)}</div>
    </div>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-3">
      {actors.map(actor=><article key={actor.role} className="card overflow-hidden">
        <div className="cast-stage grid min-h-48 place-items-center content-center gap-3" style={{backgroundColor:actor.stage}}><Character actor={actor} pose={pose} frame={frame} size={126}/><NameTag name={actor.name}/></div>
        <div className="space-y-2 p-3"><div><h3 className="font-extrabold">{actor.role}</h3><p className="text-sm text-[#535e68]">{actor.accessory}</p></div><StatusChip status={status}/></div>
      </article>)}
    </div>
  </section>
}
