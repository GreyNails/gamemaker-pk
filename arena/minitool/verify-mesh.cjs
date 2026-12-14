// Validate the packed geometry against the actual source at every indexed corner.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const esbuild = require('esbuild')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-model-'))
const out = path.resolve(process.argv[2])
esbuild.buildSync({stdin:{contents:"export * from './rig.js'; export * as T from 'three'",resolveDir:__dirname},
  nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),platform:'node',bundle:true,outfile:path.join(dir,'verify.cjs')})
const {decode,armature,T} = require(path.join(dir,'verify.cjs'))
const models = JSON.parse(fs.readFileSync(path.join(out,'fighters.js'),'utf8').split('window.RiftMeshes=')[1].trim().slice(0,-1))
const {mobileIndices,ids}=require('./lod.cjs')
async function verify(){
assert.deepEqual(Object.keys(models),ids)
for (const id of ids) {
  const data = fs.readFileSync(path.join(__dirname,'../dist/media',id+'.glb'))
  const jsonEnd=20+data.readUInt32LE(12), g=JSON.parse(data.subarray(20,jsonEnd)), bin=data.subarray(jsonEnd+8)
  const p = g.meshes[0].primitives[0], model=models[id]
  function read(key) {
    const a=g.accessors[typeof key==='string'?p.attributes[key]:key]
    const view=g.bufferViews[a.bufferView]
    return new ({5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType])(bin.buffer,
      bin.byteOffset+(view.byteOffset||0)+(a.byteOffset||0), a.count*{SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type])
  }
  const geo = decode(model), old = await mobileIndices(id,read,p), next = geo.index.array
  const errors={}
  assert.equal(old.length,next.length)
  assert.equal(model.cloth, p.attributes._GRAVITY_WEIGHT != null)
  const attrs = [['POSITION','position',.00003],['NORMAL','normal',.004],['TEXCOORD_0','uv',.00004],
    ['JOINTS_0','skinIndex',0],['WEIGHTS_0','skinWeight',.006]]
  if (model.cloth) attrs.push(['_GRAVITY_WEIGHT','_gravity_weight',0])
  for (const [from,to,tolerance] of attrs) {
    const a=read(from), {itemSize:n,array:b}=geo.attributes[to]
    let max=0
    for(let i=0;i<next.length;i++) for(let k=0;k<n;k++){
      const source=a[old[i]*n+k], dest=b[next[i]*n+k]/(from==='NORMAL'?127:1)
      max=Math.max(max,Math.abs(source-dest))
    }
    assert(max<=tolerance,id+' '+from+' '+max)
    errors[to]=+max.toFixed(7)
  }
  const {scene}=armature(model,geo,new T.MeshStandardMaterial())
  let skinned
  scene.traverse(n=>{if(n.isSkinnedMesh) skinned=n})
  const skel=skinned.skeleton, inv=read(g.skins[0].inverseBindMatrices)
  assert.equal(skel.bones.length,g.skins[0].joints.length)
  skel.bones.forEach((b,i)=>{
    assert.equal(b.name,g.nodes[g.skins[0].joints[i]].name.replace(/:/g,''))
    assert.deepEqual(skel.boneInverses[i].elements,Array.from(inv.slice(i*16,i*16+16)))
  })
  console.log(id,old.length/3,skel.bones.length,JSON.stringify(errors))
}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
