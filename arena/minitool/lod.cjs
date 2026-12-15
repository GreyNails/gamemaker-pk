// Build-only geometry reduction. The shipped WebView never imports this module.
// Keep the original vertices at fine skin transitions (hands/eyes) and collapse
// edges in flat areas first, measuring normal, UV and cloth-channel error too.
const {MeshoptSimplifier:simplifier}=require('meshoptimizer')
const assert=require('node:assert/strict')
const budget={lin:44000,iori:44000,zhuge:47000,star:30000,star2:33000,cai:42700,lu:41400}
const ids=['lin','iori','star','star2','zhuge','cai','lu']
async function mobileIndices(id,read,prim){
 const original=read(prim.indices)
 if(!budget[id]||budget[id]*3>=original.length)return original
 await simplifier.ready
 simplifier.useExperimentalFeatures=true
 const pos=read('POSITION'),normal=read('NORMAL'),uv=read('TEXCOORD_0')
 const lock=new Uint8Array(pos.length/3)
 const gravity=prim.attributes._GRAVITY_WEIGHT==null?null:read('_GRAVITY_WEIGHT')
 const attrs=new Float32Array(lock.length*7)
 let top=-Infinity,reach=0
 for(let i=0;i<lock.length;i++){
  top=Math.max(top,pos[3*i+1]);reach=Math.max(reach,Math.abs(pos[3*i]))
 }
 for(let i=0;i<lock.length;i++){
  const x=Math.abs(pos[3*i]),y=pos[3*i+1]
  if(gravity&&(x>reach*.842||y>.806*top&&x<.078*top&&pos[3*i+2]>.043))lock[i]=1
  const j=i*7
  attrs[j]=normal[i*3];attrs[j+1]=normal[i*3+1];attrs[j+2]=normal[i*3+2]
  attrs[j+3]=uv[i*2];attrs[j+4]=uv[i*2+1]
  attrs[j+5]=gravity?gravity[i*4]/255:0;attrs[j+6]=gravity?gravity[i*4+2]/255:0
 }
 const [idx,error]=simplifier.simplifyWithAttributes(Uint32Array.from(original),pos,3,attrs,7,
  [.0035,.0035,.0035,.055,.055,.006,.006],lock,budget[id]*3,.007)
 assert(idx.length%3===0&&idx.length>=budget[id]*2.98&&Number.isFinite(error)&&error<.0071,id+' invalid reduction')
 assert(idx.every(i=>i<lock.length))
 console.log(id,'mobile LOD',original.length/3,'->',idx.length/3,'error',error.toFixed(6))
 return idx
}
module.exports={mobileIndices,ids}
