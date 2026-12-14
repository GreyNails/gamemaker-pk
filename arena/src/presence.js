import {keys,ramp,unit} from './duel.js'
import {fallPose} from './reactions.js'
const {sin,cos,PI,abs,max,min}=Math
const mix=(a,b,w)=>a+(b-a)*w
function blend(out,pose,weight){
 for(let i=0;i<12;i++)out[i]+=weight*(pose[i]-out[i])
}
import {rests,onStage} from './recruit-motion.js'
const atEase=[
 [9,-16,-4,.29,.14, .27,-.64,.21, -.21,-.11,.63,21],
 [4,-6,-2,.09,.1, .41,-.49,.62, .35,-.36,.58,8],
 [3,-7,2,.11,.06, .16,-.59,.65, .28,-.48,.24,-5]
]
const choose=[
 [[0,14,-12,1,.45,.13,.26,-.52,.22,-.11,-.23,.59,13],
 [.18,22,-31,-8,.69,-.24,.41,-.42,-.07,-.23,.08,.65,7],
 [.41,10,16,3,.36,.43,-.1,.12,.88,.38,-.47,.28,34],
 [.76,4,12,4,.17,.18,-.04,.07,.64,.21,-.56,.23,41],
 [1.43,8,4,-4,.27,.13,-.26,-.07,.62,.13,-.63,.19,35]],
 [[0,6,-9,-1,.26,0,.57,-.49,.41,.41,-.43,.64,7],
 [.21,18,-1,9,.92,0,.66,-.65,.26,.83,-.44,.24,16],
 [.45,-13,11,-9,.08,.36,.59,.74,.31,.51,.43,.47,34],
 [.68,7,-2,3,.37,.1,.28,-.18,.85,.24,-.16,.86,25],
 [1.1,1,-10,1,.13,.08,.17,.21,.78,.21,.17,.75,28],
 [1.51,4,-6,1,.12,.03,.16,.12,.78,.17,.06,.71,24]],
 [[0,3,-8,3,.13,.07,.07,-.45,.59,.23,-.45,.3,3],
 [.24,9,-22,5,.39,-.15,.22,-.49,.51,.14,-.28,.54,19],
 [.52,3,9,5,.11,.08,.24,-.28,.59,.33,-.46,.29,43],
 [.87,-2,14,-4,.05,.02,.43,-.56,.56,.37,-.56,.19,36],
 [1.46,2,10,-3,.13,.04,.36,-.65,.54,.21,-.6,.19,21]]
]
atEase.push(...rests)
choose.push(...onStage)
export function selection(body,p){
 const a=p.presentation,c=p.c,d=p.dir,star=c===1
 const t=a.still?.35:a.time,enter=a.still?0:1-ramp(a.entry,0,.49),locked=a.hold?(a.still?1:ramp(a.mark,.01,.24)):0
 const beat=a.still?1.46:a.mark
 body.set(atEase[c])
 if(a.hold)blend(body,keys(beat,choose[c]),locked)
 const breath=sin(2.84*t+2.6*p.i),tilt=sin(1.75*t+p.i*1.51)
 body[0]+=enter*7+breath*1.42+(star?2*tilt:0)
 body[1]=body[1]*d+tilt*4+enter*d*14
 body[2]+=sin(1.64*t)*1.77
 body[3]+=.04*breath+.26*enter
 body[4]-=enter*.15
 body[6]+=.058*sin(t*2.84+p.i+.63);body[7]+=.041*tilt
 body[9]+=.056*sin(t*2.84+p.i+2.06);body[10]+=.053*breath
 body[11]+=(c===2?10:4)*sin(t*1.64+.6)
 return {face:d*([.51,.36,.41,.39,.44,.33][c]+.067*tilt+enter*.29-locked*.07),
  chin:enter*14+breath*1.43+(star?-2:c===2?4:8)+(a.hold?7*sin(beat*7)*Math.exp(-beat*1.9):0),
  gaze:d*(star?9:15)+2*sin(t*1.76),lift:star?(a.hold&&!a.still?.083*max(0,sin((a.mark-.25)*8))*ramp(.73-a.mark,0,.09):.012+.014*breath):0}
}
export function breathe(body,p,t,run){
 const d=p.dir,c=p.c
 const pulse=sin(t*(c===1?2.25:3.2)+p.i*3.7),other=sin(t*1.61+p.i*2.68)
 // The breath travels from diaphragm to collar, then to each hand. A long
 // guard still has a living target on the opposite side of the forearm.
 const rush=p.guard?.56:p.state==='duck'?.66:1
 const lead=1-run
 body[0]+=lead*rush*(1.2*other+1.41*pulse)
 body[1]+=lead*rush*d*(other*4.3+sin(t*2.11)*1.64)
 body[2]+=lead*1.63*sin(t*1.44+.37*p.i)
 body[3]+=lead*(other*.044+pulse*.047)
 body[4]+=lead*.12*other
 body[5]+=rush*.039*sin(t*1.736+.7);body[6]+=rush*.055*sin(t*2.91+p.i+2.43)
 body[7]+=rush*.052*cos(t*1.96+.2);body[8]-=rush*.04*pulse
 body[9]+=rush*.046*sin(t*2.49+p.i+1.51);body[10]-=.03*rush*other
 body[11]+=rush*(c===2?9:6)*sin(t*1.64)
 if(p.guard&&p.low){
  body[0]+=15;body[3]+=.56;body[4]-=.13
  body[6]-=.48;body[9]-=.43;body[7]+=.09
 }
 if(p.blockPush>0){
  const shock=sin(PI*(p.blockPush/.18))
  body[0]-=9*shock;body[3]+=.19*shock;body[4]-=.3*shock
  body[6]+=.13*shock;body[9]+=.11*shock
 }
 if(p.back&&p.state==='run'){
  body[0]-=run*5;body[4]-=run*.66;body[3]+=run*.21
  body[7]+=.21*run;body[10]+=.34*run
  body[6]+=.19*run;body[9]+=.32*run
 }
 if(p.celebrate>0){
  const t=p.celebrate,z=ramp(t,0,.39)
  blend(body,keys(min(t,1.44),choose[c]),z*.91)
  body[1]+=other*4;body[6]+=.065*pulse;body[9]-=.046*pulse
 }
}
const sweep=[
 [0,25,-19,4,1.11,.13,.17,-.39,.42,.22,-.3,.56,25],
 [.23,32,-44,-14,1.25,-.33,.24,-.64,-.12,.11,-.12,.44,38],
 [.44,51,13,13,1.41,.83,.18,-.76,.59,.15,-.32,.42,76],
 [.63,42,36,21,1.27,.71,-.24,-.72,.55,.34,-.46,-.26,64],
 [.84,24,9,6,1.08,.23,-.12,-.39,.55,.23,-.26,.34,22],
 [1,13,-15,2,.5,.26,.17,-.32,.48,.17,-.27,.56,16]]
