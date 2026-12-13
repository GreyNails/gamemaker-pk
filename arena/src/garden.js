import {pi,tau,sin,cos} from './art.js'
import {ramp,unit} from './duel.js'
import {mix,rnd,burst,life,frac} from './feature.js'
const rose=0xff557f,pink=0xffb2ca,cream=0xffecb1,mint=0x63ffcf,ink=0x130c28
const {max,min,abs}=Math
function blossom(v,x,y,z,r,alpha,angle=0,tilt=0){
 v.dot('lotus',x,y,z,r,r,r,0xffeacf,alpha,angle,.23*sin(angle),tilt)
}
export function garden(v,s,p,q,h,g){
 const {d,u,t,a}=s,l=h.left,r=h.right
 const fade=life(u,0,.063,.826,.989)
 const grow=(a,b)=>ramp(u,a,b),wave=(a,b)=>burst(u,a,b)
 const arc=(a,b,c,e,f)=>v.line(48,a,b,c,e,f)
 const x=p.x,y=p.y,z=p.cue.z,X=q.x,Y=q.y,Z=q.cue.z
 if(a.id==='pot'){
  const bud=grow(.03,.263),open=grow(.401,.606),breakup=grow(.655,.807),base=X-.714*d*(1-(1-unit((u-.65)/.33))**3)
  const sway=.047*sin(34*t)*wave(.24,.43)
  const scale=1-breakup
  v.prop('pot',base,-.42*(1-bud)-.878*breakup,0,scale,sway,t*.83).scale.y*=1+.142*wave(.184,.338)-.21*wave(.419,.635)
  v.petals(base,0,0,1.42,2.66,t,75,fade)
  v.ring(base,.047,.02,.816+.52*open,rose,fade,.052,.038,t*3,5.6)
  v.glow(base,.69,-.64,1.37,pink,fade*.82)
  for(let i=0;i<14;i++){
   const a=i*tau/14+sin(t+i)*.069
   const rad=(.412+.18*open)*scale
   const k=wave(.116+i*.008,.94)*(.69+.4*rnd(i))*(1-.35*open)
   v.dot('leaf',base+rad*sin(a),.82,.506*cos(a),k*.717,k*.92,k,i%2?rose:0xffceb6,scale,.73*sin(a)*open,a,.52*open)
  }
  for(let j=0;j<10;j++){
   const a=j*2.46,mag=.918+.42*rnd(j),len=.196+1.09*rnd(j+3)
   const k=life(u,.161+j*.018,.461+j*.012,.679,.922)
   const px=base+cos(a)*mag,lz=sin(a)*.59
   v.line(23,mint,.027,k,i=>[base+cos(a)*mag*(1-(1-i)**2),.68+len*i,lz*i])
   blossom(v,px,.68+len,lz,(.194+.21*rnd(j+6))*k,k,t*.48+j)
  }
  const cap=life(u,.286,.545,.639,.833)
  blossom(v,base,2.05+.143*sin(t*5)+.38*breakup,-.3,.687*cap,cap,.67*t,.12)
  if(u>.651){
   v.sparks(base,.81,0,rose,(u-.65)*3.31,106,1.66,'leaf')
   for(let i=0;i<22;i++){
    const w=unit((u-.653)*3.38),a=i*2.4,r=(1.15+1.8*rnd(i))*w
    v.dot('basalt',base+cos(a)*r,.548*(1-w)+wave(.657,.911)*rnd(i+12)*1.21,sin(a)*r*.45,.086,.143,.043,i%3?0xf5fff9:0x2c67c8,1-w,t*4,a,t*6)
   }
  }
 }else if(a.id==='wind'){
  const fan=life(u,0,.143,.547,.747),spin=life(u,.162,.35,.67,.903)
  const angle=d*(.82-1.31*grow(.117,.297)+1.27*grow(.314,.553)-1.49*grow(.541,.71))
  for(let i=-6;i<=6;i++){
   const th=i*.183*fan+angle
   const size=1.397*fan*(1.09-.009*i*i)
   v.prop('leafFan',x-.088*d,y+.794,-.49,size,th)
  }
  v.petals(X,0,0,1.39,3.173,t*1.8,163,fade,d)
  v.petals(x,.13,z,1.019,1.96,t,51,fan)
  for(let j=0;j<14;j++){
   const q=frac(t*.86+j/14),radius=.46+.77*q+.157*cos(t*4+j)
   const a=t*12+j*.92
   const c=j%3?mint:pink
   v.ring(X,.17+3.16*q,0,radius,c,spin*sin(pi*q),.031+.041*q,.236,a,4.32)
  }
  for(let j=0;j<8;j++){
   const a=j*.821+t*6
   v.line(41,j%2?pink:cream,.036,fade*.87*grow(.113,.244),k=>[
    mix(r.x,X,k)+k*.65*cos(a+k*4),max(.063,mix(r.y,Y+.926,k)+.83*sin(a+k*3)),mix(r.z-.19,.529*cos(a+k*3)-.237,k)])
  }
  v.light(X-.28*d,1.55,.452,mint,1.98*spin)
  v.sparks(X,Y+.779,Z,pink,(u-.687)*3.42,85,1.6,'leaf')
 }else if(a.id==='screen'){
  const open=life(u,.086,.203,.416,.627)
  const mid=(x+X)*.5,vanish=grow(.326,.556)
  for(let i=-2;i<=2;i++){
   const f=1-grow(.381+.021*d*i,.643+.021*d*i),size=.96*f
   const angle=(i%2?-.43:.43)*(1+1.58*vanish)
   v.prop('screenLeaf',mid+(.675+.54*vanish)*i,.03-.26*vanish,-.778-.38*grow(.084,.288)-.039*abs(i),size,.09*i*vanish,angle)
  }
  v.petals(mid,.039,-.097,1.98,2.46,t*1.37,158,fade,d)
  for(let i=0;i<7;i++){
   v.line(65,i%2?cream:rose,.037,open,k=>[x-2.11*d+4.22*d*k,.812+.213*i+.18*sin(t*5+k*6+i),.32*sin(k*6+i)])
  }
  v.dot('silk',x,1.374,z-.12,.993,.931,.8,rose,wave(.529,.772),-d*(u-.513)*14)
  v.sparks(X,Y+.937,.01,cream,(u-.706)*3.5,55,1.13)
  for(let i=0;i<8;i++){
   const a=i*.784+t*.93,k=life(u,.58,.698,.811,.942)
   blossom(v,X+.839*cos(a),1.087+.792*sin(a),-.224,.204*k,k,i)
  }
 }else if(a.id==='flood'){
  const drift=grow(.093,.347),fill=life(u,.024,.363,.553,.68),pull=grow(.489,.686)
  const xx=mix(h.head.x+.067*d,X,drift),yy=mix(h.head.y-.021,Y+.857,drift)+.364*wave(.096,.397)
  const rad=.061*growsafe(u)+1.243*fill*grow(.086,.253)
  const drop=v.prop('tear',xx,yy,mix(h.head.z+.133,Z,drift),rad)
  drop.water.material.uniforms.u.value=t;drop.scale.y*=.91+.136*sin(8*t)-.34*pull
  v.glow(xx,yy,-.328,rad*1.59,0x45faff,fade*.76)
  v.orbs(xx-.2,.126,-.136,2.73,2.83,t,55,fade*grow(.104,.223))
  v.light(xx,yy,.549,0x4edfff,1.9*fill)
  for(let i=0;i<5;i++){
   const a=frac(.72*t+i*.2)
   v.ring(xx,yy-1.18+2.39*a,0,rad*(.713+.233*sin(pi*a)),i%2?0xccffff:0x58cfff,.81*fill*sin(pi*a),.03,.183,t*8+i,5.2)
  }
  const swell=life(u,.548,.692,.805,.994)
  const center=X-d*.47
  v.dot('tide',center,.01,-.13,1.09+1.55*pull,1.419*swell,1.47,0x55d4fd,swell*.72)
  for(let i=0;i<8;i++){
   const a=i*.64,w=1.7+.25*i
   arc(i%2?0x5bcdf6:0xeaffff,.074,swell*.87,k=>[center-d*(2.487-k*w),
    .173+.087*i+.33*k*sin(k*pi*2+t*9+a)+k**3*.87,.139*sin(k*4+t+a)+.118*i-.119])
  }
  for(let i=0;i<113;i++){
   const k=frac(t*1.98+i*.163),r=rnd(i+10)
   const h=.021+r*.068
   v.dot('foam',center+d*(2.75*k-1.71),.061+(1.03+r*.94)*sin(k*pi)*swell,(rnd(i+9)-.5)*2.7,h,.125*r+.023,h,0xe7ffff,swell*sin(k*pi))
  }
  v.sparks(center,.25,0,0x8ffaff,(u-.669)*3.18,100,1.73)
 }else{
  const write=life(u,0,.08,.432,.558)
  v.prop('brush',r.x+.032*d,r.y,r.z+.029,.861*write,d*(.372+.629*sin(u*16)),.216)
  const stroke=(u0,u1,n)=>{
   const p=grow(u0,u1),fade=life(u,u0,u1,.664,.847)
   for(let i=0;i<9;i++){
    const offset=(i-4)*.036
    const color=i===0||i===8?cream:i===5?0xaa2344:ink
    v.line(29,color,i===0||i===8?.021:.069,fade,k=>{
     const b=k*p,h=offset+.016*sin(b*14+i)
     return [s.x1+(n?h-.06+.213*sin(3.09*b):d*(b-.51)*2.76),n?2.414-2.26*b:1.269+h+.1*sin(3.7*b),.42+i*.017]
    })
   }
   v.sparks(s.x1+(n?.02:d*1.13),n?.153:1.25,.51,ink,(u-u1)*5.1,39,.972,'basalt')
  }
  stroke(.113,.235,0);stroke(.322,.45,1)
  const size=life(u,.457,.584,.769,.931),land=grow(.597,.684)
  const y=max(g.head.y+.157,mix(2.277,g.head.y+.157,land))+.154*wave(.684,.755)
  const stamp=v.prop('seal',g.head.x,y,g.head.z,.946*size,.153*d*(1-land),d*(1-land)*2.803)
  stamp.scale.y*=1-.217*wave(.67,.724)
  for(let j=0;j<3;j++)v.ring(s.x1,.043+.014*j,0,(.4+1.21*land+.094*j)*size,0xff4233,size,.049,.014,t*4+j,5.97,1)
  for(let j=0;j<20;j++){
   const a=t*.73+j*2.4,r=1.77+.13*sin(a)
   v.dot('letter',s.x1+r*cos(a),.29+frac(t*.67+j*.241)*2.68,r*.558*sin(a)-.262,.211,.172,.201,j%3?0xffd495:0xff4f44,fade*.92*grow(.105,.228),t*1.76+j,a,t*3)
  }
  v.light(s.x1,.426,.427,0xff280b,1.74*size)
 }
}
function growsafe(u){return 1-ramp(u,.568,.669)}
