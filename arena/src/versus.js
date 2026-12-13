// 60 Hz head-to-head rules. Gallery takes remain deterministic and don't run
// live-match input, resource accounting, training, or post-round transitions.
import {clamp} from './data.js'
const {abs,min,max,sign,sin,PI}=Math
const sec=n=>n/60
const dt=sec(1)
const blend=u=>u*u*(3-2*u)
const ramp=(u,a,b)=>blend(clamp((u-a)/(b-a),0,1))
const mix=(a,b,u)=>a+(b-a)*u
const frame=t=>Math.round(t*60)
export const frameData=Object.freeze({
 dash:13, retreat:15, takeoff:3, perfect:4, throw:6, tech:9, light:4, low:6,
 overhead:17, sweep:12, guardCrush:44, breakCost:50, exCost:25,
})
export function prepare(f,p){
 Object.assign(p,{energy:f.cfg.lab?100:25,received:0,blockstun:0,lastBlock:-9,low:false,
  back:false,manual:false,guardEdge:-20,attempt:null,throwPose:null,walk:0,airHits:0,
  touched:-1,posture:0,blockPush:0,stagger:0,lastTap:0,tapAt:-1,
  downAge:null,fall:false,tense:0,burstLock:0,panic:0,actionAt:-7,swept:false,
  lightAt:-8,heavyAt:-8,allow:null,backstep:false,firstSpent:false})
}
export function adapt(f,p,m){
 // Stance changes the actual contact, height and recovery, not just its name.
 m.tier=m.air?'over':m.k===2&&p.c===0||m.k===5&&p.c===2?'low':'mid'
 m.start=f.time
 if(p.c===2&&m.k===0&&!m.air)m.range=1.78
 if(m.k===0&&!m.air){
  if(p.low){
   Object.assign(m,{dmg:p.c===1?6:4,tier:'low',combo:1,wind:sec(p.c===1?8:6),
    active:sec(4),duration:sec(18),angle:.15,range:p.c===1?1.42:1.36})
   p.chain=p.combo=0
  }else{
   m.wind=sec(p.c===1?7:4);m.active=sec(4)
   m.duration=sec(m.combo===3?24:p.c===1?20:17)
  }
 }
 if(m.k===1&&!m.air){
  if(p.low){
   Object.assign(m,{dmg:10+(p.c===1?3:0),sweep:true,round:false,tier:'low',combo:0,
    wind:sec(12),active:sec(6),duration:sec(39),angle:.21,range:p.c===1?1.78:1.97})
  }else{
   if(m.charged>.4)m.tier='over'
   const direct=p.linkedHeavyAt!=null&&f.time-p.linkedHeavyAt<sec(2.5)&&m.charged<.05
   m.wind=sec(m.tier==='over'?17:direct?8:11);m.active=sec(7)
   m.duration=sec(m.tier==='over'?42:36)
  }
 }
 if(m.k===5&&p.c===1)m.tier='over'
 if(m.k===6)m.tier='mid'
 if(m.k>=2&&m.k<=5&&p.enhance&&!p.mute&&p.energy>=frameData.exCost){
  p.energy-=frameData.exCost
  m.ex=true;m.dmg=Math.round(m.dmg*1.3)+1
  m.power*=1.07;m.wind*=.8;m.duration*=.88
  if(m.k===3||m.k===4)p.inv=max(p.inv,.145)
  if(m.range)m.range*=1.14
  p.exTime=.39
  f.fx('cutin',p,{word:'强化',k:m.k})
 }
 p.enhance=false
 p.actionAt=f.time;p.allow=null
}
function smash(f,p){
 p.guard=p.back=p.manual=false;p.guardTime=p.shield=p.charge=p.blockstun=0
 p.posture=.94
 p.stun=sec(frameData.guardCrush);p.lock=0;p.t=0;p.move=p.prep=p.attempt=null
 p.impact={dir:-p.dir,force:10,dmg:0,k:1,age:0,high:true}
 f.state(p,'hit')
 f.fx('shatter',p,{word:'破防'})
 f.freeze=max(f.freeze,sec(7))
}
export const retreatGuard=q=>q.back&&q.ground>=0&&!q.lock&&!q.stun&&!q.charge&&q.shield>1
export function defense(f,q,p,m,dir,contact){
 const parry=q.move?.counter&&q.t<.225
 const tier=m.tier||'mid'
 const correct=tier==='mid'||(tier==='low'?q.low:!q.low)
 const back=retreatGuard(q)
 if(m.k===6||!parry&&(!(q.guard||back)||!correct))return false
 const perfect=q.manual&&f.time-q.guardEdge<sec(frameData.perfect)-1e-7&&!q.blockstun
 if(perfect||parry){
  q.energy=min(100,q.energy+13)
  q.shield=min(100,q.shield+9)
  q.guardEdge=-10
  if(p&&abs(q.x-p.x)<2.65&&!p.inv){
   p.stun=.35;p.move=p.prep=p.attempt=null;p.lock=0;p.vx=-dir*3.18;p.charge=0
   p.impact={dir:-dir,force:7,dmg:0,k:m.k,age:0,high:false}
   p.t=0;f.state(p,'hit')
  }
  if(parry){q.move.dmg=21;q.move.range=2.9;q.move.power=11}
  f.fx('parry',q,{...contact,tier,word:'精准招架'})
  f.freeze=max(f.freeze,sec(5))
 }else{
  const wear=m.k===0?m.dmg*1.45:m.dmg*1.73
  q.lastBlock=f.time;q.shield=max(0,q.shield-wear)
  q.blockstun=sec(m.k===0?9:m.k===1?15:12)
  q.guard=true;q.vx=dir*(m.k===0?1.63:3.49);q.blockPush=.18
  q.guardTime=max(.16,q.guardTime);q.energy=min(100,q.energy+1.75)
  if(p)p.energy=min(100,p.energy+2.5)
  // Only specials inflict chip, and the last point must be won by a clean hit.
  const chip=m.k>=2?min(max(99-q.damage,0),max(1,Math.round(m.dmg*.083))):0
  q.damage+=chip;q.received+=chip
  if(p)p.total+=chip
  f.state(q,'guard')
  f.fx('block',q,{...contact,tier,chip})
  f.freeze=max(f.freeze,sec(m.k===0?2:4))
  if(q.shield<=1)smash(f,q)
  if(p&&p.move===m)m.blockAt=f.time
 }
 return true
}
export function classify(f,q,p,m){
 const linked=!!p&&q.streakOwner===p.i&&!!(q.stun>1e-6||q.fall)&&f.time-q.streakTime<.82
 const counter=!linked&&!!(q.charge||q.prep||q.attempt&&q.attempt.n<=6||q.move&&!q.move.started)
 const punish=!linked&&!counter&&!!(q.attempt||q.move&&q.t>q.move.wind+q.move.active||q.posture>.15)
 const scale=linked?max(.38,[1,.93,.83,.72,.62,.53,.46][q.streak]??.38):counter?1.13:punish?1.22:1
 return {linked,counter,punish,scale,tier:m.tier||'mid',ex:!!m.ex}
}
export function respond(f,q,p,m,contact){
 const {counter,punish,linked}=contact
 q.received+=q.impact.dmg
 q.attempt=null;q.allow=null;q.touched=f.time
 q.blockstun=q.guardTime=q.posture=0;q.manual=q.back=false
 q.stagger=m.tier==='low'?.4:0;q.swept=!!m.sweep
 q.dash=false;q.dodge=0
 if(p?.move===m){
  m.hitAt=f.time
  if(m.k<6&&!m.air)p.allow={k:m.k,at:f.time,combo:m.combo}
 }
 const aerial=q.y>.072||linked&&q.airHits
 const ender=m.combo===3||m.k===4||m.k===6||m.sweep||m.k===1&&m.charged>=.42||m.kind==='rock'
 const advantage=counter||punish?4:0
 if(!ender&&!aerial){
  // Jabs leave both sets of feet planted. The last hit is the launcher.
  const jab=m.k===0
  q.vx=q.impact.dir*(jab?1.81:m.k===1?3.2:3.9)
  q.stun=sec((jab?14:m.k===1?20:17)+advantage)
  q.ground=0;q.y=q.vy=0
  q.fall=false;q.airHits=0
 }else{
  q.airHits=aerial?q.airHits+1:1
  const decay=max(.35,1-.19*(q.airHits-1))
  q.vx=q.impact.dir*(m.sweep?2.63:m.k===4?2.01:m.k===6?7.37:m.combo===3?2.68:4.6)
  q.vy=m.sweep?2.18:max(2.35,min(m.k===4?8.6:7.5,q.vy)*decay)
  q.stun=sec((m.sweep?18:26)+advantage);q.fall=true
  q.ground=-1
  if(q.airHits>3){q.vy=-2;q.inv=.68;q.stun=.68}
 }
 q.inv=max(q.inv,.0666)
 if(f.cfg.lab)f.report={at:f.time,damage:q.impact.dmg,total:q.streakDmg,hits:q.streak,
  startup:Math.ceil(60*(m.wind||0)-1e-6),plus:frame(q.stun-(p?.lock??0)),tier:m.tier}
}
function canChain(p,f,a,q){
 const m=p.move,z=p.allow
 if(!z||!m||m.hitAt==null||m.k!==z.k||p.stun||p.ground<0)return false
 const u=frame(f.time-z.at)
 // Allow a few visible frames of follow-through even when the button was
 // buffered on contact. Never abandon a move until its successor is legal.
 if(u<4||u>15||p.blockstun)return false
 const b=p.buffer
 const key=p.skillIntent
 const special=b.skill&&key&&!p.mute&&(!p.cd||key.up&&p.airSkill)&&!(p.tie&&(key.up||key.x))
 const action=b.ult&&p.energy>=100&&!p.mute?'ult':special?'skill':
   b.heavy&&z.k===0?'heavy':b.light&&z.k===0&&z.combo<3?'light':''
 if(!action||z.k>1&&action!=='ult'||a.guard&&(action!=='skill'||p.energy<frameData.exCost))return false
 if(action==='ult'&&p.c===2&&(!q||q.inv>.001||abs(q.x-p.x)>3.9||abs(q.y-p.y)>1.7))return false
 if(z.k===0&&z.combo===3&&action==='heavy')return false
 p.lock=0;p.move=null;p.allow=null
 if(action==='heavy')p.linkedHeavyAt=f.time
 // A different button pressed earlier during hit-stop must not steal the cancel.
 for(const k of ['trick','skill','light','heavy','ult','jump'])if(k!==action)b[k]=0
 f.fx('link',p,{key:action})
 return true
}
function breakHold(f,p,q){
 p.energy-=frameData.breakCost;p.buffer={};p.streak=0;p.streakDmg=0;p.streakOwner=null
 p.inv=.45;p.burstLock=1.2
 p.move=p.prep=p.attempt=p.allow=p.impact=null
 p.stun=p.lock=p.t=p.guardTime=p.charge=0;p.fall=false;p.airHits=0
 p.vy=max(.05,p.vy*.27);p.vx=-p.dir*2.88;p.state=p.ground>=0?'idle':'jump'
 if(q&&abs(q.x-p.x)<3.1){
  q.move=q.allow=q.prep=q.attempt=null;q.lock=q.charge=0
  q.stun=.42;q.vx=p.dir*8.1;q.vy=5.3;q.ground=-1;q.fall=false
  q.impact={age:0,dir:p.dir,force:10,dmg:0,high:true,k:5}
  q.state='hit';q.t=0
 }
 f.pulses=f.pulses.filter(b=>b.owner===p||abs(p.x-b.x)>2.9)
 f.freeze=.089
 f.fx('split',p,{word:'断连'})
}
export function readBattle(f,p,a,x){
 for(const k of ['blockstun','stagger','blockPush','posture','burstLock','exTime'])p[k]=max(0,(p[k]||0)-dt)
 if(p.fall&&p.ground<0)p.stun=max(p.stun,dt)
 if(a.heavy&&!p.last.heavy)p.heavyAt=f.time
 if(a.light&&!p.last.light)p.lightAt=f.time
 if(a.guard&&!p.last.guard&&!p.blockstun)p.guardEdge=f.time
 const q=f.nearest(p)
 if(p.downAge!=null){
  p.downAge+=dt;p.inv=.08
  p.stun=p.lock=p.charge=p.guardTime=p.vx=p.vy=0
  p.manual=p.guard=p.back=false
  if(p.downAge<.687){
   if(p.downAge>=.36&&!p.rising){p.rising=true;f.fx('getup',p)}
   p.last={...a};return true
  }
  p.downAge=null;p.rising=p.swept=false;p.inv=.082;p.impact=null;p.buffer={}
  f.state(p,'idle')
 }
 if(a.guard&&p.buffer.heavy&&p.stun>0&&!p.posture&&!p.burstLock&&p.energy>=frameData.breakCost){
  breakHold(f,p,q);p.last={...a};return true
 }
 if(!p.buffer.skill)p.skillIntent=null
 else if(a.skill&&!p.last.skill||!p.skillIntent)p.skillIntent={x,up:!!a.up,down:!!a.down,boost:!!a.guard}
 else if(a.guard)p.skillIntent.boost=true
 canChain(p,f,a,q)
 if(!p.lock&&!p.stun){
  if(q&&abs(q.x-p.x)>.17)p.dir=sign(q.x-p.x)
  if(!p.blockstun)p.low=!!(a.down&&p.ground>=0)
 }
 p.back=x===-p.dir&&!p.blockstun&&!p.tie
 p.manual=!!a.guard||!p.buffer.skill&&f.time-p.guardEdge<sec(frameData.perfect)-1e-7&&
   !(a.light||a.heavy||a.jump||a.trick||a.skill||a.ult)
 const key=p.skillIntent
 p.enhance=!!(p.buffer.skill&&key?.boost&&p.energy>=frameData.exCost&&!p.mute&&!(p.tie&&(key.x||key.up))&&(!p.cd||key.up&&p.airSkill))
 const chord=max(p.heavyAt,p.lightAt)===f.time&&abs(p.heavyAt-p.lightAt)<sec(3.1)
 if(chord&&!p.stun&&!p.blockstun&&p.ground>=0&&(!p.lock||p.move?.k===0&&p.t<sec(4))){
  p.charge=0;p.move=p.prep=p.allow=null;p.guard=false;p.guardTime=p.combo=p.chain=0
  p.attempt={n:0,back:x===-p.dir}
  p.lock=sec(27);p.t=0;p.buffer={};p.vx=p.dir*1.06;p.state='grab'
  p.last={...a};return false
 }
 if(p.stun>0){p.manual=false;p.back=false}
 if(p.blockstun>0){
  p.guard=true;p.lock=max(dt,p.lock);p.charge=0
  f.state(p,'guard')
 }
 if(x&&!p.last[x>0?'right':'left']){
  if(x===p.lastTap&&f.time-p.tapAt<sec(13)&&!p.lock&&!p.stun&&!p.tie&&!p.dodge&&p.ground>=0&&!a.guard&&!p.low&&!a.skill&&!a.trick){
   const back=x!==p.dir
   p.guard=false;p.lock=sec(back?frameData.retreat:frameData.dash)
   p.dodge=.37;p.dash=true;p.backstep=back
   p.inv=back?sec(5):0;p.dashDir=x;p.vx=0;p.charge=0
   p.t=0;p.lastTap=0;p.tapAt=-1;p.back=false;f.state(p,'dodge');f.fx('dash',p,{back})
  }else{p.lastTap=x;p.tapAt=f.time}
 }
 if(!p.lock){p.dash=false;p.attempt=null}
 return false
}
export function dashSpeed(p){
 const frames=p.backstep?frameData.retreat:frameData.dash
 const u=clamp(p.t*60/frames,0,1)
 const travel=t=>blend(clamp(t+(p.backstep?.123:0)*sin(PI*t),0,1))
 return p.dashDir*(p.backstep?1.508:1.71)*(travel(min(1,u+1/frames))-travel(u))*60
}
export function guardTick(f,p){
 if(p.blockstun>0)return
 if(!p.guardTime)f.fx('guard',p)
 p.guardTime+=dt
 p.shield=max(0,p.shield-dt*3.6)
 if(p.shield<=1)smash(f,p)
}
export function landDown(f,p){
 p.fall=p.guard=p.back=p.low=false;p.airHits=0;p.rising=false
 p.downAge=0;p.t=p.stun=p.lock=0;p.vx=p.vy=p.y=0;p.ground=0;p.inv=.76;p.state='down'
 p.move=p.prep=p.attempt=p.allow=null
 f.fx('slam',p,{force:8,stage:f.cfg.stage})
}

