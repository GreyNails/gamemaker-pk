// KUN · the turnaround in ref/只因你太美, 23.5–27.2 s. Both the short
// attack and the full dance use the same supporting leg and shoulder line.
import {keys,ramp,unit} from './duel.js'
import {rests} from './recruit-motion.js'
const home=rests[1]
const loose=[.77,.09,.26,.76,.26,.29]
const high=[-.04,.71,.318,.066,.382,.224]
const tuck=[-.16,-.74,.28,-.13,-.71,.31]
const belt=[-.15,-.77,.19,-.19,-.68,.28]
const exit=[.18,-.85,.14,.67,.21,-.16]
const open=[.8,-.06,.37,.9,.21,.16]
// frame, pitch, twist, roll, compression, depth, arms, wrist, yaw,
// chin, look over shoulder, stance width, hip shift, lead/trailing heel lift,
// grip at waistband, clavicle accent. Left-hand play reflects the whole pose.
const row=(f,p,y,r,s,z,arms,w,yaw,chin,look,width,shift,l=0,t=0,hold=0,pop=0)=>
 [f,p,y,r,s,z,...arms,w,yaw,chin,look,width,shift,l,t,hold,pop]
const rest=f=>[f,...home,.99,0,0,0,0,0,0,0,0]
const steps=[
 rest(0),
 row(4, 1,-16,-7,.22,-.31,loose,12, .29, -1, 7,0,-.012),
 row(8, 5, -8,12,.18,-.12, high,24,.27, 13,-15,.02,0,0,.105),
 row(12,11,  4, 8,.29,.08, [.064,.4,.537,.068,.27,.49],15,1.72,20,-8,.06,-.033,.146,.026),
 row(16,16, 1,11,.6,.23, tuck, 6,2.79,12,-31,.399,-.082,.487,0,.78),
 row(19,13,-5,13,.91,.06, belt, 5,3.05,9,-20,.79,-.018,.112,.014,.93),
 row(22, 7,-6,20,.57,-.05,belt,13,3.09,-5,-34,1,.044,0,0,1,.65),
 row(26,20, 2,14,1.46,.03, tuck, 5,3.03,14,-31,1,.018,0,0,1,-.44),
 row(30,34,-5,23,2.14,.21,belt,-8,3.02,23,-52,1,-.104,0,0,1,-1),
 row(34,17,-14,28,1.04,-.09,belt,14,3.12, 3,-43,1,.103,0,0,1,1),
 row(37, 6,-17,18,.49,-.17,belt, 9,3.05,-7,-41,1,.05,0,0,1,.36),
 row(41,18, 1,12,1.29,.04, tuck, 6,3.02, 9,-30,1,-.011,0,0,1,-.5),
 row(45,25, 5,13,1.89,.15,tuck, 2,3.09,16,-38,1,-.042,0,0,1,-.86)
]
const load=row(0,28,6,11,2.12,.17,belt,-11,3.12,20,-39,1,-.069,0,0,1,-1)
const finish=[
 load,
 row(.23,24, 6,12,1.86,.12,tuck,3,3.16,16,-35,1,.006,0,.043,1,-.47),
 row(.62,15,-6,23,1.32,-.09,belt,8,3.24,3,-31,1,.124,.047,.074,1,.57),
 row(.95, 9,-10,30,.76,-.19,belt,14,3.28,-3,-32,1,.175,0,.006,1,1),
 row(1.1,10,-8,27,.72,-.21,belt,10,3.23,-6,-38,1,.158,0,0,1,.91),
 row(1.28,16,-5,18,1.12,-.06,tuck,6,3.14,4,-37,1,.082,0,0,1,-.08),
 row(1.46,10,-6,21,.68,.01,exit,4,2.91,-4,-37,.85,.105,0,.16,.41,.69),
 row(1.63, 6,-17,13,.16,.07,exit,-27,2.42,-6,-23,.39,.057,.041,.29),
 row(1.81, 3,-19, 4,.17,.1,open,-18,1.54,3,-19,.14,.02,.12,.091),
 rest(2)
]
// The heel whips behind the other calf on the first turn. During the two
// pops both heels have settled. A separate push takes over on release.
const plant=[...steps,[49,...load.slice(1)]]
function push(v,u,strength){
 const swing=(a,b)=>Math.sin(Math.PI*unit((u-a)/(b-a)))
 const front=swing(.104,.917),back=swing(.175,.984)
 v[17]=Math.max(v[17],.138*front*strength)
 v[18]=Math.max(v[18],.115*back*strength)
 v[3]-=.35*front*strength
 return v
}
function resolve(v,d){
 if(d<0){
  for(const j of [1,2,11])v[j]*=-1
  for(let j=5;j<8;j++){const tmp=v[j];v[j]=v[j+3];v[j+3]=tmp}
 }
 const [yaw,look,gaze,wide,shift,lead,trail,tuck,pop]=v.slice(12)
 return {body:v,yaw,look,gaze:gaze*d,grip:.29+tuck*.51,
  feet:{stride:0,lift:0,heel:0,knee:0},
  shoulder:{wide,shift,lead,trail,tuck,pop}}
}
export function shoulderPose(p){
 if(p.c!==4)return
 const m=p.move,s=p.cue
 if(s?.owner&&s.cut.a.id==='solo'){
  const u=s.cut.u
  const v=u<.59?keys(u<.57?u/.57*45:45+(u-.57)*200,plant):
   keys(u<.705?(u-.59)/.115:1+(u-.705)/.295,finish)
  if(u>=.59&&u<.705)push(v,(u-.58)/.125,.65)
  return resolve(v,p.dir)
 }
 if(s||p.prep||p.ground<0||p.throwPose||p.downAge!=null)return
 if(!m&&p.state==='charge'&&!p.low)return resolve(keys(p.charge*60/1.34,steps),p.dir)
 if(m?.k!==1||m.air||m.sweep)return
 const u=p.t/m.wind
 const prepare=keys(m.charged*60/1.34,steps)
 // A tap or a cancelled light has only 8–11 frames. Keep the pivot, skip the
 // overhead flourish. Continuing from the current key avoids a release pop.
 const start=.64-.27*ramp(m.charged,0,.54)
 if(u<start){
  const t=ramp(u,0,start)
  const v=prepare.map((x,i)=>x+(load[i+1]-x)*t)
  // A tapped heavy still needs a heel flick when the overhead is skipped.
  v[17]=Math.max(v[17],.186*Math.sin(Math.PI*t)*(1-ramp(m.charged,.12,.47)))
  return resolve(push(v,u,m.stepScale??0),p.dir)
 }
 const v=u<1?(u-start)/(1-start):1+unit((p.t-m.wind)/(m.duration-m.wind))
 return resolve(push(keys(v,finish),u,m.stepScale??0),p.dir)
}
