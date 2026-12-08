import {useEffect,useState} from 'react'
import {actors} from './Cast'
import {VectorFigure} from './VectorCharacter'
import {deskPoint} from './OfficeFlows'

export const stages=[
  {name:'Research',owner:0,line:'Research is ready.'},
  {name:'Script',owner:1,line:"Script’s written."},
  {name:'Scene plan',owner:1,line:'Scene plan is ready.'},
  {name:'Assets',owner:2,line:'Assets are assembled.'},
  {name:'Render',owner:2,line:'The render is done.'},
  {name:'Titles and captions',owner:3,line:'Captions are finished.'},
] as const
type Status='idle'|'working'|'review'|'posting'|'published'|'rejected'
type Job={status:Status;stage:number}
export type BriefInput={topic:string;nicheLink:string;format:string;lengthSeconds:number;budgetCap:number;platforms:string[]}
export type StudioJob=BriefInput & {id:string;status:Exclude<Status,'idle'>;stage:number;cost:number;title:string;scenes:string[];captions:Record<string,string>;notes:string;log:{text:string;at:number}[]}
export type OfficeEvent={type:'brief_received'|'stage_done'|'ready_for_review'|'approved'|'changes_requested'|'rejected'|'posted'|'published'|'budget_stop'|'error'|'reset';role?:string;text?:string;status?:Status;stage?:number;jobId?:string;brief?:BriefInput;job?:StudioJob;notes?:string}
type Point=[number,number]
export type Shift={job:Job;previous:Job;at:number;event:OfficeEvent|null;posted:number;postedAt:number;from?:Point[]}
export const platforms=['YouTube','Facebook','TikTok'] as const
export const transitionMs=1850
const walkingSpeed=0.2
const minimumWalkMs=650
const initialJob:Job={status:'idle',stage:0}
const initial:Shift={job:initialJob,previous:initialJob,at:0,event:null,posted:0,postedAt:0}
const channel=new EventTarget()
// Integration entry point: UI controls, timers and external adapters use this same event path.
export function applyEvent(event:OfficeEvent){
  channel.dispatchEvent(new CustomEvent('office-event',{detail:event}))
}
export function owner(job:Job){return job.status==='working'?stages[job.stage].owner:job.status==='posting'?4:-1}
function update(s:Shift,event:OfficeEvent):Shift{
  const {job}=s, now=performance.now()
  let next:Job
  switch(event.type){
    case 'reset':next=initialJob;break
    case 'brief_received':
      if(!['idle','published','rejected'].includes(job.status))return s
      next={status:'working',stage:0};break
    case 'stage_done':
      if(job.status!=='working')return s
      next=job.stage===5?{status:'review',stage:5}:{status:'working',stage:job.stage+1};break
    case 'ready_for_review':
      if(job.status!=='working'||job.stage!==5)return s
      next={status:'review',stage:5};break
    case 'approved':
      if(job.status!=='review')return s
      next={...job,status:'posting'};break
    case 'changes_requested':
      if(job.status!=='review')return s
      next={status:'working',stage:1};break
    case 'rejected':
      if(job.status!=='review')return s
      next={...job,status:'rejected'};break
    case 'budget_stop':
    case 'error':
      if(job.status!=='working'&&job.status!=='posting')return s
      next={...job,status:'rejected'};break
    case 'posted':
      if(job.status!=='posting'||s.posted>=platforms.length)return s
      return {...s,posted:s.posted+1,postedAt:now,event}
    case 'published':
      if(job.status!=='posting')return s
      next={...job,status:'published'};break
  }
  if((event.status!==undefined&&event.status!==next.status)||(event.stage!==undefined&&event.stage!==next.stage))return s
  return {job:next,previous:job,at:now,event,posted:0,postedAt:0,from:actors.map((_,i)=>position(s,i,now,window.matchMedia('(prefers-reduced-motion: reduce)').matches).point)}
}
export function useOfficeJob(auto:boolean){
  const [{shift,jobs,focus},setStore]=useState<{shift:Shift;jobs:StudioJob[];focus:string|null}>({shift:initial,jobs:[],focus:null})
  useEffect(()=>{
    const listener=(e:Event)=>{
      const event=(e as CustomEvent<OfficeEvent>).detail
      setStore(s=>{
        const now=Date.now()
        const project=(job:StudioJob,next:Shift)=>({...next,job:{status:job.status,stage:job.stage}})
        const current=s.jobs.find(j=>j.id===(event.jobId??s.focus))
        const schedule=(jobs:StudioJob[],preferred?:StudioJob,next?:Shift)=>{
          const active=jobs.find(j=>j.status==='posting')??preferred??jobs.find(j=>j.status==='working')??jobs.find(j=>j.status==='review')
          if(!active)return {jobs,focus:null,shift:next??update(s.shift,{type:'reset'})}
          if(next&&active.id===current?.id&&active.id===s.focus)return {jobs,focus:active.id,shift:project(active,next)}
          if(active.id===s.focus)return {...s,jobs}
          const at=performance.now()
          return {jobs,focus:active.id,shift:project(active,{...initial,previous:s.shift.job,at,event,from:actors.map((_,i)=>position(s.shift,i,at,window.matchMedia('(prefers-reduced-motion: reduce)').matches).point)})}
        }
        if(event.type==='reset')return {jobs:s.jobs.filter(j=>j.status==='published'||j.status==='rejected'),focus:null,shift:update(s.shift,event)}
        if(event.type==='brief_received'){
          const brief=event.brief??{topic:'A night at the studio',nicheLink:'https://example.com/studio',format:'Short clip',lengthSeconds:30,budgetCap:5,platforms:['YouTube','Facebook','TikTok']}
          const job:StudioJob=event.job?{...event.job,id:event.jobId??event.job.id}:{...brief,id:event.jobId??crypto.randomUUID(),title:brief.topic,status:'working',stage:0,cost:0,scenes:[],captions:{},notes:'',log:[{text:'Brief received · Studying the link',at:now}]}
          return schedule([...s.jobs,job],s.jobs.find(j=>j.id===s.focus&&j.status==='working')??job)
        }
        if(!current||event.type==='approved'&&s.jobs.some(j=>j.status==='posting'))return s
        const base=current.id===s.focus?s.shift:{...initial,job:{status:current.status,stage:current.stage}}
        const selectedPlatforms=current.platforms
        if(event.type==='posted'&&base.posted>=selectedPlatforms.length)return s
        const message=event.type==='posted'?event.text??`Posted to ${selectedPlatforms[base.posted]}!`:event.text
        let next=update(base,{...event,text:message})
        if(next===base)return s
        const spent=event.type==='stage_done'?Math.round((current.cost+current.lengthSeconds*.02+(current.platforms.length-1)*.06)*100)/100:current.cost
        const capReached=spent>current.budgetCap
        if(capReached)next={...next,job:{status:'rejected',stage:current.stage}}
        const status=next.job.status as StudioJob['status']
        const log=capReached?'Budget cap reached':message??(event.type==='stage_done'?`${stages[current.stage].name} completed`:{approved:'Approved for posting',changes_requested:'Changes requested',rejected:'Rejected',ready_for_review:'Ready for review',published:'Published',posted:'Posted',budget_stop:'Budget cap reached',error:'Backend error'}[event.type])
        const job:StudioJob={...current,status,stage:next.job.stage,cost:capReached?current.cost:spent,notes:event.notes??current.notes,log:[...current.log,{text:log,at:now}],...(status==='review'?{scenes:[`Opening: ${current.topic}`,'Main story','Closing call to action'],captions:Object.fromEntries(current.platforms.map(p=>[p,`${current.topic} ${p==='TikTok'?'#NightshiftStudio':'— from Nightshift Studio.'}`]))}:{})}
        const jobs=s.jobs.map(j=>j.id===job.id?job:j)
        if((status==='published'||status==='rejected')&&current.id===s.focus){
          return {jobs,focus:job.id,shift:project(job,next)}
        }
        if(status==='rejected')return {...s,jobs}
        return schedule(jobs,job,next)
      })
    }
    channel.addEventListener('office-event',listener)
    return ()=>channel.removeEventListener('office-event',listener)
  },[])
  useEffect(()=>{
    const {job,posted,at,postedAt}=shift
    let event:OfficeEvent|undefined, delay=0
    if(auto&&job.status==='working'){event={type:'stage_done'};delay=2000}
    if(job.status==='posting'){
      event={type:posted<(jobs.find(j=>j.id===focus)?.platforms.length??platforms.length)?'posted':'published'}
      delay=Math.max(0,(posted?postedAt+1550:at+transitionMs+350)-performance.now())
    }
    if(!event)return
    const timer=window.setTimeout(()=>applyEvent(event),delay)
    return ()=>window.clearTimeout(timer)
  },[shift,auto,jobs,focus])
  useEffect(()=>{
    if(shift.job.status!=='published'&&shift.job.status!=='rejected')return
    const next=jobs.find(j=>j.status==='working')??jobs.find(j=>j.status==='review')
    if(!next)return
    const timer=window.setTimeout(()=>setStore(s=>s.shift!==shift?s:{...s,focus:next.id,shift:{...initial,previous:{status:'idle',stage:0},job:{status:next.status,stage:next.stage},at:performance.now(),event:{type:'stage_done'}}}),3300)
    return ()=>window.clearTimeout(timer)
  },[shift,jobs])
  return {shift,jobs,focus}
}

