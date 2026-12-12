import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const $=id=>document.getElementById(id)
function fail(e){
 console.error(e)
 const card=$('loading')
 if(!card)return
 card.innerHTML='<img src="Meshy_preview.png" alt="八神庵姿势全身预览"><span>暂时无法加载 3D 模型　<a href="./">重新加载</a>　<a href="Meshy_preview.png">查看大图</a></span>'
 card.classList.add('fallback')
 document.querySelector('.tip').hidden=true
 $('count').textContent='静态预览'
}
function start(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false})
 const stage=$('stage')
 stage.appendChild(renderer.domElement)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.02,100)
 const controls=new OrbitControls(camera,renderer.domElement)
 controls.minDistance=.52
 controls.maxDistance=10
 const draw=()=>renderer.render(scene,camera)
 controls.addEventListener('change',draw)
 function lighting(color,intensity,x,y,z){
  const l=new T.DirectionalLight(color,intensity)
  l.position.set(x,y,z);scene.add(l)
 }
 scene.add(new T.HemisphereLight(0xfff5ed,0xebbeb3,1.38))
 lighting(0xffefe7,1.65,-3,4,4)
 lighting(0xcedeef,.68,4,2,3)
 lighting(0xffd9ac,2.8,-3,4,-4)
 lighting(0xb4dfff,2.4,4,2,-5)
 function frame(az=0,close=false) {
  const y=close?1.549:0.91
  const distance=close?1.465:Math.max(4.2588,4.19/camera.aspect)
  controls.target.set(0,y,0)
  camera.position.set(distance*Math.sin(az),y+.075,distance*Math.cos(az))
  controls.update()
  draw()
 }
 function fit(){
  camera.aspect=stage.clientWidth/stage.clientHeight
  renderer.setSize(stage.clientWidth,stage.clientHeight)
  camera.updateProjectionMatrix()
  frame()
 }
 window.addEventListener('resize',fit)
 fit()
 new GLTFLoader().load('./IoriYagami_Rigged.glb',g=>{
  const model=g.scene
  scene.add(model)
  const bones={},rest={},base={},wire=[]
  model.traverse(o=>{
   if(o.isBone){
    const name=(o.userData.name||o.name).replace(/^(mixamorig|Custom):?/,'')
    bones[name]=o
    rest[name]=o.quaternion.clone()
   }
   if(o.isMesh){o.frustumCulled=false;wire.push(o.material)}
  })
  const prop=model.getObjectByName('VioletFlame')
  const glow=new T.PointLight(0x9030ff,.17,.52,1.7)
  glow.position.y=.06
  prop.add(glow)
  prop.traverse(o=>{if(o.isMesh)o.material.depthWrite=!o.material.transparent})
  $('prop').onclick=()=>{
   prop.visible=!prop.visible
   $('prop').setAttribute('aria-pressed',prop.visible)
   draw()
  }
  const helper=new T.SkeletonHelper(model)
  helper.material.depthTest=false
  helper.material.depthWrite=false
  helper.material.transparent=true
  helper.material.vertexColors=false
  helper.material.color.setHex(0x79f9ff)
  helper.material.toneMapped=false
  helper.renderOrder=100
  helper.visible=false
  scene.add(helper)
  const axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0),axisZ=new T.Vector3(0,0,1)
  function rotate(b,axis,degrees){
   const p=b.parent.getWorldQuaternion(new T.Quaternion())
   const local=axis.clone().applyQuaternion(p.invert())
   b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(local,T.MathUtils.degToRad(degrees)))
  }
  function pose(n){
   for(const [key,bone] of Object.entries(bones)) bone.quaternion.copy(rest[key])
   if(n) {
    const attack=n===2
    for(const [name,s] of [['Left',1],['Right',-1]]){
     const high=attack&&s<0
     rotate(bones[name+'Arm'],axisZ,s*(high?-47:attack?-62:-35))
     rotate(bones[name+'Arm'],axisY,-s*(high?31:15))
     rotate(bones[name+'ForeArm'],axisZ,s*(high?63:7))
     rotate(bones[name+'ForeArm'],axisY,-s*(high?45:12))
     rotate(bones[name+'Hand'],axisZ,s*(high?10:-11))
     for(const part of ['Index','Middle','Ring','Pinky']) {
      rotate(bones[name+'Hand'+part+'1'],axisZ,-s*(high?23:11))
      rotate(bones[name+'Hand'+part+'2'],axisZ,-s*(high?21:9))
     }
    }
    if(attack){rotate(bones.Head,axisX,8);rotate(bones.Spine2,axisY,-9)}
   }
   prop.quaternion.copy(prop.parent.getWorldQuaternion(new T.Quaternion()).invert())
   for(const [key,bone] of Object.entries(bones)) base[key]=bone.quaternion.clone()
   for(const b of document.querySelectorAll('[data-pose]'))b.setAttribute('aria-pressed',b.dataset.pose==n)
   $('turn').value=0
   $('angle').textContent='0°'
   draw()
  }
  for(const b of document.querySelectorAll('[data-pose]')) b.onclick=()=>pose(Number(b.dataset.pose))
  $('turn').oninput=e=>{
   const value=+e.target.value
   const h=bones.Head
   h.quaternion.copy(base.Head)
   rotate(h,axisY,value)
   $('angle').textContent=value+'°'
   draw()
  }
  $('bone').onclick=()=>{
   helper.visible=!helper.visible
   $('bone').setAttribute('aria-pressed',helper.visible)
   draw()
  }
  $('wire').onclick=()=>{
   const v=$('wire').getAttribute('aria-pressed')!=='true'
   for(const m of wire)m.wireframe=v
   $('wire').setAttribute('aria-pressed',v)
   draw()
  }
  $('front').onclick=()=>frame()
  $('back').onclick=()=>frame(Math.PI)
  $('bust').onclick=()=>frame(-.15,true)
  $('loading').remove()
  $('panel').disabled=false
  $('count').textContent=Object.keys(bones).length+' 根骨骼'
  pose(2)
  frame()
 },e=>{
  const total=e.total||31156168
  const pct=Math.min(Math.floor(100*e.loaded/total),100)
  $('loading').textContent=pct<100?'正在载入模型　'+pct+'%':'正在准备骨骼与材质…'
 },fail)
}
try{start()}catch(e){fail(e)}
