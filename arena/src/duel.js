// Single shared, 60 Hz clock for live play, the move viewer and the Blender bake.
export const LENGTH=456
export const cues=[[0,'bed'],[30,'petal'],[81,'breath'],[130,'root'],[164,'lift'],[239,'sweep'],[266,'crash'],[326,'fall'],[361,'tail']]
export const unit=t=>Math.min(1,Math.max(t,0))
export function ramp(t,a,b){const x=unit((t-a)/(b-a));return x*x*(3-2*x)}
const lerp=(x,y,k)=>x+(y-x)*k
export function keys(t,rows){
 let j=1
 while(j<rows.length-1&&t>rows[j][0])j++
 const a=rows[j-1],b=rows[j],prev=rows[Math.max(0,j-2)],next=rows[Math.min(j+1,rows.length-1)]
 const h=b[0]-a[0],u=unit((t-a[0])/h)
 return a.slice(1).map((x,k)=>{
  const i=k+1,d=b[i]-x,l=(b[i]-prev[i])*h/(b[0]-prev[0]),r=(next[i]-a[i])*h/(next[0]-a[0])
  const m=(x-prev[i])*d>0?Math.sign(d)*Math.min(Math.abs(l),Math.abs(2*d)):0
  const n=(next[i]-b[i])*d>0?Math.sign(d)*Math.min(Math.abs(r),Math.abs(2*d)):0
  return x+(3-2*u)*u*u*d+u*(1-u)*((1-u)*m-u*n)
 })
}
// The two upper arms have independent, delayed accents. The fan folds before
// both hands close on the trunk. Each knot is in model-space shoulder units.
const acting=[
 [0,2,-12,3,.12,0,.39,-.35,.59,.54,-.41,.24,15,1.02,0,0],
 [.39,4,-22,3,.23,-.13,.42,-.25,.54,.54,-.31,.31,19,.96,6,-4],
 [.76,7,-36,6,.38,-.25,.31,.14,.56,.83,-.16,.15,62,.73,12,-12],
 [1.09,3,-21,7,.19,.07,.06,.37,.44,.89,.16,.04,93,.66,9,-16],
 [1.47,-5,4,4,.09,.21,.42,.5,.58,.81,.29,-.14,109,.78,-4,13],
 [1.78,9,27,-7,.46,.47,.26,-.16,.88,.71,-.13,.26,13,1.07,21,3],
 [2.08,33,26,-9,.87,.68,.04,-.66,.71,.22,-.42,.7,-51,1.19,17,3],
 [2.28,28,9,-5,.78,.71,.02,-.71,.62,.04,-.35,.91,-51,1.27,18,2],
 [2.55,37,-6,-2,1.22,.67,.01,-.75,.58,.02,-.39,.85,-24,1.24,19,0],
 [2.73,42,-11,-4,1.33,.65,.01,-.73,.59,.02,-.43,.87,-24,1.24,17,0],
 [2.94,21,-9,-4,.91,.57,.01,-.52,.82,.02,-.07,.95,-25,1.23,6,0],
 [3.26,-11,-21,6,.21,.18,.03,-.09,.96,.05,.26,.79,-19,1.15,-7,9],
 [3.52,-17,-30,8,.13,.04,.04,-.13,.89,.08,.33,.76,-16,1.03,-14,6],
 [3.88,-12,-37,6,.49,-.54,.04,-.24,.74,.16,.19,.82,-21,.92,-12,18],
 [4.08,-19,-47,9,.72,-.71,.1,-.23,.63,.18,.14,.86,-18,.86,-6,29],
 [4.24,-9,-11,5,.41,.35,.01,-.21,.77,.05,.15,.94,-12,1.06,-2,15],
 [4.43,15,36,-13,.79,.98,.02,-.31,.93,.05,-.02,.97,-13,1.42,3,-11],
 [4.54,18,38,-14,.87,1,.04,-.37,.89,.07,-.06,.97,-12,1.45,5,-11],
 [4.81,29,50,-15,1.03,.98,.2,-.54,.75,.15,-.23,.92,23,1.58,9,-19],
 [5.08,16,39,-8,.78,.55,.45,-.41,.72,.65,.02,.57,19,1.4,4,-15],
 [5.44,8,21,4,.52,.38,.64,-.27,.59,.89,.29,.16,17,1.21,-4,-7],
 [5.95,1,-2,5,.26,.18,.64,.12,.54,.78,.41,.3,32,1.06,5,1],
 [6.36,3,-26,5,.26,-.06,.23,.18,.62,.72,-.05,.31,77,.81,6,-8],
 [6.81,6,-20,3,.2,.01,.14,-.06,.55,.56,-.35,.36,36,.86,14,-6],
 [7.23,3,-11,3,.14,.02,.41,-.32,.55,.54,-.42,.23,16,1,4,-2],
 [7.6,2,-12,3,.12,0,.39,-.35,.59,.54,-.41,.24,15,1.02,0,0]
]
// Local grip centre, angle of the trunk in the fighting plane, depth lean.
const stem=[
 [0,.59,.934,.09,0,0],[2.54,.59,.934,.09,0,0],[2.72,.577,.91,.09,-.017,0],
 [2.94,.566,1.09,.095,-.05,-.03],[3.27,.407,1.452,.18,-.125,-.09],
 [3.57,.376,1.56,.22,-.29,-.21],[4.03,.261,1.412,.29,-.585,-.29],
 [4.22,.468,1.385,.197,-.096,-.13],[4.34,.633,1.248,.117,.627,-.04],
 [4.433,.691,1.107,.09,1.43,.005],[4.53,.693,1.096,.091,1.45,.009],
 [4.83,.59,.826,.084,1.77,.073],[5.6,.84,.74,.17,1.82,.11]]
