import {useEffect,useRef,useState,type FormEvent} from 'react'
import {applyEvent,platforms,stages,type StudioJob} from './LiveOffice'
import {createBrief} from './api'

const formats=[['Explainer',60],['Short clip',30],['Product promo',45]] as const
export const statusLabels={working:'Working',review:'Waiting for approval',posting:'Posting',published:'Published',rejected:'Not posted'}
const money=(n:number)=>`$${n.toFixed(2)}`

export function NewBrief({demoMode,onSent}:{demoMode:boolean;onSent:()=>void}){
  const [error,setError]=useState('')
  const [success,setSuccess]=useState('')
  const [loading,setLoading]=useState(false)
  const timer=useRef<number|undefined>(undefined)
  useEffect(()=>()=>window.clearTimeout(timer.current),[])
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const data=new FormData(e.currentTarget),topic=String(data.get('topic')).trim(),nicheLink=String(data.get('link')).trim()
    const selected=data.getAll('platform').map(String)
    if(topic.length<3){setError('Enter a topic with at least 3 characters.');return}
    try{if(!nicheLink.startsWith('https://')||!new URL(nicheLink).hostname)throw Error()}catch{setError('Enter a valid video or channel URL that starts with https://.');return}
    if(!selected.length){setError('Choose at least one platform.');return}
    const [format,lengthSeconds]=formats[Number(data.get('format'))]
    const budgetCap=Number(data.get('cap'))
    setError('');setSuccess('');setLoading(true)
    const brief={topic,nicheLink,format,lengthSeconds,budgetCap:Number(data.get('cap')),platforms:selected}
    if(demoMode){
      timer.current=window.setTimeout(()=>{applyEvent({type:'brief_received',brief});setLoading(false);onSent()},650)
      return
    }
    try{
      const job=await createBrief({topic,length_seconds:lengthSeconds,budget_cap_usd:budgetCap,platforms:selected,reference_url:nicheLink})
      setSuccess(`Brief #${job.id} sent to the team.`)
    }catch(cause){
      setError(cause instanceof Error?cause.message:'Could not send the brief.')
    }finally{
      setLoading(false)
    }
  }
  return <form noValidate className="card production-form max-w-3xl" onSubmit={submit} aria-busy={loading}>
    <div className="production-heading"><h2>Production details</h2><p>Give the team a topic, a reference, and a budget.</p></div>
    <fieldset disabled={loading} className="grid gap-4">
      <label>Topic<input name="topic" required minLength={3} maxLength={100} placeholder="e.g. How to find focus after dark"/></label>
      <label>Niche link<input name="link" type="url" required aria-describedby="niche-hint" placeholder="https://…"/><span id="niche-hint" className="font-normal">The team studies this to match the style. They won't copy it.</span></label>
      <div className="production-fields"><label>Format<select name="format">{formats.map(([f,s],i)=><option key={f} value={i}>{f} {s}s</option>)}</select></label><label>Budget cap<select name="cap" defaultValue="5">{[2,5,10].map(n=><option key={n} value={n}>${n}</option>)}</select></label></div>
      <fieldset><legend>Platforms</legend><div className="platform-options mt-2">{platforms.map((p,i)=><label key={p}><input name="platform" type="checkbox" value={p} defaultChecked={i===0}/>{p}</label>)}</div></fieldset>
      {error&&<p role="alert" className="workspace-state">{error}</p>}
      {success&&<p role="status" className="workspace-state">{success}</p>}
      {loading&&<p role="status">{demoMode?'Studying the link...':'Sending brief to the backend...'}</p>}
      <div><button className="action primary" disabled={loading}>Send to the team</button></div>
    </fieldset>
  </form>
}

export function JobBoard({jobs,onInbox,onBrief}:{jobs:StudioJob[];onInbox:()=>void;onBrief:()=>void}){
  return <section className="card task-board"><div className="production-heading flex flex-wrap items-center justify-between gap-3"><div><h2>Task board</h2><p>Track jobs from research through publishing.</p></div><button className="action primary" onClick={onBrief}>Create brief</button></div>
    {!jobs.length?<p className="workspace-state">No jobs yet. Send a brief to get started.</p>:<div className="board-grid">{Object.entries(statusLabels).map(([status,label])=>{
      const list=jobs.filter(j=>j.status===status)
      return <section className="board-column" key={status}><h3 className="font-extrabold">{label} <span className="board-count">{list.length}</span></h3>{list.length?list.map(j=><article key={j.id} className="board-task"><b>{j.title}</b><p>{status==='working'?stages[j.stage].name:j.log[j.log.length-1]?.text} · {money(j.cost)}</p>{status==='review'&&<button className="action" onClick={onInbox}>Open inbox</button>}</article>):<p className="mt-2 text-sm">No jobs</p>}</section>
    })}</div>}
  </section>
}

