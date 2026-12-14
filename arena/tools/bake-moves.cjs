// Run from arena with Three.js, esbuild and Playwright available:
// node tools/bake-moves.cjs [output directory] [archive path]
// PW_BIN optionally selects Chromium. MOVE_AUDIT saves world coordinates for import tests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const {chromium}=require('playwright')
const arena=path.resolve(__dirname,'..')
const folder=path.resolve(process.argv[2]||path.join(arena,'moves'))
const archive=path.resolve(process.argv[3]||path.join(arena,'Fighter-Clips.zip'))
const forms=[
 {id:'lin',c:2,phase:1,title:'林黛玉'},
 {id:'iori',c:0,phase:1,title:'八神庵'},
 {id:'star',c:1,phase:1,title:'派大星原形'},
 {id:'star2',c:1,phase:2,title:'派大星肌肉'},
 {id:'zhuge',c:3,phase:1,title:'诸葛亮'},
 {id:'cai',c:4,phase:1,title:'篮球精灵'},
 {id:'lu',c:5,phase:1,title:'直播机甲'}
]

async function sample({id,c,phase,title}){
 const scene=new T.Scene(),fps=60,dt=1/fps
 await preload([c])
 const a=await actor(scene,c,0),pivot=a.root.children[phase-1],scale=pivot.scale.x
 const bones=[],clips=[]
 pivot.traverse(o=>{if(o.isBone)bones.push(o)})
 const prop=c===2?pivot.getObjectByName('PlumSilkFan'):c===3?pivot.getObjectByName('JadeFeatherFan'):null
 if((c===2||c===3)&&!prop)throw Error('Missing fan '+id)
 const marks=bones.filter(o=>/(Hips|Head|LeftHand|RightHand|LeftFoot|RightFoot|RightHandThumb2|RightHandIndex2)$/.test(o.name))
 const rot=new T.Quaternion(),pos=new T.Vector3()
 for(let k=0;k<=13;k++){
  if(k===7&&c!==1)continue
  const events=[]
  const act=k>=8?acts.find(a=>a.id===id&&a.k===k):null
  const demo=act?stageAct(act,e=>events.push(e)):null
  const f=demo?.f??new Fight({stage:0,lives:1,slots:[{char:c},{char:0}],seed:42},e=>events.push(e))
  const [p,q]=f.players,transform=k===7,film=c===2&&k===6
  if(c===1&&!transform)f.setPhase(p,phase)
  if(!film&&!act){p.x=-3;q.x=6.4;q.inv=100}
  p.energy=100
  a.reset()
  const label=act?.name??(transform?'半血变身':p.def.moves[k])
  const name=title+' · '+String(clips.length+1).padStart(2,'0')+' '+label
  const channels=[],audit=[]
  const groups=bones.map(o=>{
   const r=[],v=[]
   channels.push({target:o.name,path:'rotation',values:r})
   const hip=o.name.endsWith('Hips')
   if(hip)channels.push({target:o.name,path:'translation',values:v})
   return {o,r,v,hip}
  })
  const handle={rotation:[],translation:[],scale:[]}
  if(prop)for(const [path,values]of Object.entries(handle))channels.push({target:'HeldProp',path,values})
  function quaternion(out,value){
   rot.copy(value).normalize()
   const n=out.length
   const flip=n&&rot.x*out[n-4]+rot.y*out[n-3]+rot.z*out[n-2]+rot.w*out[n-1]<0?-1:1
   out.push(rot.x*flip,rot.y*flip,rot.z*flip,rot.w*flip)
  }
  if(film)f.begin(p,k)
  if(transform&&!f.beginTransform(p))throw Error('Failed to start transformation')
  let end=0,settled=0,maxY=0,introFrames=0
  for(let n=0;n<500;n++){
   if(n&&demo)demo.step(n)
   else if(n){
    // The same input queue and charge thresholds are used in a live round.
    let buttons={}
    if(k===0&&[1,17,33].includes(n))buttons.light=true
    else if(k===1&&n<=45)buttons.heavy=true
    else if(n===1&&k>=2&&k<=5)buttons={skill:true,right:k===3,up:k===4,down:k===5}
    else if(n===1&&k===6&&!film)buttons.ult=true
    f.update([buttons,{}])
   }
   if(f.intro)introFrames++
   if(transform&&p.phase!==(n<36?1:2))throw Error('Unexpected switch frame')
   // Prime both armatures before the switch. In the normal model's clip,
   // keep its own bones moving after the switch so it can be edited in isolation.
   const pose=transform&&phase===1?{...p,phase:1,transformTime:n*dt}:p
   a.update(pose,f.time+(f.cut?.t||f.intro?.t||f.transform?.t||f.movie?.t||0),dt)
   pivot.updateWorldMatrix(true,true)
   maxY=Math.max(maxY,p.y)
   for(const {o,r,v,hip} of groups){
    // Keep lift and depth (including the sidestep behind the screen).
    // Only left/right stage travel is driven externally.
    if(hip){
     pos.copy(o.position).applyQuaternion(pivot.quaternion).addScaledVector(pivot.position,1/scale)
     pos.y+=p.y/scale
     pos.z+=a.root.position.z/scale
     v.push(...pos.toArray())
     quaternion(r,rot.multiplyQuaternions(pivot.quaternion,o.quaternion))
    }else quaternion(r,o.quaternion)
   }
   if(prop){
    quaternion(handle.rotation,prop.quaternion)
    handle.translation.push(...prop.position.toArray())
    handle.scale.push(...(prop.visible?prop.scale.toArray():[.00001,.00001,.00001]))
   }
   const check=o=>o.getWorldPosition(pos).sub(new T.Vector3(p.x,0,0)).toArray()
   const points=marks.map(o=>[o.name,...check(o)])
   if(prop&&prop.visible)points.push(['HeldProp',...check(prop)])
   audit.push(points)
   end=n
   if(act){if(n===act.frames-1)break}
   else if(film){if(f.movie?.n!==n)throw Error('Movie drift');if(n===LENGTH-1)break}
   else if(transform){if(n===87)break}
   else if(n&&(k!==0||n>=33)&&!p.move&&p.state==='idle'&&p.ground===0){
    if(++settled===10)break
   }else settled=0
  }
  const cast=events.filter(e=>e.type==='cast'&&e.k===k)
  if(end>=499||k===6&&!film&&introFrames!==60||k===0&&cast.map(e=>e.combo).join()!=='1,2,3'||k===1&&cast[0]?.charged!==1||
    k===4&&(maxY<1||p.ground!==0)||act&&(!p.total||f.cut||events.filter(e=>e.type==='impactCut').length!==1)||!act&&!film&&!transform&&!cast.length||transform&&f.transform){
   throw Error('Incomplete clip '+name)
  }
  clips.push({name,end,channels,audit})
 }
 let fan
 if(prop){
  // Only the game-created fans need serialization. The supplied actors
  // retain their exact original GLB binary texture, vertex and weight data.
  const obj=prop.clone()
  obj.position.setScalar(0);obj.quaternion.identity();obj.scale.setScalar(1);obj.visible=true
  const detached=new T.Scene();detached.add(obj)
  const raw=new Uint8Array(await new GLTFExporter().parseAsync(detached,{binary:true,trs:true,onlyVisible:false}))
  let text=''
  for(let i=0;i<raw.length;i+=8192)text+=String.fromCharCode(...raw.subarray(i,i+8192))
  fan=btoa(text)
 }
 return {id,clips,scale,fan}
}