const grab=[
 [0,11,-19,-4,.4,.06,.12,-.38,.41,-.03,-.15,.67,21],
 [.15,18,-12,5,.57,.72,.09,-.06,.89,.03,.11,.86,26],
 [.31,29,-25,-7,.89,.31,-.18,-.37,.7,-.09,.04,.64,32],
 [.52,36,-38,-14,1.16,-.21,.18,-.32,.43,-.12,-.21,.54,43],
 [.69,-9,8,11,.15,.17,.13,.39,.69,.18,.26,.7,13],
 [.84,24,31,13,.51,.71,.11,.15,.91,.23,-.31,.64,56],
 [1,43,22,19,1.03,.79,-.17,-.69,.61,.48,-.54,.28,37]]
export function specifics(out,p,time){
 const m=p.move,d=p.dir,c=p.c
 const u=m?unit(p.t/m.duration):0
 if(p.state==='takeoff'){
  const compress=.44+.56*sin(PI*unit((p.t+.008)/.056))
  out[0]+=compress*15;out[3]+=(c===2?.61:.46)*compress;out[4]-=.22*compress
  out[6]-=.11*compress;out[7]-=.61*compress;out[10]-=.38*compress
 }
 if(p.state==='dodge'&&p.dash&&!p.backstep){
  const n=unit(p.t*60/13),bend=sin(PI*unit((n+.13)/.9)),brake=ramp(n,.53,.95)
  out.set([15+23*bend-9*brake,d*(-28+53*brake),-7*d*bend,.65+.4*bend+.22*brake,.66*bend,
   .27,-.32+.41*brake,-.54+.87*brake,.27,-.12-.13*brake,.51-.89*bend+.16*brake,26])
 }
 if(p.state==='dodge'&&p.backstep){
  const n=sin(PI*unit(p.t/.245))
  out.set([9-14*n,-17-11*n,-8*n,.39+.34*n,-n*.44,.17,-.46+.69*n,.47,.13,-.16+.21*n,.73,28])
 }
 if(m?.tier==='low'&&!m.air){
  if(m.sweep){
   const amount=ramp(u,0,.12)*(1-ramp(u,.8,1))
   blend(out,keys(u,sweep),amount)
   out[1]*=d;out[2]*=d
  }else if(m.k===0){
   const thrust=sin(PI*unit(p.t/(m.wind*2)))
   out[0]=26+21*thrust;out[3]=1.17+.17*thrust;out[4]=.21+.41*thrust
   out[6]=-.54-thrust*.12;out[7]=.41+.35*thrust;out[10]=.56-.34*thrust
   out[9]=-.22;out[1]+=d*thrust*14
  }
 }
 if(m?.tier==='over'&&m.k===1){
  const wind=ramp(p.t,.02,m.wind*.75)*(1-ramp(p.t,m.wind*.75,m.wind*1.07))
  out[6]+=.86*wind;out[9]+=.51*wind;out[0]-=19*wind;out[3]-=.16*wind
 }
 if(p.stagger>0&&p.state==='hit'){
  const weight=sin(PI*unit((.4-p.stagger)/.296))
  out[3]+=.66*weight;out[2]-=weight*14;out[0]+=weight*11
 }
 if(p.attempt){
  const f=p.attempt.n
  const w=ramp(f,0,5)*(1-ramp(f,10,24))
  blend(out,keys(.178,grab),w);out[0]+=9*w
 }
 if(p.throwPose){
  const {v,thrower}=p.throwPose
  if(thrower){
   out.set(keys(.15+.85*unit(v.n/36),grab))
   out[1]*=v.d;out[2]*=v.d
   if(v.back){out[1]-=36*v.d*v.lift;out[0]-=32*v.flare}
  }else{
   const w=(1-ramp(v.n,14,28))
   blend(out,[24,19,4,.75,.4, .16,-.19,.61, .02,-.09,.7,17],w)
  }
 }
 if(p.state==='recover'){
  const rem=1-ramp(p.t,.028,.264)
  blend(out,grab.at(-1).slice(1),rem)
 }
 if(p.brace>0){
  out[0]+=13*p.brace;out[3]+=.29*p.brace;out[4]-=.16*p.brace
  out[6]+=.37*p.brace;out[9]+=.44*p.brace;out[10]+=.22*p.brace
 }
 if(p.introTime!=null){
  const lift=sin(PI*p.introTime)
  out[0]-=10*lift;out[1]+=d*11*lift;out[3]+=.39*lift;out[4]-=.37*lift
  out[6]+=.27*lift;out[9]-=.22*lift;out[11]+=19*lift
 }
}

