// Match rules for the three new slots. All counters advance in live simulation
// time so parries, pauses, hit-stop and cinematic beats cannot charge them.
import {strategic,courtAce,streamer} from './expansion.js'
const {min,max}=Math
const left=n=>(Math.ceil(n*10-1e-7)/10).toFixed(1)
export function meterLabel(p){
 switch(p.c){
  case strategic:return '计策 '+p.plans+'/2'
  case courtAce:return p.beatClock>=2.5?'聚光 +4':'聚光 '+left(2.5-p.beatClock)+'s'
  case streamer:return p.comeback>0?'逆转 '+left(p.comeback)+'s':p.behind?'五五开就绪':'五五开'
  default:return ''
 }
}
export function clock(f,p,dt){
 if(p.c===courtAce)p.beatClock=min(2.5,p.beatClock+dt+1e-12)
 if(p.c===streamer){
  p.comeback=p.comeback<=dt+1e-8?0:p.comeback-dt
  p.behind=p.damage-(f.nearest(p)?.damage??100)>=15&&!f.cfg.sudden
 }
}
export function configure(p,m){
 const k=m.k
 if(p.c===strategic){
  if(k===0)m.range=1.86
  if(k===1)m.range=2.27+.35*m.charged
  if(k===2)m.wind=.203
  if(k===3)Object.assign(m,{wind:.137,range:1.66,duration:.525,dmg:11})
  if(k===4)m.range=1.68
  if(k===5)Object.assign(m,{trap:true,wind:.191,range:0,dmg:11})
  if(k===6)Object.assign(m,{round:false,range:5.6,wind:.335,dmg:26,angle:.54})
 }else if(p.c===courtAce){
  if(k===1){
   m.range=1.83+.35*m.charged
   if(!m.air&&!p.low){
    // Keep the original reach, but spend most of it covering ground. The
    // active frame is measured from the shoulder instead of an extended palm.
    m.drive=m.range-.99;m.range=.99;p.vx=0
   }
  }
  if(k===2){m.wind=.132;m.angle=.36}
  if(k===3){p.inv=.13;Object.assign(m,{range:1.39,dmg:9,duration:.42})}
  if(k===4){m.dmg=11;m.angle=1.19}
  if(k===5)Object.assign(m,{wind:.105,range:1.85,dmg:12,angle:.44})
  if(k===6)Object.assign(m,{round:false,range:3.4,dmg:28,wind:.365,angle:1.13})
 }else if(p.c===streamer){
  if(k===0)m.range=1.59
  if(k===1)m.range=2.13+.27*m.charged
  if(k===2)m.wind=.127
  if(k===3)Object.assign(m,{wind:.058,range:1.5,dmg:11})
  if(k===4)m.dmg=9
  if(k===5)Object.assign(m,{range:2.3,dmg:10,wind:.167})
  if(k===6)Object.assign(m,{round:false,range:4.9,wind:.29,angle:.62})
 }
}
export function shoulderSpeed(f,p,dt){
 const m=p.move,q=f.nearest(p)
 if(!q||p.t>m.wind+dt)return 0
 const space=max(0,(q.x-p.x)*m.face-.79)
 // Tell the footwork how far the approach can actually travel, including
 // point blank contacts where the rear boot should never leave the ground.
 m.stepScale??=min(1,space/.54)
 const step=t=>{
  const v=min(1,max(0,(t/m.wind-.16)/.77))
  return v*v*(3-2*v)
 }
 return m.face*min(space,m.drive*(step(p.t)-step(p.t-dt)))/dt
}
export function onContact(f,p,q,m){
 let bonus=0,word=''
 if(m.kind==='throw'||m.k>6)return {bonus,word}
 if(p.c===strategic){
  if(m.kind==='scroll'){
   p.plans=min(2,p.plans+1);word=p.plans===2?'两计已成':'得一计'
  }else if(m.k===1&&p.plans>=2){
   bonus=5;q.mute=max(q.mute,1.2);p.plans=0;word='运筹帷幄 +5'
  }
  if(m.kind==='formation'){q.tie=max(q.tie,1.5);word='八阵缠足'}
 }
 if(p.c===courtAce){
  if(m.k===5)p.vx=-p.dir*5.8
  if(p.beatClock>=2.5&&m.k!==6){p.beatClock=0;bonus=4;word='聚光 +4'}
 }
 if(p.c===streamer){
  if(m.k===5){q.mute=max(q.mute,1.25);word='静音'}
  if(m.k===1&&p.damage-q.damage>=15&&!f.cfg.sudden&&p.comeback<=0){
   p.comeback=5;p.energy=min(100,p.energy+5);p.damage=max(0,p.damage-5);word='五五开 +5'
  }
 }
 return {bonus,word}
}
export function result(f,s,p,q){
 const a=s.a.id
 switch(a){
  case 'fleet':{
   const fee=min(q.energy,18,100-p.energy);q.energy-=fee;p.energy+=fee
   return '借能 '+Math.round(fee)
  }
  case 'gate':return '空城换位'
  case 'debate':q.mute=2.1;return '无言以对'
  case 'lanterns':{
   const n=s.air&&!f.cfg.sudden?min(7,p.damage):0
   p.damage-=n;return n?'续命 +'+Math.ceil(n):!s.air?'魏延踩灯':f.cfg.sudden?'决胜禁疗':'护灯成功'
  }
  case 'bag':{
   q.shield=max(0,q.shield-35)
   if(s.closed&&p.plans<2){p.plans++;return '闭门得一计'}
   return '三顾破防 −35'
  }
  case 'tripod':q.tie=1.4;return '断水缠足'
  case 'clock':p.beatClock=2.5;return '聚光就绪'
  case 'crossover':return '露出鸡脚'
  case 'encore':return '原地倒带'
  case 'tipoff':return s.air?'弹射 +5':'背带兜底'
  case 'solo':return '只因你太美'
  case 'buzzer':return s.voted?'补票成功 · 得票 +'+s.bonus:s.bonus?'得票 +'+s.bonus:'压哨投票'
  case 'coffee':q.slow=2.2;return '奶泡减速'
  case 'double':return s.bonus?'加倍 +7':'普通加倍'
  case 'disconnect':q.tie=1.9;return '正在重连'
  case 'rocket':return s.air?'升空 +4':'礼物已收'
  case 'desk':q.shield=max(0,q.shield-30);return '空格 −30'
  case 'parachute':p.energy=min(100,p.energy+12);return '补给 +12'
  default:return ''
 }
}

