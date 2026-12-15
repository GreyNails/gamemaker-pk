import {T,pi,tau,sin,cos} from './art.js'
import {unit,ramp} from './duel.js'
import {Shelf} from './curios.js'
import {tint} from './director.js'
import {contactFrames} from './blocking.js'
import {garden} from './garden.js'
import {nightClub} from './night-club.js'
import {lagoon} from './lagoon.js'
import {liveArt,closeup,telegraph} from './recruit-art.js'
import {airborne} from './airborne.js'
const {exp,min,max,abs}=Math
export const mix=(a,b,k)=>a+(b-a)*k
export const frac=x=>x-Math.floor(x)
export const rnd=i=>frac(sin(i*12.852+1.743)*3728.76)
export const burst=(t,a,b)=>sin(pi*unit((t-a)/(b-a)))
export const life=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const ivory=0xfffbe0,rose=0xff5b99,sky=0x62eafb
export class Feature{
 constructor(scene,fx){
  this.set=new Shelf(scene);this.fx=fx
  this.echoRoot=new T.Group();scene.add(this.echoRoot);this.echoes=[]
  this.rim=new T.PointLight(0xffffff,0,4.6,1.5);scene.add(this.rim)
 }
 reset(){this.set.reset();this.rim.intensity=0;this.echoRoot.visible=false}
 prop(...args){return this.set.get(...args)}
 cord(fn,r,col,wide=1){this.prop('cable').mapCurve(fn,r,col,wide)}
 dot(...args){this.fx.brush.draw(...args)}
 line(...args){this.fx.ink.line(...args)}
 glow(...args){this.fx.glow(...args)}
 ring(...args){this.fx.halo(...args)}
 light(x,y,z,col,v){
  if(v>this.rim.intensity){
   this.rim.intensity=v;this.rim.position.set(x,y,z);this.rim.color.setHex(col)
  }
 }
 sparks(x,y,z,col,t,n=38,size=1,kind='shard',seed=0){
  if(t<=0||t>=1)return
  for(let i=1;i<=n;i++){
   const j=i+seed,v=unit(t/(.58+.42*rnd(341+j))),theta=2.41*j
   if(v>=1)continue
   const vel=(.34+1.43*rnd(j+55))*size,r=(1-(1-v)**2.2)*vel
   const dx=cos(theta)*r,dy=sin(theta)*r*.814-v*v*.601*size,dr=(rnd(j+6)-.5)*r
   const width=(.011+.022*rnd(j))*size
   const length=kind==='shard'?(.042+.134*rnd(j+9))*(1-v*v):width*1.54
   const c=j%5?col:ivory
   this.dot(kind,x+dx,max(.021,y+dy),z+dr,width,length,width,c,1-v*v,theta-pi*.5+v*.41,kind==='shard'?0:j*4+v*5,j*3+v*2)
  }
 }
 petals(x,y,z,w,h,t,count=90,fade=1,spin=1){
  for(let i=1;i<=count;i++){
   const q=frac(t*.39+rnd(i)),a=i*2.401+t*(1.9+q*.62)*spin
   const r=w*(.34+.69*rnd(i+268))*(.47+.72*sin(q*pi))
   const k=.043+rnd(i+21)*.068
   this.dot('leaf',x+r*cos(a),y+h*q,z+r*.6*sin(a),k,k*1.3,k,[0xff3253,0xffc7d6,0xffa2b3,0xffefcb][i%4],fade*min(1,3.2*sin(pi*q)),a+t*4,i*.71+t*2.26,a*1.7)
  }
 }
 orbs(x,y,z,w,h,t,count,fade,col=sky){
  for(let i=1;i<=count;i++){
   const q=frac(t*(.37+rnd(i+197)*.51)+rnd(i)),k=.026+.067*rnd(i+52)
   this.dot('foam',x+w*(rnd(i+8)-.5)+sin(i+t*4)*.12,y+h*q,z+.513*cos(i*16.5),k,k*1.14,k,col,min(1,3*sin(q*pi))*fade)
  }
 }
 slash(x,y,z,r,col,t,width=.027,ang=0){
  for(let j=0;j<3;j++){
   const offset=j*2.094+ang
   this.line(29,col,width*(j===0?1.8:1),t,v=>{
    const a=v*2.72+offset,k=r*(.59+.41*v)
    return [x+k*cos(a),y+k*sin(a),z+.16*cos(a+j)]
   })
  }
 }
 boom(s,p,q){
  const {a,d,u,t,n,powered}=s,col=powered?0xffab30:tint[a.id]
  const hits=contactFrames(s)
  for(const j of hits){
   const age=(n-j)/60
   if(age<0||age>.544)continue
   const final=j===hits.at(-1)
   const heel=a.id==='solo'&&j===hits[0]
   const floor=heel||final&&['strap','jelly','mayo','ink','flood','luna','sister','tripod','tipoff','desk','rocket','parachute'].includes(a.id)
   const h=a.id==='quiz'?q.def.h:a.id==='salon'||a.id==='brain'?q.def.h*.86:q.def.h*.56
   const dance=a.id==='solo',knock=a.id==='bag'&&!final
   const x=heel?p.x-.26*d:knock?p.x+d*.77:q.x-d*(dance?.28:.16),y=floor?.142:knock?1.07:q.y+(dance?1.28:h),z=q.cue.z+.36
   const r=(final?1.24:.77)*(heel?.33:dance?.53:knock?.56:1),k=exp(-age*11)
   this.dot('flash',x,y,z,r*(.46+k)*1.21,r*(.16+k),1,ivory,k*.78,pi*j*.046)
   this.glow(x,y,z-.33,r*1.52,col,.79*k)
   this.light(x,y,z+.44,col,(final?2.77:1.36)*k)
   this.sparks(x,y,z,col,age/.52,final?63:32,r,'shard',j)
   if(heel)this.ring(x,.047,z-.31,.14+.61*(1-k),col,exp(-age*7),.033,.025)
   else if(floor){
    this.ring(x,.067,z-.31,.26+1.95*(1-k),col,exp(-age*6),.057,.029)
    this.dot('fissure',x,.012,z-.21,1.26,.14,1.26,col,exp(-age*4))
   }else this.slash(x,y,z,.22+.91*(1-k),col,exp(-age*8),.017,j)
  }
 }
 update(f,actors){
  this.reset()
  if(f.movie||f.transform)return
  const s=f.cut
  if(s){
   const p=f.players[s.i],q=f.players[s.j],h=actors[s.i].anchors,g=actors[s.j].anchors
   const col=s.powered?0xffbe44:tint[s.a.id],id=s.a.id
   this.fx.brush.clock.value=f.time+s.t
   this.light(p.x+.36*s.d,1.86,-.68,col,1.36*life(s.u,0,.1,.75,.975))
   if(p.c>=3)closeup(this,s,p,q,h,g)
   else if(s.a.k===13)airborne(this,s,p,q,h,g,actors[s.i])
   else if(p.c===2)garden(this,s,p,q,h,g)
   else if(p.c===0)nightClub(this,s,p,q,h,g)
   else lagoon(this,s,p,q,h,g)
   this.boom(s,p,q)
  }else{
   liveArt(this,f,actors,this.fx.t)
   for(const p of f.players)if(p.prep)this.prep(p,actors[p.i].anchors)
   for(const b of f.gags)this.live(b)
   for(const p of f.players)if(!p.out&&p.lives)this.status(p,actors[p.i].anchors,f.time)
  }
 }
 prep(p,h){
  const {a,tx,n,d,powered,duration}=p.prep
  const u=unit(n/a.wind),id=a.id,col=tint[id],t=n/60,hold=1-ramp(n,duration-9,duration)
  const fade=ramp(u,0,.5)*hold,r=h.right,l=h.left
  const x=p.x,y=p.y
  this.glow(r.x,r.y,r.z,.35,col,.67*fade)
  if(p.c>=3){telegraph(this,p,h,fade,u);return}
  if(id==='sister'){
   this.ring(tx,.043,0,1.11,col,fade,.032)
   this.petals(tx,0,0,.96,1.24,t,43,fade)
   this.prop('cloud',x,y-.16,.01,.91*fade,0,-.14*d)
  }
  if(id==='council'){
   for(let i=0;i<7;i++)this.ring(x,.08+.27*i,0,(.46+.39*u)*fade,col,.86*fade,.023,.07,t*5.4+i,3.7)
  }
  if(id==='quiz'&&n<a.wind)this.prop('paper',r.x+.11*d,r.y+.035,r.z+.075,fade*.95,-d*.248,.23*d)
  if(id==='pot'||id==='ink'||id==='luna'){
   this.ring(tx,.061,.01,.86+.117*cos(t*29),col,.88*fade,.047)
   if(id==='pot')this.petals(tx,.024,.01,.91,.73,t,28,fade)
  }
  if(id==='riff')this.prop('bass',x,y+1,.39,.74*fade,d*.38,0)
  if(id==='screen'){
   const size=fade*(1-ramp(n,36,47))
   for(let i=0;i<3;i++)this.prop('screenLeaf',x+(i-1)*.704*size,0,-.741,.95*size,0,i%2?.44:-.44)
   this.petals(x,0,0,1.35,2.36,t,49,size)
  }
  if(id==='ink')this.prop('brush',r.x+.016*d,r.y,r.z+.065,.7*fade,.44*d)
  if(id==='mayo')this.prop('sauce',(r.x+l.x)*.5,(r.y+l.y)*.5,.23,fade*.65,.69*d)
  if(id==='brain'){
   const k=fade*(1-ramp(n,a.wind,a.wind+5))
   this.prop('brain',h.head.x,h.head.y+.315,h.head.z,k*.75,.2)
  }
  if(id==='credit')this.prop('credit',r.x,r.y+.13,r.z+.07,.53*fade,t*7,t*11)
  if(id==='phone')this.prop('receiver',r.x,r.y,r.z+.09,.75*fade,-1.16*d)
  if(id==='wallet')for(const side of [-1,1])this.prop('wallet',x+d*.61+side*.216,.956,.33,.55*fade,0,side*.62)
  if(id==='flood'||id==='wind'||id==='pot')this.petals(x,.07,0,.67,2.14,t,32,fade)
  for(let j=0;j<19;j++){
   const a=j*2.4+n*.136,v=frac(j*.276+t*1.74),radius=.34*(1-v)
   this.dot('shard',r.x+radius*cos(a),r.y+radius*sin(a),r.z+.12*cos(a*2),.008,.043,.008,j%3?col:ivory,fade*v,a)
  }
 }
 live(b){
  const {a,x,y,d,n,owner:p,tx,powered}=b,fade=1-ramp(n,b.duration-9,b.duration)
  const col=tint[a.id],t=n/60
  if(a.id==='quiz'){
   this.prop('paper',x,y,.23,fade*1.11,-d*t*9,.43*sin(9*t),.35*cos(11*t))
   this.glow(x,y,-.05,.58,col,.53*fade)
  }else if(a.id==='pot'){
   const v=ramp(n,0,24)*fade
   for(let j=0;j<3;j++)this.ring(x,.048+.017*j,0,.55+.26*j,col,v,.022,.08,t*5+2*j,5.3)
   this.petals(x,0,0,1.3,.56+t,t,41,fade)
   this.prop('pot',tx,-.93*(1-ramp(n,23,39)),0,fade)
  }else if(a.id==='mayo'){
   if(n<23)this.dot('ball',x,y,0,.18,.26,.18,col,1,n*.253)
   else {
    const r=powered?1.67:1.19
    this.dot('ball',x,.028,0,r,.058,.66,col,.86*fade)
    this.orbs(x,.046,0,r*1.65,.62,t,23,fade,ivory)
   }
  }else if(a.id==='brain'){
   this.prop('brain',x,y,.23,fade,.38*sin(t*14),t*6)
   this.glow(x,y,.031,.73,col,.56*fade)
  }else if(a.id==='credit'){
   this.prop('credit',x,y,.22,.68*fade,-t*8,t*12)
   this.glow(x,y,.14,.69,col,.71*fade)
  }else if(a.id==='wind'){
   this.petals(x,0,0,.83,2.47,t*2,82,fade,d)
   for(let j=0;j<6;j++)this.ring(x,.21+j*.36,0,(.58+j*.084)*fade,col,.76*fade,.037,.18,t*13+j,4.3)
  }else if(a.id==='phone'){
   this.prop('receiver',x,y,.24,fade*.88,-d*.16+sin(n*.26)*.38,d*.171)
   this.cord((u,v)=>v.set(mix(p.x,x,u),mix(p.y+.98,y,u)+.056*sin(u*109)-sin(pi*u)*.246,.237+.056*cos(u*109)),.016,'#d61b36')
  }
 }
 status(p,h,t){
  const x=p.x,y=p.y
  if(p.fringe>.01){
   const v=ramp(p.fringe,0,.43)
   this.prop('fringe',h.head.x,h.head.y+.072,h.head.z+.072,(p.c===1?1.89:1.05)*v,0,p.dir*.49).scale.y*=.66
  }
  if(p.tie)for(const j of [-1,1])this.ring(x,y+.139+.07*j,0,.352,0xff3c45,ramp(p.tie,0,.33),.037,.091,t*8*j)
  if(p.muddle)this.prop('brain',x+.23*cos(t*6),y+p.def.h+.35,.17*sin(t*6),.53*ramp(p.muddle,0,.21),sin(t*3)*.18,t*4)
  if(p.mute)this.prop('seal',x,y+p.def.h+.151,0,.29*ramp(p.mute,0,.29),.13,sin(t*2)*.37)
 }
}
