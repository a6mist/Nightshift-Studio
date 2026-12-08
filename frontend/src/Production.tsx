import {useEffect,useState,type FormEvent} from 'react'
import './production.css'
import {workflowState} from './Specs'

const platforms=['YouTube','Facebook','TikTok']
const formats=['Explainer','Short clip','Product promo']
const estimates=[32,18,45]
const stages=['In production','Waiting for approval','Changes requested','Posted','Rejected'] as const
export type Stage=typeof stages[number]
export type Video={id:string;title:string;format:string;cap:number;cost:number;platforms:string[];stage:Stage;log:{text:string;at:number}[]}
export const event=(text:string)=>({text,at:Date.now()})
export function demoVideo(title:string,stage:Stage='Waiting for approval'):Video{
  return {id:title,title,stage,format:'Short clip',cap:40,cost:24,platforms:[...platforms],log:[event(stage==='Posted'?'Posted to selected platforms (demo)':'Cut submitted for review')]}
}
const money=(n:number)=>`$${n.toFixed(2)}`
const descriptions=['Opening hook','Main sequence','Closing call to action']

function StatePanel({title,children}:{title:string;children:React.ReactNode}){
  return <div className="workspace-state"><h3 className="font-extrabold">{title}</h3><div className="mt-1 text-sm">{children}</div></div>
}
export function Brief({onCreate}:{onCreate:(video:Video)=>void}){
  const [topic,setTopic]=useState('')
  const [format,setFormat]=useState(0)
  const [cap,setCap]=useState('40')
  const [selected,setSelected]=useState([platforms[0]])
  const [error,setError]=useState('')
  const cost=estimates[format]+Math.max(0,selected.length-1)*4
  const blocked=cap!==''&&Number(cap)<cost
  function submit(e:FormEvent){
    e.preventDefault()
    if(!topic.trim()||!selected.length){setError('Enter a topic and select at least one platform.');return}
    if(blocked||!Number(cap))return
    onCreate({id:crypto.randomUUID(),title:topic.trim(),format:formats[format],cap:Number(cap),cost,platforms:selected,stage:'In production',log:[event('Brief created')]})
  }
  return <form className="card production-form" onSubmit={submit}>
    <div className="production-heading"><h2>Production details</h2><p>Set the scope before you send the brief to your team.</p></div>
    <label>Topic<input required maxLength={100} value={topic} onChange={e=>setTopic(e.target.value)} placeholder="e.g. How to find focus after dark"/></label>
    <div className="production-fields"><label>Format<select value={format} onChange={e=>setFormat(Number(e.target.value))}>{formats.map((f,i)=><option key={f} value={i}>{f}</option>)}</select></label><label>Budget cap (USD)<input required min="1" step=".01" type="number" value={cap} onChange={e=>setCap(e.target.value)}/></label></div>
    <fieldset><legend>Platforms</legend><div className="platform-options">{platforms.map(p=><label key={p}><input type="checkbox" checked={selected.includes(p)} onChange={e=>setSelected(v=>e.target.checked?[...v,p]:v.filter(s=>s!==p))}/>{p}</label>)}</div></fieldset>
    <div className="estimate"><span>Estimated cost</span><strong>{money(cost)}</strong></div>
    {blocked&&<div role="alert"><StatePanel title="Budget cap reached">Raise the cap or select fewer platforms to continue.</StatePanel></div>}
    {error&&<p role="alert">{error}</p>}
    <div><button className="action primary" disabled={blocked}>Create brief</button></div>
  </form>
}

export function TaskBoard({videos,onReview,onBrief,onSubmit}:{videos:Video[];onReview:()=>void;onBrief:()=>void;onSubmit:(id:string)=>void}){
  return <section className="card task-board"><div className="production-heading flex flex-wrap justify-between gap-3"><div><h2>Task board</h2><p>Track every video from brief to review.</p></div><button className="action primary" onClick={onBrief}>Create brief</button></div>
    <div className="board-grid">{stages.slice(0,3).map(stage=>{
      const items=videos.filter(v=>v.stage===stage)
      return <section className="board-column" key={stage}><h3 className="font-extrabold">{stage} <span className="board-count">{items.length}</span></h3>{items.length?items.map(v=><article className="board-task" key={v.id}><b>{v.title}</b><p>{v.format} · {money(v.cost)}</p>{stage==='Changes requested'&&<p className="mt-1">{v.log[v.log.length-1]?.text}</p>}{stage==='Waiting for approval'?<button className="action" onClick={onReview}>Open inbox</button>:<button className="action" onClick={()=>onSubmit(v.id)}>Submit demo cut</button>}</article>):<p className="mt-3 text-sm">No videos in this stage.</p>}</section>
    })}</div>
  </section>
}