// Optional choices at the normal reaction interval, using the same pad
// commands as a player. Let the shared bot handle throws, escapes and movement.
export function botChoice(p,q,d,r){
 if(p.stun||p.blockstun||p.ground<0||p.downAge!=null||p.charge||q.inv>.15||q.downAge!=null)return
 const dx=q.x-p.x,gap=Math.abs(dx),height=q.y-p.y
 if(p.lock&&!p.allow)return
 if(!p.mute&&p.energy>=100){
  const reach=p.c===strategic?5.45:p.c===courtAce?3.26:4.77
  if(!p.last.ult&&gap<reach&&height<1.38)return {ult:true}
  return
 }
 if(p.c===courtAce)return
 const plan=p.c===strategic,earn=plan?p.plans===2:p.behind&&!p.comeback
 if(p.allow&&p.move){
  if(p.allow.k===0&&p.allow.combo<3&&!p.last.heavy&&gap<2.08&&r()<(earn?.8+.095*d:.2+.12*d))return {heavy:true}
  return
 }
 if(q.guard&&gap<1.2)return
 const ready=!p.mute&&!p.cd&&!p.last.skill
 if(height>.57){
  if(ready&&!p.tie&&gap<1.88&&p.airSkill&&r()<.31+.18*d)return {up:true,skill:true}
  return
 }
 if(q.move&&gap<2.1&&r()<.16+.12*d)return {guard:true,down:q.move.tier==='low'&&r()<.55+d*.19}
 if(earn&&!p.last.heavy&&gap<(plan?2.23:2.1)&&(q.stun||q.lock>.17||r()<.57+.1*d))return {heavy:true}
 if(ready){
  if(!plan&&gap<2.24&&!q.mute&&(q.energy>64||p.behind)&&r()<.21+d*.08)return {down:true,skill:true}
  if(plan&&gap>1.5&&gap<2.25&&!q.tie&&q.vx*dx<0&&r()<.16+d*.07)return {down:true,skill:true}
  if(!plan&&p.energy>=20&&p.energy<82&&!p.trickCD&&!p.last.trick&&gap<2.7&&r()<.20+d*.06)
   return {trick:true,[dx>0?'right':'left']:true}
  if(gap>1.94&&gap<5.75&&r()<(plan&&p.plans<2?.46:.37)+d*.085)return {skill:true}
 }
 if(!p.last.light&&gap<(plan?1.83:1.54)&&r()<.28+.087*d)return {light:true}
}
