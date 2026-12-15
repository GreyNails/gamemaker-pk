import fs from 'node:fs'
// Smooth seam masks in bind-space metres for the two one-piece scans.
// Preserve the original skin weights. Mask channels are displacement, sleeves,
// loose leg fabric and shirt. Hands, neck, shoes and exposed forearms stay rigid.
function fade(lo,hi,x){
 const t=Math.min(1,Math.max(0,(x-lo)/(hi-lo)))
 return t*t*(3-2*t)
}
function streetwear(court,x,y,zone){
 const [arm,fore,leg,torso]=zone
 const cuff=court?fade(.677,.60,x):fade(.409,.355,x)
 const sleeve=(arm+(court?fore:0))*fade(.18,.32,x)*cuff
 const rise=court?.99:.88
 const ankle=fade(court?.112:.136,court?.224:.252,y)
 const pants=leg*ankle*fade(rise+.04,rise-.12,y)
 const shirt=torso*fade(court?1.05:.84,court?1.13:.956,y)*fade(court?1.51:1.414,court?1.34:1.25,y)
 const hem=fade(1.28,.9,y)
 const motion=sleeve*(court?.158:.243)*fade(.18,court?.551:.347,x)
   +pants*(court?.232:.095)*fade(rise,.34,y)+shirt*(court?.055:.147)*hem
 return [motion,sleeve,pants*(court?.56:.34),shirt]
}
for(const id of ['lin','iori','zhuge','cai','lu']){
 const modern=id==='cai'||id==='lu'

 const file='dist/media/'+id+'.glb',data=fs.readFileSync(file),len=data.readUInt32LE(12)
 const json=JSON.parse(data.subarray(20,20+len)),bin=data.subarray(28+len)
 const attr=json.meshes[0].primitives[0].attributes
 if(attr._GRAVITY_WEIGHT!==undefined)continue
 const node=json.nodes.find(n=>n.mesh===0)
 const names=json.skins[node.skin].joints.map(i=>json.nodes[i].name.replace(/^.*:(Left|Right)/,''))
 const factors={Sleeve:[.46,1],Cuff:[1,1],Skirt:[.35,2],Hem:[1,2],Strap:[.47,3],Shirt:[.83,3]}
 function offset(k){
  const a=json.accessors[attr[k]],v=json.bufferViews[a.bufferView]
  if(v.byteStride||a.componentType!==(k==='JOINTS_0'?5121:5126))throw Error('Unexpected skin layout')
  return (v.byteOffset||0)+(a.byteOffset||0)
 }
 const count=json.accessors[attr.POSITION].count,output=Buffer.alloc(count*4)
 const j=offset('JOINTS_0'),w=offset('WEIGHTS_0'),p=offset('POSITION')
 let stats=[0,0,0,0]
 for(let i=0;i<count;i++){
  const y=bin.readFloatLE(p+i*12+4)
  let sum=0,zone=[0,0,0,0],mask=[0,0,0,0]
  for(let q=0;q<4;q++){
   const n=i*4+q,v=bin.readFloatLE(w+n*4),key=names[bin.readUInt8(j+n)],factor=factors[key]
   if(modern){
    const part=key==='Arm'?0:key==='ForeArm'?1:/^(UpLeg|Leg)$/.test(key)?2:/(Hips|Spine[12]?)$/.test(key)?3:-1
    if(part>=0)zone[part]+=v
    continue
   }
   if(!factor)continue
   const [a,k]=factor
   // Fade from the attachment seam to the free edge. Keep the knee straps taut.
   let t=k===1?(1.39-y)/.39:k===2?(.845-y)/.77:key==='Shirt'?(.974-y)/.43:.71
   t=Math.min(1,Math.max(0,t))
   sum+=v
   mask[0]+=v*a*(.4+.6*t*t*(3-2*t))
   mask[k]+=v
  }
  if(modern)mask=streetwear(id==='cai',Math.abs(bin.readFloatLE(p+i*12)),y,zone)
  else mask[0]*=sum
  for(let k=0;k<4;k++){
   let v=output[i*4+k]=Math.round(255*Math.min(1,mask[k]))
   stats[k]+=v>0
  }
 }
 if(!stats[0])throw Error('Unweighted garment')
 const idx=json.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:output.length,byteStride:4,target:34962})-1
 attr._GRAVITY_WEIGHT=json.accessors.push({bufferView:idx,componentType:5121,normalized:true,count,type:'VEC4'})-1
 json.buffers[0].byteLength=bin.length+output.length
 const raw=JSON.stringify(json),metadata=Buffer.from(raw+' '.repeat((4-Buffer.byteLength(raw)%4)%4))
 const header=Buffer.from(data.subarray(0,20)),bh=Buffer.from(data.subarray(20+len,28+len))
 header.writeUInt32LE(28+metadata.length+bin.length+output.length,8);header.writeUInt32LE(metadata.length,12)
 bh.writeUInt32LE(bin.length+output.length)
 fs.writeFileSync(file,Buffer.concat([header,metadata,bh,bin,output]))
 console.log(id,stats,'affected, sleeve, skirt, shirt/strap')
}
