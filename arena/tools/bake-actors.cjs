// node tools/bake-actors.cjs /tmp/lin-bake
// One 60 Hz source clock for both rigs, the willow and the eleven camera cuts.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const output=path.resolve(process.argv[2]||'bake-cache'),arena=path.resolve(__dirname,'..')
fs.mkdirSync(output,{recursive:true})

async function bake(){
 const scene=new T.Scene(),fps=60,k=6
 const f=new Fight({stage:0,lives:1,slots:[{char:2},{char:0}],seed:42})
 const move=f.players[0].def.moves[k]
 const meta={move,rate:fps,frames:LENGTH,actors:[],camera:[],tree:[],cuts:[],shapes:{}}
 const camera=new T.PerspectiveCamera(36,16/9,.1,100)
 const cine=new Cinema(scene),courtScene=new T.Scene(),zone=await court(courtScene)
 const lake=zone.root.children.find(o=>o.material?.uniforms?.frame)
 const lens={point:new T.Vector3(),origin:new T.Vector3(),color:new T.Color()}
 const fx={flash(){},brush:{stroke(){}},lit:{put(){}}}
 const tracks=[],actors=[]
 await preload([2,0])
 for(const p of f.players){
  const a=await actor(scene,p.c,p.i),pivot=a.root.children[0],nodes=[]
  actors.push(a)
  const id=p.def.id,prefix=id==='lin'?'Daiyu':'Iori'
  pivot.name=prefix+'_Root'
  pivot.traverse(o=>{
   if(!o.name)o.name=prefix+'_Part'+nodes.length
   nodes.push({o,bind:[o.position.clone(),o.quaternion.clone(),o.scale.clone()],samples:[[],[],[]]})
  })
  // Trace the wrist, fingers and planted limbs through the entire performance.
  const joints=nodes.filter(({o})=>o.isBone&&/(Hips|Head|LeftHand|RightHand|LeftFoot|RightFoot|LeftForeArm|RightForeArm|RightHand(Index|Middle|Ring|Pinky|Thumb)[123])$/.test(o.name))
  const fan=pivot.getObjectByName('PlumSilkFan')
  const record={id,name:p.def.name,checks:[]}
  if(fan)record.fan=[]
  meta.actors.push(record)
  tracks.push({p,a,pivot,nodes,joints,record,fan})
 }
 async function write(name,input){
  const bytes=new Uint8Array(input.buffer||input,input.byteOffset||0,input.byteLength)
  for(let i=0;i<bytes.length;i+=524288){
   let str=''
   for(let j=i;j<Math.min(i+524288,bytes.length);j+=8192)str+=String.fromCharCode(...bytes.subarray(j,j+8192))
   await writeChunk(name,btoa(str),i)
  }
 }
 // Sample the actual game vertex shaders through transform feedback. Grove
 // shapes remain independent of the full-rate rigid root motion in Blender.
 const gl=document.createElement('canvas').getContext('webgl2')
 if(!gl)throw Error('WebGL 2 required for the willow vertex bake')
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  return s
 }
 function buffer(target,usage,bytes){
  const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,bytes,usage);return b
 }
 function capture(part){
  const input={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:''}
  part.material.onBeforeCompile(input)
  const pg=gl.createProgram()
  const vs=['#version 300 es','precision highp float;','in vec3 position; out vec3 baked;',
   ...Object.keys(part.material.defines).map(x=>'#define '+x+' 1'),
   input.vertexShader.replaceAll('attribute ','in ').replace('varying float','out float').replace(' vec3 transformed=position;', 'void main(){vec3 transformed=position;'),
   'baked=transformed;gl_Position=vec4(baked,1.);}'].join('\n')
  gl.attachShader(pg,shader(gl.VERTEX_SHADER,vs))
  gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 result;void main(){result=vec4(1.);}'))
  gl.transformFeedbackVaryings(pg,['baked'],gl.SEPARATE_ATTRIBS);gl.linkProgram(pg)
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg))
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const att=part.geometry.attributes
  for(const name of ['position','centre','pendant','timing']){
   const i=gl.getAttribLocation(pg,name);if(i===-1)continue
   buffer(gl.ARRAY_BUFFER,gl.STATIC_DRAW,att[name].array)
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,att[name].itemSize,gl.FLOAT,false,0,0)
  }
  const n=att.position.count
  const result=buffer(gl.TRANSFORM_FEEDBACK_BUFFER,gl.STREAM_READ,n*12)
  return ()=>{
   gl.useProgram(pg);gl.bindVertexArray(vao)
   for(const [name,{value}] of Object.entries(input.uniforms)){
    const loc=gl.getUniformLocation(pg,name)
    if(value.isVector3)gl.uniform3f(loc,value.x,value.y,value.z)
    else gl.uniform1f(loc,value)
   }
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,result);gl.enable(gl.RASTERIZER_DISCARD)
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,n);gl.endTransformFeedback()
   const data=new Float32Array(n*3)
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data)
   gl.disable(gl.RASTERIZER_DISCARD)
   if(gl.getError()||!data.every(Number.isFinite))throw Error('Invalid tree sample '+part.name)
   return data
  }
 }
 const parts=cine.tree.art.children.map(o=>({o,grab:capture(o),name:o.name.split(' / ')[1]}))
 const shapeFrames=[125,130,135,139,142,146,150,154,158,163,169,178,193,213,229,238,245,250,256,261,266,271,276,282,288,293,298,303,310,313]
 const frames=Array.from({length:LENGTH},(_,i)=>i/fps)
 f.begin(f.players[0],k)
 for(let frame=0;frame<LENGTH;frame++){
  if(frame)f.update()
  if(f.movie.n!==frame)throw Error('Timeline drift')
  for(const {p,a,pivot,nodes,joints,record,fan} of tracks){
   a.update(p,f.movie.t,1/fps)
   record.checks.push([frame,joints.map(({o})=>[o.name,...o.getWorldPosition(new T.Vector3()).toArray()])])
   if(fan&&fan.visible){
    // Include the pin, end of the lacquer handle, and an outer rib.
    record.fan.push([frame,[[0,0,0],[0,-.104,0],[.29,.17,0]].map(v=>fan.localToWorld(new T.Vector3(...v)).toArray())])
   }
   for(const {o,samples:[pos,rot,scl]} of nodes){
    const v=o.position,h=a.root.position
    if(o===pivot)pos.push(v.x+h.x,v.y+h.y,v.z+h.z)
    else pos.push(v.x,v.y,v.z)
    const q=o.quaternion,n=rot.length
    const sign=n&&q.x*rot[n-4]+q.y*rot[n-3]+q.z*rot[n-2]+q.w*rot[n-1]<0?-1:1
    rot.push(q.x*sign,q.y*sign,q.z*sign,q.w*sign)
    if(!o.visible)scl.push(.00001,.00001,.00001)
    else scl.push(o.scale.x,o.scale.y,o.scale.z)
   }
  }
  cine.update(f,actors,camera,lens,fx);zone.update(f.movie.t,null,camera)
  const root=cine.tree.root
  if(cine.shot!==meta.cuts.at(-1)?.[1])meta.cuts.push([frame,cine.shot])
  meta.camera.push([...camera.position.toArray(),...camera.quaternion.toArray(),lens.dist,camera.fov,...lake.material.uniforms.frame.value.toArray()])
  meta.tree.push([...root.position.toArray(),...root.quaternion.toArray(),cine.tree.art.visible?1:0])
  if(shapeFrames.includes(frame))for(const {o,grab,name} of parts){
   if(!o.visible||!cine.tree.art.visible)continue
   await write(name+'-'+frame+'.bin',grab())
   ;(meta.shapes[name]??=[]).push(frame)
  }
 }
 const exportGLB=async (name,src,animations=[])=>{
  src.updateMatrixWorld(true)
  const glb=await new GLTFExporter().parseAsync(src,{binary:true,animations,trs:true,onlyVisible:false})
  await write(name+'.glb',glb)
 }
 for(const {p,pivot,nodes,record} of tracks){
  const channels=[]
  for(const {o,bind,samples} of nodes){
   samples.forEach((values,i)=>{
    const prop=['position','quaternion','scale'][i],n=i===1?4:3
    const rest=bind[i].toArray()
    if(!values.every(Number.isFinite))throw Error('Invalid channel '+o.name)
    if(!values.every((x,j)=>Math.abs(x-rest[j%n])<1e-6)){
     const Track=i===1?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
     channels.push(new Track(o.uuid+'.'+prop,frames,values))
    }
    o[prop].copy(bind[i])
   })
   o.visible=true
  }
  const src=new T.Scene();src.add(pivot)
  await exportGLB(record.id,src,[new T.AnimationClip(p.def.name+' '+move,-1,channels)])
 }
 const treeScene=new T.Scene()
 for(const {o} of parts){
  treeScene.add(o)
  for(const attr of ['centre','pendant','timing'])o.geometry.deleteAttribute(attr)
  o.visible=true;o.material.transparent=false
 }
 await exportGLB('tree',treeScene)
 // Keep the original railings, lanterns, inlays and static paving stones.
 const courtMeshes=new T.Scene()
 for(const o of zone.root.children.slice()){
  if(o.isGroup)courtMeshes.add(o)
  else if(o.isInstancedMesh){
   const mat=o.material.clone();mat.vertexColors=true;mat.bumpMap=null
   const list=[],matrix=new T.Matrix4(),color=new T.Color()
   for(let j=0;j<o.count;j++){
    o.getMatrixAt(j,matrix);o.getColorAt(j,color)
    if(matrix.elements[13]>.1)continue
    const g=o.geometry.clone().applyMatrix4(matrix),arr=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<arr.length;i+=3)color.toArray(arr,i)
    g.setAttribute('color',new T.BufferAttribute(arr,3));list.push(g)
   }
   const mesh=new T.Mesh(mergeGeometries(list),mat);mesh.name=o.count>500?'花瓣':'青石'
   courtMeshes.add(mesh)
  }
 }
 await exportGLB('court',courtMeshes)
 return meta
}