function unpack(raw){
 assert.equal(raw.toString('ascii',0,4),'glTF')
 assert.equal(raw.readUInt32LE(8),raw.length)
 const stop=20+raw.readUInt32LE(12)
 const doc=JSON.parse(raw.toString('utf8',20,stop))
 assert.equal(doc.buffers.length,1)
 return {doc,data:raw.subarray(stop+8)}
}

function pack({id,clips,scale,fan}){
 const {doc,data}=unpack(fs.readFileSync(path.join(arena,'dist/media',id+'.glb')))
 const pieces=[data]
 let size=data.length
 function append(bin){
  const offset=size,padding=(-bin.length)&3
  pieces.push(bin,Buffer.alloc(padding))
  size+=bin.length+padding
  return offset
 }
 function accessor(values,type,extra={}){
  const components={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type]
  const count=values.length/components
  assert(Number.isInteger(count)&&values.every(Number.isFinite))
  const bytes=Buffer.from(Float32Array.from(values).buffer)
  const bufferView=doc.bufferViews.push({buffer:0,byteLength:bytes.length,byteOffset:append(bytes)})-1
  return doc.accessors.push({bufferView,count,type,componentType:5126,...extra})-1
 }
 function addFan(){
  const {doc:d,data:bytes}=unpack(Buffer.from(fan,'base64'))
  const base=append(bytes)
  const keys=['bufferViews','accessors','samplers','images','textures','materials','meshes','nodes']
  const start=Object.fromEntries(keys.map(k=>[k,(doc[k]??=[]).length]))
  for(const view of d.bufferViews)view.byteOffset=(view.byteOffset||0)+base
  for(const ac of d.accessors)ac.bufferView+=start.bufferViews
  for(const im of d.images||[])im.bufferView+=start.bufferViews
  for(const tex of d.textures||[]){
   tex.source+=start.images
   if(tex.sampler!=null)tex.sampler+=start.samplers
  }
  for(const mat of d.materials){
   const color=mat.pbrMetallicRoughness?.baseColorTexture
   if(color)color.index+=start.textures
  }
  for(const m of d.meshes)for(const part of m.primitives){
   for(const key in part.attributes)part.attributes[key]+=start.accessors
   for(const morph of part.targets||[])for(const key in morph)morph[key]+=start.accessors
   if(part.indices!=null)part.indices+=start.accessors
   part.material+=start.materials
  }
  for(const node of d.nodes){
   if(node.mesh!=null)node.mesh+=start.meshes
   if(node.children)node.children=node.children.map(i=>i+start.nodes)
  }
  for(const key of keys)doc[key].push(...(d[key]||[]))
  return d.scenes[d.scene||0].nodes[0]+start.nodes
 }
 const skin=doc.skins[0],scene=doc.scenes[doc.scene||0]
 // Keep the armature at unit scale. Blender inversely offsets objects
 // parented to a bone by that bone’s displayed length at import.
 const root=doc.nodes.push({name:id+'_Size',scale:[scale,scale,scale],children:scene.nodes})-1
 scene.nodes=[root]
 if(fan){
  const hand=doc.nodes.findIndex(o=>o.name==='mixamorig:RightHand')
  const prop=addFan()
  assert(hand>=0&&prop>=0)
  // A non-deforming control bone keeps the prop and its character in ONE
  // Blender action. It shares the hand's rest matrix and carries no weights.
  const parent=doc.nodes[hand],o=doc.nodes[prop]
  delete o.translation;delete o.rotation;delete o.scale
  const ctrl=doc.nodes.push({name:'HeldProp',children:[prop]})-1
  parent.children=parent.children.filter(i=>i!==prop).concat(ctrl)
  const ibm=doc.accessors[skin.inverseBindMatrices],view=doc.bufferViews[ibm.bufferView]
  const start=(view.byteOffset||0)+(ibm.byteOffset||0)
  assert.equal(ibm.count,skin.joints.length)
  const matrices=new Float32Array(data.buffer,data.byteOffset+start,ibm.count*16)
  const j=skin.joints.indexOf(hand)*16
  assert(j>=0)
  skin.inverseBindMatrices=accessor([...matrices,...matrices.subarray(j,j+16)],'MAT4')
  skin.joints.push(ctrl)
 }
 const lookup=new Map(doc.nodes.map((o,i)=>[(o.name||'').replaceAll(':',''),i]))
 doc.animations=clips.map(({name,end,channels})=>{
  const input=accessor(Array.from({length:end+1},(_,i)=>i/60),'SCALAR',{min:[0],max:[Math.fround(end/60)]})
  const anim={name,samplers:[],channels:[],extras:{fps:60,endFrame:end}}
  for(const {target,path,values} of channels){
   const node=lookup.get(target)
   assert(skin.joints.includes(node),target)
   const n=path==='rotation'?4:3
   assert.equal(values.length,(end+1)*n)
   const output=accessor(values,'VEC'+n)
   const sampler=anim.samplers.push({input,output,interpolation:'LINEAR'})-1
   anim.channels.push({sampler,target:{node,path}})
  }
  return anim
 })
 doc.buffers[0].byteLength=size
 const json=Buffer.from(JSON.stringify(doc)),length=(json.length+3)&~3
 const header=Buffer.alloc(length+28,32)
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(size+header.length,8)
 header.writeUInt32LE(length,12);header.write('JSON',16);json.copy(header,20)
 header.writeUInt32LE(size,20+length);header.write('BIN\0',24+length)
 return Buffer.concat([header,...pieces])
}