const lounge:Point[]=[[94,554],[122,622],[310,610],[361,542],[364,615]]
const loungeGate:Point[]=[[312,350],[310,409],[334,488]]
const review:Point=[910,618]
const reviewGate:Point[]=[[1040,350],[1040,416],[978,445],[884,469],[882,613]]
const meeting:Point[]=[[594,463],[654,463]]
const meetGate:Point[]=[[623,350],[626,414]]
const desk=(i:number):Point=>[deskPoint(i)[0],283]
const atDesk=(j:Job,i:number)=>owner(j)===i
const inReview=(j:Job,i:number)=>j.status==='review'&&i===3
const atLounge=(j:Job,i:number)=>!atDesk(j,i)&&!inReview(j,i)&&!(j.status==='published'&&i===4)
const chatPair=(j:Job)=>actors.map((_,i)=>i).filter(i=>atLounge(j,i)).slice(0,2)
function goal(j:Job,i:number):Point{
  return atDesk(j,i)||j.status==='published'&&i===4?desk(i):inReview(j,i)?review:lounge[i]
}
function exits(j:Job,i:number):Point[]{
  if(atDesk(j,i)||j.status==='published'&&i===4)return [[desk(i)[0],350]]
  if(inReview(j,i))return [...reviewGate].reverse()
  return [[lounge[i][0],609],[336,609],...loungeGate.slice().reverse()]
}
function pathLength(points:Point[]){
  return points.slice(1).reduce((total,[x,y],i)=>total+Math.hypot(x-points[i][0],y-points[i][1]),0)
}
function walkDuration(points:Point[]){return Math.max(minimumWalkMs,pathLength(points)/walkingSpeed)}
function traverse(points:Point[],t:number){
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]))
  const total=lengths.reduce((a,b)=>a+b,0)
  let distance=Math.max(0,t)*total
  for(let i=0;i<lengths.length;i++){
    const [x,y]=points[i],[nx,ny]=points[i+1],dx=nx-x,dy=ny-y,len=lengths[i]
    if(distance<len)return {point:[x+dx*distance/len,y+dy*distance/len] as Point,dir:Math.abs(dx)>Math.abs(dy)?dx>0?'Right':'Left':dy>0?'Down':'Up',moving:true}
    distance-=len
  }
  return {point:points[points.length-1],dir:'Down',moving:false}
}
const stationary=(point:Point)=>({point,dir:'Down',moving:false})
function position(s:Shift,i:number,now:number,still:boolean){
  const {job,previous,at,from}=s
  const elapsed=Math.max(0,now-at)
  const start=from?.[i]??goal(previous,i), end=goal(job,i)
  if(job.status==='published'&&i===4){
    if(elapsed<1300)return stationary(start)
    const route:Point[]=[start,...exits(job,i),...exits(initialJob,i).reverse(),lounge[i]]
    return still?stationary(lounge[i]):traverse(route,(elapsed-1300)/walkDuration(route))
  }
  const sameDesk=atDesk(job,i)&&atDesk(previous,i)
  if(!sameDesk&&s.event&&!(atLounge(job,i)&&atLounge(previous,i))){
    const handoff=job.status==='working'&&previous.status==='working'&&owner(job)!==owner(previous)&&(atDesk(job,i)||atDesk(previous,i))
    if(handoff){
      const spot=meeting[atDesk(job,i)?1:0]
      const toMeeting:Point[]=[start,...exits(previous,i),...meetGate,spot]
      const fromMeeting:Point[]=[spot,...meetGate.slice().reverse(),...exits(job,i).reverse(),end]
      const toMeetingMs=walkDuration(toMeeting), pauseMs=315
      if(elapsed<toMeetingMs)return still?stationary(spot):traverse(toMeeting,elapsed/toMeetingMs)
      if(elapsed<toMeetingMs+pauseMs)return stationary(spot)
      return still?stationary(end):traverse(fromMeeting,(elapsed-toMeetingMs-pauseMs)/walkDuration(fromMeeting))
    }
    const route:Point[]=[start,...exits(previous,i),...exits(job,i).reverse(),end]
    return still?stationary(end):traverse(route,elapsed/walkDuration(route))
  }
  if(!atLounge(job,i))return stationary(end)
  const pairIndex=chatPair(job).indexOf(i), chat=now%12000
  if(pairIndex>=0&&chat>=6100&&chat<12000){
    const spot:Point=[165+pairIndex*67,636]
    if(chat<7800)return still?stationary(end):traverse([end,[end[0],636],spot],(chat-6100)/1700)
    if(chat<11100)return stationary(spot)
    return still?stationary(end):traverse([spot,[end[0],636],end],(chat-11100)/900)
  }
  if(still)return stationary(end)
  const clock=(now+i*120)%12000
  const [x,y]=end
  const walkWindow=pairIndex>=0?5900:7000
  return clock<walkWindow?traverse([end,[x+(i%2?9:-9),y+12],end],clock/walkWindow):stationary(end)
}

