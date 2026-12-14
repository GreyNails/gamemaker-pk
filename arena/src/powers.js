import {group,pi,tau,cos,sin} from './art.js'
import {Echoes,transform,aura,marks,melee,breaker,fracture,eclipse,meteor} from './techniques.js'
import {Stamps} from './power-art.js'
import {reactionLife,clash} from './clash.js'

// Ability animation is clocked from the simulation. A held frame leaves the
// silhouette, particle trajectories and warning decals locked to the hitbox.
const primary=[0xbc45ff,0x54f8ff,0xff81ba,0x5ef4cd,0xff7624,0x54dfff]
const secondary=[0x635dff,0xfa79b7,0xffd0d6,0xffc354,0xffd840,0xc275ff]
const white=0xfffada,gold=0xffce51
const pick=[0x4ef89f,0xffc628,0x3cc9ff]
const sat=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=sat(x))*x*(3-2*x)
const ease=x=>1-(1-sat(x))**3
const frac=x=>x-Math.floor(x)
const leftRight=[-1,1]
const palette=[0xfff9df,0xff8fcf,0xff4a88,0xffd6e8]
const hash=i=>frac(Math.sin(i*53.195+.821)*54788.312)
const castLife=[.88,.52,0,.87,.76,.85]
const zOf=(actors,p)=>actors[p?.i]?.root?.position.z||0