function notes(items){
 const table=items.map(({id,clips})=>'### '+id+'.glb\n\n| 动作 | 末帧 | 时长 |\n|---|---:|---:|\n'+clips.map(c=>
  '| '+c.name+' | '+c.end+' | '+(c.end/60).toFixed(2)+' 秒 |').join('\n')).join('\n\n')
 return `# 次元擂台 · 角色动作库

七个独立 GLB 文件包含实战模型、材质、蒙皮和 ${items.reduce((n,it)=>n+it.clips.length,0)} 段中文动作。每段从第 0 帧开始，每秒采样 60 次。诸葛亮使用游戏版 Meshy 模型。cai.glb 是篮球精灵，lu.glb 是直播机甲，两者均为原创机械角色。

## 在 Blender 中选招

1. 新建场景，在「输出属性」中将帧率设为 60 fps，将起始帧设为 0。
2. 选择「文件 → 导入 → glTF 2.0」，打开一个 GLB。导入时保留动画，骨骼方向可选 Blender。
3. 在右上角大纲视图中选中骨架。在「摄影表」左上角切换到「动作编辑器」，从动作列表中选择对应的中文招式。
4. 按下表设置末帧，将播放头移到 0，按空格播放。需要存为工程时，保留动作的假用户或非线性动画轨道。
5. 角色面朝世界 X 轴正向。移动视图后按小键盘 1 可回到正视图。若骨骼挡住模型，可在视图右上角隐藏叠加层。

## 演武和变身

- 轻击包含完整三连，重击包含满蓄力到挥出和收招。升空技保留腾空、落地与缓冲。绕入屏风后方的纵深位移保留。沿场地左右的移动已移除，可由游戏或外层空物体控制。
- 八神庵与两种形态派大星的必杀包含 60 帧开场动作。林黛玉的必杀从第 0 帧直接进入演出，第 266 帧命中。
- 两个派大星文件各有一段「半血变身」。单独播放可编辑该形态的完整姿势。复现实机换模时，将两者原点重合，均从第 0 帧播放变身动作。原形显示第 0–35 帧，肌肉形态显示第 36–87 帧。在大纲视图中为两套模型的视口和渲染可见性设置关键帧。
- 林黛玉的折扇和诸葛亮的羽扇均由右手下的 HeldProp 骨骼控制。八神右手保留手指动画，已拆除常驻火焰。衣摆及袖口的辅助骨骼保留动画，原 GLB 的自定义权重属性也随文件保留。
- 每个形态的 6 段奇招按实机输入和 60 Hz 命中演出采样，包含准备、出手和收势。最后一段为空中奇招，保留起跳、滞空与落地。
- 这是单角色动作库。贝斯、屏风、电话等外部道具由游戏实时驱动。场景物件、柳树、对手、投射物、战斗判定、实时布料着色器、粒子、灯光与声音不在 GLB 内。倒拔垂杨柳的双人动作、树及镜头见独立的 Rift-Studio.blend。
- Blender 导入不同角色时会为重名项目自动加数字尾缀。请在选中对应骨架后切换该角色的动作。

## 动作清单

${table}
`
}

