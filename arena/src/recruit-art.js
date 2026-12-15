// The same prop shelf is shared by live play, timeline scrubbing and the mobile
// renderer. All trajectories are functions of simulation time, with no timers.
import {T,pi,sin,cos,tau} from './art.js'
import {unit,ramp} from './duel.js'
import {summit} from './blocking.js'
import {accents} from './recruit-beats.js'
import {tint} from './director.js'
const {max,min,abs}=Math
const mint=0x5ef4cd,gold=0xffc354,orange=0xff7624,ivory=0xfffad5,ice=0x54dfff,iris=0xc275ff
const ink=[,,,mint,orange,ice],edge=[,,,gold,gold,iris]
const mix=(a,b,k)=>a+(b-a)*k
const arch=u=>4*u*(1-u)
const frac=x=>x-Math.floor(x)
const range=(v,a,b)=>unit((v-a)/(b-a))
const life=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const hump=(t,a,b)=>sin(pi*range(t,a,b))
const smooth=x=>1-(1-unit(x))**3
const hash=i=>frac(sin(i*31.82+9.91)*717.2)
function glyphs(fx,x,y,z,r,t,a){
 // Eight trigrams, read from the outside edge in. Broken bands are split
 // geometrically to keep the centre negative space visible at grazing angles.
 fx.ring(x,y,z,r,mint,a,.028,.014,t,tau,.97)
 fx.ring(x,y+.006,z,r*.63,gold,a,.022,.013,-t,tau,.97)
 for(let j=0;j<8;j++){
  const theta=j*pi/4+t*.34,k=[7,3,5,1,6,2,4,0][j]
  for(let i=0;i<3;i++){
   const u=(.717+i*.09)*r,s=cos(theta),d=sin(theta),c=j%2?gold:mint
   const path=v=>[x+s*u-d*v*r,y+.013,z+d*u+s*v*r]
   if((k>>i)&1)fx.line(3,c,.023*r,a,v=>path((v-.5)*.31))
   else for(const l of [-1,1])fx.line(3,c,.023*r,a,v=>path(l*(.036+.118*v)))
  }
 }
 for(let j=0;j<2;j++)fx.line(39,j?gold:ivory,.061,a,u=>{
  const a=t+j*pi+u*3.42,v=(.54-.42*u)*r
  return [x+cos(a)*v,y+.014,z+sin(a)*v]
 })
}
function stream(fx,x,y,z,dir,r,t,c,alpha){
 for(let j=0;j<4;j++)fx.line(28,j%2?c:ivory,.037-j*.004,alpha*(.78-.09*j),u=>{
  const a=u*4.93+j*1.57+t*7,w=.24+u*.24
  return [x+dir*u*r,y+w*sin(a),z+w*cos(a)]
 })
}
function floor(fx,x,z,n,t,a){
 for(let i=-n;i<=n;i++)for(let j=-1;j<=1;j++){
  const phase=t*9-i*.97+j*1.38
  const h=max(.001,sin(phase)*.058)*(j===0?0:1)
  fx.prop('disc',x+.47*i,h-.019,z+.47*j,.963*a)
  if(h>.051)fx.glow(x+.47*i,h+.075,z+.47*j,.58,(i+j)%2?ice:iris,a*.72,.19)
 }
}
function wind(fx,x,y,z,w,h,t,col,a){
 for(let j=0;j<6;j++)fx.line(37,j%3===0?ivory:col,.014+.009*(j%3),a*.73,u=>{
  const theta=u*5.2+j*2.4+t*8,r=w*(.16+.73*u+.2*sin(j*1.2+t*3))
  return [x+cos(theta)*r,y+h*(.09+.67*u+.044*j),z+.63*r*sin(theta)]
 })
}
function orbit(fx,x,y,z,r,n,name,k,t,size,spinning=false){
 for(let j=0;j<n;j++){
  const a=t+tau*j/n,dx=cos(a)*r,dz=sin(a)*r*.73,v=1+.075*sin(a*3+t*2)
  fx.prop(name,x+dx,y+.21*sin(a*2+t),z+dz,k*v*size,-.072*dx,spinning?a+.8:-.24*dx)
 }
}
export function liveArt(fx,f,actors,t){
 for(const b of f.pulses){
  const {kind,x,y,r}=b,d=Math.sign(b.vx)||1,z=.21+(actors[b.owner?.i]?.root.position.z||0)
  if(kind==='formation'){
   const a=ramp(b.life,0,.28)*ramp(2.4-b.life,0,.18)
   glyphs(fx,x,y-.222,z,r,t,.89*a)
   for(let j=0;j<8;j++){
    const u=frac(t*.84+j*.24),theta=j*pi/4+t*.34
    fx.glow(x+cos(theta)*r,y-.22+u*.32,z+sin(theta)*r,.086,mint,sin(u*pi)*a,.54)
   }
  }
  if(kind==='scroll')fx.prop('edict',x,y,z,.77,-.16*d,d*.19,t*7)
  if(kind==='basket')fx.prop('basket',x,y,z,.93,-d*t*11,.47)
  if(kind==='chat'){
   fx.prop('chat',x,y,z,1.21,.03*sin(t*14))
   for(let j=1;j<3;j++)fx.prop('chat',x-d*.52*j,y+(j===1?.27:-.238),z-.17,.63,-.055*d)
  }
 }
 for(const p of f.players){
  const c=p.c
  if(c<3||p.out||!p.lives)continue
  const h=actors[p.i].anchors,x=p.x,y=p.y,d=p.dir,m=p.move,k=m?.k,r=h.right,l=h.left
  const z=actors[p.i].root.position.z,col=ink[c],alt=edge[c]
  if(c===3&&p.plans){
   for(let j=0;j<p.plans;j++){
    const a=t*3+j*pi
    fx.prop('edict',x+.51*cos(a),y+.78+.113*sin(a*2),z+.39*sin(a),.28,.16*cos(a),.21*sin(a))
   }
  }
  if(c===4&&p.beatClock>=2.5){
   fx.ring(x,y+.044,z,.49,orange,.84,.026,.07,t*4,5.68,.93)
   fx.glow(r.x,r.y,r.z,.42,gold,.57+.16*sin(11*t))
  }
  if(c===5&&p.behind&&p.comeback<=0)fx.prop('link',x,y+1.935,z,.52+.03*sin(8*t))
  if(!m)continue
  const lead=k===0&&p.combo===2?l:r
  const load=unit(p.t/max(.025,m.wind)),u=unit((p.t-m.wind)/max(.03,m.duration-m.wind))
  const intro=p.introTime
  if(intro!=null){
   const a=life(intro,0,.18,.81,1)
   if(c===3){
    glyphs(fx,x,y+.051,z,1.29,intro*1.4,a)
    orbit(fx,x,y+.94,z,.86,5,'edict',a,intro*4,.41)
   }
   if(c===4){
    // Spin away from the face on both player sides.
    const dx=r.x-h.head.x,dy=r.y-h.head.y
    const avoid=1-ramp(Math.hypot(dx,dy),.12,.39)
    fx.prop('basket',r.x+.051*d,r.y-.107-avoid*.178,r.z+.082,.92*a,intro*8)
    fx.prop('dial25',x-.52*d,y+1.51,z-.53,.77*a,-.21*d,.28*d)
   }
   if(c===5)orbit(fx,x,y+1.08,z,.71,17,'poker',a,intro*3,.92,true)
   fx.light(x,y+1.43,z+.6,col,1.54*a)
   continue
  }
  if(k===2&&!m.started){
   const g=ramp(load,.33,1),palm=c===3?l:r
   fx.prop(['edict','basket','chat'][c-3],mix(palm.x,x+.68*d,g),mix(palm.y,y+(c===4?.45:.92),g),mix(palm.z,z+.19,g),(.29+.64*load),-d*load*.36,d*.23)
  }
  if(k===0&&c===4){
   // Bounce between wrist and floor, always returning to the leading hand.
   const w=sin(pi*u),a=life(p.t,0,.04,m.duration-.065,m.duration)
   fx.prop('basket',lead.x+d*(.091+.22*w),mix(lead.y-.112,y+.128,w),lead.z+.086,.87*a,d*t*16)
  }
  if(k===1&&c===5)fx.prop('deck',x+.71*d,y+.63,z+.067,.91*load*(1-ramp(u,.48,.789)),.05*d,.37*d,.49)
  if(k===6){
   const a=life(p.t,.005,.153,m.duration-.27,m.duration)
   if(c===3){
    glyphs(fx,x,y+.062,z,.91+p.t*.6,t,a)
    const dx=smooth(u*2.84)*5.49
    stream(fx,x,y+1,z,d,dx,t,mint,a)
    wind(fx,x+dx*d,y+.023,z,1.12,3.01,t,mint,a)
    for(let i=0;i<13;i++){
     const b=frac(t*1.29+hash(i)),g=x+dx*b*d
     fx.dot('leaf',g,y+1+.67*cos(i+t*5),z+.36*sin(i*5+t),.061,.154,.076,i%2?mint:gold,a,b*7,t*5)
    }
   }else if(c===4){
    const rise=arch(load)
    fx.prop('rim',x+2.47*d,y+2.2,z-.02,.93*a,0,-.28*d)
    fx.prop('banner',x+2.64*d,y+3.12,z-.136,.63*a)
    fx.prop('basket',mix(r.x,x+2.47*d,load),mix(r.y+.18,y+2.27,load)+1.29*rise-2.1*smooth(u*1.69),z+.28,a*1.31,d*t*15)
    floor(fx,x+1.27*d,z,3,t,a)
    if(u>.04)fx.prop('score',x+2.3*d,y+1.94+1.02*u,z+.32,a)
   }else{
    for(let j=0;j<17;j++){
     const v=unit((p.t-.026*j)/.538)
     if(!v||v>=1)continue
     const nx=x+d*(.47+4.41*smooth(v)),ny=y+1.04+(j%5-2)*.33*arch(v)
     fx.prop('poker',nx,ny,z+.56*sin(j*2+v*4),a*1.28,v*7.4*d+j,4*v)
     fx.glow(nx,ny,z-.15,.44,j%2?ice:iris,.52*a)
    }
    fx.prop('times',x+.5*d,y+1.96,z,.77*a,-.17*d)
   }
   fx.light(x+d*1.16,y+.81,z+.64,col,1.98*a)
  }
 }
 for(const e of fx.fx.events){
  if(e.type!=='cast'||e.c<3||e.start==null)continue
  const {k,dir:d,c}=e,age=t-e.start,u=unit(age/e.life),fade=1-ramp(u,.26,1)
  if(age<0||!fade||k===6)continue
  const p=f.players[e.i],h=actors[e.i].anchors,z=e.z+.16,col=ink[c],alt=edge[c]
  const high=e.tier==='low'?.31:.98,x=p.x,y=p.y
  if(k<=1){
   const hit=e.combo===2?h.left:h.right,s=k===0?.69:1.12
   if(c===4&&k===1&&!e.air&&e.tier!=='low'){
    const a=h.shoulder,b=.12+.55*u
    // Trail on the outside of the shoulder. Preserve the Y of the suspenders.
    if(p.move?.drive)for(let j=0;j<3;j++){
     fx.line(21,j===0?ivory:orange,.038-.008*j,.87*fade,w=>{
      const t=(w-.5)*2.06
      return [a.x+d*(.09+b*(cos(t)-.75)-j*.093),a.y+(.37+b*.3)*sin(t),a.z+.11]
     })
    }
    if(p.move?.drive)fx.glow(a.x+.12*d,a.y,a.z,.42,gold,.48*fade)
    continue
   }
   const px=hit.x,py=hit.y
   fx.slash(px,py,hit.z+.07,s*(.59+.42*u),col,.88*fade,k?.052:.028,d*u*3)
   fx.glow(px,py,hit.z,s,alt,.56*fade)
   if(c===3)stream(fx,x,y+high,z,d,s+.77,t,mint,fade)
   if(c===5&&k===0)fx.prop('esc',px+.19*d,py+.117+u*.27,z,.46*fade,d*u*2.3)
   if(k===1)fx.sparks(px,py,z,alt,u,21,s)
  }
  if(k===3){
   if(c===3)fx.prop('ox',x+.65*d,y+.04,z-.024,.88*fade,.046*sin(31*t),d>0?-.117:pi+.117)
   if(c===4)fx.prop('basket',x+d*.43*cos(u*tau),y+.22+abs(sin(7*u))*.56,z+.281*sin(u*tau),fade,t*14)
   if(c===5)for(let k=0;k<3;k++)fx.prop('chat',x-d*(.52+.53*k),y+.54+.39*k,z-.1,(.73-.14*k)*fade)
   stream(fx,x,y+.69,z,-d,1.26+u,t,col,fade)
  }
  if(k===4){
   wind(fx,x,max(0,y-1.38),z,.69,2.43,t,col,fade)
   if(c===3)for(let j=0;j<3;j++)fx.prop('lantern',x+cos(j*2.09+t*4)*.6,y+.38+j*.39,z+.5*sin(j*2.09+t*4),.78*fade)
   if(c===4)fx.prop('basket',h.right.x,h.right.y+.072,h.right.z+.093,fade,d*t*17)
   if(c===5)fx.prop('gift',x-.48*d,y+.11,z,.66*fade,-.13*d)
  }
  if(k===5){
   if(c===4)fx.prop('basket',x+1.46*d*sin(pi*u),y+.23,z+.46*cos(pi*u),fade,t*14)
   if(c===5)fx.prop('muted',x+.76*d,y+1.48+.42*u,z+.17,.91*fade,-.11*d)
   for(let j=0;j<2;j++)fx.ring(x,y+.09+.24*j,z,(.27+1.68*smooth(u))*(1-.2*j),j?alt:col,fade,.052,.064,t*3,tau,.83)
  }
  if(k===2)fx.sparks(x+.68*d,y+(c===4?.41:.92),z,col,u,19,.57)
 }
}

