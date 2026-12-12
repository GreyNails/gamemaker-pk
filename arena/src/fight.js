import {roster,stages,specs,clamp,items} from './data.js'
const sign=Math.sign,abs=Math.abs,max=Math.max,min=Math.min
export const tick=1/60
const mulberry=seed=>()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
export class Fight{
 constructor(cfg,emit=()=>{}){
  this.cfg=cfg;this.emit=emit;this.rnd=mulberry(cfg.seed??Date.now());this.stage=stages[cfg.stage]
  this.pads=[[0,0,this.stage.floor],...this.stage.ledges]
  this.time=0;this.left=cfg.time||180;this.freeze=0;this.done=false;this.pulses=[];this.drops=[];this.nextDrop=7;this.warn=10;this.waves=0;this.hazard=null
  this.players=cfg.slots.map((slot,i)=>{
   const c=slot.char,def=roster[c],x=[-3.3,3.3,-5.4,5.4][i]
   return {i,c,def,team:cfg.teams?i%2:i,slot,x,y:0,dir:-sign(x),vx:0,vy:0,ground:0,damage:0,energy:0,lives:cfg.lives,ko:0,falls:0,total:0,jumps:2,airSkill:true,
    state:'idle',t:0,lock:0,move:null,last:{},buffer:{},stun:0,inv:0,out:0,slow:0,cd:0,icd:0,shield:100,guardTime:0,special:0,combo:0,chain:0,hitBy:null,hitAt:-100,hair:0,idle:0,mark:0,markBy:-1,charge:0,run:0,ai:0,aiHeld:{},dodge:0,drop:0,aim:0,coyote:.1,buff:0,rest:0,guard:false}
  })
 }
 fx(type,p,o={}){this.emit({type,i:p?.i,c:p?.c,x:p?.x||0,y:p?.y||0,dir:p?.dir||1,...o})}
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
  if(outside||dist>1.12)a[dx>0?'right':'left']=true
  if(outside){
   if(p.vy<1&&p.y<1.6){if(p.jumps)a.jump=true;else if(p.airSkill){a.up=true;a.skill=true}}
  }else if(q){
   if(dy>1.15&&p.vy<=0&&r()<.72)a.jump=true
   if(dy< -1.5&&p.ground>0)a.down=true
   if(abs(p.x)>this.stage.floor-1&&dx*p.x>0)a.left=a.right=false
   if(p.energy>=100&&dist<4)a.ult=true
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
  const c=p.c,a=p.ground===-1,sp=specs[c]
  let m={k:kind,wind:.083,duration:.32,active:.13,dmg:5,power:3.55,range:1.55,angle:.36,hits:new Set,face:p.dir,air:a,started:false}
  if(kind===0){
   p.combo=p.chain>0?p.combo%3+1:1;p.chain=.66
   Object.assign(m,{dmg:(a?8:[4,5,8][p.combo-1])+(c===1?2:0),power:a?6:p.combo===3?7.5:3,wind:c===1?.105:.065,duration:a?.39:p.combo===3?.4:.255,range:c===4?1.99:1.63,angle:p.combo===3?.55:.31})
   if(!a)p.vx+=m.face*1.2
  }
  if(kind===1)Object.assign(m,{wind:.152,duration:.55,active:.16,dmg:12+p.charge*12,power:9.6+p.charge*4,angle:.53,range:(c===1||c===2?2.5:2.06)+.35*p.charge,round:c===1||c===2})
  if(kind===2)Object.assign(m,{wind:.17,duration:.47,dmg:sp[1],power:6.7,projectile:true})
  if(kind===3){Object.assign(m,{wind:.06,duration:.46,active:.265,dmg:c===1?15:10,power:c===1?8.4:6.9,range:1.45,angle:.48});p.vx=sp[2]*m.face;p.vy=max(p.vy,0);if(c===2)p.inv=.18}
  if(kind===4){Object.assign(m,{wind:.035,duration:.48,active:.34,dmg:10,power:8,angle:1.3,round:true,range:1.55});p.vy=sp[3];p.vx=m.face*2.7;p.airSkill=false;p.jumps=0;p.ground=-1;p.coyote=0;p.inv=.11}
  if(kind===5){
   Object.assign(m,{wind:.115,duration:.54,active:.215,dmg:13,power:8.3,range:2.15,round:true,angle:.85})
   if(c===0){p.guard=true;m.counter=true;m.wind=.21}
   if(c===1){if(a){p.vy=-18;m.wind=.035;m.duration=.64;m.active=.48}else m.dmg=16}
   if(c===2||c===4){m.trap=true;m.range=0}
   if(c===3)m.projectile=true
   if(c===5){m.range=0;m.dmg=7;m.power=5.4}
  }
  if(kind===6){
   p.energy=0;p.inv=1.01
   Object.assign(m,{wind:.31,duration:1.03,active:.43,dmg:27,power:13,range:c===0?4.25:5.35,round:true,angle:.75})
   this.fx('super',p,{word:p.def.moves[6]})
  }
  if(kind>=2&&kind<6)p.cd=kind===4?.24:kind===5?1.45:kind===2?.76:.88
  p.move=m;p.lock=m.duration;p.t=0;p.state='skill'+kind;p.charge=0;p.guard=false
  this.fx('start',p,{k:kind})
 }
 projectile(p,m,extra={}){
  let kind=['fire','bubble','flower','ball','feather','peach'][p.c],sp=specs[p.c]
  const b={owner:p,k:m.k,kind,x:p.x+.68*p.dir,y:p.y+(p.c===0?.28:.92),vx:p.dir*sp[0],vy:p.c===3?4.9:p.c===5?2.95:0,life:1.65,dmg:m.dmg,power:m.power,angle:.53,r:.39,hits:new Set,...extra}
  this.pulses.push(b)
 }
 active(p){
  const m=p.move
  if(!m||p.t<m.wind)return
  const c=p.c
  if(!m.started){
   m.started=true
   this.fx('cast',p,{k:m.k,r:m.range})
   if(m.projectile)this.projectile(p,m,m.k===5?{vy:-6,vx:p.dir*5.25,power:9}:{})
   if(m.trap)this.projectile(p,m,{x:p.x,y:p.y+.28,vx:0,vy:0,kind:c===4?'vortex':'petals',r:1.75,life:2.6})
   if(m.k===5&&c===5){
    for(let j=0;j<=p.hair;j++)this.projectile(p,m,{kind:'echo',x:p.x+p.dir*(1.15+j*.53),y:p.y+.91,vx:0,vy:0,r:.93,delay:.25+j*.25,life:.5+j*.25})
    p.hair=0
   }
   if(m.k===6){
    if(c===1){const q=this.nearest(p)||p;this.projectile(p,m,{x:q.x,y:q.y+5.8,vy:-14,vx:0,life:1.05,kind:'rock',r:1.52});m.range=2}
    if(c===3||c===4){for(const dir of [-1,1])this.projectile(p,m,{kind:c===3?'mega':'cyclone',vx:dir*11,vy:0,life:1.35,r:1.32,dmg:23,power:13});m.range=0}
   }
  }
  if(m.trap||m.projectile||p.t>m.wind+m.active||m.range===0)return
  for(const q of this.enemies(p)){
   const dx=q.x-p.x,dy=q.y+q.def.h*.47-p.y-p.def.h*.47
   if(!m.hits.has(q)&&abs(dx)<m.range&&abs(dy)<(m.k===6?3.3:m.k===4?1.83:1.22)&&(m.round||dx*m.face>-.25)){
    if(this.hit(q,p,m,sign(dx)||p.dir))m.hits.add(q)
   }
  }
 }
 hit(q,p,m,dir){
  if(q.out>0||q.lives<=0)return false
  if(q.inv>0){
   if(q.c===5&&q.state==='dodge'&&!q.hair&&q.t<.242){q.hair=1;this.fx('tag',q,{word:'毫毛 +1'})}
   return false
  }
  const parry=q.move?.counter&&q.t<.225
  if((q.guard||parry)&&m.k!==6){
   if(q.guardTime<.107||parry){
    q.energy=min(100,q.energy+12)
    if(p){p.stun=.39;p.move=null;p.lock=0;p.vx=-dir*4.8;p.charge=0}
    if(parry){q.move.dmg=21;q.move.range=2.9;q.move.power=11}
    this.fx('parry',q,{word:'招架'});this.freeze=.052
   }else{
    q.shield-=m.dmg*1.73;q.vx=dir*2.85
    if(q.c===4&&!q.icd){q.energy=min(100,q.energy+6);q.icd=1}
    this.fx('block',q)
    if(q.shield<=1){q.guard=false;q.shield=0;q.stun=.96;this.fx('tag',q,{word:'破防'})}
   }
   return true
  }
  let dmg=m.dmg,boost=1,word=''
  if(p){
   if(p.c===0){if(m.k===2){q.mark=4;q.markBy=p.i}else if(q.mark>0&&q.markBy===p.i){dmg+=6;boost=1.17;q.mark=0;word='紫印'}}
   if(p.c===3&&this.time%2.5<.55){dmg+=4;boost=1.15;word='踩点'}
   if(p.c===2&&m.k===2||m.kind==='petals')q.slow=1.13
   if(m.kind==='bubble'){q.slow=1.44;word='占线'}
   if(m.kind==='vortex')dir=sign(m.x-q.x)||dir
   p.total+=dmg;p.energy=min(100,p.energy+(m.k===6?0:dmg*1.13+3))
   q.hitBy=p;q.hitAt=this.time
  }
  q.damage+=dmg;q.energy=min(100,q.energy+dmg*.73)
  let force=(m.power+q.damage*(.063+m.power*.0026))*boost/q.def.mass
  if(q.buff>0){force*=.64;q.buff=0;word='护符'}
  q.vx=dir*Math.cos(m.angle)*force;q.vy=max(2.3,Math.sin(m.angle)*force+1.6)
  q.move=null;q.lock=0;q.guard=false;q.charge=0;q.stun=min(.83,.129+force*.025)
  q.inv=.09;q.ground=-1;q.airSkill=true;q.jumps=max(1,q.jumps);q.idle=0;q.chain=0
  this.state(q,'hit');this.freeze=max(this.freeze,min(.088,.022+.0024*dmg))
  this.fx('hit',q,{by:p?.c,dir,dmg,force,word})
  return true
 }
 step(p,a){
  const dt=tick
  if(!p.lives)return
  if(p.out>0){
   p.out=max(0,p.out-dt)
   if(!p.out){p.x=[-1.8,1.8,-4,4][p.i];p.y=5.45;p.vy=-.4;p.vx=0;p.inv=1.95;p.ground=-1;p.jumps=2;p.airSkill=true;p.shield=100;this.fx('spawn',p)}
   return
  }
  for(const key of ['lock','inv','cd','stun','slow','chain','dodge','icd','drop','coyote','mark','buff'])p[key]=max(0,p[key]-dt)
  p.t+=dt
  const x=+!!a.right-+!!a.left,air=p.ground===-1
  for(const k of ['jump','light','heavy','skill','guard','ult','down']){
   p.buffer[k]=a[k]&&!p.last[k]? .118:max(0,(p.buffer[k]||0)-dt)
  }
  p.last={...a}
  const take=k=>{if(!p.buffer[k])return false;p.buffer[k]=0;return true}
  if(!p.lock&&p.move)p.move=null
  if(p.stun<=0&&p.lock<=0){
   if(x)p.dir=x
   p.guard=!!a.guard&&p.shield>1&&!air
   if(p.guard){
    if(!p.guardTime)this.fx('guard',p)
    p.guardTime+=dt;p.shield=max(0,p.shield-15*dt)
    if(p.shield<=1){p.guard=false;p.stun=.96;p.guardTime=0;this.state(p,'hit');this.fx('tag',p,{word:'破防'})}
   }else p.guardTime=0
   if(p.stun>0){p.charge=0}
   else if(a.guard&&x&&!p.dodge&&take('guard')){
    p.guard=false;p.lock=.334;p.dodge=.8;p.inv=.242;p.vx=x*11.9;p.charge=0;this.state(p,'dodge');this.fx('dash',p)
   }else if(p.guard){this.state(p,'guard');p.charge=0}
   else if(p.charge>0&&(!a.heavy||p.charge>=1))this.begin(p,1)
   else if(p.energy>=100&&take('ult'))this.begin(p,6)
   else if(a.up&&p.airSkill&&take('skill'))this.begin(p,4)
   else if(!p.cd&&take('skill'))this.begin(p,a.down?5:x?3:2)
   else if(take('light'))this.begin(p,0)
   else if(a.heavy||take('heavy')){p.buffer.heavy=0;p.charge=min(1,p.charge+dt*1.34);this.state(p,'charge')}
   else if(p.ground>0&&a.down&&(take('down')||take('jump'))){p.buffer.jump=0;p.ground=-1;p.drop=.23;p.vy=-3.8;p.coyote=0}
   else if((p.jumps||p.coyote)&&take('jump')){
    if(air&&!p.coyote)p.jumps=0;else p.jumps=1
    p.coyote=0;p.vy=p.def.jump;p.ground=-1;p.idle=0;this.state(p,'jump');this.fx('jump',p)
   }else this.state(p,air?'jump':a.down?'duck':x?'run':'idle')
  }else if(p.stun>0){this.state(p,'hit');p.guard=false}
  if(!p.guard&&p.stun<=0&&(!a.guard||p.shield>1))p.shield=min(100,p.shield+17*dt)
  p.idle=p.state==='idle'?p.idle+dt:0
  if(p.c===1&&p.idle>1.5&&p.ground>=0)p.damage=max(0,p.damage-2*dt)
  if(p.stun>0)p.vx*=air?.99:.942
  else if(p.lock>0&&p.state==='dodge')p.vx*=.972
  else if(p.move?.k===3&&p.t<.268)p.vx*=.994
  else{
   const speed=p.def.speed*(p.slow?.54:1)*(p.guard||p.charge||a.down&&!air?0:p.lock?air?.65:.13:1)
   p.vx+=(x*speed-p.vx)*(air?.097:.295)
  }
  p.run+=abs(p.vx)*dt
  if(this.hazard?.type===0&&this.time>=this.hazard.start)p.vx+=this.hazard.dir*(air?.67:.42)
  if(this.hazard?.type===1&&this.time>=this.hazard.start&&abs(p.x-this.hazard.x)<1.09&&p.y>=-.8&&p.y<3.88){p.vy=11;p.ground=-1}
  const old=p.y
  p.x+=p.vx*dt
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
    if(p.vy<-5)this.fx('land',p)
    p.y=this.pads[best][1];p.ground=best;p.jumps=2;p.airSkill=true;p.vy=0
   }
  }
  if(abs(p.x)>10.65||p.y< -3.65||p.y>9.75){
   p.lives--;p.falls++
   if(p.hitBy&&this.time-p.hitAt<8)p.hitBy.ko++
   this.fx('ko',p,{source:p.hitBy?.i})
   p.hair=p.idle=p.chain=p.combo=p.guardTime=p.cd=0;p.state='jump';p.buffer={};p.last={}
   p.out=1.28;p.damage=0;p.stun=p.lock=p.mark=p.charge=p.slow=p.buff=0;p.move=null;p.hitBy=null;p.energy*=.5;p.guard=false;this.freeze=.075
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
  this.pulses=this.pulses.filter(b=>{
   b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt
   if(b.delay>0){b.delay-=dt;return true}
   if(b.kind==='peach'&&b.y<b.r&&b.bounced)return false
   if(b.kind==='ball'||b.kind==='court'||b.kind==='peach'){b.vy-=dt*19;if(b.y<b.r){if(b.kind==='peach'&&b.bounced)return false;b.bounced=true;b.vy=b.kind==='court'?8:7.5;b.y=b.r}}
   if(b.kind==='flower')b.y+=.027*Math.cos(this.time*11)
   for(const q of this.players){
    if(!q.lives||q.out||b.hits.has(q)||b.owner?.team===q.team)continue
    if(Math.hypot(b.x-q.x,max(0,abs(b.y-q.y-q.def.h*.48)-.51))<b.r+.34&&this.hit(q,b.owner,b,sign(b.vx)||sign(q.x-b.x)||1)){
     b.hits.add(q);if(b.r<1)return false
    }
   }
   return b.life>0&&abs(b.x)<12
  })
 }
 update(inputs=[]){
  if(this.done)return
  if(this.freeze>0){this.freeze-=tick;return}
  this.left-=tick;this.time+=tick
  this.players.forEach((p,i)=>this.step(p,p.slot.cpu?this.bot(p):inputs[i]||{}))
  for(const p of this.players)if(p.lives&&!p.out)this.active(p)
  for(const p of this.players)for(const q of this.players)if(p.i<q.i&&p.lives&&q.lives&&!p.out&&!q.out&&p.state!=='dodge'&&q.state!=='dodge'&&abs(p.x-q.x)<.79&&abs(p.y-q.y)<.95){
   const n=(.79-abs(p.x-q.x))*.28*(sign(p.x-q.x)||1);p.x+=n;q.x-=n
  }
  this.world()
  const teams=new Set(this.players.filter(p=>p.lives).map(p=>p.team))
  if(teams.size<=1||this.left<=0){
   this.done=true
   const scores={}
   for(const p of this.players)scores[p.team]=(scores[p.team]||0)+p.lives*10000+p.ko*500-min(490,p.damage)
   const order=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])
   this.winner=scores[order[0]]===scores[order[1]]?-1:Number(order[0])
   this.fx('end')
  }
 }
}
