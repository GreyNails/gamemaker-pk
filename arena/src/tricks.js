// Live wind-ups and independently moving props keep their own 60 Hz clocks.
// Only a confirmed hit takes control of both fighters, the stage and the clock.
import {result} from './tactics.js'
import {clamp} from './data.js'
import {retreatGuard} from './versus.js'
import {cuts,cutOf,cutName} from './repertoire.js'
import {placePair,contactFrames} from './blocking.js'
const {abs,min,max,sign,sin,PI}=Math
const edge=f=>f.stage.floor-.32
const inside=(f,x)=>clamp(x,-edge(f),edge(f))
const grounded=p=>p.ground>=0&&p.y<.08
export const beats=[35,71,107]
// The ticket hits the slot on frame 97. Only a new press can add one vote.
export const ballotFrame=97,ballotWindow=10
export const cooldown=3.25
export const examStart=39,examEnd=144
function question(f,strong){
 const bank=strong?[['3 × 4',12,7],['8 + 6',14,16],['14 − 5',9,11],['2 × 8',16,10]]:
  [['1 + 1',2,'★'],['3 − 1',2,3],['2 + 3',5,6],['4 − 3',1,7]]
 const [problem,correct,wrong]=bank[f.cfg.showcase?0:Math.floor(f.rnd()*bank.length)]
 const key=f.rnd()<.5?-1:1
 return {problem,key,options:key<0?[correct,wrong]:[wrong,correct],held:0,pick:0,points:strong?10:8}
}
export function botTrick(f,p,q,r,d){
 if(!q||p.trickCD||p.mute||p.lock||p.stun||p.last.trick||r()>.18+.07*d)return
 const x=abs(q.x-p.x),face=sign(q.x-p.x)||p.dir
 if(p.ground<0)return p.y>.8&&x<cutOf(p.c,13).range?{trick:true}:undefined
 const options=cuts[p.c].filter(a=>{
  if(a.k===13||x>a.range)return false
  switch(a.id){
   case 'screen': return q.move||q.prep
   case 'gate':case 'crossover':case 'solo':case 'bag':case 'desk':case 'salon':case 'strap':return grounded(q)
   case 'encore':case 'phone':return x>1.25
   case 'double':return p.energy>=20
   case 'lanterns':case 'rocket':case 'tipoff':return q.y>.21
   case 'credit':return p.damage>4
   case 'wind':return x>1.25||f.pulses.length>0
   case 'brain':return x>2
   default:return true
  }
 })
 if(!options.length)return
 const k=options[Math.floor(r()*options.length)].k
 return {trick:true,right:k===9&&face>0||k===10&&face<0,left:k===9&&face<0||k===10&&face>0,up:k===11,down:k===12}
}
export function clearTricks(p){
 p.prep=p.cue=null;p.trickCD=p.tie=p.mute=p.muddle=p.fringe=0
}
export function startTrick(f,p,k){
 const a=cutOf(p.c,k),q=f.nearest(p)
 const miss=word=>{f.fx('tag',p,{word});return false}
 if(!q||!a||f.cut||f.movie||p.trickCD)return false
 if((p.ground<0)!==(k===13))return miss(k===13?'先跳起来':'落地出招')
 if(p.mute)return miss('封招')
 if(p.tie&&['screen','credit','strap','gate','crossover'].includes(a.id))return miss('缠足')
 const d=p.dir=sign(q.x-p.x)||p.dir
 const tx=inside(f,p.x+d*min(abs(q.x-p.x),a.range))
 const duration=a.id==='screen'?50:a.wind+(['pot','mayo','brain','credit','wind','phone'].includes(a.id)?14:16)
 p.prep={a,d,tx,n:0,duration,x:p.x,height:p.y,powered:p.phase===2}
 p.state='trick';p.guard=false;p.guardTime=p.charge=p.t=p.combo=p.chain=p.vx=p.vy=0;p.impact=p.move=null
 p.lock=duration/60;p.trickCD=cooldown;p.buffer={}
 f.fx('trick',p,{k,id:a.id,tx,wind:a.wind,word:cutName(p.c,k,p.phase===2)})
 return true
}
// Screen is a true counter. Projectiles are consumed once, never allowed to
// interrupt the follow-up on the first frame after returning to real time.
export function counterScreen(f,p,q,k){
 const v=p.prep
 if(!q||p.inv||q.inv||q.out||!q.lives||f.cut||k===6||v?.a.id!=='screen'||v.n<5||v.n>40||abs(q.x-p.x)>v.a.range)return false
 confirm(f,p,q,v)
 return true
}
function tryCatch(f,p,q,v,y){
 const {a,d}=v
 if(!q||q.inv||p.out||p.stun||p.inv||q.out||!q.lives||q.damage>=100||p.damage>=100||f.cut)return false
 if(counterScreen(f,q,p,a.k))return true
 const parry=q.move?.counter&&q.t<.225
 if((q.guard||parry||f.cfg.versus&&retreatGuard(q))&&!['salon','solo','desk','bag'].includes(a.id)){
  f.hit(q,p,{k:a.k,dmg:a.id==='ink'?74/1.73:a.damage,angle:.4,power:6,kind:a.id,y:y??q.y+.83},d)
  if(p.stun)p.prep=null
  return true
 }
 confirm(f,p,q,v)
 return true
}
function confirm(f,p,q,v){
 const a=v.a,d=sign(q.x-p.x)||v.d
 const cut=f.cut={i:p.i,j:q.i,a,d,x0:p.x,x1:q.x,y0:p.y,y1:q.y,n:0,t:0,u:0,
  powered:v.powered,primed:!!p.prep,beats:0,last:true,bonus:0,mid:(p.x+q.x)*.5,hit:false,air:q.y>.25,
  glow:0,accent:-1}
 if(a.id==='bag')cut.closed=!!(q.guard||f.cfg.versus&&retreatGuard(q))
 if(a.id==='double'&&p.energy>=20){p.energy-=20;cut.bonus=7}
 if(a.id==='buzzer')cut.bonus=min(5,max(0,Math.round(v.height*2.4)))
 if(a.id==='quiz')cut.quiz=question(f,v.powered)
 if(a.id==='sister')cut.bonus=max(0,min(6,Math.floor(v.height*2.5)))
 // Landed sauce stays where it fell. Its lifetime only advances on live
 // frames and it can never trigger another slip after this sequence.
 f.gags=f.gags.filter(b=>b.a.id==='mayo'&&(b===v||b.spent))
 f.pulses=[];f.freeze=0;f.frozenInput=[]
 for(const o of [p,q]){
  if(f.cfg.versus){
   o.fall=o.low=o.guard=o.dash=false;o.airHits=o.blockstun=0
   o.attempt=o.allow=o.downAge=null
  }
  o.prep=o.impact=o.move=null;o.guard=false;o.last={};o.buffer={}
  o.t=o.charge=o.lock=o.stun=o.inv=o.combo=o.chain=o.vx=o.vy=o.guardTime=o.idle=0;o.state='idle'
 }
 p.dir=d;q.dir=-d
 p.cue={cut,owner:true};q.cue={cut,owner:false}
 placePair(f,cut)
 f.fx('feature',p,{k:a.k,id:a.id,tx:q.x,targetC:q.c})
}
function toss(f,p,prep){
 const {a,d,tx,powered}=prep
 const b={a,owner:p,d,tx,n:0,x:p.x+.37*d,y:1.15,x0:p.x,duration:72,powered}
 switch(a.id){
  case 'brain':b.duration=63;break
  case 'pot':b.x=tx;b.y=.015;b.duration=40;break
  case 'mayo':b.duration=23+(powered?276:216);break
  case 'credit':b.duration=118;break
  case 'wind':b.duration=37;break
  case 'phone':b.duration=49;break
  case 'quiz':b.duration=34;b.height=p.y+1.1;break
  default:return false
 }
 f.gags.push(b)
 return true
}
function advance(f,b){
 const {owner:p,a,d,tx,powered,x0}=b,n=++b.n
 const q=f.nearest(p)
 if(!q||p.out||!p.lives||n>b.duration)return false
 const near=r=>abs(q.x-b.x)<r
 let hit=false
 switch(a.id){
  case 'quiz':{
   const t=n/b.duration
   b.x=x0+(tx-x0)*(1-(1-t)**1.76);b.y=.086+(1-t)*b.height+sin(t*PI)*.66
   hit=near(.84)&&b.y<q.y+q.def.h&&q.y<b.y+.16
   break
  }
  case 'pot':
   hit=n>=31&&near(1.02)&&q.y<.55
   break
  case 'mayo':{
   const t=min(1,n/23)
   b.x=x0+(tx-x0)*t;b.y=(1-t)*1.21+4.62*t*(1-t)+.04
   if(n>=23&&near(powered?1.67:1.19)&&q.y<.39){
    if(!q.inv&&!q.guard)q.slow=max(.26,q.slow)
    hit=!b.spent
   }
   break
  }
  case 'credit':
   b.x+=b.d*.162;b.y=.39+abs(sin(n*.166))*.8
   if(abs(b.x)>edge(f)){
    if(b.banked)return false
    b.x=inside(f,b.x);b.d*=-1;b.banked=true
    f.fx('propBeat',p,{id:a.id,k:a.k,x:b.x,which:2})
   }
   hit=near(.54)&&q.y<b.y+.14
   break
  case 'brain':{
   const t=n/b.duration
   b.x=x0+(p.x-x0)*t+d*min(6,abs(tx-x0)+.99)*sin(PI*t)
   b.y=1.14+1.38*sin(PI*t)-.98*max(0,sin((t-.46)*PI*2))
   hit=n>=32&&near(.56)&&q.y<b.y+.12
   break
  }
  case 'phone':{
   const t=min(1,n/26)
   b.x=x0+(min(1,(49-n)/23))*(.38+a.range*t)*d
   b.y=1.28-.65*t+.31*sin(t*PI)
   hit=n<=26&&abs(q.x-x0)>1.12&&near(.64)&&q.y<b.y+.03
   break
  }
  case 'wind':
   b.x=x0+d*(.41+.117*n)
   for(const shot of f.pulses){
    if(shot.owner&&shot.owner!==p&&['flower','bubble','fire','scroll','basket','chat'].includes(shot.kind)&&!shot.reflected&&abs(shot.x-b.x)<.88){
     shot.owner=p;shot.hits.clear();shot.reflected=true;shot.sourcePhase=p.phase;shot.vx=d*abs(shot.vx)*1.19;shot.dmg+=3;shot.life=1.5
     f.fx('parry',p,{x:b.x,y:shot.y,word:'原物奉还',k:a.k,dir:d})
    }
   }
   hit=near(.7)&&q.y<2.09
   break
 }
 if(hit&&tryCatch(f,p,q,b,b.y)){
  if(a.id==='mayo'){b.spent=true;return true}
  return false
 }
 return true
}
export function stepTricks(f){
 for(const p of f.players){
  const v=p.prep
  if(!v)continue
  if(p.stun||p.out||!p.lives||p.damage>=100||p.state!=='trick'){p.prep=null;continue}
  const n=++v.n,{a,d}=v,q=f.nearest(p)
  if(n>=v.duration){p.prep=null;continue}
  if(a.k===13&&n<=a.wind){
   const t=n/a.wind
   p.y=v.height+sin(PI*t)*(a.id==='sister'?.44:.21)
   if(a.id==='parachute')p.x=inside(f,v.x+d*min(1.16,max(0,(v.tx-v.x)*d-1.13))*t)
   if(a.id==='sister')p.x=inside(f,v.x+d*min(1.53,max(0,(v.tx-v.x)*d-1.42))*t*t*(3-2*t))
  }
  if(a.id==='strap'&&n>6&&n<=a.wind)p.x=inside(f,p.x+d*min(.225,max(0,((q?.x??p.x)-p.x)*d-1.03)))
  if(a.id==='debate'&&n<=a.wind)p.x=inside(f,p.x-d*.015)
  if(a.id==='credit'&&n<=a.wind)p.x=inside(f,p.x-d*.068)
  if(a.id==='screen'||n<a.wind)continue
  if(n===a.wind){
   f.fx('launch',p,{k:a.k,id:a.id,tx:v.tx})
   v.projectile=toss(f,p,v)
  }
  if(!q||v.projectile||n>a.wind+5||v.resolved)continue
  const dx=(q.x-p.x)*d,dy=q.y-p.y
  const reach=a.id==='strap'?1.49:a.range
  const h={strap:.34,luna:4.5,jelly:4.1,flood:3.64,salon:.23,wallet:1.36,ink:1.95,riff:1.69,council:.32,
   fleet:.57,gate:.1,debate:1.76,lanterns:4.3,bag:.28,tripod:1.95,
   clock:1.57,crossover:.32,encore:1.86,tipoff:4.32,solo:.1,buzzer:1.9,
   coffee:.63,double:1.41,disconnect:1.23,rocket:4.11,desk:.11,parachute:1.34}[a.id]
  if(a.id==='encore'&&dx<1.22)continue
  if(['gate','crossover','solo','desk','bag'].includes(a.id)&&!grounded(q))continue
  if(['tripod','parachute'].includes(a.id)&&abs(q.x-v.tx)>1.26)continue
  if(a.id==='sister'?abs(q.x-v.tx)<1.12&&q.y<.69:dx>-(a.id==='luna'?1.2:.23)&&dx<=reach&&dy<=h){
   if(tryCatch(f,p,q,v))v.resolved=true
   if(f.cut)return
  }
 }
 for(let i=f.gags.length-1;i>=0;i--){
  const b=f.gags[i]
  if(!advance(f,b)&&!f.cut)f.gags.splice(i,1)
  if(f.cut)return
 }
}
function resolve(f,s,p,q){
 const {a,d,powered}=s
 let dmg=Math.round(a.damage*(powered?1.2:1))+s.bonus
 if((a.id==='luna'||a.id==='tipoff')&&s.air)dmg+=5
 if(a.id==='rocket'&&s.air)dmg+=4
 if(s.quiz?.pick&&s.quiz.pick===s.quiz.key)dmg-=s.quiz.points
 if(p.c===0&&q.mark>0&&q.markBy===p.i){dmg+=6;q.mark=0}
 if(q.buff>0){q.buff=0;s.ward=true}
 let word=result(f,s,p,q)
 // A cinematic has one authoritative damage tick. Secondary beats only
 // animate the target so a round end cannot steal the last camera cut.
 q.hitBy=p;q.hitAt=f.time;p.total+=dmg;q.damage=min(100,q.damage+dmg)
 if(f.cfg.versus){
  q.received+=dmg
  if(f.cfg.lab)f.report={hits:1,damage:dmg,total:dmg,tier:'trick',startup:a.wind}
 }
 q.energy=min(100,q.energy+dmg*.73);p.energy=min(100,p.energy+dmg*.88+2)
 q.streakOwner=p.i;q.streakTime=f.time;q.streak=1;q.streakDmg=dmg
 if(q.phase===1&&q.c===1&&q.damage>=50&&q.damage<100)q.pendingTransform=true
 switch(a.id){
  case 'strap':q.tie=1.8;word='缠足';break
  case 'salon':q.fringe=q.mark=4;q.markBy=p.i;word='同款刘海';break
  case 'credit':{
   const heal=f.cfg.sudden?0:Math.min(7,p.damage);p.damage-=heal
   word=heal?'续命 +'+Math.ceil(heal):'免费续关';break
  }
  case 'wallet':{
   const fee=min(q.energy,powered?36:24,100-p.energy);q.energy-=fee;p.energy+=fee
   word='转账 '+Math.round(fee);break
  }
  case 'mayo':q.slow=powered?2.6:1.9;word='脚底抹酱';break
  case 'brain':q.muddle=powered?2.4:1.8;word='左右颠倒';break
  case 'ink':q.mute=2.4;word='封招';break
  case 'riff':word=s.bonus?'踩点 +'+s.bonus:'低音暴走';break
  case 'council':word='全票通过';break
  case 'sister':word=s.bonus?'高空 +'+s.bonus:'妹妹驾到';break
  case 'quiz':word=s.quiz.pick===s.quiz.key?'答对减伤 −'+s.quiz.points:s.quiz.pick?'答案是错的':'交白卷';break
 }
 s.dmg=dmg;s.result=word;s.hit=true
 f.fx('impactCut',p,{k:a.k,id:a.id,dir:d,x:q.x,y:q.y,targetC:q.c,dmg,word})
}
export function stepCut(f,inputs){
 const s=f.cut,{a,d,powered}=s,p=f.players[s.i],q=f.players[s.j]
 s.t=++s.n/60;s.u=s.n/a.frames
 if(s.quiz){
  const card=s.quiz,keys=inputs[q.i]
  let pick=+!!keys?.right-+!!keys?.left
  if(q.slot.cpu&&s.n===103)pick=card.key*(f.rnd()<.37+(f.cfg.level??1)*.22?1:-1)
  if(pick&&pick!==card.held&&!card.pick&&s.n>=examStart&&s.n<=examEnd){
   card.pick=pick
   f.fx('answer',q,{id:a.id,k:a.k,correct:pick===card.key})
  }
  card.held=pick
 }
 if(a.id==='buzzer'&&!s.voted&&s.bonus<5){
  const held=p.slot.cpu?s.n===ballotFrame&&f.rnd()<.32+(f.cfg.level??1)*.21:!!inputs[p.i]?.trick
  if(held&&!s.last&&abs(s.n-ballotFrame)<=ballotWindow){
   s.voted=true;s.bonus++
   f.fx('rhythm',p,{k:a.k,id:a.id,which:1})
  }
  s.last=held
 }
 if(a.id==='riff'){
  const held=p.slot.cpu?beats.some(n=>s.n===n&&f.rnd()<.45+(f.cfg.level||0)*.17):!!inputs[p.i]?.trick
  if(held&&!s.last){
   const j=beats.findIndex(n=>abs(s.n-n)<=7)
   if(j>=0&&!(s.beats&(1<<j))){
    s.beats|=1<<j;s.bonus+=2
    f.fx('rhythm',p,{k:a.k,id:a.id,which:j})
   }
  }
  s.last=held
 }
 placePair(f,s)
 const times=contactFrames(s)
 const j=times.indexOf(s.n)
 if(j>=0){
  s.accent=s.n
  if(j===times.length-1)resolve(f,s,p,q)
  else f.fx('propBeat',p,{id:a.id,k:a.k,x:q.x,y:q.y,which:j,saved:a.id==='lanterns'&&s.air})
 }
 if(s.hit&&q.damage>=100&&f.cfg.versus&&!f.cfg.lab){
  // Blend the last beat of this exact throw/stunt into a fall. Its horizontal
  // arc still belongs to the prop, so no extra launch is needed at the bell.
  const last=times[times.length-1]
  q.finishFall=clamp((s.n-last-1)/(a.frames-last-2),0,1)
  if(s.n>=a.frames){
   q.finishFall=null;q.downAge=0
  }
 }
 if(s.n<a.frames)return
 const side=['screen','council','gate','crossover'].includes(a.id)?-d:d
 for(const o of [p,q]){
  o.cue=null;o.buffer={};o.last={...inputs[o.i]};o.vx=o.vy=o.t=o.run=o.y=0
  o.state='idle';o.impact=null;o.ground=0;o.jumps=2;o.airSkill=true
 }
 p.dir=side;q.dir=-side
 if(['gate','crossover','encore'].includes(a.id)){q.stun=.21;p.lock=.07}
 if(['lanterns','rocket','tipoff'].includes(a.id)){q.ground=-1;q.vy=4.31;q.vx=side*.73;q.stun=.23}
 if(['tripod','clock','solo','desk','bag'].includes(a.id)){p.lock=.078;q.stun=.18}
 if(['fleet','double','debate','coffee','disconnect','buzzer','parachute'].includes(a.id)){
  q.vx=side*(s.ward?1.7:a.id==='parachute'?6:3.4);q.stun=.16
 }
 if(a.id==='phone'){q.stun=powered?.44:.23;p.lock=.06}
 if(a.id==='luna'){q.ground=-1;q.vy=7.38;q.vx=side*.81;q.stun=.32}
 if(a.id==='jelly'&&powered){q.ground=-1;q.vy=4.21;q.stun=.28}
 if(a.id==='screen')q.stun=.2
 if(a.id==='council'){q.stun=.22;p.lock=.06}
 if(a.id==='sister'){q.vx=side*4.4;q.stun=.18}
 if(a.id==='flood'||a.id==='wind'){q.vx=side*(s.ward?3:6);q.stun=.18}
 if(a.id==='strap')p.lock=.11
 p.trickCD=max(p.trickCD,2.42)
 f.cut=null
}