function Monitor({i,posted}:{i:number;posted:number}){
  const x=desk(i)[0]+1
  return <g transform={`translate(${x} 178)`} data-layer={`Monitor/${actors[i].role}`}>
    <ellipse rx="42" ry="24" fill="#6ee7ff" opacity=".45" filter="url(#ambient)"/>
    <rect x="-23" y="-15" width="46" height="28" rx="4" fill="#26425e" stroke="#96e9ff" strokeWidth="2"/>
    {i===0?<><rect x="-17" y="-10" width="34" height="5" rx="2" fill="#b8dafa"/><path d="M-16-1h25m-25 5h15m-15 5h28" stroke="#77d9f2" strokeWidth="2"/></>:i===1?<path d="M-15-9h21m-21 5h29m-29 5h26m-26 5h16" stroke="#e8ebff" strokeWidth="1.8"/>:i===2?<>{[0,1,2].map(n=><rect key={n} x={-17+n*4} y={-9+n*6} width={22+n*2} height="4" rx="1" fill={['#b19deb','#76d9ce','#edbc79'][n]}/>)}<path d="M3-11V10" stroke="#fff" strokeWidth="1"/></>:i===3?<>{[-10,0,10].map((n,k)=><rect key={n} x={-17+k*4} y={n-2} width={27-k*2} height="5" rx="2" fill={['#8be3c7','#efcd89','#a9c5f9'][k]}/>)}</>:<>
      {['▶','f','♪'].map((icon,k)=><g key={icon}><circle cx={-13+k*13} cy="-5" r="5" fill={['#ce3849','#286acf','#344454'][k]}/><text x={-13+k*13} y="-2.5" textAnchor="middle" fontSize="7" fill="#fff">{icon}</text></g>)}
      <rect x="-17" y="5" width="34" height="4" rx="2" fill="#506c88"/><rect x="-17" y="5" width={4+posted*10} height="4" rx="2" fill="#8be3c7"/>
    </>}
  </g>
}
function Bubble({x,y,text,opacity}:{x:number;y:number;text:string;opacity:number}){
  const width=Math.max(116,Math.min(330,text.length*8.5+24))
  return <g opacity={opacity} transform={`translate(${Math.max(width/2+12,Math.min(1268-width/2,x))} ${y-106})`}><rect x={-width/2} y="-31" width={width} height="30" rx="10" fill="#fff" stroke="#b4c6d7"/><path d="m-5-3 5 8 6-8" fill="#fff"/><text textAnchor="middle" y="-11" fill="#2a3947" fontWeight="800" fontSize="16" textLength={text.length>35?width-18:undefined} lengthAdjust="spacingAndGlyphs">{text}</text></g>
}
export function LiveActors({shift}:{shift:Shift}){
  const [now,setNow]=useState(()=>performance.now())
  const [still,setStill]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setStill(media.matches)
    let id=0
    const tick=(t:number)=>{setNow(t);id=requestAnimationFrame(tick)}
    id=requestAnimationFrame(tick)
    media.addEventListener('change',change)
    return ()=>{cancelAnimationFrame(id);media.removeEventListener('change',change)}
  },[])
  const {job,previous,event,posted,postedAt}=shift,time=Math.max(0,now-shift.at)
  const pair=chatPair(job)
  const chat=now%12000
  const speaker=event?.role?actors.findIndex(a=>[a.name,a.role].some(v=>v.toLowerCase()===event.role?.toLowerCase())):-1
  return <g data-layer="Office/Live cast" pointerEvents="none">
    {actors.map((actor,i)=>{
      const {point:[x,y],dir,moving}=position(shift,i,now,still)
      const working=atDesk(job,i)&&!moving&&(time>=transitionMs||atDesk(previous,i))
      const celebrate=job.status==='published'&&i===4&&time<1300
      let text='', remaining=0
      if(i===3&&job.status==='review'&&!moving){text=event?.text||"Video’s ready! Check your desk.";remaining=5150-time}
      else if(i===4&&job.status==='posting'&&posted){text=event?.text||`Posted to ${platforms[posted-1]}!`;remaining=1450-(now-postedAt)}
      else if(job.status==='working'&&event?.type==='stage_done'&&i===(speaker>=0?speaker:owner(previous))&&time>650){text=event.text||stages[previous.stage].line;remaining=1780-time}
      else if(!moving&&pair.includes(i)&&chat>=7800&&chat<11100&&i===pair[chat<9450?0:1]){text=i===pair[0]?'Coffee break?':'Yes, please.';remaining=(chat<9450?9350:11100)-chat}
      const talking=remaining>0
      const blink=!still&&(now+i*731)%5000<120
      const pose=celebrate?'Celebrate':working?'Typing':moving?`Walk ${dir}`:talking?'Talking':blink?'Blink':'Idle'
      const frame=still?1:moving?Math.floor(now/95)%6+1:Math.floor(now/(working?260:330))%2+1
      return <g key={actor.name} data-state={working?job.status:celebrate?'published':inReview(job,i)?'review':'idle'}>
        {working&&<Monitor i={i} posted={posted}/>}
        <g transform={`translate(${x-37.44} ${y-(working?87:101)}) scale(1.17)`}><VectorFigure actor={actor} pose={pose} frame={frame} hideTypingFurniture={working}/></g>
        {talking&&<Bubble x={x} y={y} text={text} opacity={still?1:Math.min(1,remaining/280)}/>}
      </g>
    })}
  </g>
}
