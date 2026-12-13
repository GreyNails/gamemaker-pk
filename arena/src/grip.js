// The prop lives in the right hand's bone space. Y is wrist → knuckles,
// Z is little finger → index, -X points out through the palm.
import {T,pi,sin,cos} from './art.js'
import {clamp} from './data.js'
const V=T.Vector3,Q=T.Quaternion,rad=pi/180
const digits=['Index','Middle','Ring','Pinky']
const curl=[[63,87,49],[66,86,47],[65,87,52],[61,91,48]]
const thumb=[[-.84,.51,.12],[-.49,.84,-.18],[.09,.72,-.68]]
const grasp=new V(-.022,.067,-.004)
const line=new V(0,.147,.989).normalize()
const fanRotation=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(
 new V(0,line.z,-line.y),line,new V(1,0,0)
))
export function makeGrip(b,prop){
 const wrist=b.RightHand,forearm=b.RightForeArm
 const frame=new T.Matrix4(),x=new V(),y=new V(),z=new V(),tip=new V()
 const wristFrame=new Q(),delta=new Q(),target=new Q(),twist=new Q(),rotation=new Q()
 const base=wrist.bindRotation.clone().invert()
 const segments=thumb.map((_,i)=>{
  const bone=b['RightHandThumb'+(i+1)],child=b['RightHandThumb'+(i+2)]
  return {bone,direction:child.position.clone().applyQuaternion(bone.bindRotation).normalize()}
 })
 let fresh=true,pronation=0,closure=0
 const pleats=[]
 prop.traverse(o=>{if(o.morphTargetInfluences)pleats.push(o.morphTargetInfluences)})
 return {
  reset(){fresh=true},
  // The thumb and wrist turn together. Keep the ivory handle in the
  // valley between the curled proximal and middle finger segments.
  pose({elbow,absolute,local,aim,fanWeight,angle,twirl,grip,dt,first,wind,fold=0}){
   closure=first||fresh?fold:closure+(fold-closure)*(1-Math.exp(-dt*(fold>closure?34:19)))
   for(const v of pleats)v[0]=Math.abs(closure)<.0004?0:closure
   const scale=.86*Math.max(.00001,fanWeight)
   prop.scale.setScalar(scale);prop.visible=fanWeight>.015
   prop.quaternion.copy(fanRotation);prop.rotateY(.51)
   prop.position.copy(grasp).addScaledVector(line,.052*scale)
   const sweep=clamp(angle,-76,112)*rad
   const fan=clamp(fanWeight*2.3,0,1)
   const roll=(-.15+.14*sin(twirl*2.17)-.43*sin(sweep))*fan
   // Aim the thumb edge of the hand, then accommodate the forearm.
   // A limited wrist bend keeps the handle clear of the wrist and sleeve.
   z.set(sin(roll),cos(roll),-.14-.54*sin(sweep*.91)+.11*wind).normalize()
   y.copy(elbow).addScaledVector(z,-clamp(elbow.dot(z),-.39,.39)).normalize()
   x.crossVectors(y,z)
   if(x.lengthSq()<.048){
    tip.set(1,0,0).applyQuaternion(wristFrame)
    x.lerp(tip,.8)
   }
   x.addScaledVector(y,-x.dot(y)).normalize()
   if(x.lengthSq()<.001)x.set(-1,0,0)
   z.crossVectors(x,y).normalize()
   target.setFromRotationMatrix(frame.makeBasis(x,y,z))
   if(fresh||first)wristFrame.copy(target)
   else wristFrame.rotateTowards(target,dt*(fan>.1?10.4:14))
   // Share pronation between radius and wrist. A twist about the forearm
   // shaft preserves the IK wrist position exactly.
   delta.copy(wristFrame).multiply(base)
   rotation.copy(forearm.delta)
   twist.copy(delta).multiply(target.copy(rotation).invert())
   const axisPart=twist.x*elbow.x+twist.y*elbow.y+twist.z*elbow.z
   const sign=twist.w<0?-1:1
   const theta=clamp(2*Math.atan2(axisPart*sign,Math.abs(twist.w)),-2.36,2.36)
   // At ±180° of twist, equivalent quaternions can change sign.
   // Limit the radius rotation independently from the prop's orientation.
   pronation=fresh||first?theta:pronation+clamp(theta-pronation,-dt*12,dt*12)
   fresh=false
   absolute(forearm,twist.setFromAxisAngle(elbow,pronation*.66).multiply(rotation))
   absolute(wrist,delta)
   for(let f=0;f<4;f++){
    const chain='RightHand'+digits[f]
    const load=fan+(1-fan)*(.16+.047*f+.21*grip)
    local(chain+'1',0,(1.5-f)*(1-fan)*4,curl[f][0]*load)
    local(chain+'2',0,0,curl[f][1]*load)
    local(chain+'3',0,0,curl[f][2]*load)
   }
   for(let i=0;i<3;i++){
    const seg=segments[i]
    tip.copy(seg.direction).applyQuaternion(seg.bone.parent.delta)
    z.fromArray(thumb[i]).applyQuaternion(wristFrame)
    aim(seg,tip.lerp(z,fan+.35*grip).normalize())
   }
  }
 }
}