const preview={
 fleet:'ship',gate:'lute',debate:'edict',lanterns:'lantern',bag:'visit1',tripod:'tent',
 clock:'dial25',crossover:'basket',encore:'repeat',tipoff:'basket',solo:'basket',buzzer:'ticket',
 coffee:'mug',double:'times',disconnect:'modem',rocket:'gift',desk:'deck',parachute:'link'
}
export function telegraph(fx,p,h,a,u){
 const {a:cut,d,tx}=p.prep,id=cut.id,r=h.right,l=h.left,c=tint[id]
 const hand=['debate','bag','lanterns','rocket','encore','coffee','double','buzzer'].includes(id)
 const x=hand?l.x:r.x,y=hand?l.y:r.y,z=hand?l.z:r.z
 const size=({bag:.312,tripod:.298,clock:.26,gate:.44,desk:.49,fleet:.28,parachute:.56,buzzer:.81,crossover:.79})[id]||.49
 fx.prop(preview[id],x+.084*d,y+.114,z+.132,size*a,.083*sin(7*u),d*.21)
 if(cut.k===13||cut.k===11||['coffee','fleet'].includes(id)){
  fx.ring(tx,.051,.01,.91,c,a*.77,.047,.09,d*u*4,5.17)
  fx.glow(tx,.056,0,1.13,c,.31*a,.27)
 }
 if(['clock','solo','gate'].includes(id))fx.ring(p.x,p.y+.041,0,.64,c,a,.039,.076,u*4)
 if(['encore','disconnect','debate'].includes(id))stream(fx,x,y,z,d,.55*u,u,c,a)
}
export function closeup(fx,s,p,q,h,g){
 const {a,u,t,d}=s,id=a.id,col=tint[id],x=p.x,y=p.y,z=p.cue.z,X=q.x,Y=q.y,Z=q.cue.z
 const l=h.left,r=h.right
 const S=(a,b)=>ramp(u,a,b),L=(a,b,c,d)=>life(u,a,b,c,d)
 const A=(a,b)=>hump(u,a,b),V=1-S(.79,.965),B=(a,b)=>arch(range(u,a,b))
 const mid=(x+X)/2,dy=Y+q.def.h*.52
 const target=(g.head.y+dy)*.5
 const prop=(...args)=>fx.prop(...args)
 const glow=(x,y,z,r,c=col,v=.71)=>fx.glow(x,y,z,r,c,v)
 const prism=(x,y,z,w,c,v)=>fx.dot('flash',x,y,z,w,w*.79,1,c,v,t*3)
 const tone=(x,y,z,gain)=>fx.light(x,y,z,col,gain*V)
 switch(id){
  case 'fleet':{
   const k=L(.019,.16,.7,.88),run=S(.134,.687),distance=abs(s.x1-s.x0)
   for(let i=-1;i<=1;i++){
    const px=s.x0+d*(.36+(distance-.15)*run-.56*abs(i)),pz=i*.85
    const py=.34+.089*sin(t*7+i)
    prop('ship',px,py,pz,(i?.51:.82)*k,d*.074*sin(6*t+i),i*.25)
    for(let m=0;m<2;m++)fx.ring(px-d*(m*.44),.103,pz,(.57+.21*m)*k,m?ice:mint,.81*k,.043,.081,t+m)
   }
   for(let i=0;i<5;i++)fx.line(47,i%2?mint:ice,.061,k*.79,v=>[
    s.x0+d*(v*4.6-.42),.174+.103*sin(v*16+i*1.68-t*5),-.8+.38*i])
   for(let j=0;j<9;j++){
    const w=range(u,.291+.033*j,.651+.021*j),b=sin(w*pi)
    if(b<=.001)continue
    const px=mix(X,l.x,w),py=mix(dy,l.y,w)+b*(.67+hash(j)*.67)
    prop('edict',px,py,.11+sin(j)*b*.52,.36*b,w*5,d*.21)
    glow(px,py,-.024,.42,gold,.81*b)
   }
   break
  }
  case 'gate':{
   const k=L(0,.14,.728,.918),w=1-S(.28,.466)
   prop('gate',mid,0,-.79,k,.008*sin(t*8))
   if(w>.01)prop('lute',x+.29*d,y+.98,z+.322,.83*w,0,d*.24,.27)
   for(let j=-1;j<=1;j+=2){
    const xx=mid+j*(.408+.56*S(.107,.292)-.52*S(.543,.717))
    tone(xx,1.45,-.31,1.07*k)
    prop('lantern',xx,1.94+.055*sin(j+t*3),-.326,k*.69)
    for(let i=0;i<5;i++)fx.glow(xx+j*(i-2)*.149,1.083,-.49,.16,gold,.67*k,2.172)
   }
   for(let j=0;j<5;j++){
    const f=frac(t*1.23+j*.2)
    fx.ring(mid,.86+.92*f,-.44,f*1.417,col,(1-f)*k,.019,.22,t*2+j)
   }
   glyphs(fx,mid,.039,0,1.36,t,.89*k)
   break
  }
  case 'debate':{
   // The opponent sees the same words that land on the soundtrack.
   for(const [j,name] of ['never','thus','brazen','shame'].entries()){
    const hit=accents.debate[j],k=L(hit-.146,hit-.061,hit+.039,hit+.141)
    if(!k)continue
    const w=S(hit-.127,hit)
    const px=mix(l.x,X-d*.281,w),py=mix(l.y,dy+.09,w)+.245*arch(w)
    prop(name,px,py,.447,k*1.157,d*(.31-.389*w),d*.16)
    glow(px,py,.21,.73,j>=2?orange:mint,.54*k)
    stream(fx,px,py,.11,-d,.68,t,col,k)
   }
   const seal=L(.657,.744,.827,.931)
   if(seal){
    prop('verdict',X-.344*d,dy-.144,Z+.458,(1.012+.156*A(.687,.788))*seal,.128*d)
    prism(X,dy+.14,Z+.236,1.09,gold,A(.714,.834))
   }
   break
  }
  case 'lanterns':{
   // Six satellites and one principal flame. The boot cannot reach the
   // seventh light if the caster intercepted a jump.
   const k=L(.006,.137,.772,.946),cx=mid-.09*d
   const pattern=[[-1.26,1.37],[-1.02,1.94],[-.632,2.437],[-.083,2.68],[.585,2.77],[1.045,2.209]]
   let prev
   for(let j=0;j<pattern.length;j++){
    const [ax,ay]=pattern[j],b=L(.017*j,.098+.017*j,.685,.855),back=S(.463+.017*j,.71+.017*j)
    const at=[mix(cx+d*ax*1.64,l.x,back),mix(ay+.136*sin(t*2+j),l.y,back),mix(-.657,l.z,back)]
    if(prev)fx.line(4,gold,.014,k*(1-back),v=>at.map((e,n)=>mix(e,prev[n],v)))
    if(b){
     prop('lantern',...at,.942*b,.137*sin(3*t+j))
     glow(...at,.71,gold,.77*b)
    }
    prev=at
   }
   const save=s.air?S(.281,.438):0,drop=S(.266,.449)-.32*B(.451,.626)-.62*S(.578,.82)
   const bootX=cx+d*.14
   const px=mix(cx,l.x-.027*d,save),py=.018+save*(l.y-.176)+.32*A(.281,.439),pz=mix(.481,l.z+.233,save)
   const stamp=L(.103,.23,.518,.746)
   if(stamp){
    const boot=prop('general',bootX,2.5*(1-drop)+.025,.592,1.033*stamp,d*(.29*(1-drop)-.037))
    // Rotate the leg in depth, keeping the writing readable on both sides.
    boot.rotation.y=d*.18
    for(let i=-2;i<=2;i++){
     const sx=bootX+i*.14
     fx.line(4,i%2?ivory:gold,.024,k*A(.226,.469),v=>[sx,.356+(1-drop)*2.5+v*1.732,.498])
    }
   }
   const fuel=s.air?1:1-S(.395,.443)
   const lampSize=k*(1-.419*save)*(s.air?1-S(.635,.82):1-S(.579,.813))
   if(lampSize>0){
    const cup=prop('lamp',px,py,pz,lampSize)
    const fold=s.air?1:1-.743*S(.414,.463)
    cup.scale.y*=fold
    if(fuel>0){
     const wy=py+.343*lampSize
     prop('candle',px,wy,pz,(1+.123*cos(t*16))*lampSize*fuel,.102*sin(t*12))
     glow(px,wy+.16,pz,.57,gold,k*fuel)
    }
   }
   if(!s.air&&u>.427)fx.sparks(cx,.217,.55,gold,range(u,.427,.672),26,.61)
   if(s.air){
    const n=L(.552,.71,.81,.957)
    fx.ring(x,y+.054,z,.781,mint,n,.046,.054,t*4)
    for(let j=0;j<7;j++){
     const a=j*tau/7+t*3,b=.64-.147*sin(a+t*4),h=range(u,.478+.022*j,.861+.014*j)
     glow(x+cos(a)*b,y+.27+1.538*h,z+.431*sin(a),.277,mint,.87*sin(pi*h))
    }
   }
   fx.ring(cx,.066,.481,.435+.787*S(.429,.681),s.air?mint:orange,k*A(.401,.719),.061,.044)
   break
  }
  case 'bag':{
   const k=L(0,.091,.793,.951),home=x-.047*d,roof=2.31
   const n1=A(.144,.212),n2=A(.395,.482),n3=A(.715,.809)
   const open=S(.648,.738),doorX=home+d*.735
   const knock=.07*n1+.113*n2+.29*n3
   prop('cottage',home,0,-.773,k+.022*knock,-knock*d*.121)
   prop('door',doorX+d*open*.178, .94+.077*n3,.039-.574*open,k*(1-S(.737,.839)),-d*(knock+.11*open),d*(.671+open*1.58))
   const num=u<.344?1:u<.622?2:3
   const flip=u<.344?S(.062,.151):u<.622?S(.345,.415):S(.623,.705)
   const signSize=k*(.98+knock*.55)*(.12+.88*flip)
   prop('visit'+num,home,roof+.039*sin(t*3.2),.156,signSize,-d*knock*.23,0,(1-flip)*1.44)
   const sleep=L(.034,.152,.481,.602)
   if(sleep>0)for(let j=0;j<2;j++){
    const v=frac(1.054*t+j*.5)
    prop('nap',h.head.x-d*(.241+.359*v),h.head.y+.077+.513*v,.246,(.58+.496*v)*sin(pi*v)*sleep,.38*d*v)
   }
   for(const at of [.159,.416,.738]){
    const w=range(u,at,at+.104)
    if(w<=0||w>=1)continue
    const px=doorX+.18*d
    if(at<.7)fx.slash(px,1.17,.267,.17+w*.32,ivory,1-w,.023,t)
    else{
     fx.sparks(px,1.17,.248,gold,w,36,1.15)
     stream(fx,px,1,.166,d,1.858,t,col,sin(pi*w))
    }
   }
   if(s.closed&&u>.677){
    const w=S(.68,.878),k=A(.679,.905)
    prop('edict',mix(doorX,l.x,w),mix(1.47,l.y,w)+.49*k,.447,k*.69,2*pi*w)
   }
   tone(home+.63*d,1.14,.489,.73+knock*4)
   break
  }
  case 'tripod':{
   const v=L(.042,.178,.762,.945),height=summit(u)
   const full=height/1.48,px=X-.04*d
   // The summit and the opponent use one height curve. There is no
   // separate guess for where the feet will be when the water runs out.
   if(height>.001){
    const ground=prop('hill',px,height,Z,.928+.072*full)
    ground.scale.y=full
    prop('tent',px+d*.902,height-.066,Z-.441,1.114*full,-d*(.042+.41*S(.523,.694)))
    prop('hillSign',px,height*.473,Z+.977,.854*full)
   }
   for(let j=0;j<3;j++){
    const w=1-S(.461+.024*j,.546+.014*j)
    if(w>0)fx.line(39,j===1?ivory:ice,.054,v*.832,r=>[
     mix(x-.67*d,px+1.687*d,r),.098+.043*cos(14*r+t*4+j),.913+.166*sin(12*r-t*3)+j*.087])
    const near=range(u,.46,.692)
    if(near>0&&near<1)fx.sparks(px,.107,1,ice,near,13,.721,'shard',j)
    if(!w)break
   }
   const think=L(.351,.445,.521,.611)
   if(think)prop('higher',mid-.058*d,2.283,.132,think,-.071*d)
   const thirst=L(.476,.534,.625,.741)
   if(thirst)prop('dry',px+d*.879,height+.183,.623,thirst*1.04,-.112*d)
   if(u>.57){
    const w=range(u,.573,.875)
    for(let j=0;j<16;j++){
     const a=j*2.4,k=sin(pi*w),r=.51+.67*w
     fx.dot('shard',px+cos(a)*r,.05+(.47+hash(j))*k,.873*sin(a),.097,.171,.107,j%3?mint:gold,k,t+j,j*.48)
    }
   }
   glyphs(fx,X,.041,Z,1.37,t,.77*L(.626,.754,.799,.948))
   break
  }
  case 'clock':{
   const k=L(0,.124,.739,.942)
   const hx=s.x0+d*.74
   prop('dial25',hx,1.39,-.63,k*1.79,.05*d)
   const a=pi*.5-d*tau*2.5*S(.066,.734)
   fx.line(4,orange,.039,k,v=>[hx+cos(a)*v*1.112,1.39+sin(a)*v*1.112,-.494])
   glow(hx+cos(a)*1.11,1.39+sin(a)*1.11,-.519,.451,gold,k)
   for(let j=0;j<3;j++){
    const theta=a+j*.37
    prop('basket',x+.74*cos(theta),y+.84+.63*sin(theta),z+.31*cos(theta),k*(1-j*.28),theta*2)
   }
   fx.ring(x,y+.04,z,.84,col,k,.048,.063,t*7)
   break
  }
  case 'crossover':{
   // A feint, a cracked ball and two routes around the defender. The bird
   // runs in front, while the player passes through the rear lane.
   const hatch=S(.155,.244),back=S(.594,.697),bird=hatch*(1-back)
   const end=s.x1+d*.563,spawn=s.x0+d*.931
   const walk=S(.205,.64),cx=mix(spawn,end,walk),cz=.692+.234*sin(walk*pi)
   const step=t*22.41,cy=.109+.057*abs(sin(step))+.252*B(.177,.304)+.49*B(.529,.694)
   const a=L(0,.027,.708,.855),kick=S(.688,.779)
   const ballX=mix(mix(r.x+d*.079,spawn,S(.038,.177)),cx,hatch)
   const ballY=mix(r.y-.107,.142,S(.056,.169))
   const pos=[mix(ballX,l.x-d*.078,back)-kick*.692*d,mix(ballY,l.y-.052,back),mix(mix(.29,cz,hatch),l.z+.21,back)]
   if(bird<.997)prop('basket',...pos,(1-bird)*a*1.116,t*16*d)
   if(bird>0){
    const chick=prop('chick',cx,cy,cz,bird*(1+.047*sin(step*2)),.157*sin(step),d*(.38-.57*B(.492,.686)))
    chick.scale.y*=1+.088*sin(2*step)
    for(const side of [-1,1]){
     const ankle=side*sin(step)
     prop('toes',cx+.137*side+.051*ankle,.058+.151*max(0,ankle)+max(0,cy-.17),cz+.017,bird*1.08,.08*ankle,d*.32)
    }
   }
   for(let j=0;j<7;j++){
    const v=.184+j*.058,stamp=L(v,v+.035,v+.126,v+.278),sx=mix(spawn,end,ramp(v,.205,.64))
    if(stamp>0)prop('toes',sx,.067,.693+.19*cos(j*pi),stamp*.88,0,d*1.411)
   }
   if(u>.161)fx.sparks(spawn,.277,.69,gold,range(u,.161,.328),17,.557)
   for(let j=0;j<2;j++)fx.line(29,j?ivory:orange,.028,bird*.72,f=>{
    const v=unit(walk-f*.521)
    return [mix(spawn,end,v),.243+.081*sin(f*9+step)-.103*j,.623+.188*sin(pi*v)]
   })
   glow(cx,cy+.24,.341,.863,gold,.31*bird)
   break
  }
  case 'encore':{
   const k=L(.011,.129,.763,.913)
   const a=u<.39?u*2.63:1-(u-.39)*2.61
   prop('repeat',x+d*.271,y+.914,z+.47,.711*k,d*.11*sin(t*4),d*.18)
   for(let i=0;i<3;i++){
    const v=frac(a+i/3),px=mix(x,X,v)
    fx.line(23,i%2?iris:ice,.047,k,v=>[px+d*abs(v-.5)*.71,.69+v*1.079,.267])
    prop('beat',px,1.98+.16*sin(i+a*5),-.24,.81*k,.21*sin(a*6))
   }
   for(let i=0;i<14;i++){
    const v=frac(.123*i+a)
    fx.line(3,i%2?ice:iris,.014+.011*hash(i),k*.53,f=>[mix(x,X,v)+.49*f*d,.16+hash(i)*2.09,.12])
   }
   break
  }
  case 'tipoff':{
   // Two elastic straps stretch down under the catch, then recoil towards
   // the rim. Their endpoints follow the solved wrists, including on 2P.
   const k=L(.003,.137,.736,.937),tension=B(.117,.329),pop=S(.259,.406)
   const tx=s.x1+d*.815,ty=2.21
   const cupX=mix(X,tx,S(.269,.484)),cupY=.45-.301*tension+pop*2.138-2.391*S(.503,.686)
   const released=S(.383,.513),offer=L(.047,.175,.417,.586)
   prop('rim',tx,ty,-.337,k,0,-.121*d)
   for(const [side,wrist] of [[-1,r],[1,l]]){
    const ex=cupX+d*.332*side,ey=cupY+.082
    const band=v=>[mix(wrist.x,ex,v),mix(wrist.y,ey,v)-(.062+.219*released)*sin(pi*v),mix(wrist.z,.467+.087*side,v)]
    if(offer>0){
     fx.line(32,0x251827,.121,offer,band)
     fx.line(32,0xffe6b2,.074,offer,v=>{const m=band(v);m[2]+=.014;return m})
     const [ax,ay,az]=band(.29+.23*pop)
     prop('buckle',ax,ay,az+.053,.779*offer,Math.atan2(ey-wrist.y,ex-wrist.x)-pi*.5)
    }
   }
   if(offer>0)fx.line(24,0xffeaac,.091,offer,v=>[cupX+(v-.5)*.672,cupY+.069-.181*sin(pi*v),.509])
   const w=S(.069,.318),basket=[mix(r.x,cupX,w),mix(r.y,cupY,w)+.43*B(.187,.414),mix(r.z,.566,w)]
   prop('basket',...basket,k*1.136,-d*t*11)
   glow(...basket,.451,gold,.278*k)
   if(s.air)prop('score5',tx+d*.891,ty+.213-.169*S(.588,.718),.044,L(.414,.487,.641,.69))
   wind(fx,tx,.017,.036,.604,ty,t,orange,L(.339,.501,.69,.86))
   break
  }
  case 'solo':{
   const k=L(0,.085,.767,.957)
   floor(fx,mid,0,4,t,k)
   // In the source the ball leaves the frame before the heel flick.
   const launch=S(.001,.114),bx=mix(r.x,s.x0-d*1.76,launch)
   const by=mix(r.y+.051,.181,launch)+.967*B(0,.114)
   if(u<.142)prop('basket',bx,by,.39,(1-S(.094,.142))*.936,d*t*21)
   for(let i=-1;i<=1;i+=2){
    const amp=.046*abs(sin(2*pi*t/.46))
    prop('speaker',mid+i*1.87,.51,-.624,(.637+amp)*k,0,-i*.28)
    for(let j=0;j<4;j++)fx.line(8,j%2?iris:ice,.021,k*.79,v=>[
     mid+i*1.88+v*(.87*sin(j*.5+t*3)-.34)*i,v*3.28,-.62-.47*v])
    if(u<.232)prop('neon',mid+i*1.83,1.892,-.15,.79*L(0,.031,.151,.224),-.076*i)
   }
   const a=h.shoulder
   for(const at of accents.solo){
    if(at===accents.solo[0])continue
    const v=range(u,at-.038,at+.079)
    if(v<=0||v>=1)continue
    for(let j=0;j<3;j++)fx.line(25,j?ice:ivory,.042-.009*j,sin(pi*v),f=>{
     const b=(f-.5)*2.18
     return [a.x+d*((.442+.312*v)*cos(b)-.319+j*.078),a.y+.447*sin(b),a.z+.115]
    })
   }
   for(let j=0;j<7;j++){
    const v=frac(t*.812+hash(j)),sx=mid+(j%2?1:-1)*(1.148+hash(j)*.807)
    prop('beat',sx,.394+1.95*v,-.318,.422*k*sin(pi*v),.183*sin(j+t*6))
   }
   tone(x,y+1.28,.487,1.227*k)
   break
  }
  case 'buzzer':{
   const k=L(0,.105,.763,.921),shot=range(u,.205,.588),ty=2.63
   const nx=s.x1+.768*d
   prop('poll',nx,ty-.373,-.018,k,.017*cos(t*7),-d*.168)
   const avoid=1-ramp(Math.hypot(r.x-h.head.x,r.y-h.head.y),.16,.46)
   const flight=f=>[mix(r.x+d*(.103+.25*avoid),nx,f),mix(r.y+.133,ty+.044,f)+1.21*arch(f),mix(r.z,.061,f)]
   const [px,py,pz]=flight(shot),change=S(.37,.498)
   const ticket=L(.364,.492,.577,.621)
   if(change<1)prop('basket',px,py,pz,1.049*k*(1-change),-t*11)
   if(ticket)prop('ticket',px,py,pz,1.611*ticket,d*.51*(1-shot))
   if(u>.205&&u<.647)fx.line(31,orange,.031,k*(1-S(.573,.647)),w=>flight(w*shot))
   if(u>.354&&u<.562)fx.sparks(px,py,pz,gold,range(u,.354,.562),14,.411)
   for(let i=0;i<s.bonus;i++){
    const v=range(u,.602+.012*i,.717+.012*i)
    if(v>0){
     const a=sin(pi*v),tx=mix(nx,X,v)+d*(i-(s.bonus-1)*.5)*(.147+.47*a),h=ty-2.227*v+.43*a
     prop('ticket',tx,h,.383+.16*sin(i*1.79),a*(i===4?1.371:1.09),d*(v*4.7+i*2.1))
    }
   }
   if(u>.564)fx.sparks(nx,ty,.033,gold,range(u,.568,.845),28,1.05)
   if(u>.597)prop('count'+s.bonus,nx-1.765*d,ty-.48+.199*B(.591,.948),.346,1.231*L(.596,.642,.761,.894),.108*d)
   if(u>.706)fx.ring(X,.095,Z,1.233*S(.704,.862),gold,L(.702,.745,.784,.914),.031,.062)
   break
  }
  case 'coffee':{
   const k=L(0,.071,.673,.924),v=S(.19,.52)
   const sx=l.x+d*.18,sy=l.y+.179,sz=l.z+.137
   prop('mug',sx,sy,sz,.91*k,-.61*d*A(.11,.622),.51*d)
   fx.line(43,0xb5663c,.093,L(.161,.31,.566,.703),w=>[
    mix(sx,X,v*w),mix(sy,.26,v*w)+.65*arch(v*w),mix(sz,Z,v*w)])
   fx.orbs(X,.2,Z,1.45,1.33,t,51,k,0xffdfac)
   wind(fx,X,.031,Z,.97,1.991,t,0xffbaa2,k*v)
   for(let j=0;j<6;j++)fx.ring(X,.065+.015*j,Z,.24+.132*j,j%2?ivory:0xba784c,v*k,.082,.031,t*2+j)
   tone(sx,sy+.19,sz,1.24*k)
   break
  }
  case 'double':{
   const k=L(.01,.197,.712,.879)
   const v=S(.208,.698)
   for(let i=0;i<(s.bonus?2:1);i++){
    const j=range(u,.113+i*.218,.481+i*.217)
    const px=mix(x+.23*d,X-(i?.35:.21)*d,j),py=1.028+(i?.728:.012)+.63*arch(j)-.39*S(.676,.788)
    prop('times',px,py,.367,(.86+j*.389)*k,(i?-.11:.12)*d,d*.212)
    glow(px,py,.191,.84,iris,k*.71)
   }
   if(s.bonus)orbit(fx,X,dy,Z,.678,8,'credit',k,v*tau,.327,true)
   tone(X,dy,.91,1.78*k)
   break
  }
  case 'disconnect':{
   const k=L(0,.129,.713,.88),v=S(.143,.266)*(1-S(.546,.671))
   const mx=x+d*.41,my=y+1.094
   prop('modem',mx,my,.367,k,-.077*d,-.24*d,.238)
   const plug=mix(mx,X,v),end=mix(my,dy,v)
   fx.cord((w,out)=>out.set(mix(mx,plug,w),mix(my,end,w)-(.17+.32*B(.331,.527))*sin(pi*w)+.067*sin(t*22+w*23)*w,.34+.143*sin(w*11+t*6)),
    .022*k,'#77eaff')
   if(v>.1)fx.ring(X,dy,Z,.49,ice,k,.042,.19,t*6)
   if(u>.213)prop('offline',X,target+.39,Z+.347,1.05*L(.211,.29,.687,.865),.06*sin(t*31))
   for(let j=0;j<7;j++){
    const a=frac(t*2+j*.161)
    fx.line(4,j%2?ice:iris,.032,.71*k,v=>[X-d*.69+v*1.32,Y+.28+1.64*a,Z+.349])
   }
   break
  }
  case 'rocket':{
   const k=L(0,.135,.726,.954),a=L(.128,.233,.681,.809)
   const px=X-d*.43,py=Y+.61+.057*sin(t*18)
   prop('gift',px,py,Z+.19,k*1.099,-d*.126)
   prop('link',x-.061*d,y+1.99,z,.67*k)
   for(let j=0;j<4;j++)fx.dot('flame',px+(j-2)*.084,py-.528,Z+.11,.25,.78+.18*sin(j*7+t*38),1,j%2?gold:orange,a*.81,.19*d)
   glow(px,py-.57,Z+.084,1.24,orange,a*.85)
   fx.sparks(px,py-.79,Z,gold,frac(t*2),34,.59)
   if(u>.689)fx.sparks(X,.24,Z,orange,range(u,.69,.93),58,1.431)
   break
  }
  case 'desk':{
   const k=L(0,.112,.756,.935)
   const v=A(.146,.321)+A(.34,.554)+A(.61,.803)
   prop('deck',mid,.744-.118*v,.09,k*1.29,v*.042*d,-d*.13,.44)
   prop('space',mid,.739+.206*B(.56,.705)-v*.246,.431,k*.94,.017*d)
   for(let i=0;i<13;i++){
    const w=range(u,.41+hash(i)*.269,.888+hash(i)*.053)
    if(w>0&&w<1)prop(i%3?'esc':'times',mid+(hash(i+3)-.5)*3.48*w,.71+(1.166+hash(i))*arch(w)-.62*w,.091+.48*sin(i)*w,.31*sin(w*pi),i+7*w,t*4)
   }
   prism(mid,.714,.408,.951,ice,.764*v)
   break
  }
  case 'parachute':{
   const a=L(.001,.176,.494,.708)
   // Pin each of the twelve shroud lines to its moving seam and hand.
   // The cords go slack as the canopy collapses, on either facing.
   if(a>.002){
    const canopy=prop('parachute',x,y+1.86+.987*a,z,1.15*a,.117*sin(5*t)*d,t*.26)
    canopy.updateMatrix()
    const end=new T.Vector3(),near=l.x<r.x?l:r,far=near===l?r:l
    for(let i=0;i<12;i++){
     const v=tau*i/12
     end.set(-1.15*cos(v),.084,1.15*sin(v)).applyMatrix4(canopy.matrix)
     const hand=end.x<x?near:far
     fx.line(5,i%3?ivory:ice,.0065,.85*a,w=>[mix(hand.x,end.x,w),
      mix(hand.y,end.y,w)-(.017+.138*(1-a))*sin(pi*w),mix(hand.z,end.z,w)],false)
    }
   }
   const radius=1.23-.36*S(.141,.723)
   for(let j=0;j<3;j++)fx.ring(X,.054,Z,radius*(.41+j*.34),j%2?ice:mint,V,.038,.065,t*4)
   for(let j=0;j<7;j++){
    const v=frac(t*1.48+j*.139)
    fx.line(2,j%2?ivory:ice,.022,a*.81,w=>[x+cos(j*3.6)*.981,y+v*1.55+w*.71,z+.53*sin(j*3.6)])
   }
   if(u>.61)fx.sparks(x+.67*d,.126,z,mint,range(u,.604,.961),72,1.39)
   break
  }
 }
}
