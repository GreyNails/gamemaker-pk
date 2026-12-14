import {echoRig} from './actors.js'
import {ramp} from './duel.js'
import {contactFrames} from './blocking.js'
import {life,burst,mix,frac,rnd} from './feature.js'
const {sin,cos,PI,min,max}=Math

function maiden(v,s,p,q,h){
 const {d,t,u}=s,x=p.x,y=p.y
 const alive=life(u,0,.087,.759,.956)
 const flight=1-ramp(u,.465,.633)
 const gold=0xffdeb7,pink=0xff6f94
 v.prop('cloud',x,y-.143,-.074,.94*flight,.039*d*cos(10*t),.117*sin(t*3))
 v.petals(x,y-.11,-.06,1.16,2.38,t*1.47,99,alive,-d)
 v.light(x,y+.14,-.63,0xffa768,alive*2.14)
 for(let j=0;j<5;j++){
  const side=j%2?-1:1,r=1.64+j*.67
  const a=(2.15+j*.122)*t+j
  const k=life(u,j*.022,.21,.517,.739)
  v.prop('cloud',x+r*d*side+.54*sin(a),1.49+.59*j+.156*cos(a),-1.73-.46*j,(.53+j*.087)*k,.136*side)
 }
 for(const side of [1,-1]){
  const grip=side===1?h.left:h.right
  // A silk streamer peels away from each wrist, ripples, then touches down.
  const drape=life(u,.066,.176,.58,.739)
  if(drape>0)v.prop('silk').flow((k,o)=>{
   const a=k*6.98+t*4.8,r=.31+1.24*k
   o.set(grip.x+side*k*(1.33+r*.461*cos(a)),max(.06,grip.y-k*(.31+y*.83)+.53*k*sin(a)),grip.z+k*(.61*cos(a)-.56))
  },side===1,drape,t)
 }
 for(let i=0;i<3;i++){
  const g=ramp(u,.552,.86)
  v.ring(q.x,.04+.043*i,0,.66+.17*i+1.89*g,i%2?gold:pink,alive,.019+.018*sin(PI*u),.05,d*t*3+i*2,4.83)
 }
 const age=(u-.646)/.323
 if(age>0&&age<1){
  for(let j=0;j<156;j++){
   const theta=j*2.39996,rad=age*(1.89+rnd(j+5)*2.71)
   const y=(.35+rnd(j+31)*1.71)*4*age*(1-age)
   v.dot('leaf',x+d*.53+rad*cos(theta),y,.55*rad*sin(theta),.093,.116,.08,j%3?pink:gold,1-age*age,theta+t*6,j*.82+t*7,t*11)
  }
 }
}

function assembly(v,s,p,q,h,source){
 const {d,t,u}=s
 const hits=contactFrames(s)
 v.echoRoot.visible=true
 // They stand in an arc behind the target. Every vote is followed by a
 // different forward step and a short burst aimed at the same contact.
 for(let j=0;j<7;j++){
  const e=v.echoes[j]??=echoRig(v.echoRoot,source.template,j)
  const dt=s.n-hits[j],late=(j+2)%7
  const clock=(j%2?-1:1)*(3-Math.floor(j/2)),offset=j===6?0:clock
  const direction=offset>0?-d:d
  const alive=life(u,.014+.013*late,.121+.01*late,.61+j*.012,.71+j*.01)
  e.root.visible=alive>.003
  if(!e.root.visible)continue
  const swing=burst(dt,-11,11)
  const approach=offset===0?.5:1
  const x=q.x+d*offset*1.073+direction*(swing*.361*approach+.019*sin(j*.44+t*8))
  const y=(1-alive)*.862+.143*swing+(.33-.02*offset*offset)*min(1,alive*2)
  const z=-2.182+offset*offset*.147+.48*swing
  const at=.163+.32*ramp(dt,-18,6)+.046*sin(j*2.45+t*6)
  const pose={...p,x,y,dir:direction,ground:-1,cue:{owner:true,cut:{...s,u:at},z,roll:-direction*.17*swing,spin:0}}
  if(e.track!==s||s.n-e.last>7){e.rig.reset();e.track=s}
  e.rig.update(pose,t+j*.076,1/60)
  e.last=s.n
  for(const m of e.mats){
   m.opacity=alive*(.73+.244*swing)
   m.emissiveIntensity=.52+1.05*swing
  }
  v.glow(x,y+1.112,z-.39,1.76,j%2?0xff326f:0xa163ff,alive*(.36+.33*swing))
  v.ring(x,y+.062,z,.61,0xc346fc,.62*alive,.02,.014,2*t+j,4.14)
  const scale=alive*(.76+.47*burst(dt,-7,15))
  v.prop('ballot',x,y+2.14+.17*swing,z+.06,scale,.143*sin(j+t*9))
  if(swing>0){
   const r=e.rig.anchors.right
   const end=ramp(dt,-9,0)
   v.line(22,j%2?0xff264b:0xd2a2ff,.032,swing,k=>{
    const phase=end*k
    return [mix(r.x,q.x,phase),mix(r.y,q.y+.94,phase)+.61*sin(phase*PI),mix(r.z,.331,phase)]
   })
  }
 }
 const r=h.right
 const final=burst(u,.579,.85)
 if(final>0)v.slash(r.x,r.y,r.z+.11,.26+.59*final,0xe6345c,final,.045,-t*12)
}