export class Powers{
 constructor(scene){
  this.root=group(scene);this.root.name='Three-dimensional combat powers'
  this.brush=new Stamps(this.root)
  this.ink=this.brush.filaments
  this.echoes=new Echoes(this.root)
  this.live=new Map();this.events=[];this.firstFrame=true
 }
 open(){
  this.echoes.reset()
  this.events.length=0;this.live.clear();this.firstFrame=true
  this.brush.reset(0);this.brush.end()
 }
 dispose(){this.open();this.echoes.dispose();this.brush.dispose();this.root.removeFromParent()}
 emit(e){
  let life=reactionLife(e)
  if(e.type==='cast'){
   if(e.k===6)life=castLife[e.c]
   if(e.k===5)life=e.c===0?.46:.38
   if(e.k===2)life=.20
   if(e.k===0||e.k===1||e.k===3||e.k===4)life=[.244,.39,0,.39,.46][e.k]
  }
  if(e.type==='land'&&e.c===1){
   for(const hit of this.events)if(hit.i===e.i&&hit.k===5&&hit.air){
    hit.start=null;hit.landed=true;hit.y=e.y;hit.x=e.x
   }
  }
  if(e.type==='bounce')life=.32
  if(e.type==='transform')life=1.45
  if(e.type==='parry'&&e.c===0||e.type==='hit'&&e.word==='紫印')life=.34
  if(life>0)this.events.push({...e,life,start:null})
 }
 update(f,dt,actors=[],feature=null){
  // Cinema owns the full frame during Lin's uprooting sequence.
  if(f.movie){this.open();return}
  // A cut freezes the simulation clock. Discard the old attack trail once,
  // otherwise the interrupted fighter's flame and afterimages freeze in mid-air.
  if(f.cut){
   if(this.take!==f.cut){this.take=f.cut;this.open()}
   this.brush.reset(this.t=f.time+f.cut.t)
   feature?.update(f,actors)
   this.brush.end()
   return
  }
  this.take=null
  const t=this.t=f.cfg.versus?f.poseTime:f.time
  this.brush.reset(t+(f.transform?.t||0))
  // Gameplay pauses during the cut. Use its 60 Hz clock even when a replay
  // has jumped into the middle of the transformation without its first cue.
  if(f.transform&&!this.events.some(e=>e.type==='transform'&&e.i===f.transform.i)){
   const p=f.players[f.transform.i]
   this.emit({type:'transform',c:p.c,i:p.i,x:p.x,y:p.y})
  }
  if(this.firstFrame&&f.players.length){
   // Bake the costly meshes on entry rather than stalling the first cast.
   for(const p of f.players){
    if(p.c!==1)this.echoes.prepare(actors[p.i])
    const names=[['crescent'],['rock','receiver'],['lotus'],[],[],[]][p.c]
    for(const name of names)if(!this.brush.pools[name])this.brush.init(name)
   }
   this.firstFrame=false
  }
  for(const p of f.players){
   this.echoes.draw(p,actors[p.i],t)
   if(p.out||!p.lives)continue
   const z=zOf(actors,p)
   if(p.c===1&&p.phase===2)aura(this,p,actors[p.i],z)
   marks(this,p,z)
   if(p.move&&!p.move.started&&[2,5,6].includes(p.move.k))
    this.prime(p,actors[p.i])
  }
  for(let j=this.events.length-1;j>=0;j--){
   const e=this.events[j],p=f.players[e.i]
   if(e.start===null){
    const lead=e.type==='cast'&&!e.landed&&p?.move?.k===e.k?Math.max(0,p.t-p.move.wind):0
    e.start=t-lead;e.z=zOf(actors,p)
   }
   const age=t-e.start
   if(e.type==='transform'){
    const elapsed=p.transformTime??age
    if(elapsed>=e.life||elapsed<0||p.phase===2&&elapsed<.49)this.events.splice(j,1)
    else transform(this,p,elapsed/e.life,e.z)
    continue
   }
   if(e.type==='parry'||e.type==='hit'){
    const q=sat(age/e.life),r=ease(q*2)*.71+.12
    if(q===1){this.events.splice(j,1);continue}
    const x=e.x-e.dir*(e.type==='parry'?.57:.1),y=e.y+(e.hitY||1)
    for(const s of leftRight){
     this.brush.draw('crescent',x+s*q*.35,y,e.z+.17,r,r,r,s>0?0xff4c98:0xa37bff,
      .89*(1-q),q*4+s*pi*.5)
    }
    this.glow(x,y,e.z-.12,r*1.71,0x773dff,1-q)
    continue
   }
   if(e.k===5&&e.c===1&&e.air&&!e.landed&&p?.move?.k===5){
    // Vertical water streaks on the descent, foam only when the feet land.
    if(p.ground<0){
     for(let s of leftRight)this.ink.line(14,primary[1],.092,.83,u=>[p.x+s*(.29+.31*u),p.y+.26+u*1.47,e.z])
     continue
    }
    e.y=p.y;e.x=p.x;e.landed=true;e.start=t;continue
   }
   if(age>=e.life||age<0){this.events.splice(j,1);continue}
   if(reactionLife(e)||e.tier==='low'&&e.k<2){
    clash(this,e,p,actors[e.i],age/e.life)
    continue
   }
   if(e.type==='bounce'){this.bounce(e,age/e.life);continue}
   if(e.c>=3&&e.type==='cast')continue
   if(e.k===0||e.k===1||e.k===3||e.k===4){
    melee(this,e,p,actors[e.i],age/e.life,age)
    continue
   }
   const active=p?.move?.k===e.k&&!p.out&&e.k===6
   this.cast(e,age/e.life,age,active?p.x:e.x,active?p.y:e.y)
  }
  for(const b of f.pulses)this.projectile(b,actors)
  for(const b of f.drops)this.item(b)
  for(const [b,h] of this.live){
   if(f.pulses.includes(b))continue
   // Tail remains at its last physical position after impact.
   if(h.end==null)h.end=t
   const fade=1-(t-h.end)/.126
   if(fade<=0||!h.points.length){this.live.delete(b);continue}
   this.tail(b,h,fade)
  }
  feature?.update(f,actors)
  this.brush.end()
 }
 glow(x,y,z,r,col,opacity,height=r){this.brush.draw('glow',x,y,z,r,height,1,col,opacity)}
 halo(x,y,z,r,col,alpha,width=.052,tilt=.13,a=0,sweep=tau,depth=.69){
  this.ink.line(Math.max(4,Math.ceil(sweep*8.5)),col,width,alpha,u=>{
   const t=a+u*sweep,h=tilt<.16?Math.min(.044,tilt*r):tilt*r
   return [x+r*cos(t),y+h*sin(t),z-r*sin(t)*depth]
  },sweep<6)
 }
 prime(p,actor){
  const k=p.move.k,t=p.t,level=sat(t/p.move.wind),r=k===6?1.95:k===5?1.14:.57
  const center=actor?.anchors?.right,carried=k===2&&p.c!==0&&center
  const x=carried?center.x:p.x+(k===2?.53*p.dir:0),y=carried?center.y:p.y+(k===6?.95:k===5?.36:.31)
  const z=carried?center.z:(actor?.root.position.z||0)
  const col=p.c===1&&p.phase===2?gold:primary[p.c]
  this.glow(x,y,z-.07,r*(.44+.55*level),col,.23+.5*level)
  for(let i=0;i<(k===6?35:11);i++){
   const theta=i*2.4+t*9,q=frac(hash(i)+level*.95),d=(.04+q*q)*r
   this.brush.draw('shard',x+cos(theta)*d,y+sin(theta)*d*(k===5?.38:.88),z+d*sin(i)*.46,
    .014+r*.01,.056+.062*d,.018,i%2?col:white,(1-q)*.86,theta+pi*.5)
  }
  if(k===2){
   // Start at the character's actual hand. The last few frames of anticipation
   // transfer the prop to the same height and side as its simulation body.
   const hand=actor?.anchors?.right,travel=smooth((level-.43)/.57)
   const sx=hand?.x??x,sy=hand?.y??y,sz=hand?.z??z
   const px=sx+(p.x+.68*p.dir-sx)*travel
   const py=sy+(p.y+(p.c===0?.28:.92)-sy)*travel
   const pz=sz+(.21+(actor?.root?.position.z||0)-sz)*travel
   const size=.08+.27*ease(level),a=smooth(level*2.3)
   if(p.c===0)this.brush.draw('flame',px,py-size*.46,pz,size,size*1.35,size,col,a)
   if(p.c===1){
    this.brush.draw('bubble',px,py,pz,size,size,size,col,a)
    this.brush.draw('receiver',px,py,pz,size*.81,size*.81,size*.81,white,a,a)
   }
   if(p.c===2){
    this.brush.draw('letter',px,py,pz,size,size,size,white,a,-.47+level*.62,.42-level*.42)
    this.brush.draw('lotus',px-.18*p.dir,py-.03,pz+.09,size*.66,size*.66,size*.66,white,a,level*4)
   }
  }
  if(k===5&&p.c===0){
   this.brush.draw('crescent',x,y+.62,z+.32,.76,.76,.76,0xc674ff,.76,-.83+level*1.21)
  }
  if(k===6){
   if(p.c===0){
    const r=.42+.59*level
    this.brush.draw('eclipse',x,p.y+1.32+level,z-1.68,r,r,1,col,level,-.81+.47*level)
   }else if(p.c===1){
    const w=.25+.32*level
    this.brush.draw('star',x,p.y+1.74+.4*level,z-.24,w,w,w,col,level,level*2.51)
   }
   this.halo(x,p.y+.048,z,.55+1.35*(1-level),col,.91,.084,.12)
   this.halo(x,y,z-.53,.8+level*.61,secondary[p.c],.65,.075,.99,t*14,pi*1.64,.04)
  }
 }
 item(b){
  const t=this.t,x=b.x,y=b.y+.048*sin(t*4),col=pick[b.kind],v=smooth(b.ttl/.41)
  const scale=.41+.017*sin(t*5)
  this.brush.draw('gem',x,y,0,scale,scale,scale,col,v,.32,t*2)
  this.brush.draw(['healing','energy','shield'][b.kind],x,y,.38,.45,.45,.45,white,v,.04*sin(t*5),.25*sin(t*3))
  this.glow(x,y,-.08,.95,col,.68*v)
  this.halo(x,y,0,.48,col,v,.045,.34,t*4,5,1)
  for(let j=0;j<5;j++){
   const a=t*2.6+j*2.4,d=frac(t*.93+j*.2)
   this.brush.draw('flash',x+cos(a)*.38,y-.33+.89*d,.28,.075,.12,1,col,v*Math.sin(pi*d),a*.21)
  }
 }
 projectile(b,actors){
  const kind=b.kind,owner=b.owner,dir=Math.sign(b.vx)||owner?.dir||1
  let h=this.live.get(b)
  if(!h){
   h={x:b.x,y:b.y,z:zOf(actors,owner)+.19,start:this.t,dir,points:[]}
   this.live.set(b,h)
  }
  const {x,y,r}=b,z=h.z,t=this.t,age=t-h.start,v=smooth(b.life/.13)
  const c=owner?.c,col=c===1&&(b.sourcePhase??owner.phase)===2?gold:primary[c]??0xff8724
  if(kind==='formation')return
  if(kind==='petals'){this.trap(x,y-.28,z,r,c,age,v);return}
  if(kind==='rock'){meteor(this,b,h);return}
  const points=h.points
  if(!points.length||points[0].t!==t)points.unshift({x,y,t})
  while(points.length>1&&points[points.length-1].t<t-.28)points.pop()
  this.tail(b,h,v)
  this.glow(x,y,z-.07,r*2.41,col,v*.59)
  switch(kind){
   case 'fire':
    this.brush.draw('crescent',x,y,z-.11,.29,.29,.29,0xeb6cff,v,t*10*dir)
    for(let i=0;i<5;i++){
     const u=frac(age*3+i*.2)
     this.brush.draw('shard',x-dir*u*.83,y-.14+u*u*.53,z+.17*sin(i*3),.018,.13,.021,i%2?0xff84cf:0x9964ff,v*(1-u),dir*.54)
    }
    this.brush.draw('flame',x-dir*.12,y-.28,z,.61,.56,1,col,v,-dir*.46)
    this.brush.draw('flame',x-dir*.28,y-.28,z+.04,.43,.42,1,0x6636ff,v,dir*.63)
    this.glow(x,y,z+.16,.63,0xe69bff,.91*v,.36)
    break
   case 'bubble':{
    const stretch=1+.058*sin(age*18)
    this.brush.draw('bubble',x,y,z,r/stretch,r*stretch,r,col,v)
    if((b.sourcePhase??owner?.phase)===2)for(let j=0;j<4;j++){
     const a=age*11+j*pi*.5
     this.brush.draw('star',x+cos(a)*.48,y+sin(a)*.41,z+.21*cos(a),.081,.081,.081,gold,v,a*2)
    }
    for(let j=0;j<3;j++){
     const rad=r*(1.05+j*.38),a=(.55+.45*sin(age*21+j*.76))*v
     this.halo(x,y,z+.07,rad,(b.sourcePhase??owner?.phase)===2?gold:white,a,.033,.95,dir>0?-.71:pi-.71,1.42,.04)
    }
    this.brush.draw('receiver',x,y,z,r*.81,r*.81,r*.81,white,v,.83+.19*sin(age*22),.28*sin(age*6))
    for(let j=0;j<2;j++)this.halo(x,y,z+.03,r*(1.23+j*.28),white,v*(.91-.21*j),.033,.96,.11,.87,.08)
    break
   }
   case 'flower':
    this.brush.draw('letter',x,y,z,r*1.22,r*1.22,r,white,v,.19*sin(t*8)+.16*dir,.29*sin(t*11),.36*cos(t*8))
    this.brush.draw('lotus',x-dir*.26,y-.09,z+.12,r*.51,r*.51,r*.51,white,v,t*7,.35*sin(t*5),.21)
    this.brush.draw('flash',x,y,z+.32,.23,.29,1,0xffde95,v,t)
    break
   case 'court':{
    const squash=1-.09*(1-sat((y-r)/.15))
    this.brush.draw('ball',x,y,z,r/squash,r*squash,r,0xe7580d,v,-dir*age*8,t*.62,.6)
    this.halo(x,y,z,1.13*r,0xff7725,v*.91,r*.12,1,t*6*dir,4.45,.06)
   }
  }
 }
 tail(b,h,v){
  const points=h.points
  if(points.length<2)return
  const c=b.owner?.c,col=c===1&&(b.sourcePhase??b.owner.phase)===2?gold:primary[c]??0xff7711,t=this.t,z=h.z
  const path=(u)=>{
   const f=u*(points.length-1),i=Math.floor(f),a=points[i],l=points[Math.min(points.length-1,i+1)]
   return [a.x+(l.x-a.x)*(f-i),a.y+(l.y-a.y)*(f-i)]
  }
  // Physical paths come from recent simulated samples, including reflected
  // ones. Each material has its own wake, visible even without its color.
  if(c===0){
   for(const s of leftRight)this.ink.line(22,s===1?col:0x965fff,.124,.86*v,u=>{
    const [x,y]=path(u)
    return [x,y-.16+(.05+.22*u)*Math.abs(sin(t*12+u*6*s)),z-.1+s*.075]
   })
  }else if(c===1){
   for(let i=0;i<3;i++){
    const [x,y]=path((i+.38)*.28)
    this.halo(x,y,z-.08,.16+i*.045,col,v*(.64-i*.13),.034,.98,1.48,3.25,.08)
   }
  }else if(c>=3){
   for(const s of [-1,1])this.ink.line(18,col,.034,.75*v,u=>{
    const [x,y]=path(u);return [x,y+s*.103*cos(t*18+u*5),z+s*.12*sin(t*18+u*5)]
   })
  }else if(c===2){
   for(let j=0;j<3;j++)this.ink.line(20,j===0?white:col,j===0?.043:.075,v*.73,u=>{
    const [x,y]=path(u),a=t*8+u*6+j*2.09,d=(.135+.26*u)
    return [x,y+d*sin(a)+.21*u*u,z+d*cos(a)-.12]
   })
  }
  for(let j=0;j<12;j++){
   const u=frac(j*.618+t*1.1),[x,y]=path(u),a=j*2.45+t*5
   const op=v*(1-u),d=.12+u*.28
   if(c===0){
    if(j%3===0)this.brush.draw('flame',x,y-.234,z-.12+j*.019,.36,.44*(1-u),1,0x8530fa,op*.84,.22)
    this.brush.draw('shard',x,y+d*.89+u*.44,z,.026,.075,.03,0xffaade,op*.87,-h.dir*.35)
   }else if(c===1){
    const r=.04+.085*hash(j)
    this.brush.draw('bubble',x,y+sin(a)*d+u*.46,z+.17*cos(a),r,r,r,col,op*.93)
   }else if(c===2){
    this.brush.draw('leaf',x,y+cos(a)*d,z+.22*sin(a),.14,.22,.168,palette[j%4],op,a,t*7)
   }else{
    this.brush.draw('shard',x,y+sin(a)*d,z+d*cos(a),.028,.116,.028,
     j%3?gold:white,op,1.57+.28*sin(a))
   }
  }
 }
 trap(x,y,z,r,c,age,v){
  const col=primary[c],t=this.t
  const power=v*ease(.27+age/.23),span=r*(1+.028*sin(t*6))
  // Folded papers rise through the flower circle in a staggered canon.
  for(let i=0;i<6;i++){
   const a=age*2.18+i*tau/6,u=frac(age*.86+i*.618),rad=span*(.79+.093*sin(t*4+i))
   this.brush.draw('letter',x+cos(a)*rad,y+.16+u*.97,z+sin(a)*rad*.54,.17,.21,.15,white,power*sin(pi*u)*.94,a-t*1.3,t*3+i,.32)
   this.ink.line(16,i%2?white:0xff61a2,.027,power*.64,s=>{
    const theta=i*tau/6+age*.82+s*pi*.34,r=span*(.14+.69*sin(s*pi))
    return [x+r*cos(theta),y+.096+.081*sin(s*pi),z+r*.76*sin(theta)]
   })
  }
  this.glow(x,y+.07,z,span*1.48,col,.5*power,.37)
  this.halo(x,y+.062,z,span,col,power,.074,.077,0,tau,.54)
  this.halo(x,y+.065,z,.76*span,secondary[c],power*.78,.043,.083,age*3,5.38,.59)
  for(let i=0;i<3;i++)this.ink.line(32,i===1?white:col,.061,power*.74,u=>{
   const a=age*3+u*pi*1.12+tau*i/3,d=span*(.94-.13*u)
   return [x+d*cos(a),y+.13+u*.45,z+d*sin(a)*.64]
  })
  for(let i=0;i<32;i++){
   const u=frac(i*.618+age*.73),a=age*3+i*2.4,d=span*(.98-u*.39)
   const px=x+d*cos(a),py=y+.14+u*u*1.3,pz=z+sin(a)*d*.7
   this.brush.draw('leaf',px,py,pz,.151,.244,.141,palette[i%4],power*(1-u*u),a*3,t*4+i)
  }
  for(let i=0;i<5;i++){
   const a=i*tau/5+age*1.2,d=.68*span
   this.brush.draw('lotus',x+d*cos(a),y+.15+.047*sin(a*3),z+d*.67*sin(a),.24,.24,.25,white,power,a,.17,-.65)
  }
 }
 bounce(e,q){
  const col=0xff7a22,r=e.kind==='court'?1.3:.78
  this.halo(e.x,.062,e.z,ease(q)*r,col,1-q,.091)
  this.glow(e.x,.086,e.z,r*1.3,col,.77*(1-q),.26)
  for(let j=0;j<13;j++){
   const a=j*2.43
   this.brush.draw('shard',e.x+cos(a)*r*q,.08+sin(pi*q)*hash(j)*.42,e.z+.54*sin(a)*q,
    .026,.082,.021,j%2?col:white,1-q,q*5+a)
  }
 }
 splash(x,y,z,q,r,hot=false){
  if(q<0||q>=1)return
  const a=(1-smooth(q))*.79,d=ease(q*1.27),col=hot?gold:primary[1]
  this.halo(x,y+.063,z,r*d,col,a,.112)
  this.halo(x,y+.12,z,r*d*.8,white,a,.077)
  this.glow(x,y+.17,z,r,col,a*.56,.53)
  for(let i=0;i<24;i++){
   const theta=i*2.4,dist=d*r*(.58+.49*hash(i)),h=sin(q*pi)*(.36+1.25*hash(i+1))
   const px=x+dist*cos(theta),py=y+h,pz=z+.41*dist*sin(theta)
   if(i%7===0){
    this.brush.draw('star',px,py,pz,.205,.205,.205,0xff91be,a,theta+q*5)
   }else{
    this.brush.draw('bubble',px,py,pz,.105,.153,.113,col,a,theta+.48)
    this.ink.line(9,i%2?col:white,.079,a*.72,u=>[
     x+(px-x)*u,y+.07+u*h+sin(u*pi)*.28,pz])
   }
  }
 }
 cast(e,q,age,x,y){
  const {z,c,dir}=e,hot=c===1&&e.phase===2,col=hot?gold:primary[c],accent=hot?0xff6132:secondary[c]
  const fade=1-smooth((q-.45)/.55)
  if(e.k===2){
   const yy=y+(c===0?.28:.92),xx=x+dir*.68
   this.glow(xx,yy,z,.72,col,fade*.78)
   this.halo(xx,yy,z,.54*ease(q),accent,fade*.85,.081,.99,0,tau,.08)
   for(let j=0;j<9;j++){
    const a=tau*j/9,d=.19+ease(q)*(.4+.29*hash(j))
    const px=xx+cos(a)*d,py=yy+sin(a)*d
    switch(c){
     case 0:this.brush.draw('shard',px,yy+.08+q*hash(j),z,.023,.145,.02,col,fade,-dir*.62);break
     case 1:this.brush.draw('bubble',px,py+.18*q,z,.059,.086,.061,col,fade);break
     case 2:this.brush.draw('leaf',px,py,z,.12,.21,.14,palette[j%4],fade,a+q*3,tau*q);break
    }
   }
   return
  }
  if(e.k===5){
   if(c===0){
    fracture(this,x,y,z,q,e.r,0xed4fef,.63)
    const radius=.39+1.03*ease(q*2.5)
    this.brush.draw('crescent',x,y+1.12,z-.49,radius,radius,radius,0xbd78ff,fade*.78,.43+q*3)
    this.halo(x,y+.05,z,e.r*ease(q*1.75),col,fade,.093,.11)
    this.halo(x,y+.65,z,e.r*ease(q*1.75),white,fade*.87,.083,.29,q*8,3.87)
    for(let j=0;j<8;j++){
     const a=j*pi*.25+q*3,d=e.r*.87*ease(q*1.42)
     this.brush.draw('flame',x+cos(a)*d,y-.03,z+.44*sin(a)*d,.48,(.26+.39*hash(j))*fade,1,col,fade*.96,-.36*cos(a))
    }
   }else if(c===1){
    this.splash(x,y,z,q,e.r,hot)
    breaker(this,x,y,z,e.r,1.08,q,e.phase===2)
    fracture(this,x,y,z,q,e.r,e.phase===2?gold:0xff85b7,.82)
    for(let j=0;j<5;j++){
     const a=j*tau/5+age*5
     this.brush.draw('star',x+1.22*sin(a),y+.18+.61*ease(q),z+.67*cos(a),.141,.14,.14,0xff81be,fade,a)
    }
   }
   return
  }
  const power=ease(.05+q*4),base=smooth(1-q)
  this.halo(x,y+.06,z,.65+power*1.27,col,base*.91,.09,.146)
  this.glow(x,y+.94,z-.59,1.96,col,base*.62,1.86)
  if(c===0)eclipse(this,e,x,y,q)
  if(c===1){
   breaker(this,x,y,z,1.51,.82,q,e.phase===2)
   this.splash(x,y,z,q,1.35,hot)
  }
 }
}