// Time-warp the fall through contact. Neither a slow, long launch nor a short
// low trip can pull the wrist off the ground at the instant of landing.
export function recovery(p,t){
 const arm=p.throwPose
 const victim=arm&&!arm.thrower
 const grounded=p.downAge!=null
 const willow=p.reactTime>=4.405
 if(!victim&&!grounded&&!willow&&p.finishFall==null&&!(p.fall||p.defeated))return null
 let u=0,v=0
 if(victim)u=ramp(arm.v.n,13,37)
 else if(p.finishFall!=null)u=p.finishFall
 else if(grounded){
  u=1
  v=p.defeated?min(.236,p.downAge*1.18):
   p.downAge<.135?p.downAge*1.48:.1998+(p.downAge-.135)*2.81
 }else if(willow){
  u=unit((p.reactTime-4.405)/1.027)
  v=max(0,p.reactTime-5.432)
 }else{
  const g=p.defeated?23.5:20.8
  const remaining=(p.vy+Math.sqrt(max(0,p.vy*p.vy+2*g*p.y)))/g
  const age=max(0,p.impact?.age||p.t)
  u=unit(age/max(.083,age+remaining))
 }
 const time=4.405+1.027*u+v,o=fallPose(time)
 const flex=ramp(u,.01,.16),rest=ramp(v,.15,.33)*(1-ramp(v,.42,1.17))
 o.performance*=flex
 o.floor*=flex
 o.original=time
 if(p.c===2){
  // The skirt needs space between the knees on the way up. Keep the fan
  // away from the floor until its grip has cleared the trailing sleeve.
  o.y+=.031*o.floor+.042*rest
  o.ankles[2]-=.035;o.ankles[6]+=.035
  o.ankles[1]+=.018;o.ankles[5]+=.018
  o.hands[1]+=.135;o.hands[2]-=.04
  o.hands[3]+=.05;o.hands[4]+=.017
  o.tuck=1-ramp(u,.21,.83)*(1-ramp(v,1.03,1.52))
  o.body[11]*=.63
 }
 if(p.c===1){
  const buff=p.phase===2
  const spread=buff?.48:.398
  const floor=buff?.334:.293
  const air=ramp(u,.31,1)*(1-ramp(v,.38,1.5))
  const sag=ramp(v,.16,.33)*(1-ramp(v,.33,1.37))
  o.y=floor+air*(spread-floor)+sag*.035+.039*sin(v*25)*Math.exp(-v*8)
  o.x*=.44;o.z*=.53
  o.tilt*=.936
  o.legs=o.arms=o.plant=0
  o.body[0]*=.76;o.body[1]*=.63
  o.body[6]=.33+sin(u*PI)*.17-.34*rest
  o.body[9]=-.15+.36*sin(u*PI)-.27*rest
  o.body[5]=.62;o.body[8]=.66
  o.body[7]=.44;o.body[10]=.38
  if(p.walk!=null){
   const roll=ramp(u,.51,.997)*(1-ramp(v,.27,1.14))
   const flop=ramp(v,.012,.22)*(1-ramp(v,.25,.71))
   const rebound=sin(v*26)*Math.exp(-v*7)
   o.support=ramp(u,.42,.965)*(1-ramp(v,1.35,1.68))
   o.rebound=willow?0:.052*max(0,rebound)
   o.yaw=mix(o.yaw,1.49-.052*flop,roll)
   o.tilt+=roll*(.103-.086*rebound+(buff?.053:-.006)*flop)
   o.body[0]=mix(o.body[0],6+7*rebound-.7*flop,roll)
   o.body[1]*=1-.89*roll;o.body[2]*=1-.82*roll
   o.body[5]+=.24*flop;o.body[8]+=.17*flop
   o.body[6]-=flop*.37;o.body[9]-=.24*flop
   o.body[7]-=.24*flop;o.body[10]-=.07*flop
  }
 }
 if(p.defeated&&grounded){
  const w=ramp(v,.05,.17)
  o.nod+=w*(1.5*sin(3*t)+4)
  o.body[0]+=w*sin(3.1*t)*1.2
  o.hands[1]-=w*.176;o.hands[2]-=w*.039
  o.ankles[0]+=w*.105
 }
 if(victim&&arm.v.back){
  // Carry the receiver over the near shoulder. Swap facing only after
  // the hip clears the thrower, while both silhouettes overlap.
  const phase=ramp(arm.v.n,13,30)
  o.yaw=1.12*(1-phase)-o.yaw*phase
  o.tilt*=-1
  for(const group of [o.ankles,o.hands]){
   const d=group.length===8?4:3
   for(let j=0;j<group.length;j+=d){group[j]*=-1;group[j+2]*=-1}
  }
 }
 return o
}