function homework(v,s,p,q,h,g){
 const {u,t,powered}=s,k=powered?1.13:1
 const rise=ramp(u,.103,.35),slam=ramp(u,.655,.769),bounce=burst(u,.769,.978)
 const alpha=life(u,.002,.085,.823,.946)
 // Turn the cover flat before it reaches the head. Leave clearance for
 // the binding and the taller hair/cap on each rig, then bounce outwards.
 const safe=s.quiz.pick===s.quiz.key
 const open=ramp(u,.564,.732)
 const leave=ramp(u,.769,.952)
 const x=mix(p.x+s.d*.68,g.head.x,ramp(u,.132,.424))+s.d*(safe?-1:1)*leave*1.46
 const top=Math.max(q.y+q.def.h-.14,g.head.y+[.178,.236,.239,.315,.226,.207][q.c])
 const y=mix(mix(p.y+.632,Math.max(2.598,top+.79),rise),top+.156*k,slam)+bounce*(safe?.91:.674)
 const z=mix(.51,g.head.z,open)+.41*leave
 const roll=(.21*s.d*sin(t*6))*(1-open)+s.d*.96*leave
 const book=v.prop('exam',x,y,z,k*alpha*(.48+.54*rise),roll,.37*s.d*sin(t*3)*(1-open),-1.53*open+leave*2.64)
 book.scale.y*=1-.08*burst(u,.74,.829)
 v.glow(x,y,-.14,1.92,powered?0xffbb51:0x23facd,.33*alpha)
 const flutter=life(u,.104,.348,.74,.95)
 for(let j=0;j<16;j++){
  const a=t*1.89+2.396*j,phase=frac(j*.174+t*.318)
  const r=1.23+rnd(j)*1.57
  v.prop('paper',q.x+r*cos(a),.12+3.04*phase,-.5+.63*sin(a),sin(PI*phase)*flutter*.86,a,t*4+j,t*2.17+j)
 }
 for(let j=0;j<3;j++){
  const r=burst(u,.117+j*.042,.424+j*.052)
  v.ring(q.x,.049+j*.039,0,.43+j*.35+r*.73,0x2fedbd,r,.036,.08,t*8+j,4.51)
 }
 if(s.quiz.pick){
  const right=s.quiz.pick===s.quiz.key
  if(right){
   v.orbs(q.x,q.y,.39,1.62,2.76,t,36,alpha,0x52ff95)
   v.ring(q.x,.081,0,.84+.036*sin(PI*t*3),0x34f98a,alpha,.05)
  }else v.sparks(q.x,q.y+1.62,.36,0xff6854,(u-.548)/.227,19,.62)
 }
 if(powered){
  const weight=life(u,.21,.42,.76,.904)
  for(const r of [h.left,h.right])v.glow(r.x,r.y,r.z,.49,0xffbe32,weight*.68)
 }
}
export function airborne(v,s,p,q,h,g,source){
 switch(s.a.id){
  case 'sister':return maiden(v,s,p,q,h)
  case 'council':return assembly(v,s,p,q,h,source)
  case 'quiz':return homework(v,s,p,q,h,g)
 }
}
