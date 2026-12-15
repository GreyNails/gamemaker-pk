import {dress,fabricSolver} from './fabric.js'
import {plume} from './plume.js'
import {makeRig} from './rig.js'
import {T,group,oval,cyl,rod,ring,glow,add,pi,sin,soft,paint,batch,seedRandom} from './art.js'
import {asset,roster,colors} from './data.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
const loader=new GLTFLoader,models={}
export function preload(ids){
 const load=id=>models[id]??=loader.loadAsync(asset('./media/'+id+'.glb')).catch(e=>{delete models[id];throw e})
 return Promise.all([...new Set(ids.flatMap(c=>c===1?['star','star2']:[roster[c].id]))].map(load))
}
export function ball(p,r=.14){
 const b=group(p)
 oval(b,'#ff6a11',0,0,0,r)
 for(let i=0;i<3;i++)ring(b,'#311122',0,0,0,r,.026*r).rotation.y=pi*i/3
 ring(b,'#39142b',0,0,0,r,.025*r,true)
 return b
}
let silkFan
function fan(p){
 if(silkFan){const copy=silkFan.clone();p.add(copy);return copy}
 const a=group(p),base=group(a)
 a.name='PlumSilkFan'
 const map=paint(1024,320,c=>{
  const g=c.createLinearGradient(0,0,0,320)
  for(const [k,col] of [[0,'#b33658'],[.09,'#eb8f98'],[.39,'#f6c3b3'],[.79,'#ffebce'],[1,'#e19988']])g.addColorStop(k,col)
  c.fillStyle=g;c.fillRect(0,0,1024,320)
  const r=seedRandom(9851)
  function branch(x,y,a,l,w,n){
   const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l
   c.lineCap='round';c.strokeStyle=w>4?'#6b2831':'#87323a';c.lineWidth=w
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(u-x)*.42,y+(v-y)*.56+10*(r()-.5),u,v);c.stroke()
   if(n<4){
    for(let j=0;j<3;j++){
     c.save();c.translate(u+32*(r()-.5),v+30*(r()-.5));c.rotate(6*r())
     const rad=3+r()*9
     c.fillStyle=['#af2550','#c74251','#fff4d9','#ffede3'][Math.floor(r()*4)]
     for(let i=0;i<5;i++){c.rotate(2*pi/5);c.beginPath();c.ellipse(rad*.92,0,rad,rad*.68,.2,0,pi*2);c.fill()}
     c.fillStyle='#f5bd5c';c.beginPath();c.arc(0,0,.51*rad,0,pi*2);c.fill();c.restore()
    }
   }
   if(n>0){
    branch(u,v,a+(r()-.5)*.84,l*.79,w*.67,n-1)
    if(n>1)branch(u,v,a+(n%2?1:-1)*(.59+r()*.71),l*.59,w*.47,n-2)
   }
  }
  branch(-25,286,-.285,166,13,7);branch(1030,135,3.07,88,6,6)
  for(let i=0;i<1850;i++){
   c.fillStyle='rgba(255,237,179,'+r()*.6+')';c.fillRect(r()*1024,r()*320,1+r()*3,1+r()*2)
  }
  for(const y of [2,11,21,299,313]){
   c.fillStyle='#ffdb86';c.fillRect(0,y,1024,y===11?6:2)
  }
 })
 const g=new T.BufferGeometry(),pos=[],uv=[],indices=[],count=32
 const gold='#d59b50'
 for(let i=0;i<=count;i++){
  const u=i/count,ang=(u-.5)*2.13,x=sin(ang),y=Math.cos(ang),z=i%2?-.029:.029
  for(const r of [.109,.337]){
   pos.push(x*r,y*r,z*r);uv.push(u,r>.2?1:0)
  }
  const j=i*2
  if(i<count)indices.push(j,j+2,j+1,j+2,j+3,j+1)
  if(i%2===0){
   const edge=i===0||i===count
   rod(base,edge?'#601d2f':gold,[0,-.012,0],[x*(edge?.34:.148),y*(edge?.34:.148),edge?.0098:.0043],edge?.006:.0034,edge?.0048:.0015)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 add(a,g,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.68}))
 // The pin sits above the thumb. The narrow lacquer grip passes through the fist.
 rod(base,'#4c1920',[0,-.104,0],[0,.024,0],.0074,.0086,12)
 for(const y of [-.098,-.091,-.022,-.016])rod(base,gold,[0,y,0],[0,y+.003,0],.0088,.0088,12)
 oval(base,'#722632',0,0,0,.017,.016,.011)
 for(const s of [-1,1]){
  oval(base,gold,0,0,.009*s,.012,.012,.004)
  oval(base,'#82d5cb',0,0,.012*s,.006,.006,.003)
 }
 oval(base,'#6bc0b3',0,-.108,0,.008,.011,.007)
 batch(base)
 // Close the pleats and ribs about their shared pin. The handle and the
 // thumb contact never change length, even when the hand is on the floor.
 a.traverse(o=>{
  if(!o.isMesh)return
  const v=o.geometry.attributes.position,next=v.clone()
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   if(y<.018)continue
   const theta=Math.atan2(x,y),r=Math.hypot(x,y)
   next.setXYZ(i,Math.sin(theta*.063)*r,r*Math.cos(theta*.063),z)
  }
  next.name='Closed'
  o.geometry.morphAttributes.position=[next]
  o.updateMorphTargets()
 })
 silkFan=a
 return a
}
const normalName=b=>b.name.replace(/^(mixamorig|Daiyu|Custom|Robe):?/,'')
// Each echo owns a full pose solver, but all eight share the loaded geometry
// and textures. Their meeting only lasts for a few seconds.
export function echoRig(parent,template,index){
 const root=group(parent),pivot=group(root),obj=clone(template),bones={}
 const mats=[]
 root.name='Vote '+(index+1);pivot.scale.setScalar(roster[0].h/1.82);pivot.add(obj)
 obj.traverse(o=>{
  if(o.isBone)bones[normalName(o)]=o
  if(o.isMesh){
   o.frustumCulled=false;o.castShadow=o.receiveShadow=false
   const color=index%2?0x691447:0x381c69
   o.material=new T.MeshStandardMaterial({map:o.material.map,roughness:.64,transparent:true,emissive:color,emissiveIntensity:.41})
   mats.push(o.material)
  }
 })
 const rig=makeRig(0,index,obj,pivot,root,bones,[],{value:new T.Vector4()},null)
 return {root,rig,mats}
}
// Low-cost radial shell. The rim follows the model in 3D at close camera distances.
function defense(i){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{time:{value:0},level:{value:0},strength:{value:0},tint:{value:new T.Color(colors[i])}},
  vertexShader:`
   varying vec3 facing;
   varying vec3 direction;
   varying vec3 unit;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    unit=position;
    facing=normalMatrix*normal;
    direction=-v.xyz;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   uniform float time,level,strength;
   uniform vec3 tint;
   varying vec3 facing;
   varying vec3 direction;
   varying vec3 unit;
   void main(){
    float rim=1.-clamp(dot(normalize(facing),normalize(direction)),0.,1.);
    float band=pow(max(0.,cos(unit.y*6.+time*5.)),18.);
    float rings=pow(max(0.,cos(rim*52.+time*6.)),12.);
    float alpha=strength*(.035+.52*rim*rim+.17*band*rim+.11*rings*rim);
    vec3 rgb=mix(tint,vec3(1.,.135,.025),1.-smoothstep(.03,.37,level));
    gl_FragColor=vec4(rgb+vec3(.67)*pow(rim,4.),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 return material
}
// Sample the ear, collar and hem in the bind pose, then follow each anchor's
// bone. Segment lengths are evaluated from the pose, including in replays.
function earphones(pivot,bones){
 const wire=group(pivot),white='#f0f0e9',up=new T.Vector3(0,1,0)
 const points=[],edges=[],dir=new T.Vector3(),inverse=new T.Matrix4()
 function pin(name,x,y,z,slack=0){
  const bone=bones[name],at=new T.Vector3(x,y,z)
  const local=bone.worldToLocal(at.clone().applyMatrix4(pivot.matrixWorld))
  points.push({bone,local,at,slack})
  return at
 }
 function cable(a,b,r=.0022){edges.push({a,b,tube:cyl(wire,white,0,0,0,r,r,1,5)})}
 const join=pin('Spine2',.012,1.292,.128,.007)
 for(const sign of [-1,1]){
  const ear=pin('Head',sign*.092,1.595,.017)
  const stem=pin('Head',sign*.094,1.559,.023)
  const neck=pin('Neck',sign*.086,1.464,.071,.006)
  const collar=pin('Spine2',sign*.067,1.373,.109,.009)
  points.find(pt=>pt.at===ear).bud=oval(wire,white,0,0,0,.012,.014,.011)
  cable(ear,stem,.005);cable(stem,neck);cable(neck,collar);cable(collar,join)
 }
 const chest=pin('Spine1',.022,1.144,.144,.012)
 const hem=pin('Spine',.069,1.019,.147,.019)
 const loop=pin('Hips',.119,.895,.151,.017)
 cable(join,chest);cable(chest,hem);cable(hem,loop);cable(loop,pin('Hips',.17,.921,.063))
 return t=>{
  inverse.copy(pivot.matrixWorld).invert()
  for(const pt of points){
   pt.at.copy(pt.local).applyMatrix4(pt.bone.matrixWorld).applyMatrix4(inverse)
   pt.at.x+=pt.slack*sin(4.32*t-pt.at.y*5)
   if(pt.bud)pt.bud.position.copy(pt.at)
  }
  for(const {a,b,tube} of edges){
   tube.position.lerpVectors(a,b,.5)
   tube.scale.y=dir.subVectors(b,a).length()
   tube.quaternion.setFromUnitVectors(up,dir.normalize())
  }
 }
}

export async function actor(scene,c,i){
 const def=roster[c],root=group(scene)
 async function variant(id,height){
  const pivot=group(root),template=(await models[id]).scene,obj=clone(template)
  pivot.scale.setScalar(height/[1.82,1.4,1.68,1.91,1.84,1.78][c]);pivot.add(obj)
  const capsules=Array.from({length:6},()=>new T.Vector3()),bones={},gravity={value:new T.Vector4()}
  obj.traverse(o=>{if(o.isBone)bones[normalName(o)]=o})
  const solver=c===1?null:fabricSolver(bones,pivot)
  obj.traverse(o=>{
   if(o.isSkinnedMesh){
    o.frustumCulled=false
    if(solver)dress(o,gravity,capsules,solver)
   }
   if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true
  })
  const prop=c===2?fan(bones.RightHand):c===3?plume(bones.RightHand):null
  const rig=makeRig(c,i,obj,pivot,root,bones,capsules,gravity,prop)
  const phones=c===5?earphones(pivot,bones):null
  const held=c===4?ball(root,.125):null
  return {pivot,rig,solver,template,held,phones,reset(){rig.reset();solver?.reset()}}
 }
 const normal=await variant(def.id,def.h),power=c===1?await variant('star2',1.77):null
 let active=normal
 if(power)power.pivot.visible=false
 function reset(){normal.reset();power?.reset()}
 const shadow=add(root,new T.PlaneGeometry(2,1.16),new T.MeshBasicMaterial({map:soft,color:'#130e23',transparent:true,opacity:.84,depthWrite:false}),0,.01,0);shadow.rotation.x=-pi/2
 // A narrow, moving contact shadow complements the light's cast shadow.
 // Feet detach on takeoff. Hands and head pick up the weight in a fall.
 const shade=['leftFoot','rightFoot','left','right','head'].map((part,n)=>{
  const mesh=add(root,shadow.geometry,shadow.material.clone())
  mesh.rotation.x=-pi/2
  mesh.visible=false
  return {part,mesh,n}
 })
 const marker=ring(root,'!'+colors[i],0,.024,0,.495,.016,true)
 const charge=ring(root,'!'+def.color,0,.035,0,.615,.031,true)
 const shell=oval(root,defense(i),0,def.h*.46,0,.91,def.h*.55,.91)
 const halo=glow(root,def.color,0,.74,-.21,2.45)
 function update(p,time,dt,portrait=false){
  root.visible=(!!p.lives||p.defeated===true)&&!p.out
  if(!root.visible){reset();return}
  const form=power&&p.phase===2?power:normal
  if(form!==active){
   active.pivot.visible=false;active=form;active.pivot.visible=true
   if(!p.transformTime)active.reset()
   const index=root.children.indexOf(active.pivot)
   root.children[index]=root.children[0];root.children[0]=active.pivot
  }
  // Prime the incoming skeleton before the ocean flash conceals the silhouette change.
  if(power&&p.transformTime!=null&&form===normal)power.rig.update(p,time,dt,portrait)
  active.rig.update(p,time,dt,portrait)
  active.solver?.update(time,dt)
  active.phones?.(time)
  if(active.held){
   const ball=active.held
   ball.visible=portrait
   if(portrait){
    root.worldToLocal(ball.position.copy(active.rig.anchors.left))
    ball.position.y-=.102
    ball.position.z+=.069
    ball.rotation.y=time*.37
   }
  }
  const air=p.ground<0,breathe=sin(time*3.6+i)
  const guard=p.guard,superMove=p.move?.k===6,hit=p.state==='hit'
  shadow.visible=!air;marker.visible=!air;charge.visible=p.charge>0||p.energy>=100
  const down=p.downAge==null?0:p.defeated?1:Math.max(0,Math.min(1,(.57-p.downAge)/.28))
  shadow.scale.set(1+down*.69,1+down*.35,1)
  if(p.walk!=null&&!portrait){
   for(const {part,mesh,n} of shade){
    const at=active.rig.anchors[part]
    const h=Math.max(0,at.y-(n<2?.065:c===1?.176:n===4?.134:.035))
    mesh.visible=h<.33&&p.ground<=0&&Math.abs(at.z)<1.8
    if(!mesh.visible)continue
    const size=(n<2?.321:n===4?.441:c===1?.46:.26)+h*.62
    mesh.scale.set(size,size,1)
    mesh.position.set(at.x-root.position.x,.013-root.position.y,at.z-root.position.z)
    mesh.material.opacity=.89*(1-h/.33)**2
   }
  }
  charge.scale.setScalar(1+.06*breathe+p.charge*.33)
  shell.visible=!portrait&&!superMove&&p.downAge==null&&!p.defeated&&!!(guard||p.buff||p.inv>.27)
  if(shell.visible){
   const uniforms=shell.material.uniforms
   uniforms.time.value=time
   uniforms.level.value=guard?p.shield*.01:1
   uniforms.strength.value=guard?1.15:.52
   shell.scale.set(.91,def.h*.55,.91).multiplyScalar(guard?.91+.13*uniforms.level.value+.08*Math.exp(-19*p.guardTime):1)
  }
  halo.material.opacity=superMove?.27:hit?.28:p.mark?.45:p.charge*.46
  halo.material.color.set(p.mark?'#a133ff':def.color)
  if(portrait)shadow.visible=marker.visible=charge.visible=halo.visible=false
 }
 return {root,template:normal.template,get anchors(){return active.rig.anchors},decorations:[marker,charge],reset,update,dispose(){
  root.removeFromParent()
  root.traverse(o=>{
   if(o.isSkinnedMesh){o.skeleton.dispose();o.customDepthMaterial?.dispose();if(c!==1)o.material.dispose()}
  })
  for(const {mesh} of shade)mesh.material.dispose()
  halo.material.dispose();shell.material.dispose();shadow.material.dispose();shadow.geometry.dispose()
 }}
}