const code=require('esbuild').buildSync({
 stdin:{resolveDir:arena,contents:[
  "import * as T from 'three'",
  "import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'",
  "import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'",
  "import {Fight} from './src/fight.js'",
  "import {LENGTH} from './src/duel.js'",
  "import {actor,preload} from './src/actors.js'",
  "import {Cinema} from './src/cinema.js'",
  "import {court} from './src/court.js'",
  'window.bake='+bake.toString()
 ].join('\n')},write:false,bundle:true,target:'es2020',nodePaths:[process.env.NODE_PATH].filter(Boolean)
}).outputFiles[0].text

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-proxy-server']})
 try{
  const page=await browser.newPage()
  await page.exposeFunction('writeChunk',(name,bytes,offset)=>{
   if(!/^[a-z]+(?:-\d+)?\.(?:glb|bin)$/.test(name))throw Error('Invalid file name')
   const target=path.join(output,name),data=Buffer.from(bytes,'base64')
   if(!offset)fs.writeFileSync(target,data)
   else{
    if(fs.statSync(target).size!==offset)throw Error('Bake transfer incomplete')
    fs.appendFileSync(target,data)
   }
  })
  await page.route('http://studio/**',async route=>{
   const url=new URL(route.request().url()).pathname
   if(url==='/')await route.fulfill({body:'<!doctype html><script src="bake.js"></script>',contentType:'text/html'})
   else if(url==='/bake.js')await route.fulfill({body:code,contentType:'application/javascript'})
   else if(['/media/lin.glb','/media/iori.glb','/media/court.jpg'].includes(url))await route.fulfill({path:path.join(arena,'dist',url)})
   else await route.abort()
  })
  page.on('pageerror',err=>console.error(err))
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,260))})
  await page.goto('http://studio/')
  const record=await page.evaluate(()=>window.bake())
  fs.writeFileSync(path.join(output,'duel.json'),JSON.stringify(record))
  console.log(record.move,record.frames,record.cuts,record.actors.map(a=>a.name))
 }finally{await browser.close()}
})()