function ReviewCard({job,busy,onApproved}:{job:StudioJob;busy:boolean;onApproved:()=>void}){
  const [notes,setNotes]=useState(job.notes),[scene,setScene]=useState(0),[playing,setPlaying]=useState(false)
  useEffect(()=>{
    if(!playing||!job.scenes.length)return
    const timer=window.setInterval(()=>setScene(s=>(s+1)%job.scenes.length),1800)
    return ()=>window.clearInterval(timer)
  },[playing,job.scenes.length])
  return <article className="card production-form">
    <div className="production-heading"><h2>{job.title}</h2><p>{job.format} · {job.lengthSeconds}s · {money(job.cost)} of {money(job.budgetCap)} budget</p></div>
    <div className="demo-preview"><span className="text-sm font-bold">Video preview · Simulated storyboard</span><strong>{job.scenes[scene]??job.title}</strong><button className="action" onClick={()=>setPlaying(p=>!p)}>{playing?'Pause preview':'Play preview'}</button></div>
    <div><h3 className="mb-2 font-extrabold">Scene list</h3><div className="flex flex-wrap gap-2">{job.scenes.map((title,i)=><button key={i} className="action" aria-pressed={scene===i} onClick={()=>{setScene(i);setPlaying(false)}}>{i+1}. {title}</button>)}</div></div>
    <div><h3 className="mb-2 font-extrabold">Platform captions</h3><dl className="caption-grid">{job.platforms.map(p=><div key={p}><dt className="font-bold">{p}</dt><dd>{job.captions[p]}</dd></div>)}</dl></div>
    <label>Notes<textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add feedback for the team"/></label>
    <div className="flex flex-wrap gap-2">
      <button className="action primary" disabled={busy} onClick={()=>{applyEvent({type:'approved',jobId:job.id,notes:notes.trim()});onApproved()}}>Approve and post</button>
      <button className="action" onClick={()=>applyEvent({type:'changes_requested',jobId:job.id,notes:notes.trim()})}>Request changes</button>
      <button className="action danger" onClick={()=>applyEvent({type:'rejected',jobId:job.id,notes:notes.trim()})}>Reject</button>
    </div>
  </article>
}
export function Inbox({jobs,busy,onApproved,onBrief}:{jobs:StudioJob[];busy:boolean;onApproved:()=>void;onBrief:()=>void}){
  return jobs.length?<div className="history-list">{jobs.map(j=><ReviewCard key={j.id} job={j} busy={busy} onApproved={onApproved}/>)}</div>:<section className="card production-form"><div className="production-heading"><h2>Nothing to review.</h2><p>Send a brief and the team will bring you a finished video.</p></div><div><button className="action primary" onClick={onBrief}>Create brief</button></div></section>
}
export function PostedHistory({jobs}:{jobs:StudioJob[]}){
  return <div className="history-list">{jobs.length?jobs.map(j=><article key={j.id} className="card production-form">
    <div className="production-heading"><h2>{j.title}</h2><p>{statusLabels[j.status]} · {money(j.cost)} total cost</p></div>
    {j.log[j.log.length-1]?.text==='Budget cap reached'&&<p className="workspace-state" role="status"><b>Budget cap reached.</b> The team stopped before exceeding {money(j.budgetCap)}.</p>}
    <div className="flex flex-wrap gap-2">{j.platforms.map(p=><span key={p} className="board-count">{p}</span>)}</div>
    {j.notes&&<p className="text-sm">Review notes: {j.notes}</p>}
    <details><summary className="history-summary">View activity log</summary><ol className="space-y-1 text-sm">{j.log.map((entry,i)=><li key={i}>{entry.text} · <time dateTime={new Date(entry.at).toISOString()}>{new Date(entry.at).toLocaleString()}</time></li>)}</ol></details>
  </article>):<section className="card production-form"><div className="production-heading"><h2>No finished jobs yet</h2><p>Published and rejected jobs will appear here.</p></div></section>}</div>
}
