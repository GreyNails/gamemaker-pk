import {readFileSync as read, writeFileSync as write,mkdirSync} from "node:fs"
import {execFileSync as exec} from "node:child_process"
const root='dist/media/'
mkdirSync(root,{recursive:true})
const characters={
 cai:['蔡徐坤_Meshy/CaiXukun_Rigged','蔡徐坤_Meshy/预览/选人定妆'],
 lu:['卢本伟_Meshy/LuBenwei_Rigged','卢本伟_Meshy/预览/选人定妆'],
 star2:['派大星_Meshy/肌肉形态/StarPower_Rigged',null],
 iori:['八神庵_Meshy/IoriYagami_Rigged','全身图/04_八神庵_无焰'],
 star:['派大星_Meshy/PatrickStar_Rigged','全身图/07_派大星'],
 zhuge:['诸葛亮_Meshy/ZhugeLiang_Rigged','全身图/09_诸葛亮'],
 lin:['林黛玉_Meshy/LinDaiyu_Fixed','10_林黛玉']
}
function tex(img,side,fmt){
 return exec('ffmpeg',['-v','error','-i','pipe:0','-vf','scale='+side+':-1:flags=lanczos','-frames:v','1','-threads','3',...fmt,'-f','image2pipe','pipe:1'],{input:img,maxBuffer:30000000})
}
// Move the two rear straps into a stitched Y on KUN's game mesh. Remap
// each horizontal section monotonically, keeping both seams, the anterior
// half, skin weights, materials and the user's original GLB intact.
function joinSuspenders(g,body){
 const pos=g.accessors[g.meshes[0].primitives[0].attributes.POSITION],v=g.bufferViews[pos.bufferView]
 if(pos.componentType!==5126||pos.count!==55452||v.byteStride)throw Error('Recalibrate KUN back panel')
 const saturate=t=>Math.min(1,Math.max(0,t))
 for(let i=0;i<pos.count;i++){
  const k=(v.byteOffset||0)+(pos.byteOffset||0)+i*12
  const x=body.readFloatLE(k),y=body.readFloatLE(k+4),z=body.readFloatLE(k+8),r=Math.abs(x)
  if(y<1.068||y>1.524||z>-.04||r>.184)continue
  const t=saturate((y-1.245)/.279),weight=saturate((y-1.068)/.021)*saturate((-z-.04)/.058)
  const inside=.067+.072*(y-1.124),outer=inside+.032
  const inner=.0014+(inside-.0014)*t,edge=inner+.018+.014*t
  const radius=r<=inside?r*inner/inside:r<outer?inner+(edge-inner)*(r-inside)/.032:
    edge+(.184-edge)*(r-outer)/(.184-outer)
  body.writeFloatLE(x+Math.sign(x)*(radius-r)*weight,k)
 }
}
function glb(name,path){
 const b=read('../'+path+'.glb'),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len)),body=b.subarray(28+len)
 // Bind the runtime feather fan at the grip, as with Lin's folding fan.
 // Only remove the separate rigid prop from this derived single-skin mesh.
 if(name==='zhuge'||name==='cai'){
  // The ball changes hands and leaves the body. Only the hand-tracked
  // and projectile instances should be visible during play.
  const prop=name==='cai'?'Basketball':'FeatherFan'
  if(j.nodes.at(-1).name!==prop||j.nodes.at(-1).mesh!==1||j.skins[0].inverseBindMatrices!==6)throw Error('Unexpected prop layout: '+prop)
  j.nodes.pop()
  for(const n of j.nodes)if(n.children)n.children=n.children.filter(i=>i<j.nodes.length)
  j.meshes.length=1;j.materials.length=1;j.accessors.length=7;j.bufferViews.length=10
 }
 if(name==='cai')joinSuspenders(j,body)
 const chunks=[];let off=0
 for(const [k,v] of j.bufferViews.entries()){
  const img=j.images.find(x=>x.bufferView===k)
  let blob=body.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  if(img){
    const col=img.mimeType==='image/jpeg'
    const closeup=name!=='star'&&name!=='star2'
    const size=closeup?(col?3072:1536):(col?1536:768)
    blob=tex(blob,size,['-c:v','mjpeg','-pix_fmt','yuvj444p','-q:v',closeup?(col?'2':'3'):(col?'3':'5')])
    img.mimeType='image/jpeg'
  }
  v.byteOffset=off;v.byteLength=blob.length;off+=blob.length;chunks.push(blob)
  if(off%4){chunks.push(Buffer.alloc(4-off%4));off+=4-off%4}
 }
 j.buffers[0].byteLength=off
 const s=JSON.stringify(j),json=Buffer.from(s+' '.repeat((4-Buffer.byteLength(s)%4)%4))
 const header=Buffer.alloc(20),bin=Buffer.alloc(8)
 ;[0x46546c67,2,28+json.length+off,json.length,0x4e4f534a].forEach((v,i)=>header.writeUInt32LE(v,i*4))
 bin.writeUInt32LE(off);bin.writeUInt32LE(0x004e4942,4)
 write(root+name+'.glb',Buffer.concat([header,json,bin,...chunks]))
 console.log(name,off)
}
for(const [name,[model,portrait]] of Object.entries(characters)){
 if(process.argv[2]&&name!==process.argv[2])continue
 glb(name,model)
 if(!portrait)continue
 write(root+name+'.webp',tex(read('../'+portrait+'.png'),640,['-c:v','libwebp','-quality','92']))
}