async function main(){
 const code=require('esbuild').buildSync({stdin:{resolveDir:arena,contents:[
  "import * as T from 'three'",
  "import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'",
  "import {Fight} from './src/fight.js'",
  "import {LENGTH} from './src/duel.js'",
  "import {acts,stageAct} from './src/demonstration.js'",
  "import {actor,preload} from './src/actors.js'",
  'window.sample='+sample.toString()
 ].join('\n')},write:false,bundle:true,target:'es2020',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)}).outputFiles[0].text
 fs.mkdirSync(folder,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--no-proxy-server']})
 const items=[]
 try{
  const page=await browser.newPage()
  await page.route('http://studio/**',async route=>{
   const url=new URL(route.request().url()).pathname
   if(url==='/')await route.fulfill({body:'<!doctype html><script src="bake.js"></script>',contentType:'text/html'})
   else if(url==='/bake.js')await route.fulfill({body:code,contentType:'application/javascript'})
   else if(forms.some(({id})=>url==='/media/'+id+'.glb'))await route.fulfill({path:path.join(arena,'dist',url)})
   else await route.abort()
  })
  await page.goto('http://studio/')
  for(const form of forms){
   const item=await page.evaluate(form=>window.sample(form),form)
   const raw=pack(item)
   fs.writeFileSync(path.join(folder,form.id+'.glb'),raw)
   console.log(form.title,raw.length,item.clips.map(c=>[c.name,c.end]))
   items.push(item)
  }
 }finally{await browser.close()}
 if(process.env.MOVE_AUDIT)fs.writeFileSync(process.env.MOVE_AUDIT,JSON.stringify(items.map(({id,clips})=>
  ({id,clips:clips.map(({name,audit})=>({name,audit}))}))))
 fs.writeFileSync(path.join(folder,'使用说明.md'),notes(items))
 const zip=spawnSync(process.env.PY||'python3',['-c',
  'import sys,zipfile\nwith zipfile.ZipFile(sys.argv[1],"w",compression=zipfile.ZIP_DEFLATED) as z:\n for f in sys.argv[2:]:z.write(f)',
  archive,...forms.map(o=>o.id+'.glb'),'使用说明.md'],{cwd:folder,stdio:'inherit'})
 if(zip.error)throw zip.error
 assert.equal(zip.status,0)
 console.log('Saved',archive)
}
main().catch(e=>{console.error(e);process.exitCode=1})
