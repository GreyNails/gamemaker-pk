import {cutName,cutLabels,cuts,cutButtons} from './repertoire.js'
import {beats,ballotFrame} from './tricks.js'
import {Fight} from './fight.js'
import {roster,labels} from './data.js'
import {LENGTH} from './duel.js'

// A recorded bout consists of controller inputs, never forced damage or set poses.
export const acts=[
 ...[2,0,1].flatMap(c=>roster[c].moves.map((name,k)=>({c,k,name,id:roster[c].id}))),
 {c:1,k:7,name:'半血变身',id:'star'},
 ...roster[1].moves.map((name,k)=>({c:1,k,name,id:'star2',powered:true})),
 ...[false,true].flatMap(air=>[2,0,1,'star2'].flatMap(slot=>{
  const powered=slot==='star2',c=powered?1:slot,id=powered?'star2':roster[c].id
  return cuts[c].filter(a=>(a.k===13)===air).map(a=>({c,k:a.k,name:cutName(c,a.k,powered),powered,id,extra:a}))
 })),
 // Keep previously shared replay and practice links stable.
 ...roster.slice(3).flatMap(({id,moves},i)=>{
  const c=i+3
  return [...moves.map((name,k)=>({c,k,name,id})),...cuts[c].map(extra=>({c,k:extra.k,name:extra.name,id,extra}))]
 })
].map((a,index)=>{
 const {c,k,id,powered}=a
 const entry=k===7,willow=c===2&&k===6
 const delay={pot:31,wind:19,screen:11,mayo:23,brain:47,credit:23,phone:14,quiz:23}
 const contact=a.extra?13+(k===13?22:0)+a.extra.wind+(delay[a.extra.id]||0):0
 const frames=a.extra?2*Math.ceil((contact+a.extra.frames+39)/2):willow?LENGTH:entry?120:[116,132,120,104,122,108,206][k]
 return {...a,index,entry,willow,frames,contact,label:a.extra?cutLabels[k-8]:entry?'第二阶段':labels[k],
  fighter:roster[c].name+(powered?' · 肌肉形态':roster[c].avatar?' · '+roster[c].avatar:''),
  query:'?preview='+id+'&move='+k}
})
export function getAct(params){
 const id=params.get('preview'),k=params.has('move')?Number(params.get('move')):id==='star'?7:6
 return acts.find(x=>x.id===id&&x.k===k)||acts[6]
}
const buttons=[{light:true},{heavy:true},{skill:true},{skill:true,right:true},{skill:true,up:true},{skill:true,down:true},{ult:true}]
export function stageAct(act,emit,alternate=false,mirror=false){
 const {c,k,powered,entry,willow}=act
 const opponent=alternate?1:c===0?2:0
 const config={stage:[2,1,0,0,2,2][c],time:99,lives:1,seed:752,slots:[{char:c},{char:opponent}],level:1,showcase:true}
 const f=new Fight(config,emit),[p,q]=f.players
 const span=act.extra?.span??[.98,1.71,3.34,2.86,1.13,c===2?1.29:1.41,2.98,3.37][k]
 p.x=(mirror?1:-1)*span/2;q.x=-p.x;p.dir=mirror?-1:1;q.dir=-p.dir;p.energy=k===6?100:0
 if(powered)f.setPhase(p,2)
 if(act.extra?.id==='credit')p.damage=19
 if(act.extra?.id==='double')p.energy=34
 if(act.extra?.id==='lanterns')p.damage=18
 if(['wallet','fleet'].includes(act.extra?.id))q.energy=55
 if(entry){p.damage=50;f.beginTransform(p)}
 if(willow)f.begin(p,6)
 let strikes=0
 function step(n){
  const u=n-14
  let left={},right={}
  if(act.extra){
   if(k===13&&u===(act.extra.id==='buzzer'?13:0))left={jump:true}
   if(u===(k===13?22:0))left={...cutButtons[k-8],trick:true}
   if(act.extra.id==='bag'&&u>=0&&!f.cut)right={guard:true}
   if(act.extra.id==='buzzer'&&f.cut?.n===ballotFrame-1)left={trick:true}
   if(act.extra.id==='screen'&&u===9)right={light:true}
   if((['luna','jelly','flood','lanterns','tipoff','rocket'].includes(act.extra.id))&&u===1)right={jump:true}
   if(f.cut&&act.extra.id==='riff'&&beats.includes(f.cut.n+1))left={trick:true}
  }else if(k===0){
   if(u>=0&&!p.move&&!f.freeze&&strikes<3){left=buttons[0];strikes++}
  }else if(k===1){
   if(u>=0&&u<45)left=buttons[1]
  }else if(!willow&&!entry&&u===0)left=buttons[k]
  if(k===5&&c===0&&u===4)right={light:true}
  if(mirror&&(left.left||left.right))left={...left,right:!!left.left,left:!!left.right}
  f.update([left,right])
 }
 return {f,step}
}
