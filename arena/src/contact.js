import {T} from './art.js'

// Project the skinned surface onto the stage normal. The two starfish share
// a hierarchy but not limb lengths or a resting radius. During a roll the
// lowest point travels from heel to back, then to the opposite heel.
// Using just one matrix row per joint avoids a Vector3 skin pass per vertex.
export function stageContact(model){
 const parts=[]
 const matrix=new T.Matrix4()
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const rows=new Float32Array(mesh.skeleton.bones.length*4)
  parts.push({mesh,rows,points:position.array,indices:skinIndex.array,weights:skinWeight.array})
 })
 return function support(){
  let min=Infinity
  for(const {mesh,rows,points,indices,weights} of parts){
   const {bones,boneInverses}=mesh.skeleton
   for(let i=0;i<bones.length;i++){
    const r=matrix.multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).multiply(mesh.bindMatrix).elements
    rows[4*i]=r[1];rows[4*i+1]=r[5];rows[4*i+2]=r[9];rows[4*i+3]=r[13]
   }
   for(let i=0,j=0;i<points.length;i+=3,j+=4){
    const x=points[i],y=points[i+1],z=points[i+2]
    let h=0
    for(let k=j;k<j+4;k++){
     const w=weights[k]
     if(!w)continue
     const a=4*indices[k]
     h+=w*(x*rows[a]+y*rows[a+1]+z*rows[a+2]+rows[a+3])
    }
    if(h<min)min=h
   }
  }
  return min
 }
}
