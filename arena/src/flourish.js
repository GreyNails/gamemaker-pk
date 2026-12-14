import {T,sin,cos,tau,pi} from './art.js'
import {ramp} from './duel.js'
const V=T.Vector3,silver=new T.Color('#eedaff'),lemon=new T.Color('#fff0a4')
// Use the hands of the posing rig, including a left-facing 2P, as effect origins.
export function flourish(f,actors,cam,lens,fx,reduced){
 const cut=f.transform||f.intro
 if(!cut)return
 const p=f.players[cut.i],d=p.dir,a=actors[p.i].anchors,t=cut.t,change=!!f.transform
 const star=p.c===1,buff=p.phase===2
 const size=change?1.45:1,phase=t/size
 const push=ramp(phase,0,.23)*(1-ramp(phase,.77,1))
 const x=p.x,y=p.y,color=p.c>=3?p.def.color:star?(buff?'#ff903c':'#49f2ff'):'#b25aff'
 const center=new V(x+d*(star?.07:.114),y+(change?.852:star?.96:1.239),.056)
 if(!reduced){
  const old=cam.quaternion.clone(),ratio=Math.max(1,1.58/cam.aspect)
  const boom=p.c>=3?2.64:change?3.59:star?(buff?3.43:2.98):2.19
  const turn=(change?.87:star?.82:1.09)-phase*.51
  const pos=new V(sin(turn)*d,star?-.104:.12-.36*phase,cos(turn)).multiplyScalar(boom*ratio*(1-.117*push)).add(center)
  cam.position.lerp(pos,push)
  cam.lookAt(center);cam.rotateZ(d*(star?-.042:.082)*sin(phase*pi))
  cam.quaternion.slerp(old,1-push)
  cam.updateMatrixWorld(true)
  lens.dist+=(center.distanceTo(cam.position)-lens.dist)*push
  lens.point.copy(center).project(cam)
  lens.intro=.89*push;lens.color.set(color)
 }
 if(change)return
 const peak=ramp(t,0,.41)*(1-ramp(t,.95,1))
 const lead=star?a.right:a.left
 fx.flash(lead.x,lead.y,lead.z+.35,color,.54*peak)
 if(p.c>=3){
  for(let j=0;j<2;j++)fx.brush.stroke(24,.018+j*.021,j?color:'#fffbd7',peak*.68,u=>{
   const theta=t*6+u*4+j*pi;return {x:x+.74*cos(theta),y:y+.33+u*1.44,z:.74*sin(theta)}
  })
  return
 }
 if(star){
  for(let i=0;i<32;i++){
   const u=(t*1.2+i*.618)%1,theta=i*4.5+d*4*u,r=.22+.89*u,z=sin(theta)*r
   const s=.036+.154*(i%6)/6
   fx.lit.put(x+r*cos(theta),y+.22+u*1.81,z,s,s,theta,buff?0:4,lemon,peak*(.4+.5*sin(pi*u)))
  }
  for(const side of [-1,1]){
   const h=side===-1?a.right:a.left
   for(let j=0;j<3;j++)fx.brush.stroke(22,.018+j*.018,j===2?'#fffbd7':color,.73*peak,u=>{
    const angle=side*(4.7*t+4*u+j*.74),radius=(.27+.18*j)*(1-u)
    return {x:h.x+cos(angle)*radius,y:h.y-.86*(1-u)**1.4,z:h.z+sin(angle)*radius}
   })
  }
 }else{
  for(let j=0;j<7;j++)fx.brush.stroke(25,j%3?.047:.019,j%3?color:'#f6cfff',peak*.76,u=>{
   const angle=t*7+u*5.7+j*1.42,r=(.027+j*.015)*(.75+.4*sin(pi*u))
   return {x:lead.x+r*cos(angle)*d+d*u*.117,y:lead.y+u*(.13+j*.048),z:lead.z+sin(angle)*r}
  })
  for(let i=0;i<33;i++){
   const h=(i*.62+t*1.1)%1,angle=i*7+t*4,r=(1-h)*.64,s=.054*h
   fx.lit.put(lead.x+r*cos(angle),lead.y+r*sin(angle),lead.z+sin(angle*3)*r,s,s,.1,1,silver,peak*h)
  }
  // The broken crescent closes behind the shoulders before the release.
  for(let j=0;j<4;j++)fx.brush.stroke(42,j===1?.093:.026,j%2?color:'#f0b3ff',peak*.76,u=>{
   const th=-.61+u*(pi*1.49+1.4*t)+j*.079,rad=.72+.032*j
   return {x:x+d*cos(th)*rad,y:y+1.09+sin(th)*rad,z:-.48+.37*sin(th)}
  })
 }
}
