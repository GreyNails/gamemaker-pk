// Original articulated court and arcade mascots. No human skeleton or likeness
// is loaded here. A shared paint atlas and a single draw call per bot work in H5.
const T = require('three')
const {execFileSync}=require('node:child_process')
const {writeFileSync}=require('node:fs')
const V=T.Vector3, M=T.Matrix4, pi=Math.PI
function make(id) {
 const court=id==='cai'
 const ink='0b132b', rubber='141f3d', steel='415472', plate='f2f9ff', pearl='aec6dc', chrome='6c86ab'
 const bright=court?'ff621b':'7751f9', dark=court?'a83118':'33228d', trim=court?'ffbd45':'16dcf6', light=court?'feff9f':'afffff', glow=court?'36f5ff':'53ffd9'
 const names=new Map(), matrices=[], nodes=[], palette=[]
 const pos=[],uv=[],norm=[],joints=[],weights=[],idx=[]
 function joint(name,parent,point,end){
  const y=new V(...end).sub(new V(...point)).normalize()
  const x=new V().crossVectors(y,Math.abs(y.z)>.92?new V(0,1,0):new V(0,0,1)).normalize()
  const m=new M().makeBasis(x,y,new V().crossVectors(x,y)).setPosition(...point)
  const a=names.get(parent), b=nodes.length
  if(parent)(nodes[a].children??=[]).push(b)
  const delta=parent?matrices[a].clone().invert().multiply(m):m
  const q=new T.Quaternion().setFromRotationMatrix(delta)
  nodes.push({name:'mixamorig:'+name,translation:new V().setFromMatrixPosition(delta).toArray(),rotation:q.toArray()})
  names.set(name,b);matrices.push(m)
 }
 function chain(prefix,parent,list,points) {
  list.split(' ').forEach((key,i)=>{joint(prefix+key,parent,points[i],points[i+1]);parent=prefix+key})
 }
 const ey=court?1.492:1.466, h=court?1.73:1.68
 chain('',null,'Hips Spine Spine1 Spine2 Neck Head HeadTop_End',[.754,.858,.97,1.083,1.253,1.308,h-.018,h].map(y=>[0,y,0]))
 for(const [s,sign] of [['Left',1],['Right',-1]]){
  const mirror=p=>p.map(([x,y,z])=>[sign*x,y,z])
  chain(s,'Spine2','Shoulder Arm ForeArm Hand',mirror([[.045,1.202,0],[.211,1.178,0],[.456,1.162,0],[.687,1.16,0],[.813,1.155,0]]))
  chain(s,'Hips','UpLeg Leg Foot ToeBase Toe_End',mirror([[.108,.714,0],[.133,.405,.025],[.14,.109,0],[.149,.054,.139],[.154,.042,.193],[.154,.042,.21]]))
 }
 let link='Head'
 const attach=name=>{if(!names.has(name))throw Error(name);link=name}
 function solid(color,g,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
  if(!palette.includes(color))palette.push(color)
  const p=palette.indexOf(color),offset=pos.length/3
  g.applyMatrix4(new M().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
  const n=g.attributes.position.count
  if(g.index){for(const k of g.index.array)idx.push(k+offset)}
  else for(let i=0;i<n;i++)idx.push(i+offset)
  pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array)
  for(let i=0;i<n;i++){uv.push(((p%8)+.5)/8,((p>>3)+.5)/8);joints.push(names.get(link),0,0,0);weights.push(1,0,0,0)}
  g.dispose()
 }
 function egg(col,x,y,z,w,r=w,d=w,n=12){
  solid(col,new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.625))).scale(w,r,d),x,y,z)
 }
 function box(col,x,y,z,w,H,d,b=.006,rz=0,ry=0){
  const r=Math.min(b,w*.48,H*.48,d*.48),g=new T.BoxGeometry(w,H,d,...(r?[3,3,3]:[1,1,1]))
  if(r){
   const a=g.attributes.position,m=g.attributes.normal,v=new V(),core=new V(),limit=new V(w/2-r,H/2-r,d/2-r)
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i)
    // Map each of the two inner grid lines onto the tangent planes.
    for(const k of ['x','y','z'])if(Math.abs(v[k])< (limit[k]+r)*.7)v[k]=Math.sign(v[k])*limit[k]
    core.copy(v).clamp(limit.clone().negate(),limit)
    v.sub(core).normalize();m.setXYZ(i,v.x,v.y,v.z)
    v.multiplyScalar(r).add(core);a.setXYZ(i,v.x,v.y,v.z)
   }
  }
  solid(col,g,x,y,z,0,ry,rz)
 }
 function tube(col,x,y,z,r,h,axis='y',top=r,n=16){
  solid(col,new T.CylinderGeometry(top,r,h,n),x,y,z,axis==='z'?pi/2:0,0,axis==='x'?-pi/2:0)
 }
 function torus(col,x,y,z,r,w,rx=0,ry=0,rz=0){
  solid(col,new T.TorusGeometry(r,w,6,32),x,y,z,rx,ry,rz)
 }
 function bar(col,p1,p2,r){
  const a=new V(...p1),b=new V(...p2),mid=a.clone().lerp(b,.5)
  solid(col,new T.CylinderGeometry(r,r,a.distanceTo(b),9).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),b.sub(a).normalize())),...mid.toArray())
 }
 // The ball's seams wrap a real spherical shell. The rival's screen has a curved
 // glass lip, raised cheek pads, stereo earphones and a gooseneck microphone.
 if(court){
  egg(bright,0,ey,0,.238,.238,.238,36)
  for(const a of [0,pi/2])torus(ink,0,ey,0,.237,.0058,0,a)
  for(const s of [-1,1])torus(ink,0,ey+.148*s,0,.185,.0053,pi/2)
  box(ink,0,ey+.008,.187,.411,.174,.086,.041)
  box(steel,0,ey+.008,.225,.363,.133,.037,.018)
  box('07132a',0,ey+.009,.237,.345,.117,.026,.012)
  for(const s of [-1,1]){
   box(glow,s*.074,ey+.017,.252,.091,.021,.01,.004,s*.32)
   box(light,s*.075,ey-.006,.252,.037,.015,.01,.003,s*.32)
   tube(ink,.223*s,ey,0,.081,.048,'x')
   tube(plate,.248*s,ey,0,.058,.018,'x')
   tube(trim,.259*s,ey,0,.039,.012,'x')
   box(plate,s*.101,ey-.091,.195,.051,.012,.022,.002,s*.35)
  }
  for(let j=-2;j<=2;j++)box(ink,j*.017,ey-.084+.003*j*j,.223,.018,.01,.01,0,j*.23)
 }else{
  box(ink,0,ey,-.019,.467,.353,.343,.083)
  box(bright,0,ey,-.012,.482,.336,.31,.069)
  box(plate,0,ey,.105,.465,.328,.169,.056)
  box('19294c',0,ey,.178,.426,.29,.101,.045)
  box('07172a',0,ey,.202,.409,.258,.062,.03)
  for(const s of [-1,1]){
   box(glow,s*.083,ey+.039,.235,.043,.079,.009,.003,-s*.12)
   box(plate,s*.076,ey+.061,.24,.023,.019,.005,0)
   for(let j=-1;j<=1;j++)box('ff66cc',s*.144+j*.015,ey-.038,.234,.008,.027,.006,0,-.3)
   tube(ink,s*.251,ey,.02,.122,.071,'x')
   tube(steel,s*.285,ey,.02,.101,.021,'x')
   tube(bright,s*.3,ey,.02,.081,.017,'x')
   tube(trim,s*.312,ey,.02,.051,.011,'x')
   bar(ink,[s*.269,ey+.066,0],[s*.199,ey+.175,0],.023)
  }
  box(steel,0,ey+.18,0,.427,.043,.069,.019)
  for(let i=-4;i<=4;i++)box(i%2===0?light:trim,.019*i,ey-.06+.00205*i*i,.236,.016,.022,.007,0,.094*i)
  bar(ink,[-.297,ey-.043,.036],[-.28,ey-.114,.193],.012)
  bar(ink,[-.28,ey-.114,.193],[-.15,ey-.119,.261],.012)
  egg(rubber,-.15,ey-.119,.261,.045,.029,.029)
  tube(trim,-.121,ey-.119,.261,.023,.009,'x')
  for(let i=-3;i<=3;i++)box(steel,.033*i,ey,-.189,.018,.111,.017,.005)
 }
 attach('Neck');tube(steel,0,1.272,0,.095,.147);tube(trim,0,1.253,0,.103,.017)
 attach('Spine2')
 box(rubber,0,1.144,0,.357,.225,.241,.067)
 box(court?plate:steel,0,1.129,.092,.337,.206,.116,.045)
 box(court?rubber:ink,0,1.12,.124,.31,.187,.065,.03)
 if(court){
  for(const s of [-1,1])box(bright,.053*s,1.222,.143,.129,.026,.036,.008,.45*s)
  for(let n=0;n<2;n++){
   const cx=n?.047:-.047
   for(const j of [-1,0,1])box(trim,cx,1.104+j*.053,.16,.072,.014,.016,0)
   for(const s of [-1,1])box(trim,cx+(n?-1:1)*s*.029,1.104+s*.026,.16,.014,.054,.016,0)
  }
  // A tiny hoop and offset support on the backpack.
  box(steel,0,1.092,-.147,.133,.206,.054,.01)
  box(plate,0,1.178,-.174,.339,.205,.025,.009)
  box(bright,0,1.165,-.191,.173,.116,.009,0)
  box(plate,0,1.165,-.197,.148,.094,.006,0)
  torus(bright,0,1.118,-.274,.079,.01,pi/2)
  for(let j=0;j<8;j++){
   const a=pi*j/4
   bar(plate,[.079*Math.cos(a),1.118,-.274+.079*Math.sin(a)],[.056*Math.cos(a+.3),1.03,-.274+.056*Math.sin(a+.3)],.0029)
  }
  torus(plate,0,1.03,-.274,.056,.003,pi/2)
 }else{
  for(let k=-4;k<=4;k++)box(k>2?'ff68b3':glow,k*.027,1.097+.021*Math.cos(k*1.37),.159,.019,.084+.042*Math.cos(k*1.37),.015,0)
  box(plate,0,1.181,.161,.203,.012,.009,0)
  for(const s of [-1,1]){
   box(dark,s*.087,1.108,-.144,.142,.23,.075,.018)
   box(trim,s*.087,1.167,-.186,.088,.083,.01,.003)
   for(let j=0;j<3;j++)box(ink,s*.087,1.028+j*.023,-.188,.095,.011,.01,0)
  }
 }
 attach('Spine1')
 tube(steel,0,.981,0,.132,.173,'y',.163);tube(trim,0,.986,0,.152,.021)
 attach('Spine');tube(rubber,0,.884,0,.122,.157)
 for(let j=0;j<3;j++)tube(j===2?chrome:steel,0,.844+.038*j,0,.132,.017)
 attach('Hips');box(dark,0,.762,0,.369,.165,.24,.052)
 box(ink,0,.798,0,.368,.067,.252,.028);box(bright,0,.801,.131,.109,.062,.027,.009)
 box(light,0,.801,.145,.07,.017,.012,0)
 for(const [prefix,s] of [['Left',1],['Right',-1]]){
  const part=name=>attach(prefix+name)
  part('Arm')
  egg(ink,s*.216,1.178,0,.104)
  egg(court?plate:bright,s*.249,1.18,0,.109,.11,.118)
  tube(trim,s*.276,1.18,.106,.039,.016,'z')
  tube(steel,s*.366,1.166,0,.062,.168,'x')
  tube(ink,s*.393,1.166,0,.068,.038,'x')
  tube(glow,s*.372,1.166,0,.067,.013,'x')
  part('ForeArm')
  egg(ink,s*.456,1.162,0,.076)
  if(court){
   tube(bright,s*.568,1.162,0,.092,.154,'x',.092)
   for(const k of [-1,1])tube(plate,s*(.571+.059*k),1.162,0,.094,.014,'x')
   box(ink,s*.571,1.16,.088,.078,.048,.016,.007)
   box(glow,s*.571,1.16,.097,.048,.017,.01,0)
  }else{
   box(steel,s*.568,1.162,0,.209,.197,.175,.033)
   for(let n=0;n<12;n++)box(n===7?'ff61a9':n<4?trim:plate,s*(.499+.046*(n%4)),1.105+.058*Math.floor(n/4),.098,.038,.047,.025,.005)
   for(let j=-1;j<=1;j++)box(trim,s*(.565+.039*j),1.163,-.089,.017,.103,.014,0,-s*.25)
  }
  tube(ink,s*.667,1.16,0,.083,.062,'x')
  part('Hand')
  box(court?plate:bright,s*.756,1.159,0,.16,.164,.18,.048)
  for(let j=-1;j<=1;j++)box(court?pearl:rubber,s*.821,1.148,j*.055,.069,.129,.05,.018)
  egg(court?plate:dark,s*.751,1.134,.077,.064,.059,.04)
  box(court?bright:trim,s*.757,1.242,-.003,.039,.012,.103,.004)
  part('UpLeg')
  tube(rubber,s*.12,.581,0,.081,.23,'y',.095)
  box(court?dark:steel,s*.121,.638,.005,.177,.15,.191,.031)
  box(bright,s*.205,.631,.008,.026,.126,.11,.008)
  tube(chrome,s*.13,.471,.014,.071,.07)
  part('Leg')
  egg(ink,s*.133,.402,.023,.088)
  box(bright,s*.133,.393,.096,.116,.101,.055,.016)
  tube(court?plate:dark,s*.139,.273,.016,.084,.188,'y',.092)
  box(court?rubber:chrome,s*.139,.279,.097,.094,.145,.031,.014)
  box(trim,s*.139,.279,.115,.023,.108,.015,0)
  tube(steel,s*.139,.166,.008,.077,.072)
  part('Foot')
  box(ink,s*.148,.042,.044,.208,.078,.302,.035)
  box(court?plate:bright,s*.148,.094,.03,.205,.103,.27,.042)
  box(court?bright:plate,s*.148,.111,-.031,.211,.113,.132,.033)
  for(let j=0;j<3;j++)box(court?ink:trim,s*.148,.151,.045+j*.034,.141,.012,.015,.003,s*.14)
  part('ToeBase')
  box(plate,s*.148,.069,.159,.207,.109,.11,.033)
  box(trim,s*.148,.026,.164,.212,.039,.114,.016)
 }
 return encode(id,{pos,uv,norm,idx,joints,weights,nodes,matrices,palette})
}
function encode(id,{pos,uv,norm,idx,joints,weights,nodes,matrices,palette}){
 const views=[], accessors=[], parts=[]
 let length=0
 const add=(b,target)=>{
  const off=length
  parts.push(b);length+=b.length
  if(length%4){parts.push(Buffer.alloc(4-length%4));length+=4-length%4}
  return views.push({buffer:0,byteOffset:off,byteLength:b.length,target})-1
 }
 const attr=(data,width,ctor=Float32Array,extra={})=>{
  const bufferView=add(Buffer.from(new ctor(data).buffer),width===16?undefined:width===1?34963:34962)
  return accessors.push({bufferView,componentType:ctor===Uint16Array?5123:ctor===Uint8Array?5121:5126,count:data.length/width,type:({1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'})[width],...extra})-1
 }
 if(pos.length/3>=65535||palette.length>64||!pos.every(Number.isFinite))throw Error('Geometry overflow')
 const bounds={},axes=[0,1,2].map(i=>pos.filter((_,n)=>n%3===i))
 bounds.min=axes.map(a=>Math.min(...a));bounds.max=axes.map(a=>Math.max(...a))
 const attributes={POSITION:attr(pos,3,Float32Array,bounds),NORMAL:attr(norm,3),TEXCOORD_0:attr(uv,2),JOINTS_0:attr(joints,4,Uint8Array),WEIGHTS_0:attr(weights,4)}
 const indices=attr(idx,1,Uint16Array),inverseBindMatrices=attr(matrices.flatMap(m=>m.clone().invert().toArray()),16)
 const skins=[{joints:matrices.map((_,i)=>i),skeleton:0,inverseBindMatrices}]
 const meshNode=nodes.push({name:id==='lu'?'Arcade':'Hoops',skin:0,mesh:0})-1
 const images=['color','surface','normal'].map((name,k)=>{
  const size=k?16:128,rgb=Buffer.alloc(size*size*3)
  for(let n=0;n<size*size;n++){
   const tile=Math.floor(n/(size*16))*8+Math.floor(n%size/16)
   const hex=k===1?'ff9438':k===2?'8080ff':palette[tile]||palette[0]
   rgb.writeUIntBE(parseInt(hex,16),n*3,3)
  }
  const bytes=execFileSync('ffmpeg',['-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',size+'x'+size,'-i','pipe:0','-vframes','1','-c:v','png','-f','image2pipe','pipe:1'],{input:rgb})
  return {name,bufferView:add(bytes),mimeType:'image/png'}
 })
 const g={asset:{version:'2.0',generator:'Rift Rumble • mascot workshop'},scene:0,scenes:[{nodes:[0,meshNode]}],nodes,skins,
 meshes:[{primitives:[{attributes,indices,material:0}]}],
 materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:1}},normalTexture:{index:2}}],
 samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],textures:images.map((_,source)=>({source,sampler:0})),images,
 buffers:[{byteLength:length}],bufferViews:views,accessors}
 const meta=JSON.stringify(g),json=Buffer.from(meta+' '.repeat((4-Buffer.byteLength(meta)%4)%4))
 const header=Buffer.alloc(20),bh=Buffer.alloc(8)
 ;[0x46546c67,2,28+json.length+length,json.length,0x4e4f534a].forEach((v,i)=>header.writeUInt32LE(v,4*i))
 bh.writeUInt32LE(length);bh.writeUInt32LE(0x004e4942,4)
 writeFileSync('dist/media/'+id+'.glb',Buffer.concat([header,json,bh,...parts]))
 console.log(id,matrices.length,'joints',pos.length/3,'vertices',idx.length/3,'triangles')
}
module.exports=make
if(require.main===module){make('cai');make('lu')}