function escape(f,p,q){
 for(const o of [p,q]){
  o.throwPose=o.attempt=o.allow=o.move=null;o.t=0;o.inv=.26;o.lock=.18
  o.vx=-o.dir*6.2;o.state='dodge';o.backstep=true;o.dodge=.21;o.buffer={}
 }
 f.grapple=null;f.freeze=sec(5)
 f.fx('tech',q,{word:'拆投'})
}
export function seekGrab(f){
 for(const p of f.players){
  const a=p.attempt
  if(!a||p.stun||p.ground<0)continue
  if(++a.n<frameData.throw||a.n>frameData.throw+2)continue
  const q=f.nearest(p)
  if(!q||q.stun||q.blockstun||q.inv||q.state==='takeoff'||q.ground<0||q.downAge!=null||abs(q.x-p.x)>(p.c===1?1.34:1.22))continue
  if(q.attempt){escape(f,p,q);return false}
  const d=sign(q.x-p.x)||p.dir,limit=f.stage.floor-.41
  const targetDir=a.back?-d:d
  const base=clamp(p.x,-limit+(targetDir<0?1.35:0),limit-(targetDir>0?1.35:0))
  const end=clamp(base+targetDir*(p.c===1?2.78:2.35),-limit,limit)
  const v=f.grapple={i:p.i,n:0,d,back:a.back,base,x0:p.x,x1:q.x,end,
   handX:q.x-p.x,handY:q.def.h*.61,handZ:q.c===1?.243:.17,
   lift:0,swing:0,load:0,flare:0,autoTech:!f.cfg.lab&&q.slot.cpu&&f.rnd()<[.06,.24,.51][f.cfg.level]}
  for(const o of [p,q]){
   o.guard=o.manual=o.back=o.dash=o.low=false;o.move=o.impact=o.prep=o.attempt=o.allow=null
   o.t=o.charge=o.guardTime=o.lock=o.vx=o.vy=o.stun=o.chain=o.combo=0
   o.dir=o===p?d:-d;o.state='grapple';o.buffer={}
   o.throwPose={v,thrower:o===p}
  }
  f.fx('catch',p);return true
 }
 return false
}
export function stepGrab(f,inputs){
 const v=f.grapple,p=f.players[v.i],q=f.players[1-v.i],a=inputs[q.i]||{}
 const n=++v.n,t=n/60
 if(n<=frameData.tech&&(a.heavy&&a.light&&(!q.last.heavy||!q.last.light)||v.autoTech&&n===7)){
  escape(f,p,q);q.last={...a};return
 }
 const load=ramp(n,1,15),lift=ramp(n,10,22),swing=ramp(n,17,36)
 const reach=p.c===1||q.c===1?.88:.76
 const lock=mix(v.x1,v.base+reach*v.d,load)
 p.x=mix(v.x0,v.base,load)+v.d*(v.back?-.16:.17)*sin(PI*swing)
 q.x=mix(lock,v.end,swing)
 q.y=mix(0,v.back?.78:.48,lift)*(1-swing**2)
 v.handX=(q.x-p.x)-v.d*(q.c===1?.22:.118)
 v.handY=q.y+q.def.h*(.61-.126*load+.083*lift)
 v.lift=lift;v.swing=swing;v.load=load
 v.flare=Math.sin(PI*swing)
 p.t=q.t=t
 if(n===17)f.fx('cutin',p)
 if(n<36)return
 const dmg=(p.c===1?16:p.c===0?13:12)+(p.phase===2?3:0)
 p.energy=min(100,p.energy+14);q.energy=min(100,q.energy+11)
 p.total+=dmg;q.received+=dmg;q.damage=min(100,q.damage+dmg)
 q.streakOwner=p.i;q.streak=1;q.streakDmg=dmg;q.streakTime=f.time
 q.hitBy=p;q.hitAt=q.touched=f.time
 for(const o of [p,q]){
  o.throwPose=null;o.t=0;o.buffer={};o.last={...inputs[o.i]};o.dir=sign((o===p?q:p).x-o.x)||o.dir
 }
 p.lock=.264;p.state='recover';p.inv=.1
 q.impact={dir:p.dir,force:11,dmg,k:1,age:0,high:false}
 f.grapple=null;f.freeze=sec(6)
 landDown(f,q)
 f.fx('hit',q,{k:1,charged:0,combo:0,by:p.c,source:p.i,sourcePhase:p.phase,kind:'throw',dir:p.dir,force:11,dmg,streak:1,sum:dmg,hold:6,high:false,hitY:.38,word:v.back?'背投':'投技'})
 if(f.cfg.lab)f.report={at:f.time,damage:dmg,total:dmg,hits:1,startup:6,tier:'throw'}
}
export function labInput(f,p){
 switch(f.cfg.dummy){
  case 'high':return {guard:true}
  case 'low':return {guard:true,down:true}
  case 'auto':return f.bot(p)
  case 'reply':return {light:(Math.floor(f.time*60)%22)<5}
  default:return {}
 }
}
export function training(f){
 for(const p of f.players){
  p.energy=100
  if(p.c===1&&p.phase===1&&p.damage>=50&&p.damage<100)p.pendingTransform=true
  if(p.damage>=100){
   p.damage=99;p.touched=f.time
  }
  if(p.damage&&f.time-max(p.hitAt,p.touched)>1.81&&!p.stun&&!p.fall&&p.downAge==null){
   if(p.phase===2)f.setPhase(p,1)
   p.damage=0;p.shield=100;p.streak=p.streakDmg=0;p.streakOwner=null;p.pendingTransform=false
   f.fx('recover',p)
  }
 }
 f.tryTransform()
}
export function finishRound(f,p){
 p.lives=0;p.falls++;p.defeated=true;p.guard=p.fall=p.pendingTransform=p.low=false
 if(p.hitBy&&f.time-p.hitAt<8)p.hitBy.ko++
 f.fx('ko',p,{source:p.hitBy?.i,sourcePhase:p.hitBy?.phase,vx:p.vx,vy:p.vy})
 p.t=p.lock=p.charge=p.guardTime=p.stun=0
 p.move=p.prep=p.attempt=p.cue=p.throwPose=null;p.last={};p.buffer={}
 p.state='hit'
 if(p.downAge==null){
  const d=p.impact?.dir||-p.dir
  p.impact={age:0,high:true,dir:d,force:max(10,p.impact?.force||0),dmg:p.impact?.dmg||10,k:p.impact?.k??1}
  p.vx=d*min(5.8,max(2.45,abs(p.vx)));p.vy=clamp(p.vy,4.1,6.75);p.ground=-1
 }else p.state='down'
}
export function settle(f,dt){
 // Let the winning strike finish and the other combatant hit the floor.
 f.aftermath=(f.aftermath||0)+dt
 const step=dt*(.26+.74*ramp(f.aftermath,.056,.41))
 f.poseTime+=step
 for(const p of f.players){
  p.t+=step
  if(p.impact)p.impact.age+=step
  if(p.downAge!=null){p.downAge=min(.353,p.downAge+step);continue}
  if(p.ground<0){
   p.vy-=step*23.5;p.y+=step*p.vy
   if(p.y<=0){
    p.y=p.vy=0;p.ground=0
    if(p.defeated){landDown(f,p);continue}
   }
  }
  p.x=clamp(p.x+p.vx*step,-f.stage.floor+.26,f.stage.floor-.26)
  p.vx*=p.ground<0?.994:.82
  if(!p.defeated){
   if(p.move&&p.t<p.move.duration&&f.aftermath<.8)continue
   p.move=p.prep=p.attempt=p.impact=null;p.guard=p.low=false
   if(p.ground>=0){
    p.state='idle';p.idle+=step
    if(p.i===f.winner)p.celebrate=max(0,f.aftermath-.82)
   }
  }
 }
}
