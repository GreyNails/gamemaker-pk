import {T} from './art.js'

// The hanging panels lag behind their own attachment, in world coordinates.
// The second sample trails the first, so a cuff continues moving after a stop.
export function fabricSolver(bones,pivot){
 const joints=['RightSleeve','LeftSleeve','Hips','Hips'].map((name,i)=>({
  node:bones[name]||bones[name.replace('Sleeve','ForeArm')]||bones.Hips,origin:new T.Vector3(i>1?(i===2?-.12:.12):0,0,0),
  at:new T.Vector3(),near:new T.Vector3(),end:new T.Vector3(),
  v1:new T.Vector3(),v2:new T.Vector3()
 }))
 const offsets=Array.from({length:8},()=>new T.Vector3())
 const inverse=new T.Quaternion(),accel=new T.Vector3(),distance=new T.Vector3()
 const step=(mass,v,goal,rest,k,damping,limit,dt)=>{
  accel.subVectors(goal,mass)
  v.addScaledVector(accel,k*dt).multiplyScalar(Math.exp(-damping*dt))
  mass.addScaledVector(v,dt)
  distance.subVectors(mass,rest)
  if(distance.lengthSq()>limit*limit){
   distance.normalize()
   mass.copy(rest).addScaledVector(distance,limit)
   v.addScaledVector(distance,-Math.max(0,distance.dot(v)))
  }
 }
 const normal=new T.Vector3(0,1,0)
 let fresh=true,previous=-1
 return {offsets,normal,reset(){fresh=true},update(time,dt){
  if(!fresh&&previous===time)return
  if(!fresh&&time>previous&&time-previous<.167)dt=time-previous
  previous=time
  const steps=Math.ceil(Math.min(.1,dt)*120)||1,h=Math.min(.1,dt)/steps
  inverse.copy(pivot.quaternion).invert()
  normal.set(0,1,0).applyQuaternion(inverse)
  for(let i=0;i<4;i++){
   const a=joints[i],sleeve=i<2
   a.at.copy(a.origin).applyMatrix4(a.node.matrixWorld)
   if(fresh||a.at.distanceToSquared(a.near)>.7){
    a.near.copy(a.at);a.end.copy(a.at);a.v1.setScalar(0);a.v2.setScalar(0)
   }
   for(let n=0;n<steps;n++){
    step(a.near,a.v1,a.at,a.at,sleeve?270:215,19,sleeve?.108:.084,h)
    step(a.end,a.v2,a.near,a.at,sleeve?128:107,12,sleeve?.189:.159,h)
   }
   for(let j=0;j<2;j++){
    const v=offsets[i*2+j]
    v.subVectors(j?a.end:a.near,a.at).applyQuaternion(inverse).divideScalar(pivot.scale.x)
    v.addScaledVector(normal,-v.dot(normal)*(sleeve?.66:.82))
   }
  }
  fresh=false
 }}
}
const head=`
attribute vec4 _gravity_weight;
uniform vec4 motion;
uniform vec3 floorUp;
uniform vec3 joints[6];
uniform vec3 drift[8];
varying float fabricArea;
varying float tuck;
vec3 repel(vec3 p, vec3 a, vec3 b, float r, float mask){
 vec3 axis=b-a;
 vec3 d=p-a-axis*clamp(dot(p-a,axis)/max(dot(axis,axis),.0001),0.,1.);
 float len=max(.0001,length(d));
 return p+(d/len)*min(.071,max(0.,r-len))*mask;
}`
const body=`
 vec4 cloth=_gravity_weight;
 float w=cloth.x;
 float sleeve=cloth.y,skirt=cloth.z;
 float side=step(0.,position.x);
 float edge=sign(position.x);
 fabricArea=clamp(sleeve+skirt+cloth.w,0.,1.);
 tuck=0.;
 if(w>.001){
  float farEdge=smoothstep(.21,.96,w);
  vec3 lag=mix(mix(drift[0],drift[2],side),mix(drift[1],drift[3],side),farEdge)*sleeve;
  lag+=mix(mix(drift[4],drift[6],side),mix(drift[5],drift[7],side),farEdge)*skirt;
  float flow=motion.x*(4.2+side*.42)-position.y*8.4;
  float plane=sleeve*(position.x*41.+position.z*17.)+skirt*atan(position.x,position.z+.00001)*12.;
  float crease=sin(plane+.41*sin(flow+position.x*6.)+lag.z*8.);
  float flutter=sin(flow+position.z*13.+plane*.36);
  tuck=crease*w;
  float rip=.012*flutter+.01*crease+.007*sin(flow*1.42+position.x*11.);
  vec2 outward=normalize(vec2(position.x*.72,position.z+.002)+vec2(.0001,0.));
  transformed+=lag*w*.77;
  transformed.xz+=w*(skirt*outward*(.017+rip)+sleeve*vec2(edge*.009,rip*1.3));
  transformed.z+=w*(motion.y*.65+cloth.w*flutter*.013);
  transformed+=floorUp*w*(-motion.z+.008*flutter+.024*farEdge*length(lag)*3.);
  if(sleeve>.0)transformed=repel(transformed,joints[0],joints[1],.199,sleeve);
  if(skirt>.0){
   transformed=repel(transformed,joints[2],joints[3],.105,skirt);
   transformed=repel(transformed,joints[4],joints[5],.105,skirt);
   // Redirect excess cloth along the floor instead of collapsing all rings into a line.
   float press=max(0.,.016-motion.w-dot(transformed,floorUp));
   transformed.xz+=outward*min(.08,press*.78)*skirt;
   transformed+=floorUp*(press*skirt*.87);
  }
 }
 transformed+=floorUp*max(0.,.006-motion.w-dot(transformed,floorUp));
`
export function dress(mesh,motion,joints,solver){
 if(!mesh.geometry.hasAttribute('_gravity_weight'))throw Error('Missing garment weights')
 const deform=shader=>{
  Object.assign(shader.uniforms,{motion,joints:{value:joints},drift:{value:solver.offsets},floorUp:{value:solver.normal}})
  shader.vertexShader=head+'\n'+shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+body)
 }
 const fabric=mesh.material=mesh.material.clone()
 fabric.onBeforeCompile=shader=>{
  deform(shader)
  shader.fragmentShader='varying float fabricArea; varying float tuck;\n'+shader.fragmentShader
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor*=1.-fabricArea;
    roughnessFactor=mix(roughnessFactor,.89+.04*tuck,fabricArea);
    diffuseColor.rgb*=1.+.052*tuck;`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 folded=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    folded*=sign(dot(normal,folded));
    normal=normalize(mix(normal,folded,.21*fabricArea));`)
 }
 const depth=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=deform
}