export function motion(t){
 const body=keys(t,acting),[x,y,z,a,b]=keys(t,stem)
 return {body,x,y,z,a,b,grip:ramp(t,2.12,2.42)*(1-ramp(t,4.59,4.93)),
  wind:ramp(t,2.7,3.24)-ramp(t,3.38,3.81)+1.5*(ramp(t,4.08,4.36)-ramp(t,4.54,5.11)),
  fan:1-ramp(t,1.59,1.99)+ramp(t,5.56,6.22)}
}
export function duelStart(f,p,q){
 const dir=Math.sign(q.x-p.x)||p.dir,mid=Math.max(-2,Math.min(2,(p.x+q.x)*.5))
 p.dir=dir;q.dir=-dir
 const m=f.movie={i:p.i,j:q.i,d:dir,mid,n:0,t:0,x0:p.x,x1:q.x,y0:p.y,y1:q.y}
 f.pulses=[];f.freeze=0
 if(f.cfg.versus)for(const a of [p,q]){
  a.fall=a.low=a.dash=false;a.airHits=a.blockstun=0
  a.attempt=a.prep=a.allow=a.downAge=null
 }
 for(const a of [p,q]){a.vx=a.vy=a.lock=a.guardTime=a.charge=0;a.guard=false;a.impact=null;a.inv=0;a.last={};a.buffer={}}
 q.move=null;q.state='idle'
 stepDuel(f,m,0)
}
export function stepDuel(f,m,frame){
 const t=m.t=frame/60,p=f.players[m.i],q=f.players[m.j],d=m.d
 const step=ramp(t,0,.51),off=ramp(t,3.99,4.45)*.205-ramp(t,5.17,6.02)*.083
 p.x=lerp(m.x0,m.mid+d*(-1.39+off),step);p.y=m.y0*(1-step)
 p.ground=q.ground=0;p.state='skill6';p.t=t;p.sceneTime=t
 q.t=t;q.reactTime=t
 const progress=unit((t-4.558)/.875),after=t-5.433
 q.x=lerp(m.x1,m.mid+d*(1.36-.211*ramp(t,1.43,2.5)+.17*ramp(t,3.21,4.38)+1.657*(1-(1-progress)**1.35)+.247*ramp(t,5.43,5.86)),step)
 q.y=m.y1*(1-step)
 if(frame>=266){
  q.state='hit'
  const bounce=after>0?.129*Math.abs(Math.sin(after*16))*Math.exp(-after*6):0
  q.y+=3.76*progress*(1-progress)+bounce
  q.ground=progress>0&&progress<1?-1:0
  q.t=t-4.433;q.impact={age:q.t,high:true,dir:d,dmg:27,k:6,force:15}
  q.vx=d*(progress>=1?0:2.21);q.vy=progress>=1?0:4.4-8.8*progress
  if(frame===266){
   q.damage=Math.min(100,q.damage+27);q.hitBy=p;q.hitAt=f.time;p.total+=27;q.energy=Math.min(100,q.energy+19.71)
   if(f.cfg.versus)q.received+=27
   if(f.cfg.lab)f.report={hits:1,damage:27,total:27,tier:'super'}
  }
  // A defeated receiver settles on the same contact as the normal fall.
  // Keep the attacker's follow-through and camera, skip the push to standing.
  if(f.cfg.versus&&!f.cfg.lab&&q.damage>=100&&frame>=326){
   q.defeated=true;q.downAge=Math.min(.353,(frame-326)/60)
   q.reactTime=5.433+Math.min(.236,q.downAge*1.18)
  }
 }
 for(const [when,key] of cues)if(frame===when&&key!=='lift')f.fx('willow',p,{key,targetC:q.c,x:key==='crash'||key==='fall'?q.x:p.x})
 if(frame>=LENGTH){
  for(const a of [p,q]){
   a.state='idle';a.stun=a.inv=a.lock=a.t=a.vx=a.vy=0;a.impact=null;a.move=null;a.ground=0
   a.y=a.coyote=a.chain=a.combo=a.streak=a.streakDmg=a.streakTime=0
   a.jumps=2;a.airSkill=true;a.streakOwner=null;a.buffer={}
   a.sceneTime=a.reactTime=undefined
  }
  f.movie=null
 }
}
