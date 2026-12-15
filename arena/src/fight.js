import * as vs from './versus.js'
import {advanceFeet} from './gait.js'
import {botTrick,startTrick,stepTricks,stepCut,counterScreen,clearTricks} from './tricks.js'
import {roster,stages,specs,clamp,items} from './data.js'
import {duelStart,stepDuel} from './duel.js'
const sign=Math.sign,abs=Math.abs,max=Math.max,min=Math.min
export const tick=1/60
const transformFrames=87,transformSwitch=36
const mulberry=seed=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
import * as tactics from './tactics.js'
export class Fight{
 constructor(cfg,emit=()=>{}){
  this.cut=null;this.gags=[];this.intro=null;this.movie=null;this.transform=null;this.cfg=cfg;this.emit=emit;this.rnd=mulberry(cfg.seed??Date.now());this.stage=stages[cfg.stage]
  this.pads=[[0,0,this.stage.floor],...this.stage.ledges]
  this.frozenInput=[];this.time=0;this.left=cfg.time||180;this.freeze=0;this.done=false;this.pulses=[];this.drops=[];this.nextDrop=7;this.warn=10;this.waves=0;this.hazard=null
  this.players=cfg.slots.slice(0,2).map((slot,i)=>{
   const c=slot.char,def=roster[c],x=[-1.49,1.49][i]
   return {i,c,def,phase:1,pendingTransform:false,transformTime:undefined,team:i,slot,x,y:0,dir:-sign(x),vx:0,vy:0,ground:0,damage:0,energy:c===2?100:0,lives:cfg.lives,ko:0,falls:0,total:0,jumps:2,airSkill:true,
    plans:0,beatClock:0,comeback:0,behind:false,trickCD:0,mute:0,tie:0,muddle:0,fringe:0,cue:null,prep:null,state:'idle',impact:null,streak:0,streakDmg:0,streakOwner:null,streakTime:0,t:0,lock:0,move:null,last:{},buffer:{},stun:0,inv:0,out:0,slow:0,cd:0,icd:0,shield:100,guardTime:0,special:0,combo:0,chain:0,hitBy:null,hitAt:-100,hair:0,idle:0,mark:0,markBy:-1,charge:0,run:0,ai:0,aiHeld:{},dodge:0,drop:0,aim:0,coyote:.1,buff:0,rest:0,guard:false}
  })
  this.poseTime=0;this.grapple=null
  if(cfg.versus)for(const p of this.players)vs.prepare(this,p)
 }
 fx(type,p,o={}){this.emit({type,at:this.time,i:p?.i,c:p?.c,phase:p?.phase,sourcePhase:p?.phase,x:p?.x||0,y:p?.y||0,dir:p?.dir||1,...o})}
 setPhase(p,phase){
  if(p.c!==1||phase!==1&&phase!==2)return false
  p.phase=phase;p.pendingTransform=false
  // Keep the roster immutable, including when both players are starfish.
  p.def=phase===2?{...roster[1],h:1.77,mass:1.44}:roster[1]
  return true
 }
 beginTransform(p){
  // Practice can start this cut directly, without damaging the fighter.
  if(this.done||this.cut||this.movie||this.intro||this.transform||p.c!==1||p.phase!==1||!p.lives||p.out||p.damage>=100)return false
  if(p.ground<0||p.stun||p.downAge!=null||p.lock||p.blockstun||this.grapple||this.freeze>1e-6)return false
  this.transform={i:p.i,n:0,t:0}
  p.transformTime=0;p.pendingTransform=false
  p.state='idle';p.move=p.impact=null;p.buffer={};p.guard=false
  p.t=p.vx=p.vy=p.charge=p.guardTime=p.idle=p.combo=p.chain=0
  this.fx('transform',p,{duration:transformFrames*tick})
  return true
 }
 tryTransform(){
  for(const p of this.players){
   if(p.c!==1||p.phase!==1||p.out||!p.lives||p.damage>=100)continue
   if(p.damage>=50)p.pendingTransform=true
   if(p.pendingTransform&&this.beginTransform(p))return true
  }
  return false
 }
 stepTransform(){
  const cut=this.transform,p=this.players[cut.i]
  p.transformTime=cut.t=++cut.n/60
  if(cut.n===transformSwitch)this.setPhase(p,2)
  if(cut.n===transformFrames){
   p.transformTime=undefined
   this.transform=null
  }
 }
 enemies(p){return this.players.filter(q=>q.team!==p.team&&q.lives&&q.out<=0)}
 nearest(p){return this.enemies(p).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]}
 bot(p){
  p.ai-=tick
  if(p.ai>0)return p.aiHeld
  const r=this.rnd,d=this.cfg.level??1
  p.ai=(.16-d*.043)+r()*.068
  const a={},q=this.nearest(p),outside=abs(p.x)>this.stage.floor-.2||p.y<-.1
  let target=q||{x:0,y:0}
  const item=this.drops.find(v=>abs(p.x-v.x)<3&&v.y<3)
  if(item&&q&&abs(q.x-p.x)>2)target=item
  let dx=(outside?0:target.x)-p.x,dy=target.y-p.y,dist=abs(dx)
  if(outside||dist>(this.cfg.versus&&(p.c===2||p.c===3)?1.43:1.12))a[dx>0?'right':'left']=true
  if(outside){
   if(p.vy<1&&p.y<1.6){if(p.jumps)a.jump=true;else if(p.airSkill){a.up=true;a.skill=true}}
  }else if(q){
   if(dy>1.15&&p.vy<=0&&r()<.72)a.jump=true
   if(dy< -1.5&&p.ground>0)a.down=true
   if(abs(p.x)>this.stage.floor-1&&dx*p.x>0)a.left=a.right=false
   if(this.cfg.versus){
    // Patrick's slower jabs lose most races with faster light attacks.
    // Intercept a jump, or close the gap while a bubble is slowing the opponent.
    if(p.c===1&&d>0&&p.ground>=0&&!p.lock&&!p.stun&&!p.blockstun&&
       !p.cd&&!p.mute&&!p.tie&&!p.last.skill&&p.energy<100){
     if(dy>.59&&dist<2.16&&p.airSkill&&r()<.38*d)return p.aiHeld={up:true,skill:true}
     if(abs(dy)<.88&&dist>1.76&&dist<4.11&&(q.slow>.14||r()<d*.13)){
      return p.aiHeld={[dx>0?'right':'left']:true,skill:true}
     }
    }
    if(p.c===2&&!p.lock&&!p.stun&&p.ground>=0&&p.energy<100){
     if(dist<1.03&&q.move&&p.x*sign(dx)>-this.stage.floor+1.2&&r()<.43)return p.aiHeld={[dx>0?'left':'right']:true,down:q.move.tier==='low',guard:r()<.23}
     if(dist>1.7&&dist<4.7&&p.cd<=0&&!p.mute&&!p.last.skill&&r()<.45)return p.aiHeld={skill:true}
     if(q.slow&&dist>1.72&&dist<4.9&&p.cd<=0&&!p.tie&&!p.mute)return p.aiHeld={[dx>0?'right':'left']:true,skill:true}
    }
    if(p.c>=3){
     const choice=tactics.botChoice(p,q,d,r)
     if(choice){
      // Tap on a confirmed link. Holding a charge past the link window
      // would give the defender time to recover before the follow-up.
      p.aiHeld=choice.heavy?{}:choice
      return choice
     }
    }
    if(p.stun&&p.energy>=50&&p.streak>=2&&r()<.12+.15*d)return p.aiHeld={guard:true,heavy:true}
    if(dist<1.18&&!p.stun&&!p.lock&&(q.guard||r()<.051)&&r()<.28+d*.17)return p.aiHeld={light:true,heavy:true}
    if(p.allow&&p.move&&r()<.26+d*.29){
     return p.aiHeld=p.move.combo===2?{heavy:true}:p.move.combo===3||p.move.k>0?{skill:true,up:r()>.48}:{light:true}
    }
    if(q.move&&dist<2.5&&r()<.12+d*.12)return p.aiHeld={guard:true,down:q.move.tier==='low'&&r()<.58+.15*d}
    if(dist<1.6&&r()<.13)return p.aiHeld=r()<.5?{down:true,heavy:true}:{down:true,light:true}
    if(p.energy>=25&&dist>2.2&&!p.cd&&r()<.05+d*.028)return p.aiHeld={guard:true,skill:true}
   }
   const trick=botTrick(this,p,q,r,d)
   if(!p.mute&&p.energy>=100&&dist<(p.c===3?5.5:p.c===4?3.3:p.c===5?4.8:4))a.ult=true
   else if(trick)return p.aiHeld=trick
   else if(q.move&&dist<2.4&&r()<.18+d*.15)a.guard=true
   else if(dist<1.83&&abs(dy)<1.6){
    if(!p.lock&&!p.stun)p.dir=sign(q.x-p.x)||p.dir
    let z=r()
    if(z<.19)a.heavy=true
    else if(z<.34){a.down=true;a.skill=true}
    else if(z<.79+d*.065)a.light=true
   }else if(dist<6&&r()<.26+d*.055&&abs(dy)<1.6){if(r()<.6)a.left=a.right=false;a.skill=true}
   if(this.hazard&&this.time>this.hazard.start-.5&&p.ground>=0&&r()<.35)a.jump=true
  }
  return p.aiHeld=a
 }
 state(p,s){if(p.state!==s){p.state=s;p.t=0}}
 begin(p,kind){
  if(kind>=8)return startTrick(this,p,kind)
  const c=p.c,a=p.ground===-1,sp=specs[c]
  if(kind===6&&c===2){
   const q=this.nearest(p)
   if(!q||Math.abs(q.x-p.x)>3.9||Math.abs(q.y-p.y)>1.7||q.inv>.001){
    this.fx('tag',p,{word:!q||q.inv>0?'等待时机':'靠近对手'});return
   }
   p.energy=0;p.move={k:6,combo:0,duration:7.6,wind:4.433,active:.16,face:p.dir,charged:0}
   this.gags=[];p.prep=q.prep=null;duelStart(this,p,q);return
  }
  let m={k:kind,sourcePhase:p.phase,charged:kind===1?p.charge:0,combo:0,wind:.083,duration:.32,active:.13,dmg:5,power:3.55,range:1.55,angle:.36,hits:new Set,face:p.dir,air:a,started:false}
  if(kind===0){
   p.combo=p.chain>0?p.combo%3+1:1;p.chain=.66;m.combo=p.combo
   Object.assign(m,{dmg:(a?8:[4,5,8][p.combo-1])+(c===1?2:0),power:a?6:p.combo===3?7.5:3,wind:c===1?.105:.065,duration:a?.39:p.combo===3?.4:.255,range:1.63,angle:p.combo===3?.55:.31})
   if(!a)p.vx+=m.face*(p.combo===1?1.33:3.55)
  }
  if(kind===1)Object.assign(m,{wind:.152,duration:.55,active:.16,dmg:12+p.charge*12,power:9.6+p.charge*4,angle:.53,range:(c===1||c===2?2.5:2.06)+.35*p.charge,round:c===1||c===2})
  if(kind===2)Object.assign(m,{wind:.17,duration:.47,dmg:sp[1],power:6.7,projectile:true})
  if(kind===3){Object.assign(m,{wind:.06,duration:.46,active:.265,dmg:c===1?15:10,power:c===1?8.4:6.9,range:1.45,angle:.48});p.vx=sp[2]*m.face;p.vy=max(p.vy,0);if(c===2)p.inv=.18}
  if(kind===4){Object.assign(m,{wind:.035,duration:.48,active:.34,dmg:10,power:8,angle:1.3,round:true,range:1.55});p.vy=sp[3];p.vx=m.face*2.7;p.airSkill=false;p.jumps=0;p.ground=-1;p.coyote=0;p.inv=.11}
  if(kind===5){
   Object.assign(m,{wind:.115,duration:.54,active:.215,dmg:13,power:8.3,range:2.15,round:true,angle:.85})
   if(c===0){p.guard=true;m.counter=true;m.wind=.21}
   if(c===1){if(a){p.vy=-18;m.wind=.035;m.duration=.64;m.active=.48}else m.dmg=16}
   if(c===2){m.trap=true;m.range=0}
  }
  if(kind===6){
   p.energy=0;p.inv=1.01
   Object.assign(m,{wind:.31,duration:1.03,active:.43,dmg:27,power:13,range:c===0?4.25:5.35,round:true,angle:.75})
   this.intro={i:p.i,n:0,t:0}
   p.introTime=0
   this.fx('charge',p,{k:6})
  }
  if(c===1&&p.phase===2){m.dmg=Math.round(m.dmg*1.2);m.power*=1.06}
  if(kind>=2&&kind<6)p.cd=kind===4?.24:kind===5?1.45:kind===2?.76:.88
  if(c>=3)tactics.configure(p,m)
  if(this.cfg.versus)vs.adapt(this,p,m)
  if((c===4&&(kind===2||kind===5))||c===3&&kind===5)m.tier='low'
  p.move=m;p.lock=m.duration;p.t=0;p.state='skill'+kind;p.charge=0;p.guard=false
  if(kind!==6)this.fx('start',p,{k:kind,combo:m.combo,charged:m.charged,air:m.air,wind:m.wind,duration:m.duration})
 }
 projectile(p,m,extra={}){
  let kind=['fire','bubble','flower','scroll','basket','chat'][p.c],sp=specs[p.c]
  const b={owner:p,k:m.k,tier:m.tier,ex:m.ex,wind:m.wind,sourcePhase:m.sourcePhase??p.phase,kind,x:p.x+.68*p.dir,y:p.y+(p.c===0?.28:.92),vx:p.dir*sp[0],vy:0,life:1.65,dmg:m.dmg,power:m.power,angle:.53,r:.39,hits:new Set,...extra}
  if(b.kind==='formation')b.base=p.y
  if(kind==='basket'&&m.k===2){b.base=p.y;b.y=b.base+.46;b.age=0;b.r=.265}
  this.pulses.push(b)
 }
 active(p,contacts){
  const m=p.move
  if(this.movie||this.intro||this.transform||!m||p.t+1e-8<m.wind)return
  const c=p.c
  if(!m.started){
   m.started=true
   this.fx('cast',p,{k:m.k,r:m.range,combo:m.combo,charged:m.charged,air:m.air,tier:m.tier,ex:m.ex})
   if(m.projectile)this.projectile(p,m)
   if(m.trap)this.projectile(p,m,{x:p.x,y:p.y+.28,vx:0,vy:0,kind:c===3?'formation':'petals',r:1.75,life:c===3?2.4:2.6})
   if(m.k===6){
    if(c===1){const q=this.nearest(p)||p;this.projectile(p,m,{x:q.x,y:q.y+5.8,vy:-14,vx:0,life:1.05,kind:'rock',tier:'over',r:1.52});m.range=0}
   }
  }
  if(m.trap||m.projectile||p.t>=m.wind+m.active+(this.cfg.versus?-1e-8:1e-8)||m.range===0)return
  for(const q of this.enemies(p)){
   const dx=q.x-p.x,dy=q.y+q.def.h*.47-p.y-p.def.h*.47
   if(this.cfg.versus&&m.tier==='low'&&q.y>p.y+.54)continue
   if(!m.hits.has(q)&&abs(dx)<m.range&&abs(dy)<(m.k===6?3.3:m.k===4?1.83:1.22)&&(m.round||dx*m.face>-.25)){
    if(contacts)contacts.push({q,p,m,d:sign(dx)||p.dir})
    else if(this.hit(q,p,m,sign(dx)||p.dir))m.hits.add(q)
   }
  }
 }
 hit(q,p,m,dir){
  if(q.out>0||q.lives<=0)return false
  if(q.inv>0){
   return false
  }
  if(counterScreen(this,q,p,m.k))return true
  const contact={by:p?.c,source:p?.i,sourcePhase:m.sourcePhase??p?.phase,k:m.k,combo:m.combo||0,charged:m.charged||0,kind:m.kind,dir,air:m.air||false}
  const parry=q.move?.counter&&q.t<.225
  const battle=this.cfg.versus
  if(battle&&vs.defense(this,q,p,m,dir,contact))return true
  if(!battle&&(q.guard||parry)&&m.k!==6){
   if(q.guardTime<.107||parry){
    q.energy=min(100,q.energy+12)
    if(p){
     p.stun=.39;p.move=p.prep=null;p.lock=0;p.vx=-dir*4.8;p.charge=0
     p.impact={dir:-dir,force:7,dmg:0,k:m.k,age:0,high:false};this.state(p,'hit')
    }
    if(parry){q.move.dmg=21;q.move.range=2.9;q.move.power=11}
    this.fx('parry',q,{...contact,word:'招架'});this.freeze=max(this.freeze,4*tick)
   }else{
    q.shield-=m.dmg*1.73;q.vx=dir*2.85
    this.fx('block',q,contact)
    if(q.shield<=1){q.guard=false;q.shield=0;q.stun=.96;this.fx('tag',q,{word:'破防'})}
   }
   return true
  }
  const status=battle?vs.classify(this,q,p,m):null
  if(status)Object.assign(contact,status)
  let dmg=m.dmg,boost=1,word=''
  if(p){
   if(p.c>=3){
    const effect=tactics.onContact(this,p,q,m)
    word=effect.word;dmg+=effect.bonus
   }
   if(p.c===0){if(m.k===2){q.mark=4;q.markBy=p.i}else if(q.mark>0&&q.markBy===p.i){dmg+=6;boost=1.17;q.mark=0;word='紫印'}}
   if(battle&&p.c===2&&m.k<6&&m.kind!=='throw'){
    // The last handspan of the fan is a spacing reward. A spent petal
    // slows only until the next physical strike cashes it in.
    const tip=abs(q.x-p.x)>1.16&&[0,1,2,4].includes(m.k)
    if(tip){dmg+=m.k===0?3:5;word='扇缘'}
    if(q.slow>0&&[0,1,3,4].includes(m.k)){dmg+=4;q.slow=0;word='落英'}
   }
   if(p.c===2&&m.k===2||m.kind==='petals')q.slow=1.13
   if(m.kind==='bubble'){q.slow=1.44;word='占线'}
   if(status){
    dmg=Math.max(1,Math.round(dmg*status.scale))
    if(!word)word=status.counter?'破招':status.punish?'确反':''
   }
   p.total+=dmg;p.energy=min(100,p.energy+(m.k===6?0:dmg*1.13+3))
   const link=battle?status.linked:q.streakOwner===p.i&&this.time-q.streakTime<.81
   q.streak=link?q.streak+1:1;q.streakDmg=(link?q.streakDmg:0)+dmg
   q.streakTime=this.time;q.streakOwner=p.i
   q.hitBy=p;q.hitAt=this.time
  }
  q.damage=min(100,q.damage+dmg);q.energy=min(100,q.energy+dmg*.73)
  // Latch the crossing now. A health pickup during knockback must not cancel it.
  if(q.c===1&&q.phase===1&&q.damage>=50&&q.damage<100)q.pendingTransform=true
  let force=(m.power+q.damage*(.063+m.power*.0026))*boost/q.def.mass
  if(q.buff>0){force*=.64;q.buff=0;word='护符'}
  q.vx=dir*Math.min(13,Math.cos(m.angle)*force);q.vy=max(2.3,min(10.25,Math.sin(m.angle)*force+1.6))
  // Early jabs stagger at close range. Save the big launch for the third contact.
  if(m.k===0&&m.combo>0&&m.combo<3&&!m.air){
   q.vx*=.52;q.vy*=.60
  }
  q.move=q.prep=null;q.lock=0;q.guard=false;q.charge=0;q.stun=min(.83,.129+force*.025)
  q.inv=.09;q.ground=-1;q.airSkill=true;q.jumps=max(1,q.jumps);q.idle=0;q.chain=0
  const high=m.k===4||m.k===1||m.k===6||m.combo===3||m.kind==='rock'
  const hold=m.k===6?8:m.k===1?5+Math.round(contact.charged*2):m.k===0&&m.combo!==3?2:dmg>=12||m.combo===3?4:3
  this.freeze=max(this.freeze,hold*tick)
  q.impact={dir,force,dmg,k:m.k,age:0,high}
  q.t=0;this.state(q,'hit')
  if(battle)vs.respond(this,q,p,m,contact)
  const hitY=m.tier==='low'?q.def.h*.225:m.kind?clamp(m.y-q.y,.24,q.def.h*.84):q.def.h*(high?.76:m.k===5?.39:.58)
  this.fx('hit',q,{...contact,dir,dmg,force,word,high,hitY,hold,streak:p?q.streak:0,sum:p?q.streakDmg:dmg})
  return true
 }
 jump(p){
  p.jumps=p.ground<0&&!p.coyote?0:1
  p.coyote=0;p.vy=p.def.jump;p.ground=-1;p.idle=0;this.state(p,'jump');this.fx('jump',p)
 }
 step(p,a){
  const dt=tick
  if(!p.lives)return
  if(p.muddle>0)a={...a,left:a.right,right:a.left}
  if(p.out>0){
   p.out=max(0,p.out-dt)
   if(!p.out){this.setPhase(p,1);p.x=[-1.8,1.8][p.i];p.y=1.25;p.vy=-.4;p.vx=0;p.inv=1.95;p.ground=-1;p.jumps=2;p.airSkill=true;p.shield=100;this.fx('spawn',p)}
   return
  }
  for(const key of ['lock','inv','cd','trickCD','tie','mute','muddle','fringe','stun','slow','chain','dodge','icd','drop','coyote','mark','buff']){
   p[key]=p[key]<=dt+1e-8?0:p[key]-dt
  }
  p.t+=dt
  if(p.impact){p.impact.age+=dt;if(p.impact.age>1)p.impact=null}
  if(p.state==='takeoff'&&!p.lock&&!p.stun)this.jump(p)
  if(p.c>=3)tactics.clock(this,p,dt)
  const x=+!!a.right-+!!a.left,air=p.ground===-1
  if(a.trick&&!p.last.trick){
   const side=Math.sign((this.nearest(p)?.x??p.x)-p.x)||p.dir
   p.nextTrick=air?13:a.down?12:a.up?11:!x?8:x===side?9:10
  }
  for(const k of ['trick','jump','light','heavy','skill','guard','ult','down']){
   p.buffer[k]=a[k]&&!p.last[k]? .118:max(0,(p.buffer[k]||0)-dt)
  }
  const duel=this.cfg.versus
  if(duel&&vs.readBattle(this,p,a,x))return
  const command=duel&&p.buffer.skill&&p.skillIntent||{x,up:a.up,down:a.down}
  p.last={...a}
  const take=k=>{if(!p.buffer[k])return false;p.buffer[k]=0;return true}
  if(!p.lock&&p.move){p.move=null;p.allow=null}
  // Don't let a buffered jump steal the first grounded recovery frame.
  if(p.pendingTransform&&!air&&!p.lock&&!p.stun)return
  if(p.stun<=0&&p.lock<=0){
   if(x&&!duel)p.dir=x
   p.guard=(duel?p.manual:!!a.guard)&&p.shield>1&&!air&&!(duel&&p.enhance)
   if(p.guard&&duel)vs.guardTick(this,p)
   else if(p.guard){
    if(!p.guardTime)this.fx('guard',p)
    p.guardTime+=dt;p.shield=max(0,p.shield-15*dt)
    if(p.shield<=1){p.guard=false;p.stun=.96;p.guardTime=0;this.state(p,'hit');this.fx('tag',p,{word:'破防'})}
   }else p.guardTime=0
   if(p.stun>0){p.charge=0}
   else if(!duel&&a.guard&&x&&!p.tie&&!p.dodge&&take('guard')){
    p.guard=false;p.lock=.334;p.dodge=.8;p.inv=.242;p.vx=x*11.9;p.charge=0;this.state(p,'dodge');this.fx('dash',p)
   }else if(p.guard){this.state(p,'guard');p.charge=0}
   else if(p.charge>0&&(!a.heavy||p.charge>=1))this.begin(p,1)
   else if(p.mute&&(p.buffer.trick||p.buffer.skill||p.buffer.ult)){
    p.buffer.trick=p.buffer.skill=p.buffer.ult=0;this.fx('tag',p,{word:'封招'})
   }
   else if(p.tie&&(p.buffer.jump||p.buffer.skill&&(command.x||command.up))){
    p.buffer.jump=p.buffer.skill=0;this.fx('tag',p,{word:'缠足'})
   }
   else if(p.energy>=100&&take('ult'))this.begin(p,6)
   else if(take('trick')){
    if(p.trickCD)this.fx('tag',p,{word:'奇招 '+p.trickCD.toFixed(1)+'s'})
    else this.begin(p,p.nextTrick??8)
   }
   else if(command.up&&p.airSkill&&take('skill'))this.begin(p,4)
   else if(!p.cd&&take('skill'))this.begin(p,command.down?5:command.x?3:2)
   else if(take('light'))this.begin(p,0)
   else if(duel&&p.low&&take('heavy'))this.begin(p,1)
   else if(duel&&p.buffer.heavy&&!a.heavy){take('heavy');this.begin(p,1)}
   else if(a.heavy||take('heavy')){
    if(!p.charge)this.fx('charge',p)
    p.buffer.heavy=0;p.charge=min(1,p.charge+dt*1.34);this.state(p,'charge')
    if(p.charge>=1)this.fx('fullcharge',p)
   }
   else if(p.ground>0&&a.down&&(take('down')||take('jump'))){p.buffer.jump=0;p.ground=-1;p.drop=.23;p.vy=-3.8;p.coyote=0}
   else if((p.jumps||p.coyote)&&take('jump')){
    if(duel&&!air){p.low=false;p.lock=vs.frameData.takeoff*tick;this.state(p,'takeoff')}
    else this.jump(p)
   }else this.state(p,air?'jump':a.down?'duck':x?'run':'idle')
  }else if(p.stun>0){this.state(p,'hit');p.guard=false}
  if((!duel||!p.posture&&this.time-p.lastBlock>.54)&&!p.guard&&p.stun<=0&&(!a.guard||p.shield>1))p.shield=min(100,p.shield+17*dt)
  p.idle=p.state==='idle'?p.idle+dt:0
  if(p.prep?.a.k===13&&p.prep.n<p.prep.a.wind){p.vy=p.vx=0;return}
  if(!this.cfg.sudden&&p.c===1&&p.idle>1.5&&p.ground>=0)p.damage=max(0,p.damage-2*dt)
  if(p.stun>0)p.vx*=air?.99:.942
  else if(p.lock>0&&p.state==='dodge'){
   if(duel&&p.dash)p.vx=vs.dashSpeed(p)
   else p.vx*=duel?.947:.972
  }
  else if(p.move?.drive&&!air)p.vx=tactics.shoulderSpeed(this,p,dt)
  else if(p.move?.k===3&&p.t<.268)p.vx*=.994
  else{
   const speed=p.def.speed*(duel?(x===-p.dir?.53:.82):1)*(p.slow?.54:1)*(p.tie?.29:1)*(p.guard||p.charge||a.down&&!air?0:p.lock?air?.65:p.state==='takeoff'?.74:.13:1)
   p.vx+=(x*speed-p.vx)*(air?.097:.295)
  }
  const stride=Math.floor(p.run*2.88/Math.PI)
  p.run+=abs(p.vx)*dt
  if(!duel&&p.state==='run'&&p.ground>=0&&Math.floor(p.run*2.88/Math.PI)!==stride)this.fx('step',p,{foot:stride%2,speed:abs(p.vx),stage:this.cfg.stage})
  if(this.hazard?.type===0&&this.time>=this.hazard.start)p.vx+=this.hazard.dir*(air?.67:.42)
  if(this.hazard?.type===1&&this.time>=this.hazard.start&&abs(p.x-this.hazard.x)<1.09&&p.y>=-.8&&p.y<3.88){p.vy=11;p.ground=-1}
  const old=p.y
  p.x=clamp(p.x+p.vx*dt,-this.stage.floor+.35,this.stage.floor-.35)
  if(p.ground>=0){const [cx,,w]=this.pads[p.ground];if(abs(p.x-cx)>w+.07){p.ground=-1;p.coyote=.09}}
  if(p.ground===-1){
   if(!p.coyote)p.jumps=min(p.jumps,1)
   p.vy=max(-21,p.vy-dt*(p.stun?20.8:a.down&&p.vy<0?51:27.3))
   if(p.c===2&&a.jump&&p.stun===0)p.vy=max(p.vy,-3.8)
   p.y+=p.vy*dt
   let best=-1
   for(let k=0;k<this.pads.length;k++){
    const [cx,cy,w]=this.pads[k]
    if(k&&p.drop>0||abs(p.x-cx)>w+.07||old<cy-.001||p.y>cy||p.vy>0)continue
    if(best===-1||this.pads[best][1]<cy)best=k
   }
   if(best>=0){
    if(p.vy<-5)this.fx('land',p,{y:this.pads[best][1],force:-p.vy,stage:this.cfg.stage})
    p.y=this.pads[best][1];p.ground=best;p.jumps=2;p.airSkill=true;p.vy=0
    if(duel&&p.fall)vs.landDown(this,p)
   }
  }
 }
 defeat(p){
  if(p.lives&&!p.out&&p.damage>=100){
   if(this.cfg.versus)return vs.finishRound(this,p)
   p.lives--;p.falls++
   if(p.hitBy&&this.time-p.hitAt<8)p.hitBy.ko++
   this.fx('ko',p,{source:p.hitBy?.i,sourcePhase:p.hitBy?.phase,vx:p.vx,vy:p.vy});p.impact=null;p.streakOwner=null
   p.pendingTransform=false;clearTricks(p)
   p.hair=p.idle=p.chain=p.combo=p.guardTime=p.cd=0;p.state='jump';p.buffer={};p.last={}
   p.plans=p.beatClock=p.comeback=0;p.behind=false
   p.out=1.28;if(p.lives)p.damage=0;p.stun=p.lock=p.mark=p.charge=p.slow=p.buff=0;p.move=null;p.hitBy=null;p.energy*=.5;p.guard=false;this.freeze=.075
  }
 }
 world(){
  const dt=tick
  if(this.time>=this.warn&&this.cfg.hazards){
   const dir=this.waves++%2?-1:1
   this.hazard={type:this.cfg.stage,start:this.time+1.65,x:-4.5*dir,dir}
   this.warn+=14;this.fx('warn',null,{word:this.stage.event})
  }
  if(this.hazard){
   const h=this.hazard,tm=this.time-h.start
   if(h.type===2&&tm>=0&&!h.fired){
    h.fired=true
    this.pulses.push({kind:'court',x:-h.dir*8,y:1.05,vx:h.dir*6.55,vy:7,r:.71,dmg:12,power:8,angle:.7,life:2.65,hits:new Set,k:7})
   }
   if(tm>2.65)this.hazard=null
  }
  if(this.cfg.items&&this.time>this.nextDrop){
   this.nextDrop+=10.5
   this.drops.push({kind:Math.floor(this.rnd()*3),x:this.rnd()*10-5,y:6.8,ttl:12});this.fx('drop')
  }
  this.drops=this.drops.filter(b=>{
   b.y=max(.53,b.y-3.3*dt);b.ttl-=dt
   for(const p of this.players)if(p.lives&&!p.out&&abs(p.x-b.x)<.71&&abs(p.y+.58-b.y)<.98){
    if(b.kind===0)p.damage=max(0,p.damage-26)
    if(b.kind===1)p.energy=min(100,p.energy+40)
    if(b.kind===2)p.buff=9
    this.fx('pickup',p,{word:items[b.kind]});return false
   }
   return b.ttl>0
  })
  const live=this.pulses.filter(b=>{
   if(this.cut)return false
   b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt
   if(b.delay>0){b.delay-=dt;return true}
   if(b.kind==='court'){b.vy-=dt*19;if(b.y<b.r){b.vy=8;b.y=b.r
    this.fx('bounce',b.owner,{x:b.x,y:b.y,kind:b.kind,dir:sign(b.vx)})}}
   if(b.kind==='basket'){
    b.age+=dt;const t=(b.age*2.89+.84)%1
    b.y=b.base+.211+1.34*t*(1-t)
   }
   if(b.kind==='flower')b.y+=.027*Math.cos(this.time*11)
   for(const q of this.players){
    if(!q.lives||q.out||(b.kind==='basket'||b.kind==='formation')&&q.y>(b.base??0)+.57||b.hits.has(q)||b.owner?.team===q.team)continue
    if(Math.hypot(b.x-q.x,max(0,abs(b.y-q.y-q.def.h*.48)-.51))<b.r+.34&&this.hit(q,b.owner,b,sign(b.vx)||sign(q.x-b.x)||1)){
     b.hits.add(q);if(b.r<1)return false
    }
   }
   return b.life>0&&abs(b.x)<12
  })
  if(!this.cut)this.pulses=live
 }
 afterRound(dt){if(this.done&&this.cfg.versus)vs.settle(this,dt)}
 update(inputs=[]){
  if(this.done)return
  if(this.freeze<=1e-6||this.cut||this.intro||this.movie||this.transform)this.poseTime+=tick
  if(this.grapple){
   vs.stepGrab(this,inputs)
   if(!this.grapple)this.judge()
   return
  }
  if(this.cut){stepCut(this,inputs);if(!this.cut)this.judge();return}
  if(this.intro){
   const clip=this.intro,p=this.players[clip.i]
   p.introTime=clip.t=++clip.n/60
   if(clip.n===31)this.fx('fullcharge',p,{k:6})
   if(clip.n===60){
    this.intro=null;p.introTime=undefined
    this.fx('super',p,{word:p.def.moves[6]})
    const {k,combo,charged,air,wind,duration}=p.move
    this.fx('start',p,{k,combo,charged,air,wind,duration})
   }
   return
  }
  if(this.transform){this.stepTransform();return}
  if(this.movie){
   stepDuel(this,this.movie,++this.movie.n)
   if(!this.movie)this.judge()
   return
  }
  // Preserve button edges across hit-stop, including taps shorter than one render.
  if(this.freeze>1e-6){
   this.freeze=max(0,this.freeze-tick)
   inputs.forEach((a,i)=>{
    if(!a)return
    const pending=this.frozenInput[i]??={}
    for(const k in a)if(a[k])pending[k]=true
   })
   return
  }
  if(this.tryTransform())return
  if(this.frozenInput.length){
   inputs=this.players.map((_,i)=>({...inputs[i],...this.frozenInput[i]}))
   this.frozenInput=[]
  }
  if(!this.cfg.lab)this.left-=tick
  this.time+=tick
  for(const p of this.players){
   p.fromX=p.x
   this.step(p,p.slot.cpu?(this.cfg.lab?vs.labInput(this,p):this.bot(p)):inputs[p.i]||{})
   if(this.movie||this.intro)return
  }
  if(this.cfg.versus&&vs.seekGrab(this))return
  stepTricks(this)
  if(this.cut)return
  // Sample both active hitboxes before applying hit reactions. Equal-frame
  // strikes trade even when the first one would stun or knock out player two.
  const contacts=this.cfg.versus?[]:null
  for(const p of this.players){
   if(p.lives&&!p.out)this.active(p,contacts)
   if(this.cut)return
  }
  if(contacts)for(const {q,p,m,d} of contacts){
   if(this.hit(q,p,m,d))m.hits.add(q)
   if(this.cut)return
  }
  for(const p of this.players)for(const q of this.players)if(p.i<q.i&&p.lives&&q.lives&&!p.out&&!q.out&&(this.cfg.versus||p.state!=='dodge'&&q.state!=='dodge')&&p.downAge==null&&q.downAge==null&&abs(p.x-q.x)<.79&&abs(p.y-q.y)<.95){
   const n=(.79-abs(p.x-q.x))*.28*(sign(p.x-q.x)||1);p.x+=n;q.x-=n
  }
  for(const p of this.players){
   p.x=clamp(p.x,-this.stage.floor+.23,this.stage.floor-.23)
   if(this.cfg.versus)advanceFeet(this,p)
  }
  this.world()
  if(!this.cut)this.judge()
 }
 judge(){
  if(this.cfg.lab)return vs.training(this)
  for(const p of this.players)this.defeat(p)
  const teams=new Set(this.players.filter(p=>p.lives).map(p=>p.team))
  if(teams.size<=1||this.left<=0){
   this.done=true
   if(this.cfg.versus){this.pulses=[];this.gags=[];this.hazard=null;this.drops=[]}
   const scores={}
   for(const p of this.players)scores[p.team]=(scores[p.team]||0)+p.lives*1000-min(100,p.damage)
   const order=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])
   this.winner=scores[order[0]]===scores[order[1]]?-1:Number(order[0])
   this.fx('end')
  }else this.tryTransform()
 }
}