export function Approval({videos,onDecide}:{videos:Video[];onDecide:(id:string,stage:Stage,notes:string)=>void}){
  const [id,setId]=useState('')
  const [notes,setNotes]=useState('')
  const [scene,setScene]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [preview,setPreview]=useState('Ready')
  const video=videos.find(v=>v.id===id)??videos[0]
  useEffect(()=>{
    if(!playing)return
    const timer=window.setInterval(()=>setScene(s=>(s+1)%descriptions.length),1800)
    return ()=>window.clearInterval(timer)
  },[playing])
  if(!video)return <div className="card"><StatePanel title="You’re all caught up">New cuts will appear here when the team submits them for approval.</StatePanel></div>
  function decide(stage:Stage){
    onDecide(video.id,stage,notes.trim())
    setNotes('');setScene(0);setPlaying(false)
  }
  return <div className="review-layout">
    <aside className="card p-4"><h2 className="mb-2 font-extrabold">Videos to review</h2>{videos.map(v=><button key={v.id} className="person" aria-pressed={v.id===video.id} onClick={()=>{setId(v.id);setScene(0);setNotes('');setPlaying(false)}}>{v.title}</button>)}</aside>
    <section className="card production-form" data-state={workflowState[video.stage]}>
      <div className="production-heading"><h2>{video.title}</h2><p>{video.format} · {money(video.cost)} cost · {money(video.cap)} budget cap</p></div>
      <div className="preview-toolbar"><b>Video preview</b><label>Preview state <select value={preview} onChange={e=>{setPreview(e.target.value);setPlaying(false)}}>{['Ready','Loading','Error'].map(s=><option key={s}>{s}</option>)}</select></label></div>
      {preview==='Ready'?<div className="demo-preview"><span className="text-sm font-bold">Demo storyboard · Scene {scene+1}</span><strong>{descriptions[scene]}</strong><button className="action" onClick={()=>setPlaying(v=>!v)}>{playing?'Pause preview':'Play preview'}</button></div>:preview==='Loading'?<div role="status"><StatePanel title="Loading preview">This is the demo loading state.</StatePanel></div>:<div role="alert"><StatePanel title="Preview couldn’t load"><button className="action" onClick={()=>setPreview('Ready')}>Retry preview</button></StatePanel></div>}
      <div><h3 className="mb-2 font-extrabold">Scene list</h3><div className="flex flex-wrap gap-2">{descriptions.map((s,i)=><button className="nav flow-button" key={s} aria-pressed={i===scene} onClick={()=>{setScene(i);setPlaying(false)}}>{i+1}. {s}</button>)}</div></div>
      <div><h3 className="mb-2 font-extrabold">Platform captions</h3><dl className="caption-grid">{video.platforms.map(p=><div key={p}><dt className="font-bold">{p}</dt><dd>{video.title}{p==='TikTok'?' ✦ #NightshiftStudio':p==='Facebook'?' — watch the latest cut.':' | Nightshift Studio'}</dd></div>)}</dl></div>
      <label>Review notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add feedback for the team" rows={3}/></label>
      <div className="flex flex-wrap gap-2"><button className="action primary" disabled={video.cost>video.cap} onClick={()=>decide('Posted')}>Approve and post</button><button className="action" onClick={()=>decide('Changes requested')}>Request changes</button><button className="action danger" onClick={()=>decide('Rejected')}>Reject</button></div>
      {video.cost>video.cap&&<StatePanel title="Budget cap reached">This cut can’t be posted because its cost exceeds the cap.</StatePanel>}
    </section>
  </div>
}
export function History({videos}:{videos:Video[]}){
  return <div className="history-list">{videos.length?videos.map(v=><article className="card production-form" key={v.id} data-state={workflowState[v.stage]}>
    <div className="production-heading"><h2>{v.title}</h2><p>{v.format} · {money(v.cost)} final cost</p></div>
    <div className="flex flex-wrap gap-2">{v.platforms.map(p=><span key={p} className="board-count">{p}</span>)}</div>
    <details><summary className="history-summary">View activity log</summary><ol className="space-y-1 text-sm">{v.log.map((entry,i)=><li key={i}>{entry.text} <time dateTime={new Date(entry.at).toISOString()}>· {new Date(entry.at).toLocaleString()}</time></li>)}</ol></details>
  </article>):<div className="card"><StatePanel title="No posted videos yet">Approved videos will appear here with their cost, platforms, and activity.</StatePanel></div>}</div>
}
