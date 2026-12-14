import {readFileSync as read, writeFileSync as write,mkdirSync} from "node:fs"
import {execFileSync as exec} from "node:child_process"
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const root='dist/media/'
mkdirSync(root,{recursive:true})
const characters={
 star2:['派大星_Meshy/肌肉形态/StarPower_Rigged',null],
 iori:['八神庵_Meshy/IoriYagami_Rigged','全身图/04_八神庵_无焰'],
 star:['派大星_Meshy/PatrickStar_Rigged','全身图/07_派大星'],
 zhuge:['诸葛亮_Meshy/ZhugeLiang_Rigged','全身图/09_诸葛亮'],
 lin:['林黛玉_Meshy/LinDaiyu_Fixed','10_林黛玉']
}
function tex(img,side,fmt){
 return exec('ffmpeg',['-v','error','-i','pipe:0','-vf','scale='+side+':-1:flags=lanczos','-frames:v','1','-threads','3',...fmt,'-f','image2pipe','pipe:1'],{input:img,maxBuffer:30000000})
}
function glb(name,path){
 const b=read('../'+path+'.glb'),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len)),body=b.subarray(28+len)
 // Bind the runtime feather fan at the grip, as with Lin's folding fan.
 // Only remove the separate rigid prop from this derived single-skin mesh.
 if(name==='zhuge'){
  if(j.nodes.at(-1).name!=='FeatherFan'||j.skins[0].inverseBindMatrices!==6)throw Error('Unexpected strategist source')
  j.nodes.pop()
  for(const n of j.nodes)if(n.children)n.children=n.children.filter(i=>i<j.nodes.length)
  j.meshes.length=1;j.materials.length=1;j.accessors.length=7;j.bufferViews.length=10
 }
 const chunks=[];let off=0
 for(const [k,v] of j.bufferViews.entries()){
  const img=j.images.find(x=>x.bufferView===k)
  let blob=body.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  if(img){
    const col=img.mimeType==='image/jpeg'
    const closeup=name==='lin'||name==='iori'||name==='zhuge'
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
// Keep the still, studio-rendered portraits independent of playable bot geometry.
for(const [id,folder] of [['cai','蔡徐坤'],['lu','卢本伟']]){
 if(process.argv[2]&&process.argv[2]!==id)continue
 require('./mascots.cjs')(id)
 write(root+id+'.webp',tex(read('../'+folder+'_Meshy/预览/选人定妆.png'),640,['-c:v','libwebp','-quality','92']))
}
