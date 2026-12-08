export type Look={role:string;name:string;shirt:string;hair:string;skin:string;accessory:string}

export function VectorFigure({actor:a,pose='Idle',frame=1,hideTypingFurniture=false}:{actor:Look;pose?:string;frame?:number;hideTypingFurniture?:boolean}){
  const typing=pose==='Typing', walking=pose.startsWith('Walk')
  const side=/Left|Right/.test(pose), back=pose==='Walk Up'||typing
  const step=walking?[6,3,-3,-6,-3,3][frame-1]??0:0
  const rise=walking?[0,2,3,0,2,3][frame-1]??0:0
  const cx=side?36:32, lift=typing?7:walking?-rise:pose==='Idle'&&frame===2?-1.5:0
  const leftHand=pose==='Celebrate'?33:pose==='Talking'?63:65+step
  const propX=pose==='Celebrate'?8:15
  const prop=a.accessory==='Notebook'||a.accessory==='Phone'
  return <g data-layer={`Character/${a.role.replace(/ /g,'-')}/${pose.replace(/ /g,'-')}-${frame}`}>
    <ellipse cx="32" cy="85" rx="21" ry="5" fill="#253746" opacity=".15"/>
    <g transform={pose==='Walk Left'?'translate(64 0) scale(-1 1)':undefined}>
      {typing?(hideTypingFurniture?null:<g data-layer="Furniture/Typing-Station"><rect x="5" y="29" width="54" height="25" rx="6" fill="#d2a674"/><rect x="19" y="31" width="26" height="12" rx="3" fill="#405367"/><path d="M23 35h18m-18 4h18M11 51v19m42-19v19" stroke="#8d6e54" strokeWidth="2" strokeLinecap="round"/><rect x="19" y="63" width="26" height="14" rx="6" fill="#36485a"/><path d="M32 74v9m-10 0h20" stroke="#36485a" strokeWidth="4" strokeLinecap="round"/></g>):<>
        <path d={`M25 66L${24+step} ${81-(step<0?rise:0)}M39 66L${40-step} ${81-(step>0?rise:0)}`} fill="none" stroke="#465367" strokeWidth="10" strokeLinecap="round"/>
        <path d={`M${21+step} ${82-(step<0?rise:0)}h7M${37-step} ${82-(step>0?rise:0)}h7`} stroke="#293749" strokeWidth="6" strokeLinecap="round"/>
      </>}
      <g transform={`translate(0 ${lift})`}>
        <path d={typing?`M20 53Q10 50 12 39L${frame===1?24:20} ${frame===1?29:37}M44 53Q54 50 52 39L${frame===2?40:44} ${frame===2?29:37}`:pose==='Celebrate'?'M20 50Q9 45 8 33M44 50Q55 45 56 33':pose==='Thinking'?'M19 50Q14 57 16 65M44 50Q52 57 38 39':pose==='Talking'?`M19 51Q13 57 15 63M45 51Q54 56 56 ${frame===1?48:41}`:`M19 51Q13 57 15 ${65+step}M45 51Q51 56 49 ${65-step}`} fill="none" stroke={a.skin} strokeWidth="8" strokeLinecap="round"/>
        <rect x={side?22:17} y="43" width={side?24:30} height="28" rx="11" fill={a.shirt}/>
        <path d="M23 51q0-5 6-5" stroke="white" opacity=".27" strokeWidth="3" fill="none" strokeLinecap="round"/>
        <rect x="27" y="37" width="10" height="10" rx="4" fill={a.skin}/>
        <ellipse cx={cx-14} cy="29" rx="4" ry="5" fill={a.skin}/>
        <ellipse cx={cx+14} cy="29" rx="4" ry="5" fill={a.skin}/>
        <ellipse cx={cx} cy="25" rx="17" ry="17" fill={back?a.hair:a.skin}/>
        <path transform={`translate(${cx-32} 0)`} fill={a.hair} d={a.name==='Nova'?'M15 30Q9 8 25 6Q44 0 50 18L49 38Q45 40 44 34L43 21Q32 23 26 15Q22 23 17 26Z':a.name==='Jun'?'M15 26Q9 19 14 14Q12 7 21 8Q23 1 30 5Q39 0 44 8Q54 10 49 21L45 25L42 16Q33 23 25 17Z':'M15 26Q10 14 20 8Q32 1 43 8Q52 13 49 26L45 24L43 17Q34 22 27 15Q22 23 15 26Z'}/>
        {!back&&<g fill="#2a3947">
          {pose==='Blink'?<path d="M22 28q3 3 6 0m8 0q3 3 6 0" stroke="#2a3947" strokeWidth="1.6" strokeLinecap="round" fill="none"/>:<>{!side&&<ellipse cx="25" cy="28" rx="1.7" ry="2"/>}<ellipse cx={side?43:39} cy="28" rx="1.7" ry="2"/></>}
          {pose==='Talking'&&frame===2?<ellipse cx="33" cy="35" rx="3" ry="2.8"/>:<path d={side?'M42 34q2 2 4 0':'M29 34q3 4 6 0'} fill="none" stroke="#863f43" strokeWidth="1.4" strokeLinecap="round"/>}
          <ellipse cx={side?38:21} cy="33" rx="3" ry="1.5" fill="#d86769" opacity=".32"/>
        </g>}
        {a.accessory==='Glasses'&&!back&&<g fill="none" stroke="#36465c" strokeWidth="1.7">{!side&&<><circle cx="25" cy="28" r="5.4"/><path d="M30.4 27h3.2"/></>}<circle cx={side?43:39} cy="28" r="5.4"/></g>}
        {a.accessory==='Cap & lanyard'&&<><path d={`M${cx-17} 16a17 13 0 0 1 34 0Z`} fill="#263342"/>{!back&&<ellipse cx={side?46:37} cy="17" rx="14" ry="3" fill="#39495c"/>}</>}
        {a.accessory==='Headphones'&&<g stroke="#69c6c2" strokeWidth="4"><path d={`M${cx-17} 27v-5a17 17 0 0 1 34 0v5`} fill="none"/><path d={`M${cx-17} 26v7m34-7v7`} strokeLinecap="round"/></g>}
        {a.accessory==='Cap & lanyard'&&!back&&<><path d="m26 45 6 11 6-11" fill="none" stroke="#fae09d" strokeWidth="2"/><rect x="29" y="54" width="6" height="8" rx="2" fill="#fff1cd"/></>}
        {prop&&<g transform={typing?'translate(52 36) rotate(10)':`translate(${propX} ${leftHand-2}) rotate(${pose==='Celebrate'?-20:14})`}>
          {a.accessory==='Notebook'?<><rect x="-5" y="-8" width="11" height="15" rx="2" fill="#f2cc83"/><path d="M-2-7V6m2-10h4m-4 3h4" stroke="#a57252" strokeWidth="1"/></>:<><rect x="-4" y="-8" width="8" height="14" rx="2" fill="#273548"/><rect x="-2.6" y="-6" width="5.2" height="8" rx="1" fill="#a6d9ee"/><circle cy="4" r=".7" fill="#a6d9ee"/></>}
          {!typing&&<circle cx="-3" cy="3" r="2.4" fill={a.skin}/>}
        </g>}
        {pose==='Thinking'&&<circle cx="38" cy="39" r="4" fill={a.skin}/>}
        {pose==='Celebrate'&&<path d="m8 19 2-5m44 5 3-4m-4 11 5-1" stroke="#cf8b23" strokeWidth="2.5" strokeLinecap="round"/>}
      </g>
      {typing&&!hideTypingFurniture&&<g data-layer="Furniture/Chair/Back"><rect x="17" y="61" width="30" height="14" rx="6" fill="#4f667d"/><path d="M22 65h20" stroke="#738da2" strokeWidth="2" strokeLinecap="round"/></g>}
    </g>
  </g>
}
