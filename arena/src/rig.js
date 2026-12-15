import {shoulderPose} from './shoulder.js'
import {perform} from './perform.js'
import {breathe,selection,specifics,recovery} from './presence.js'
import {T,pi,tau,sin,cos} from './art.js'
import {clamp} from './data.js'
import {stances,buffStance,sampleMove,smooth,footwork,transformPose} from './poses.js'
import {makeGrip} from './grip.js'
import {fallPose} from './reactions.js'
import {legPhase,traceFoot} from './gait.js'
import {stageContact} from './contact.js'
import {motion,ramp} from './duel.js'
const deg=pi/180, V=T.Vector3, Q=T.Quaternion
const one=new Q(), up=new V(0,1,0)
const compress=[.18,.049,.075,.085,.126,.094]
const stagger=[.194,.052,.104,.099,.16,.135]
const lunge=[.132,.042,.081,.094,.115,.088]
const stride=[.34,.095,.201,.218,.276,.243]
const facing=[1.19,.87,1.02,1.045,.99,.95]
const swingRate=[2.58,5.49,3.42,3.11,3.64,3.85]
const fingers=['Index','Middle','Ring','Pinky']
const colliderNames=['Hips','Spine2','LeftLeg','LeftFoot','RightLeg','RightFoot']

// Targets and bend directions are in the rest model's axes, irrespective of
// the differing bone orientations of the three imported armatures.
export function makeRig(c,i,obj,pivot,root,b,capsules,gravity,prop){
 const star=c===1,lin=c===2||c===3
 const inverse=new T.Matrix4(),euler=new T.Euler(),q=new Q(),rot=new Q()
 const goal=new V(),pole=new V(),along=new V(),axis=new V(),joint=new V(),tip=new V(),elbow=new V()
 const origin=b.Hips.position.clone()
 const target=new Float64Array(12),pose=new Float64Array(12),cardPose=new Float64Array(12)
 const anchors={left:new V(),right:new V(),leftFoot:new V(),rightFoot:new V(),head:new V(),shoulder:new V()}
 const sides=[]
 const worldPoint=new V(),pin=new V(),handFrame=new T.Matrix4(),palmX=new V(),palmY=new V(),palmZ=new V()
 const modelInverse=new Q(),plantQ=new Q(),helper=new Q()
 obj.updateWorldMatrix(true,true)
 for(const bone of Object.values(b)){
  bone.bindRotation=bone.getWorldQuaternion(new Q())
  bone.delta=new Q()
 }
 const grip=lin&&prop?makeGrip(b,prop):null
 const support=star?stageContact(obj):null
 function segment(start,end){
  const direction=end.position.clone().applyQuaternion(start.bindRotation)
  return {bone:start,length:direction.length(),direction:direction.normalize()}
 }
 for(const [sign,name] of [[-1,'Right'],[1,'Left']]){
  const part=x=>b[name+x]
  const thigh=segment(part('UpLeg'),part('Leg')),shin=segment(part('Leg'),part('Foot'))
  const foot=part('Foot'),heel=foot.getWorldPosition(new V()).y/pivot.scale.x
  const upper=segment(part('Arm'),part('ForeArm')),lower=segment(part('ForeArm'),part('Hand'))
  const hip=part('UpLeg').position.clone().applyQuaternion(b.Hips.bindRotation)
  const footHome=new V().copy(hip).addScaledVector(thigh.direction,thigh.length).addScaledVector(shin.direction,shin.length)
  sides.push({sign,name,upper,lower,thigh,shin,hip,footHome,heel,foot,hand:part('Hand'),arm:part('Arm'),
   handCenter:sign<0?anchors.right:anchors.left,sole:sign<0?anchors.rightFoot:anchors.leftFoot,
   toe:new V(),toePitch:0,pendulum:0,velocity:0,priorHeight:0,gait:{}})
 }
 function absolute(bone,delta){
  // Strip the parent's current world frame before supplying the desired axis.
  bone.delta.copy(delta)
  bone.quaternion.copy(bone.parent.delta||one).multiply(bone.parent.bindRotation||one).invert().multiply(delta).multiply(bone.bindRotation)
 }
 function angle(x,y,z){return rot.setFromEuler(euler.set(x*deg,y*deg,z*deg,'YXZ'))}
 function local(name,x=0,y=0,z=0){
  const bone=b[name]
  if(bone)absolute(bone,q.copy(bone.parent.delta||one).multiply(angle(x,y,z)))
 }
 function aim(link,desired){
  const parent=link.bone.parent.delta||one
  axis.copy(link.direction).applyQuaternion(parent)
  absolute(link.bone,q.setFromUnitVectors(axis,desired).multiply(parent))
 }
 // The cosine rule solves the elbow or knee in a plane fixed by a pole.
 // Keep a small bend at full extension to prevent flips at a straight joint.
 function solve(a,d){
  const x=a.length,y=d.length
  const reach=clamp(goal.length(),Math.abs(x-y)+.003,(x+y)*.996)
  along.copy(goal).normalize()
  const u=(x*x-y*y+reach*reach)/(2*reach)
  pole.addScaledVector(along,-pole.dot(along))
  if(pole.lengthSq()<.00001)pole.crossVectors(along,up)
  joint.copy(along).multiplyScalar(u).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,x*x-u*u)))
  elbow.copy(along).multiplyScalar(reach).sub(joint).normalize()
  aim(a,joint.normalize())
  aim(d,elbow)
 }
 let first=true,yaw=0,spin=0,drag=0,velocity=0,lift=0,land=0,lastGround=0,lastV=0
 let turn=0,run=0,aloft=0,react=0,step=0,phase=0,lastTime=-1
 function update(p,time,dt,portrait=false){
  dt=clamp(dt,0,.05)
  const m=p.move,k=m?.k,s=p.state,air=p.ground<0,hit=s==='hit',move=!!m
  const buff=star&&p.phase===2,transform=star&&p.transformTime!=null
  const play=c===2&&p.sceneTime!=null?motion(p.sceneTime):null,rt=p.reactTime
  const act=shoulderPose(p)??perform(p),shoulder=act?.shoulder,feet=act?.feet??(move&&!play?footwork(c,p):null)
  const receiver=rt!=null&&c===0&&p.downAge==null?fallPose(rt):recovery(p,time)
  const portraitPose=p.presentation?selection(cardPose,p):null
  const contact=receiver?.floor||0
  const facingDir=p.dir,guard=p.guard,dodge=s==='dodge',charging=s==='charge',running=s==='run'
  const motionTime=transform?p.transformTime:time
  const span=motionTime-lastTime
  const young=first,dtPose=first||span<0||span>.1667?dt:Math.min(.05,span)
  lastTime=motionTime
  const damp=rate=>young?1:1-Math.exp(-dtPose*rate)
  const swing=sin(time*(star?2.44:3.24)+i*1.9)
  const impact=hit?p.impact:null,age=impact?.age??p.t
  const shock=hit?clamp((impact?.force??8)/15,.43,1.5)*(rt==null?1:1-ramp(rt,5.79,6.71)):0
  const direction=hit?(impact?.dir??(Math.sign(p.vx)||-p.dir))*p.dir:0
  const high=impact?.high??true
  if(first){
   yaw=portraitPose?.face??(portrait?-.41:facingDir*facing[c])
   drag=velocity=lift=land=run=step=turn=react=aloft=spin=0
   for(const j of sides)j.pendulum=j.velocity=j.priorHeight=0
  }
  if(!air&&lastGround<0&&!first)land=clamp((-lastV+2)/16,.24,1.24)
  lastGround=p.ground;lastV=p.vy
  land*=Math.exp(-dtPose*12)
  const flex=transform?ramp(p.transformTime,.23,.72)-ramp(p.transformTime,1.08,1.45):0
  const live=p.walk!=null
  const readyYaw=(star?(buff?1.07:facing[c])*(1-flex*.87):facing[c])+(live?(star?.295:lin?.264:.172)*run:0)
  const windUp=p.throwPose?.thrower&&p.throwPose.v.back?2.47*p.throwPose.v.swing:0
  const cutFall=p.finishFall!=null?ramp(p.finishFall,0,.37):0
  const relaxed=act?.yaw??receiver?.yaw??readyYaw
  const moveYaw=relaxed+cutFall*((receiver?.yaw??relaxed)-relaxed)
  const desiredYaw=portraitPose?.face??(portrait?-.41:facingDir*((play?play.body[12]:moveYaw)-windUp))
  turn+=((desiredYaw-yaw)-turn)*damp(19)
  yaw=young||shoulder?desiredYaw:yaw+clamp((desiredYaw-yaw)*damp(move?39:21),-dtPose*14,dtPose*14)
  const spinMove=(k===1&&(star||c===2)&&!m.sweep||k===4&&c===0)
  if(spinMove){
   const u=smooth((p.t-m.wind*.40)/(m.duration*.81-m.wind*.40))
   spin=tau*facingDir*u
  }else spin=(spin-Math.round(spin/tau)*tau)*(1-damp(26))
  // During the launch rotate around the centre of mass, not the soles.
  const fall=rt==null?0:ramp(rt,4.449,5.397)-ramp(rt,5.82,6.69)
  // Long launches tip around the pelvis. Recover before the feet touch;
  // a low sweep folds the torso, an uppercut opens it.
  const launch=rt==null&&p.impact&&air&&!move&&p.introTime==null?
   ramp(p.y,.014,.39)*ramp(p.impact.age,.008,.144)*(1-ramp(p.impact.age,.52,.98))*
   ramp(p.impact.force,3.1,15):0
  const arc=launch?-p.impact.dir*launch*(p.impact.k===4?.79:p.impact.high?.58:.25):0
  const tilt=p.cue?(p.cue.roll??0)*(1-cutFall)+(receiver?.tilt??0)*facingDir*cutFall:
   receiver?receiver.tilt*facingDir:rt==null?arc:fall*facingDir*(1.53+.115*sin(Math.max(0,rt-5.438)*17)*Math.exp(-Math.max(0,rt-5.43)*6))
  pivot.rotation.set(0,yaw+spin+(p.cue?.spin||0)*tau,0,'YXZ')
  if(tilt)pivot.quaternion.premultiply(q.setFromAxisAngle(axis.set(0,0,1),tilt))
  const pass=p.throwPose?.v.back?(p.throwPose.thrower?-.253:.307)*p.throwPose.v.flare:0
  const z=p.cue?.z??root.position.z+((p.ground>0?-.77:pass)-root.position.z)*damp(p.ground>0?29:52)
  root.position.set(p.x,p.y,z)
  const centre=star?.59:.916
  pivot.position.set(sin(tilt)*centre,.006+centre*(1-cos(tilt))-fall*(star?.18:.57)+(portraitPose?.lift||0),0)
  const force=clamp(-p.vx*facingDir*.134,-1.32,1.32)
  velocity+=((force-drag)*150-18*velocity)*dtPose;drag+=velocity*dtPose
  lift+=(clamp(p.vy*.105,-1.4,1.4)-lift)*damp(11)
  const speed=live?Math.abs(p.travelSpeed??p.vx):Math.abs(p.vx)
  run+=((running&&!air?clamp(speed/p.def.speed,live?0:.31,1):0)-run)*damp(running?21:16)
  aloft+=((air?1:0)-aloft)*damp(air?23:46)
  react+=((hit?shock:0)-react)*damp(hit?54:13)
  if(live)phase=legPhase(p)*tau
  else if(running)phase=p.run*swingRate[c]
  const walkBlend=live?ramp(run,.038,.415)*(1-aloft):0
  const reverse=live&&p.vx*facingDir<-.01
  const cycle=sin(phase),liftStep=Math.abs(cos(phase)),weight=clamp(Math.abs(turn)*.14,0,.22)
  const moveU=move?clamp(p.t/m.duration,0,1):0
  const power=move?smooth((p.t+.023)/(m.wind+.023))*(1-smooth((moveU-.59)/.41)):0
  step+=((feet&&!air?feet.stride:0)-step)*damp(37)
  target.set(buff?buffStance:stances[c])
  target[0]+=swing*1.35;target[1]=target[1]*facingDir+sin(time*1.78+i)*2.6
  target[2]+=swing*1.38;target[3]+=.044*swing+weight
  target[6]+=.054*swing;target[9]-=.039*swing
  target[7]+=.032*cos(time*3.28+i)
  if(star&&!buff&&p.idle>1.5){target[0]-=11;target[3]+=.15;target[6]-=.17;target[9]-=.18}
  if(s==='duck')target.set([24,-19,4,1.17,.12, .16,-.38,.45, .22,-.28,.64,25])
  if(guard){
   const stiff=1-smooth((p.guardTime||0)/.26)
   target.set([15+stiff*9,-13,4,.74+stiff*.21,-.17, -.17,.17,.61, -.19,.14,.69,41])
  }
  if(dodge){
   const arc=sin(pi*clamp(p.t/.334,0,1))
   target.set([27+arc*16,-23+arc*42,12*arc,.57+.56*arc,.92, .27,-.41,-.52, .51,-.44,-.6,8])
  }
  if(run>.001){
   target[0]+=(reverse?-4:lin?10:16)*run
   target[1]+=cycle*run*(lin?6:15);target[2]+=run*(cycle*4-turn*5)
   target[3]+=run*(.18-.29*liftStep);target[4]+=run*.36
   for(const {sign} of sides){
    const a=sign===1?8:5,armSwing=-sign*cycle
    const reach=run*(reverse?.38:1)
    target[a]+=((lin?.31:.13)-target[a])*reach
    target[a+1]+=(-.47+.34*armSwing-target[a+1])*reach
    target[a+2]+=(.21+armSwing*(lin?.42:.71)-target[a+2])*reach
   }
  }
  if(air&&!hit){
   const open=smooth((3-p.vy)/10)
   const airborne=[7+lift*4,-14+12*lift,6*lift,.1,target[4],.43+.44*open,-.4+.6*open,-.32+.63*open,
    .28+.6*open,.51-.49*open,.41-.27*open]
   for(let j=0;j<airborne.length;j++)target[j]+=(airborne[j]-target[j])*aloft
  }
  if(hit){
   const recoil=shock*(.48+.52*Math.exp(-age*7)),fold=high?1:-1
   target.set([direction*fold*31*recoil,17*direction*recoil,-12*direction*recoil,
    .25+.34*recoil,-.5*recoil, .53,-.21,.16, .37,-.4,.07,18])
   target[6]+=recoil*(high?.58:.06);target[7]-=direction*.46*recoil
   target[9]-=.19*recoil;target[10]-=direction*.7*recoil
   if(rt==null){
    const foldBack=ramp(age,.09,.31),whip=sin(Math.min(1,age/.29)*pi)
    const stagger=shock*(.76*whip-.48*foldBack)
    target[0]+=direction*fold*stagger*13+foldBack*8
    target[1]+=direction*(impact?.k===3?23:13)*stagger
    target[3]+=.21*foldBack;target[4]+=.25*foldBack
    target[5]+=.21*whip;target[6]+=.34*stagger;target[7]-=.21*foldBack
    target[8]-=.26*stagger;target[9]+=.64*shock*ramp(age,.066,.241)
    target[10]+=.11*whip;target[11]+=27*stagger
   }
  }
  if(play){
   target.set(play.body.slice(0,12))
   const open=1-ramp(p.sceneTime,.04,.47)+ramp(p.sceneTime,6.8,7.38)
   target[5]+=.09*open
   target[6]-=.246*open
   target[7]+=.05*open
  }
  else if(transform)transformPose(target,p)
  else if(move||charging)sampleMove(target,c,p)
  if(act)target.set(act.body.slice(0,12))
  if(receiver){
   for(let j=0;j<12;j++){
    const v=j===1||j===2||j===11?-facingDir*receiver.body[j]:receiver.body[j]
    target[j]+=(v-target[j])*receiver.performance
   }
  }else if(rt!=null){
   if(rt<4.433){
    const brace=ramp(rt,1.4,2.4)*(1-ramp(rt,3.25,4.29))
    target[0]+=6*brace;target[3]+=.4*brace;target[6]+=brace*.73;target[9]+=brace*.64
    target[5]-=.19*brace;target[8]-=.19*brace
   }else{
    const recover=ramp(rt,5.91,6.64),up=ramp(rt,6.48,7.12)
    const flop=ramp(rt,4.71,5.45)
    const hitPose=[-8+flop*7+recover*31,6+flop*7,-7+flop*8,.13+.12*flop+.69*recover,0,
      .53,-.33+.52*flop,.41+.13*recover,.43,.47-.88*flop,.32+.29*recover,16]
    for(let j=0;j<12;j++)target[j]+=(hitPose[j]-target[j])*ramp(rt,4.61,4.93)
    const end=stances[c]
    for(let j=0;j<12;j++)target[j]+=(end[j]-target[j])*up
   }
  }
  if(move&&k===1&&!shoulder){
   target[3]+=(m.charged||0)*.21*power
   target[4]+=(m.charged||0)*.17*power
  }
  if(portraitPose)target.set(cardPose)
  else if(portrait){
   target[0]=3;target[1]=0;target[2]=0;target[3]=.06;target[4]=0
  }else if(!act&&!play&&rt==null&&!transform){
   if(!move&&!hit&&!charging&&!dodge&&!receiver)breathe(target,p,time,run)
   specifics(target,p,time)
  }
  target[3]+=land*.65*(1-contact);target[0]+=land*11*(1-contact);if(!shoulder)target[2]+=turn*4*(1-contact)
  const follow=damp(shoulder?108:act?42:transform?47:hit?56:move?(p.t<=m.wind+.025?67:42):running?35:24)
  for(let j=0;j<pose.length;j++)pose[j]+=(target[j]-pose[j])*follow
  const pitch=pose[0]*(buff?.83:star?.67:lin?.78:1)
  const twist=pose[1]*(buff?.93:star?.71:1),roll=pose[2]*(star?.67:1)
  const swingFoot=aloft*clamp((p.vy+10)/21,.16,1)
  const hipTilt=twist*.26-cycle*run*6
  const forward=pose[4]*lunge[c],lateral=shoulder?-facingDir*shoulder.shift:-roll*.0017+run*cycle*.014
  const hipBounce=.01*(1-sin(time*3.54+i))*(1-run)
  let down=Math.max(0,pose[3]*compress[c]+hipBounce+run*(star?.015:lin?.005:.023))
  local('Hips',0,hipTilt,roll*.11)
  const hip=b.Hips
  // Place each ankle first, then choose a pelvis height both legs can actually reach.
  for(const j of sides){
   const side=j.sign
   const gait=phase+(side<0?pi:0),legBeat=sin(gait),swingPhase=Math.max(0,cos(gait))
   const reach=stride[c]*run,stepLen=stagger[c]*(1-.84*run)
   const stepRise=feet?feet.lift*(1-aloft):0
   const lead=side*facingDir>0
   const highKnee=lead?swingFoot:aloft*.23
   const retreat=hit?-direction*react:1
   // Should a rear-facing charge be interrupted, recover over a normal step.
   const stepYaw=c===4?clamp(yaw,-1.38*facing[c],1.38*facing[c]):yaw
   let travel=side*stepLen*stepYaw/facing[c]+legBeat*reach+(lead?.09*step:-.04*step)*(star?.28:lin?.43:1)
   travel+=aloft*retreat*(lead?.06:-.18)*(star?.18:lin?.41:1)
   let y=run*swingPhase*(star?.042:lin?.092:.244)+(lead?.068:.009)*stepRise*(star?.34:lin?.57:1)
   if(feet){
    y+=(lead?1:.16)*feet.knee*(star?.071:lin?.105:.267)*aloft
    travel+=feet.knee*aloft*(lead?.31:-.38)*(star?.21:lin?.51:1)
   }
   const inDash=p.dash&&dodge
   const duration=p.backstep?15:13
   const dashStep=inDash?sin(pi*clamp((p.t*60+.45)/duration,0,1)):0
   const push=lead!==!!p.backstep
   const dashLift=dashStep*(push?1-ramp(p.t*60,5,11):ramp(p.t*60,.5,6))
   y+=dashLift*(star?.078:lin?.104:.165)
   travel+=dashStep*(push?1:-1)*(p.backstep?-1:1)*(star?.081:lin?.12:.185)
   y+=highKnee*(star?.065:lin?.19:.36)
   y+=aloft*react*(star?.03:lin?.06:.145)
   y+=launch*(lead?.31:.08)*(star?.24:lin?.49:1)
   j.toePitch=run*swingPhase*21+aloft*(lead?7:27)+(!lead&&feet?feet.heel:0)+dashLift*(push?-11:24)
   // As the heel lifts the ankle must also rise, or the toe digs into the floor.
   y+=(star?.043:lin?.106:.167)*sin(j.toePitch*deg)*(1-aloft)
   const spread=(star?.012:lin?.028:.054)*(1-run*.79)
   const base=j.toe.copy(j.footHome)
   base.x+=side*spread-lateral
   base.z+=travel-forward
   base.y+=y
   if(shoulder){
    // A rear-facing wide stance reverses which foot is nearest the rival.
    // Place ankles independently of the hips and rotate on the supporting toe.
    const {wide}=shoulder,front=side===-facingDir
    const raise=front?shoulder.lead:shoulder.trail
    const flick=ramp(raise,.156,.475)
    const pinTurn=ramp(wide,.57,.95)*(facingDir*pi-yaw)
    j.toePitch=raise*93+flick*21
    // Fold the heel in and back on the way to the wide stance. Undo the
    // swivel of the hips under both planted ankles in the rear view.
    const x=origin.x+j.footHome.x+side*(.054+.256*wide-.401*flick)
    const z=origin.z+j.footHome.z+side*facingDir*.16*(1-wide)-.243*flick
    base.x=cos(pinTurn)*x+sin(pinTurn)*z-origin.x-lateral
    base.z=cos(pinTurn)*z-sin(pinTurn)*x-origin.z-forward
    base.y=j.footHome.y+raise
   }else if(walkBlend>.001){
    const path=traceFoot(p,side,j.gait)
    const x=path.travel*facingDir,z=-path.width*side*facingDir
    const scale=pivot.scale.x
    // Undo the animated yaw so the support foot stays put in world space.
    const tx=(cos(yaw)*x-sin(yaw)*z)/scale-origin.x-lateral
    const tz=(sin(yaw)*x+cos(yaw)*z)/scale-origin.z-forward
    const ty=j.footHome.y+(path.lift+(star?.043:lin?.105:.166)*sin(path.pitch*deg))/scale
    base.x+=walkBlend*(tx-base.x)
    base.y+=walkBlend*(ty-base.y)
    base.z+=walkBlend*(tz-base.z)
    j.toePitch+=walkBlend*(path.pitch-j.toePitch)
   }
   base.sub(tip.copy(j.hip).applyQuaternion(hip.delta))
   const maxReach=(j.thigh.length+j.shin.length)*.994
   const extent=Math.sqrt(Math.max(.02*maxReach**2,maxReach**2-base.x**2-base.z**2))
   down=Math.max(down,-extent-base.y)
  }
  down=Math.min(down,star ? .069 : lin ? .11 : shoulder ? .304 : .25)
  hip.position.copy(origin);hip.position.x+=lateral;hip.position.z+=forward;hip.position.y-=down
  // While grounded, move the pelvis around the planted hands and feet.
  // Work in the pivot frame so the same contacts also hold on a reversed stage.
  if(receiver){
   modelInverse.copy(pivot.quaternion).invert()
   worldPoint.set(facingDir*receiver.x,receiver.y,-facingDir*receiver.z)
   worldPoint.sub(pin.copy(hip.position).multiplyScalar(pivot.scale.x).applyQuaternion(pivot.quaternion))
   pivot.position.lerp(worldPoint,contact)
  }
  for(const j of sides){
   goal.copy(j.toe);goal.y+=down
   const idx=j.sign<0?0:4
   pole.set(j.sign*(.19+(shoulder?.wide||0)*.49),0,1)
   if(receiver?.legs){
    const a=receiver.ankles
    worldPoint.set(facingDir*a[idx],a[idx+1],-facingDir*a[idx+2]).sub(pivot.position)
    worldPoint.applyQuaternion(modelInverse).divideScalar(pivot.scale.x).sub(hip.position)
    worldPoint.sub(pin.copy(j.hip).applyQuaternion(hip.delta))
    goal.lerp(worldPoint,receiver.legs)
    if((receiver.original??rt)>=6.65){
     // During the return to guard, blending two hip frames can dip both
     // ankles under the stage. Re-project the sole before solving the knee.
     pin.copy(j.hip).applyQuaternion(hip.delta).add(hip.position).add(goal)
     pin.applyQuaternion(pivot.quaternion)
     const floor=j.heel-(pivot.position.y+root.position.y)/pivot.scale.x
     const correction=floor-pin.y
     if(correction>0)goal.addScaledVector(pin.copy(up).applyQuaternion(modelInverse),correction)
    }
    pole.x+=j.sign*.31*receiver.legs
   }
   solve(j.thigh,j.shin)
   const lockFoot=shoulder?ramp(shoulder.wide,.57,.95)*(facingDir*pi-yaw)/deg:0
   helper.copy(angle(j.toePitch,j.sign*(9+13*(shoulder?.wide||0))+lockFoot,0))
   if(receiver?.legs){
    plantQ.copy(modelInverse).multiply(angle(receiver.ankles[idx+3],facingDir*74+8*j.sign,0))
    helper.slerp(plantQ,receiver.legs)
   }
   absolute(j.foot,helper)
  }
  const mid=!!b.Spine1
  local('Spine',pitch*(mid?.45:.55),twist*.29,roll*.37)
  local('Spine1',pitch*.28,twist*.21,roll*.25)
  local('Spine2',pitch*(mid?.27:.45),twist*(mid?.24:.45),roll*(mid?.27:.52))
  const neckYaw=(act?.gaze||0)+(portraitPose?.gaze??(portrait?20:7*facingDir))-twist*.77+(play?play.body[14]:0)+(receiver?-facingDir*receiver.turn*contact:0)
  const recoil=direction*react*(high?1:-1)*(1-contact)
  const look=(act?.look||0)+(portraitPose?.chin||0)+(play?play.body[13]:0)+(receiver?receiver.nod*contact:0)-pitch*.7+recoil*13+swing*1.52-(k===4?13*power:0)-flex*13
  local('Neck',look*.36,neckYaw*.31,-roll*.24)
  local('Head',look*(b.Neck?.64:1),neckYaw*(b.Neck?.69:1),-roll*.4+recoil*8)
  local('HeadTip',swing*4+drag*12+recoil*12,0,cycle*run*7)
  local('Cap',drag*9+sin(time*4)*3,2*swing,-recoil*6)
  for(const j of sides){
   const {sign:side,name,upper,lower}=j
   const a=side<0?5:8
   const out=pose[a],height=pose[a+1],depth=pose[a+2]
   const lead=side===(k===0&&p.combo===2?1:-1)
   const accent=shoulder?shoulder.pop*(side===-facingDir?1:-.58):0
   local(name+'Shoulder',-height*4,-side*(clamp(depth*13,-7,11)+accent*10),side*(height*9+accent*17))
   goal.set(side*(lin?Math.max(.04,out):c>=4?Math.max(-.23,out):out),height,depth).multiplyScalar(upper.length+lower.length)
   if(shoulder?.tuck){
    // Keep the wrists just above the belt as the hips drop. The back
    // elbow flares outward while the leading elbow wraps toward the belly.
    pivot.updateWorldMatrix(true,false)
    j.arm.updateWorldMatrix(true,false)
    inverse.copy(pivot.matrixWorld).invert()
    pin.setFromMatrixPosition(j.arm.matrixWorld).applyMatrix4(inverse)
    worldPoint.set(side*.109,.116,.206).applyQuaternion(hip.delta).add(hip.position).sub(pin)
    goal.lerp(worldPoint,shoulder.tuck)
   }
   if(p.throwPose?.thrower){
    const v=p.throwPose.v
    const w=(.54+.46*ramp(v.n,0,4))*(1-ramp(v.n,18,24))
    j.arm.updateWorldMatrix(true,false)
    pin.setFromMatrixPosition(j.arm.matrixWorld).sub(root.position)
    worldPoint.set(v.handX,v.handY+side*.056,-v.d*side*v.handZ).sub(pin)
    worldPoint.applyQuaternion(modelInverse.copy(pivot.quaternion).invert()).divideScalar(pivot.scale.x)
    goal.lerp(worldPoint,w)
   }
   if(play?.grip>0){
    // Locate each wrist relative to the shared trunk axis in actor space.
    pivot.updateWorldMatrix(true,false)
    j.arm.updateWorldMatrix(true,false)
    inverse.copy(pivot.matrixWorld).invert()
    const origin=elbow.setFromMatrixPosition(j.arm.matrixWorld).applyMatrix4(inverse)
    const offset=side*.112,sa=sin(play.a),ca=cos(play.a)
    tip.set(facingDir*(play.x+sa*offset),play.y+ca*offset,play.z+sin(play.b)*offset)
    tip.z-=side*facingDir*.064
    tip.divideScalar(pivot.scale.x).applyQuaternion(q.copy(pivot.quaternion).invert()).sub(origin)
    tip.multiplyScalar(Math.max(.1,1-.048/tip.length()))
    goal.lerp(tip,play.grip)
   }
   const poseFlex=transform?flex*(ramp(p.transformTime,.69,.89)-ramp(p.transformTime,1.21,1.41)):0
   pole.set(side*(lin?1.52:c>=4?1.23:buff?1.38:star?.79:1),-1.14+.63*height,-.56)
   if(shoulder?.tuck)pole.lerp(pin.set(side*(side===-facingDir ? .51 : 1.21),-.47,-1.25),shoulder.tuck)
   if(poseFlex>0)pole.lerp(pin.set(side*1.8,-.51,-.21),poseFlex)
   if(receiver?.arms){
    const h=receiver.hands,w=side<0?0:3
    j.arm.updateWorldMatrix(true,false)
    pin.setFromMatrixPosition(j.arm.matrixWorld).sub(root.position)
    worldPoint.set(facingDir*h[w],h[w+1],-facingDir*h[w+2]).sub(pin)
    worldPoint.applyQuaternion(modelInverse).divideScalar(pivot.scale.x)
    goal.lerp(worldPoint,receiver.arms)
    pin.set(-.68*facingDir,-.2,-facingDir*side*.95).applyQuaternion(modelInverse)
    pole.lerp(pin,receiver.arms)
   }
   solve(upper,lower)
   const wrist=lead?pose[11]:-pose[11]*.43
   local(name+'Hand',-6,-side*6,side*(wrist*.43+7))
   const palmPlant=side>0&&receiver?receiver.plant:0
   if(palmPlant){
    palmX.set(0,-1,0)
    palmY.set(facingDir*.69,0,-facingDir*.72).normalize()
    palmZ.crossVectors(palmX,palmY)
    plantQ.setFromRotationMatrix(handFrame.makeBasis(palmX,palmY,palmZ)).premultiply(modelInverse)
    plantQ.multiply(helper.copy(j.hand.bindRotation).invert())
    absolute(j.hand,helper.copy(j.hand.delta).slerp(plantQ,palmPlant))
   }
   if(grip&&side<0){
    const fold=p.attempt||p.throwPose?1:receiver?.tuck!=null?1-receiver.tuck:p.state==='recover'?1-ramp(p.t,.01,.16):0
    grip.pose({elbow,absolute,local,aim,fanWeight:act?.fan??play?.fan??1,fold,angle:pose[11],twirl:time,grip:act?.grip||play?.grip||0,dt:dtPose,first:young,wind:act?.wind||play?.wind||0})
   }else if(!star){
    const tension=(act?clamp(.14+.7*act.grip,.11,.89):lin&&play?.grip>.08?.39:lin?.12:clamp(.35+.46*p.charge+.14*react-.23*power+.046*swing+(receiver?.tension||0)*.43,.1,.91))*(1-palmPlant)
    const rake=c===0&&move?power*(lead?1:k===5||k===6?.92:.46):0
    for(let f=0;f<4;f++){
     const finger=name+'Hand'+fingers[f]
     const pointing=c===5&&side<0&&(portrait||k===6)
     const roll=c===5&&k===0?.14*sin(moveU*6*pi+f*1.25):0
     const curl=pointing?(f===0?.035:.74):c===4&&!move?.23:tension
     const bend=clamp(curl*(.78+.085*f)+roll,.025,.93)
     // A raking hand leads with the index knuckle. The outer fingers
     // curl first, then reopen as the forearm decelerates.
     const hook=rake*(.74+.09*f+.11*sin(moveU*2*pi+f*.55))
     local(finger+'1',0,side*(f-1.5)*(2.4+3.4*rake),-side*(34*bend-11*hook))
     local(finger+'2',0,0,-side*(47*bend+47*hook))
     local(finger+'3',0,0,-side*(29*bend+32*hook))
    }
    local(name+'HandThumb1',0,side*(12*tension-9*rake),-side*(13*tension+18*rake))
   }
   if(star)local(name+'HandThumb1',0,0,-side*(9+power*28))
   // A counter-rotated, damped hanging chain follows the wrist without inheriting arm twist.
   const impulse=(height-j.priorHeight)*(young?0:14)
   j.priorHeight=height
   j.velocity+=impulse
   j.velocity+=dtPose*(112*(depth*8+drag*13-lift*5-j.pendulum)-16*j.velocity)
   j.pendulum=clamp(j.pendulum+j.velocity*dtPose,-26,26)
   if(lin){
    absolute(b[name+'Sleeve'],angle(j.pendulum-(act?.wind||play?.wind||0)*15,twist*.48,side*(12+9*Math.max(0,-height))))
    local(name+'Cuff',j.pendulum*.47+lift*4,0,side*(3+swing*3))
    local(name+'Skirt',side*cycle*run*4-drag*5,0,side*(1+Math.abs(lift)))
    local(name+'Hem',-drag*10+sin(time*5)*3-(act?.wind||play?.wind||0)*7,0,side*(3+(act?.wind||play?.wind||0)*4))
   }
   if(c===0){
    local(name+'Shirt',-drag*9+sin(time*5)*2-7*power,0,side*2)
    absolute(b[name+'Strap'],angle(-drag*7,hipTilt*.45,0))
   }
  }
  pivot.updateWorldMatrix(true,true)
  if(support&&live&&receiver){
   const floor=support()
   // Height above the arena still comes from the throw/launch simulation.
   // Blend into surface contact on descent and keep a small elastic rebound.
   if(Number.isFinite(floor)){
    const gap=p.y+.004+receiver.rebound-floor
    pivot.position.y+=Math.max(.003-floor,gap*receiver.support)
    pivot.updateWorldMatrix(false,true)
   }
  }
  gravity.value.set(time,drag*.046,.024+lift*.008,(pivot.position.y+p.y)/pivot.scale.y)
  inverse.copy(pivot.matrixWorld).invert()
  if(lin||c>=4)colliderNames.forEach((name,j)=>capsules[j].setFromMatrixPosition(b[name].matrixWorld).applyMatrix4(inverse))
  for(const j of sides){
   const palm=j.handCenter
   palm.set(0,star?.071:.066,.009)
   palm.applyMatrix4(j.hand.matrixWorld)
   j.sole.set(0,j.heel*.46,0).applyMatrix4(j.foot.matrixWorld)
  }
  if(c===4)anchors.shoulder.setFromMatrixPosition(b[facingDir>0?'RightArm':'LeftArm'].matrixWorld)
  anchors.head.set(0,star?.09:.114,.045).applyMatrix4(b.Head.matrixWorld)
  first=false
 }
 return {anchors,update,reset(){first=true;grip?.reset()}}
}
