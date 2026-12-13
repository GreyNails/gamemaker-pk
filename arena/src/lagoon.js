import {T,pi,tau,sin,cos} from './art.js'
import {mix,rnd,life,frac,burst} from './feature.js'
import {unit,ramp} from './duel.js'
const cyan=0x5effff,gold=0xffae29,cream=0xfff4a0,red=0xff3d4e,pink=0xff86c5
const {abs,max,min}=Math
const R=new T.Vector3(),L=new T.Vector3(),Xaxis=new T.Vector3(1,0,0)
function coil(v,ax,ay,az,bx,by,bz,width,count,slack,col,size){
 v.cord((k,o)=>{
  const a=k*count*tau,r=width*min(1,9*sin(pi*k))
  o.set(mix(ax,bx,k),mix(ay,by,k)+r*cos(a)-slack*sin(pi*k),mix(az,bz,k)+r*sin(a))
 },size,col)
}
export function lagoon(v,s,p,q,h,g){
 const {a,u,t,d,powered}=s
 const r=h.right,l=h.left,x=p.x,y=p.y,z=p.cue.z,X=q.x,Y=q.y,Z=q.cue.z
 const fade=life(u,0,.084,.83,.983)
 const grow=(a,b)=>ramp(u,a,b),wave=(a,b)=>burst(u,a,b)
 const heft=powered?1.24:1,c=powered?gold:cyan
 if(powered){
  // The extra muscle phase changes the props as well as their weight.
  for(let j=0;j<19;j++){
   const angle=j*2.4+.91*t,r=.659+1.11*rnd(j+47),k=frac(t*1.1+.721*j)
   v.dot('star',x+r*cos(angle),.125+1.814*k,-.44+.61*sin(angle),.07,.069,.069,gold,fade*sin(k*pi),j+5*t,.17)
  }
  v.ring(x,.056,0,.87,gold,fade,.048,.077,t*5,5.42)
 }
 if(a.id==='mayo'){
  const squeeze=wave(.179,.311)+wave(.396,.54)+wave(.605,.763)
  const bottle=life(u,0,.066,.727,.912)
  const scale=bottle*heft*.798
  const base=v.prop('sauce',mix(r.x,l.x,.486)+d*.094,mix(r.y,l.y,.47)-.055,mix(r.z,l.z,.56)+.063,scale,-d*(1.129+1.384*squeeze),.126*sin(3*t))
  base.scale.x*=1-.238*squeeze;base.scale.y*=1+.092*squeeze;base.updateMatrix()
  R.set(0,.821,0).applyMatrix4(base.matrix)
  for(let j=0;j<4;j++){
   const pour=life(u,.097,.215,.695,.82)
   v.line(42,j===2?0xff8b30:cream,.084+.077*squeeze,pour,k=>[
    mix(R.x,X+.286*d,k),mix(R.y,Y+.76,k)+4*k*(1-k)*(.41+.16*cos(j*.431+11*t)),
    mix(R.z,.48,k)+.093*sin(t*7+j+k*12)])
  }
  for(let i=0;i<11;i++){
   const q=i*2.39,r=.753*rnd(i+48)
   const k=heft*fade*(.68+.32*sin(t*3+i))
   v.dot('ball',X+cos(q)*r,.057,r*.84*sin(q),.75*k,.069*k,.54*k,i%3?cream:0xffcf38,.91*fade)
  }
  for(let i=0;i<63;i++){
   const k=frac(t*(1.16+.31*rnd(i+2))+rnd(i)),radius=.236+k*(.659+rnd(i+87)),a=i*2.39
   const size=.031+.064*rnd(i+33)
   v.dot('foam',X+radius*sin(a),.082+(1.26*rnd(i)+.55)*sin(k*pi),radius*cos(a),size,size*1.31,size,cream,fade*sin(k*pi))
  }
  for(let i=0;i<9;i++){
   const k=frac(t*.587+i*.631),a=i*2.41+t
   const tx=X+cos(a)*(.76+k*.571),ty=.067+k*2.42,tz=.68*sin(a)
   v.dot('ball',tx,ty,tz,.093,.053,.018,cream,fade*sin(k*pi),.316)
   v.line(6,gold,.036,fade*sin(k*pi),m=>[tx+.08+.042*m,ty+.257*m,tz],false)
  }
  if(powered)for(const side of [-1,1])v.prop('sauce',x+side*.933,.39,-.71,.807*fade,.31*side)
  v.light(X,.44,.631,cream,1.08*squeeze)
  v.sparks(X,.367,.08,cream,(u-.673)*3.4,69,1.359,'basalt')
 }else if(a.id==='wallet'){
  const clip=wave(.214,.382)+wave(.395,.545)+wave(.59,.76),size=life(u,0,.147,.673,.826)
  for(const side of [-1,1]){
   const a=.867*clip+grow(.08,.245)*.361
   const k=side*(.99-.387*clip)
   v.prop('wallet',X+k*heft,.871+.107*clip,-.243+.316*clip,size*heft*.979,.161*side*(1-clip),-a*side)
  }
  for(let i=0;i<15;i++){
   const k=unit((u-.214-rnd(i)*.183)*2.039),a=i*2.5
   if(k===0||k===1)continue
   const y=1.12+sin(pi*k)*(.66+.46*sin(a))
   v.prop('note',mix(X,x,k)+.236*cos(13*t+i),y,.31+.35*sin(i+9*k),sin(pi*k)*1.083,t*3+i,k*6,i*.13)
  }
  for(let j=0;j<8;j++){
   const a=j*tau/8+t*2.64,k=life(u,.219,.345,.663,.882)
   const px=x+1.133*cos(a)
   if(powered)v.prop('note',px,1.095+.933*sin(a),-.39,.786*k,.431*cos(a),.343)
   else v.prop('credit',px,1.095+.933*sin(a),-.39,.274*k,.431*cos(a),a)
  }
  v.glow(x,1.04,-.538,1.68,0x34eb85,fade*.633)
  v.light(X,.963,.443,gold,1.17*clip)
 }else if(a.id==='brain'){
  const k=life(u,.013,.147,.751,.919),fly=grow(.361,.683)
  const rx=mix(g.head.x,h.head.x,fly)+.124*sin(t*13),ry=mix(g.head.y+.459,h.head.y+.595,fly)+.41*wave(.381,.665)
  v.prop('brain',rx,ry,.118,1.117*k,.19*sin(t*9),t*4)
  for(let j=0;j<2;j++){
   const d=j*2-1
   if(powered)v.prop('bicep',rx+.242*d,ry-.146,.143,k*.796,.28*cos(t*7),j?0:pi)
   v.ring(rx,ry-.217+j*.432,.11,.62,powered?gold:pink,k,.027,.194,t*7+d,5.47)
  }
  for(let j=0;j<12;j++){
   const a=j*2.401+t*2,r=.728+.569*rnd(j+8)
   const tx=X+r*cos(a),ty=1.497+.65*sin(a),tz=r*.59*sin(a+.435)
   const col=j%2?pink:cream
   v.line(21,col,.034,k,m=>{
    const a=-.44+4.683*min(1,1.45*m)
    return [tx+.098*cos(a),ty+.102*sin(a)-max(0,m-.68)*.327,tz]
   })
   v.dot('ball',tx-.018,ty-.281,tz,.026,.034,.028,col,k)
  }
  for(let j=0;j<3;j++){
   const a=j*2.095+t*5
   v.dot('star',g.head.x+.483*cos(a),g.head.y+.19+.173*sin(a),g.head.z+.412*sin(a),.112,.111,.122,gold,fade,a)
  }
  for(let i=0;i<4;i++)v.line(30,i%2?cyan:pink,.028,k,f=>[
   mix(rx,g.head.x,f)+.231*cos(t*7+tau*f+i),mix(ry,g.head.y+.237,f)+.129*sin(t*12+f*27+i),.214+.142*sin(t*5+i*2)])
  v.light(rx,ry,.426,pink,1.523*fade)
 }else if(a.id==='jelly'){
  const net=life(u,0,.103,.537,.722),scoop=grow(.038,.311)
  const xx=mix(X+.241*d,X,scoop),yy=Y+1.161+.163*scoop
  const mesh=v.prop('network',xx,yy,0,net*1.051,.312*d*(1-scoop),0,-.192)
  const hand=R.copy(r)
  L.set(-.687*d,0,.16).applyQuaternion(mesh.quaternion).multiplyScalar(net).add(mesh.position)
  v.cord((k,o)=>o.lerpVectors(hand,L,k),.037*net,'#995336')
  v.cord((k,o)=>o.lerpVectors(hand,L,k).addScalar(.012),.014*net,'#e2a130')
  for(let j=0;j<(powered?5:3);j++){
   const a=j*2.18+t*.86,k=life(u,0,.168,.734,.951)
   const cx=X+cos(a)*1.068,cy=Y+1.229+sin(a)*.776
   v.prop('jelly',cx,cy,-.32+.33*cos(a),k*(.71+.29*j%1),-.236*cos(a),t*1.34)
   for(let i=0;i<2;i++){
    const c=i?0xebfcff:0x46cfff
    v.line(23,c,i?.015:.073,k*(.76+.24*sin(s.n*2)),f=>{
     const jolt=.089*(rnd(Math.floor(f*25)+Math.floor(t*30))-0.5)
     return [mix(cx,X,f)+jolt,mix(cy-.198,Y+1,f)+jolt*2,.291+sin(a)*.066]
    })
   }
  }
  v.orbs(X,0,-.022,2.34,3.23,t,47,fade,c)
  v.light(X,Y+.812,.537,cyan,fade*(1.76+.49*sin(46*t)))
  for(const impact of powered?[.692,.84]:[.692])v.sparks(X,.097,0,c,(u-impact)*5.6,53,1.288)
 }else{
  const root=x-d*.68
  const phone=v.prop('telephone',root,.01,-.377,fade)
  const hold=life(u,0,.081,.774,.955)
  const spool=grow(.176,.383),lift=grow(.528,.662),slam=grow(.632,.717)
  const rx=mix(r.x,g.head.x,lift),ry=mix(r.y+.015,g.head.y+.557,lift)-.226*slam
  const rz=mix(r.z+.057,.392,lift)
  v.prop('receiver',rx,ry,rz,hold*.846,-d*1.21*(1-lift)+.238*d*sin(t*9))
  coil(v,root+d*.59,.223,-.271,rx,ry,rz,.048,17,.286,'#f21b39',.017*hold)
  const snap=life(u,.136,.221,.62,.729)
  coil(v,l.x,l.y,l.z,X,Y+.847,.422,.054+.049*wave(.207,.576),16,.17*(1-spool),'#aa1f28',.019*snap)
  for(let j=0;j<4;j++)v.ring(X,Y+.616+j*.123,.023,.464+.069*cos(t*9+j),j%2?red:cream,snap,.034,.057,t*6+j,6.16)
  for(let i=0;i<7;i++){
   const a=i*.591
   v.line(14,i%2?cream:red,.039,fade,k=>[rx+d*(.41+.49*k)*cos(a),ry+(.43+.36*k)*sin(a),.472])
  }
  if(powered)for(let i=0;i<2;i++){
   const k=i?-.38:.38
   v.prop('receiver',rx+k*d,ry+.223,.127,.773*slam*hold,k,0)
  }
  v.light(rx,ry,.594,red,fade*1.3)
  v.sparks(g.head.x,g.head.y,.186,cyan,(u-.705)*3.71,47,1.07,'star')
 }
}
