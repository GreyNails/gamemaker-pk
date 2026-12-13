// Shared low-poly meshes and compact GPU streams for ability effects.
// Distances in the geometry library are fractions of the simulation's hit radius.
import {T,pi,tau,cos,sin,seedRandom} from './art.js'

const v=(x,y,z)=>new T.Vector3(x,y,z)
const colors=new Map()
const rgb=hex=>{if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex)}
const white=0xffffff
function meshOf(positions,indices,ink){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setIndex(indices); g.computeVertexNormals()
 if(ink)g.setAttribute('paint',new T.Float32BufferAttribute(ink,3))
 return g
}

// Bake multipart meshes into one colored indexed surface. Scratch geometries
// never reach the renderer and all instances share one copy of the result.
class Model{
 p=[];tri=[];ink=[]
 put(g,transform,col){
  const offset=this.p.length/3,a=g.attributes.position,b=g.attributes.paint
  const pt=new T.Vector3(),index=g.index,base=rgb(col)
  for(let j=0;j<a.count;j++){
   pt.fromBufferAttribute(a,j).applyMatrix4(transform)
   this.p.push(pt.x,pt.y,pt.z)
   if(b)this.ink.push(b.getX(j)*base.r,b.getY(j)*base.g,b.getZ(j)*base.b)
   else this.ink.push(base.r,base.g,base.b)
  }
  for(let j=0;j<(index?index.count:a.count);j++)this.tri.push(offset+(index?index.getX(j):j))
 }
 add(g,col,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZXY'))
  this.put(g,m.scale(v(w,h,d)).setPosition(x,y,z),col)
 }
 path(points,col,thickness,end=thickness,sides=5){
  const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
  const count=points.length*3, vs=[],faces=[]
  const {normals,binormals}=curve.computeFrenetFrames(count,false)
  for(let i=0;i<=count;i++){
   const t=i/count,center=curve.getPointAt(t),r=thickness+(end-thickness)*t
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,pt=center.clone().addScaledVector(normals[i],r*cos(a)).addScaledVector(binormals[i],r*sin(a))
    vs.push(pt.x,pt.y,pt.z)
    if(i<count){
     const l=i*sides+j,k=i*sides+(j+1)%sides
     faces.push(l,k,l+sides,k,k+sides,l+sides)
    }
   }
  }
  this.add(meshOf(vs,faces),col)
 }
 finished(){return meshOf(this.p,this.tri,this.ink)}
}
const shell=new T.SphereGeometry(1,10,7)
const pebble=new T.IcosahedronGeometry(1,0)

function leaf(steps=9,ribs=4){
 // Ridged, folded petal from the stem at y=0 to its rounded tip at y=1.
 const vs=[],ix=[],tones=[]
 for(let i=0;i<=steps;i++)for(let j=0;j<=ribs;j++){
  const u=i/steps,v=2*j/ribs-1,w=Math.pow(sin(pi*u),.52)*(.17+.27*u)
  vs.push(v*w,u-.055*Math.abs(v)*u*u,.08*v*v*sin(u*pi)+.27*u*u)
  const edge=Math.abs(v)
  tones.push(.68+.31*u+.08*edge,.43+.54*u+.16*edge,.58+.34*u+.13*edge)
  let n=i*(ribs+1)+j,next=n+ribs+1
  if(i<steps&&j<ribs)ix.push(n,n+1,next,n+1,next+1,next)
 }
 return meshOf(vs,ix,tones)
}
function lotus(){
 const m=new Model(),blade=leaf(9,4)
 for(let k=0;k<3;k++){
  const n=[9,7,5][k]
  for(let i=0;i<n;i++){
   let t=tau*i/n+k*1.3
   m.add(blade,[0xf04c91,0xff9ecf,0xfff0da][k],.053*sin(t),.053*cos(t),.038*k,.79-k*.13,.94-k*.14,.85,.12+k*.32,.14*sin(t*4),-t)
  }
 }
 m.add(shell,0xffc01c,0,0,.49,.22,.22,.13)
 for(let i=0;i<8;i++)m.add(pebble,0xfff6ab,.19*sin(i*pi/4),.19*cos(i*pi/4),.57,.051,.05,.044)
 return m.finished()
}
function star(){
 const m=new Model(),points=[]
 for(let i=0;i<10;i++){
  const t=i*pi/5,r=i%2?.52:1
  points.push([r*sin(t),r*cos(t)])
 }
 const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 m.add(new T.ExtrudeGeometry(s,{depth:.084,bevelEnabled:true,bevelSegments:2,bevelSize:.049,bevelThickness:.053}),white,0,0,-.045)
 for(let j=0;j<5;j++)m.add(pebble,0xfff8dd,.35*sin(j*tau/5),.35*cos(j*tau/5),.121,.055,.055,.033)
 return m.finished()
}
function thumbs(){
 const m=new Model(),outline=new T.Shape()
 outline.moveTo(-.49,-.66)
 outline.lineTo(-.49,.06)
 outline.bezierCurveTo(-.12,.29,-.14,.56,-.04,.85)
 outline.bezierCurveTo(.18,1.02,.38,.75,.19,.27)
 outline.lineTo(.67,.27)
 outline.bezierCurveTo(.89,.27,.88,.01,.77,-.059)
 outline.bezierCurveTo(.88,-.16,.79,-.31,.73,-.33)
 outline.bezierCurveTo(.78,-.46,.71,-.56,.63,-.56)
 outline.bezierCurveTo(.66,-.71,.56,-.82,.36,-.82)
 outline.lineTo(-.49,-.66)
 m.add(new T.ExtrudeGeometry(outline,{depth:.097,bevelEnabled:true,bevelSegments:2,bevelSize:.034,bevelThickness:.054,curveSegments:8}),white)
 m.add(new T.BoxGeometry(.33,.96,.24),0xff578f,-.76,-.36,.046)
 m.add(pebble,0xffefa9,-.76,-.63,.176,.07,.07,.041)
 return m.finished()
}
function rock(){
 const m=new Model(),rnd=seedRandom(105)
 const body=new T.IcosahedronGeometry(1,4),a=body.attributes.position
 for(let j=0;j<a.count;j++){
  const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
  const r=.97+.035*sin(x*7+y*2)*cos(y*8+z*6)+.027*cos(y*10-z)
  a.setXYZ(j,x*r,y*r,z*r)
 }
 m.add(body,0x94485b,0,0,0,1.02,.84,.86)
 for(let i=0;i<28;i++){
  const t=tau*rnd(),y=(rnd()-.5)*1.47,r=Math.sqrt(1-y*y),s=.076+rnd()*.134
  m.add(pebble,i%2?0xcc7663:0x703553,.89*r*sin(t),y*.75,.76*r*cos(t),s,s*.8,s)
 }
 for(let i=0;i<9;i++){
  const t=.14+i*.62
  m.add(new T.TorusGeometry(.057,.021,5,11),i%2?0xffd1a5:0xff977c,.79*sin(t),.63*cos(t),.52,1,1,1,-.63*cos(t),.63*sin(t))
 }
 for(let j=0;j<6;j++){
  const a=.65+j*.93,h=.59*cos(a),x=.78*sin(a)
  const z=.84*Math.sqrt(Math.max(.01,1-x*x-h*h/.71))
  for(let k=0;k<4;k++){
   const angle=k*2.39,r=.035+rnd()*.045,dx=x+sin(angle)*.071,dy=h+cos(angle)*.057
   m.add(new T.TorusGeometry(r,r*.36,5,9),k%2?0xfad5b2:0xc58369,dx,dy,z+.024,1,1,.73,-h,x)
  }
 }
 m.add(star(),0xff8f48,0,0,.83,.56,.56,.62,.04,.07,.14)
 for(let s of [-1,1]){
  m.path([[0,.68,0],[.08*s,.88,0],[.31*s,1.15,0]],0xd6a354,.069,.033)
  m.add(pebble,0xffcf90,.31*s,1.15,0,.085,.085,.085)
 }
 return m.finished()
}

function receiver(){
 const m=new Model()
 // Rounded handset with flared speaker ends, clearly legible at a distance.
 m.path([[-.72,-.17,0],[-.58,.22,0],[-.29,.46,0],[.24,.46,0],[.58,.22,0],[.72,-.17,0]],0xff4676,.136,.136,8)
 for(let s of [-1,1]){
  m.add(new T.CylinderGeometry(.195,.325,.34,16),0xff5878,.685*s,-.11,0,1,1,1,0,0,s*.21)
  m.add(new T.CylinderGeometry(.32,.344,.06,16),0xffeee5,.637*s,-.275,0,1,1,1,0,0,s*.21)
 }
 return m.finished()
}
function crescent(){
 const s=new T.Shape()
 s.moveTo(.53,.91);s.bezierCurveTo(-.54,1.35,-1.28,.45,-.94,-.46)
 s.bezierCurveTo(-.61,-1.22,.39,-1.23,.96,-.42)
 s.bezierCurveTo(.35,-1.03,-.57,-.62,-.52,.07)
 s.bezierCurveTo(-.47,.64,-.12,.85,.53,.91)
 return new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelThickness:.021,bevelSize:.009,bevelSegments:2,curveSegments:22})
}
function pickup(index){
 const m=new Model()
 if(!index){
  const bar=new T.BoxGeometry(1,.328,.19)
  m.add(bar,white);m.add(bar,white,0,0,0,1,1,1,0,0,pi*.5)
 }else{
  const points=index===1?[[.09,.57],[-.46,-.07],[-.1,-.07],[-.18,-.58],[.47,.064],[.147,.064],[.27,.57]]:[[0,.52],[.46,.35],[.39,-.14],[0,-.53],[-.39,-.14],[-.46,.35]]
  m.add(new T.ExtrudeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))),{depth:.055,bevelThickness:.042,bevelSize:.031,bevelSegments:2}),white)
 }
 return m.finished()
}
// Curved silk panels with a rolled hem. Staggered arcs make a raised,
// layered fan when several panels are rotated around the same wrist.
function silk(){
 const g=new T.PlaneGeometry(2,1,36,6),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i),angle=u*1.236
  const r=1+(.32+.15*u)*v+.034*sin(6*u)
  p.setXYZ(i,r*cos(angle),r*sin(angle),.28*sin(u*4)+.13*v*v)
 }
 g.computeVertexNormals();return g
}
function letter(){
 const g=new T.PlaneGeometry(1.57,1,18,7),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  p.setXYZ(i,x,y+.05*cos(x*3),.123*cos(3*x)+.25*y*y)
 }
 g.computeVertexNormals();return g
}
function tide(){
 // The skirt breaks into foam at its upper edge.
 return new T.CylinderGeometry(1,.53,1,72,8,true).translate(0,.5,0)
}
function bell(){
 const g=new T.SphereGeometry(1,40,16,0,tau,0,pi*.534),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const a=Math.atan2(p.getZ(j),p.getX(j))
  const flounce=(1-Math.max(0,p.getY(j)))**3
  p.setY(j,p.getY(j)+cos(a*12)*flounce*.094)
 }
 g.computeVertexNormals();return g
}
function basalt(){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  const f=.89+.19*cos(7*x+y)*sin(5*z-y*3)
  p.setXYZ(j,x*f,y*f,z*f)
 }
 g.computeVertexNormals();return g
}
function fissure(){
 const m=new Model(),rng=seedRandom(185)
 for(let i=0;i<15;i++){
  const a=i*2.399,len=.53+.44*rng()
  let before=0
  for(let j=0;j<6;j++){
   const u=len*j/6,t=len*(j+1)/6,after=(rng()-.5)*.146
   const point=(u,w)=>[u*cos(a)-w*sin(a),.001,u*sin(a)+w*cos(a)]
   const w=.026*(1-.11*j)
   const pts=[point(u,before-w),point(u,before+w),point(t,after-w*.6),point(t,after+w*.6)].flat()
   m.add(meshOf(pts,[0,1,2,1,3,2]),j%2?0xdeb0aa:0xffffff)
   before=after
  }
 }
 return m.finished()
}
const make={
 silk,claw:silk,letter,tide,bell,basalt,fissure,eclipse:()=>new T.PlaneGeometry(2,2),
 shard:()=>new T.OctahedronGeometry(1),
 glow:()=>new T.PlaneGeometry(2,2),flash:()=>new T.PlaneGeometry(2,2),
 flame:()=>new T.PlaneGeometry(2,2).translate(0,1,0),
 bubble:()=>new T.SphereGeometry(1,22,16),foam:()=>new T.SphereGeometry(1,12,8),
 ball:()=>new T.SphereGeometry(1,32,24),gem:()=>new T.IcosahedronGeometry(1,0),
 healing:()=>pickup(0),energy:()=>pickup(1),shield:()=>pickup(2),
 leaf,lotus,star,thumbs,rock,receiver,crescent
}
const vertex=`
 attribute vec3 paint;
 attribute vec4 tint;
 uniform float clock;
 varying vec3 localPos,N,pigment;
 varying vec4 dye;
 varying vec2 coords; varying float positionSeed;
 void main(){
  vec3 p=position;
  vec4 w=instanceMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*modelViewMatrix*w;
  mat3 basis=mat3(instanceMatrix);
  vec3 normalScale=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
  N=normalize(normalMatrix*basis*(normal/max(normalScale,vec3(.000001))));
  localPos=position;
  coords=uv;positionSeed=float(gl_InstanceID)*3.17;
  pigment=paint;
  dye=tint;
 }`
const noise=`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 f=fract(p),i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }`
const shaders={
 eclipse:`vec2 p=localPos.xy*1.53;
  float r=length(p),angle=atan(p.y,p.x);
  vec2 rot=vec2(cos(angle-clock),sin(angle-clock));
  float drift=noise(rot*3.1+clock*.55)*.63+noise(rot*10.-r*2.+clock)*.28+noise(rot*26.+clock*2.)*.18;
  float band=abs(r-1.);
  float heat=exp(-8.*band)*(.22+1.82*drift);
  float cres=1.-smoothstep(.955,.999,r);
  float inner=1.-smoothstep(.866,.884,length(p-vec2(.296,.118)));
  float rim=1.-smoothstep(.016,.036,band);
  float flash=pow(max(0.,1.-abs(r-1.-.24*(drift-.46))),13.);
  float shadow=1.-smoothstep(.95,1.,r);
  vec3 corona=mix(vec3(.105,.003,.35),ink,drift)*heat;
  ink=mix(corona,vec3(.018,.002,.066),shadow*.97);
  ink+=vec3(.88,.035,.18)*flash*.44+vec3(1.41,.37,.69)*rim;
  ink+=vec3(1.17,.091,.263)*cres*(1.-inner)*(.61+.72*drift);
  alpha*=min(1.,shadow*.86+flash+heat)*(1.-smoothstep(1.32,1.5,r));`,
 tide:`float u=coords.x,v=coords.y;
  float phase=clock*2.61+seed;
  vec2 ripple=vec2(u*23.+seed,v*3.1-phase);
  float froth=noise(ripple)*.48+noise(ripple*2.86+phase*.26)*.28+noise(ripple*6.)*.21;
  float edge=.47+froth*.7+.156*sin(u*44.+phase)+.1*cos(u*67.-phase*.91);
  float veil=1.-smoothstep(edge-.031,edge+.016,v);
  float lacing=smoothstep(edge-.184,edge-.006,v)+smoothstep(.644,.766,froth);
  float filaments=pow(abs(cos(37.7*u+froth*7.)),9.);
  ink=mix(ink*.71,vec3(.89,1.,1.19),clamp(lacing+filaments*.19,0.,1.));
  alpha*=smoothstep(.0,.12,v)*veil*(.26+.53*lacing+.16*filaments)*(1.-smoothstep(.91,1.,v));`,
 bell:`float u=coords.x,v=coords.y;
  float edge=1.-abs(n.z);
  float veins=pow(max(0.,cos(50.265*u+.34*sin(v*6.))),14.);
  vec2 point=vec2(fract(u*8.)-.5,v-.66+.043*cos(u*19.));
  float spots=1.-smoothstep(.079,.115,length(point*vec2(.57,1.)));
  float skirt=1.-smoothstep(.0,.146,v);
  ink=mix(ink,vec3(1.26,.91,.86),max(spots,skirt));
  ink+=vec3(.58,.72,1.)*(veins*.38+pow(edge,4.));
  alpha*=.43+.43*edge+veins*.21+spots*.44+skirt*.54;`,
 claw:`float u=coords.x,v=coords.y;
  float flicker=noise(vec2(u*19.-clock*5.,v*6.));
  float height=sin(3.14159*u);
  float x=(v-.5-.15*(flicker-.48))/max(.02,height);
  float d=abs(fract(3.*x+.46)-.5);
  float blade=1.-smoothstep(.013,.22,d);
  ink=mix(ink,vec3(.63,.03,.98),flicker);
  ink+=vec3(1.32,.47,.86)*pow(blade,2.);
  alpha*=height*(1.-smoothstep(.21,.51,abs(x)))*(.14+blade);`,
 silk:`float u=coords.x,v=coords.y;
  float edge=min(v,1.-v);
  float brocade=pow(abs(sin(u*74.)),7.);
  float shine=pow(max(0.,cos(u*9.+v*1.3-clock*8.)),6.);
  float hem=1.-smoothstep(.02,.048,abs(edge-.085));
  ink=mix(ink,vec3(1.26,.78,.34),hem);
  ink+=vec3(.95,.73,.75)*(brocade*.23+shine*.56);
  alpha*=pow(max(0.,sin(3.14159*u)),.52)*(.43+.49*hem+shine*.27+brocade*.16);`,
 letter:`vec2 p=coords;
  vec2 e=min(p,1.-p);
  float margin=min(e.x,e.y);
  float gold=1.-smoothstep(.003,.018,abs(margin-.057));
  vec2 plum=(p-vec2(.64,.49))*vec2(1.57,1.);
  float a=atan(plum.y,plum.x);
  float f=1.-smoothstep(.171,.193,length(plum)-.049*cos(5.*a));
  float stem=1.-smoothstep(.006,.018,abs(p.y-.15-.71*p.x+.09*sin(p.x*7.)));
  vec3 page=mix(vec3(.89,.59,.49),vec3(1.,.928,.775),noise(p*58.));
  page=mix(page,vec3(.11,.036,.047),stem*(1.-smoothstep(.33,.65,p.x)));
  page=mix(page,vec3(.86,.023,.161),f);
  ink=mix(page,vec3(1.3,.62,.11),max(gold,1.-smoothstep(.019,.043,length(plum))));
  alpha*=smoothstep(.003,.026,margin);`,
 rock:`vec2 p=localPos.xy+vec2(.47,.39)*localPos.z;
  float chips=noise(p*9.)*.39+noise(p*26.)*.34+noise(p*93.)*.26;
  float facets=dot(n,normalize(vec3(-.42,.94,.48)));
  float light=.47+.74*max(0.,facets);
  float reef=smoothstep(.42,.71,pigment.r)*smoothstep(.65,.87,localPos.z);
  float foam=pow(max(0.,cos(p.y*22.+clock*3.+6.*chips)),19.);
  ink=ink*light*mix(.39+chips,.91+.39*chips,reef);
  ink+=vec3(.12,.68,.83)*foam*.23+vec3(.19,.26,.38)*pow(1.-abs(n.z),3.);
  ink+=vec3(.63,.38,.12)*reef*pow(max(0.,facets),6.);`,

 glow:`float l=dot(localPos.xy,localPos.xy);
   alpha*=max(0.,exp(-5.4*l)-.005);`,
 flash:`vec2 d=abs(localPos.xy);
   float ray=max(.0,1.-d.y*2.1/(.08+pow(1.-d.x,4.)));
   float ray2=max(.0,1.-d.x*2.1/(.08+pow(1.-d.y,4.)));
   alpha*=max(ray*(1.-d.x),ray2*(1.-d.y))*pow(max(0.,1.-dot(d,d)),.72);`,
 flame:`vec2 uv=coords;
   float t=clock*3.2;
   float x=(uv.x-.5)*2., y=uv.y;
   vec2 p=vec2(x*2.+seed,y*2.4-t*1.44);
   float turbulence=noise(p)*.43+noise(p*2.11+5.34)*.28+noise(p*4.3)*.17+noise(p*8.3)*.12;
   float bend=(noise(vec2(seed,t*.83-y*2.))-.5)*.85;
   x+=(bend+.1*sin(t*5.-y*6.2))*y;
   float tongues=noise(vec2(x*8.+seed,(y-t)*.86));
   float energy=1.04-length(vec2(abs(x)*1.18,y*1.02))+(turbulence-.51)*1.42-y*.16+.56*(tongues-.5)*y;
   alpha*=smoothstep(.0,.34,energy)*smoothstep(.012,.24,y)*(1.-smoothstep(.62,.97,y))*(1.-smoothstep(.53,.96,abs(localPos.x)));
   float ember=smoothstep(.28,.75,ink.r-ink.b);
   vec3 edge=mix(vec3(.098,.003,.29),vec3(.92,.041,.008),ember);
   ink=mix(edge,ink,smoothstep(.08,.74,energy));
   ink=mix(ink,mix(vec3(1.08,.84,1.31),vec3(1.36,1.18,.57),ember),smoothstep(.64,1.19,energy));`,
 bubble:`float rim=1.-abs(n.z);
   float irid=sin(n.y*7.+n.x*2.+clock*3.);
   ink=mix(ink,vec3(1.,.57,.93),irid*.5+.5);
   float gloss=smoothstep(.962,.992,dot(n,normalize(vec3(-.5,.62,.47))));
   ink+=vec3(gloss*.95+rim*.53);
   alpha*=.15+rim*.96+gloss;`,
 ball:`vec3 p=normalize(localPos);
   float d=min(min(abs(p.x),abs(p.z)),min(abs(p.y-.55+.35*p.x*p.x),abs(p.y+.55-.35*p.x*p.x)));
   float grain=noise(p.xy*61.+p.z*7.);
   float roll=.47+.59*max(0.,dot(n,normalize(vec3(-.56,.85,.64))));
   vec3 orange=ink*roll*(.8+.2*grain);
   float seam=1.-smoothstep(.018,.043,d);
   ink=mix(orange,vec3(.041,.012,.008),seam);
   ink+=vec3(1.,.36,.04)*pow(max(0.,1.-abs(n.z)),2.)*.59;`,
 shade:`float rim=pow(max(0.,1.-abs(n.z)),2.);
   float light=.48+.67*max(0.,dot(n,normalize(vec3(-.47,.81,.88))));
   ink=ink*light+rim*vec3(.19,.14,.084);`,
 crescent:`float theta=atan(localPos.y,localPos.x);
   float edge=pow(abs(n.x),4.)+pow(abs(n.y),4.);
   float wisps=noise(localPos.xy*4.+clock*1.8);
   ink=ink*(.68+.58*wisps)+vec3(.83,.31,.64)*edge;
   ink+=vec3(.5,.31,.26)*pow(abs(cos(theta+clock*2.3)),11.);`,
 unlit:''
}
const fragment=body=>`
 uniform float clock;
 varying vec3 localPos,N,pigment;
 varying vec4 dye;
 varying vec2 coords; varying float positionSeed;
 ${noise}
 void main(){
  float alpha=dye.a;
  vec3 n=normalize(N),ink=dye.rgb*pigment;
  float seed=positionSeed;
  ${body}
  if(alpha<.023)discard;
  gl_FragColor=vec4(ink,clamp(alpha,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`

const materials={
 claw:'claw',eclipse:'eclipse',tide:'tide',bell:'bell',silk:'silk',letter:'letter',rock:'rock',fissure:'unlit',
 shard:'unlit',crescent:'crescent',glow:'glow',flash:'flash',flame:'flame',bubble:'bubble',foam:'bubble',
 ball:'ball',gem:'shade',shield:'unlit',healing:'unlit',energy:'unlit'
}
const limits={
 basalt:128,silk:34,letter:24,
 shard:512,glow:112,flash:288,flame:196,bubble:32,foam:256,
 leaf:640,star:84,lotus:44
}
const temp=new T.Object3D()
export class Stamps{
 constructor(parent){
  this.parent=parent;this.pools={};this.clock={value:0}
  this.filaments=new Filaments(parent)
 }
 reset(t){
  this.clock.value=t
  for(let name in this.pools)this.pools[name].count=0
  this.filaments.begin()
 }
 init(name){
  const total=limits[name]||16,mode=materials[name]||'shade'
  const geo=make[name]()
  if(!geo.attributes.paint)geo.setAttribute('paint',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3))
  geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(total*4),4).setUsage(T.DynamicDrawUsage))
  const shine=['glow','flash'].includes(name)
  const material=new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment(shaders[mode]),uniforms:{clock:this.clock},
   depthWrite:!['glow','flash','shard','tide','bubble','foam','fissure','flame','claw','silk'].includes(name),transparent:true,toneMapped:false,
   side:['leaf','lotus','flame','claw','silk','letter','bell','tide','fissure','thumbs'].includes(name)?T.DoubleSide:T.FrontSide,
   blending:shine?T.AdditiveBlending:T.NormalBlending
  })
  material.forceSinglePass=true
  const mesh=new T.InstancedMesh(geo,material,total)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='Power / '+name;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false
  mesh.renderOrder=({eclipse:-6,fissure:-4,glow:-3,flame:2,silk:2,tide:2,star:3,bubble:4,foam:4,shard:6,flash:7})[name]||0
  this.pools[name]=mesh;this.parent.add(mesh)
  return mesh
 }
 draw(name,x,y,z,w,h=w,d=w,ink=white,opacity=1,rz=0,ry=0,rx=0){
  if(opacity<.005||Math.abs(w)<.001||Math.abs(h)<.001)return
  if(name==='bubble'&&w<.16)name='foam'
  const mesh=this.pools[name]||this.init(name)
  if(mesh.count>=mesh.instanceMatrix.count)return
  const col=rgb(ink),index=mesh.count++
  temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,name==='silk'?'YXZ':'ZXY')
  temp.updateMatrix();mesh.setMatrixAt(index,temp.matrix)
  mesh.geometry.attributes.tint.setXYZW(index,col.r,col.g,col.b,opacity)
 }
 end(){
  for(let k in this.pools){
   const m=this.pools[k];m.visible=m.count>0
   if(m.visible){
    for(const a of [m.instanceMatrix,m.geometry.attributes.tint]){
     a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
    }
   }
  }
  this.filaments.finish()
 }
 dispose(){
  for(let m of Object.values(this.pools)){m.removeFromParent();m.dispose();m.material.dispose();m.geometry.dispose()}
  this.pools={}
  this.filaments.dispose()
 }
}

// All swirls, orbit marks and ballistic tails share one streaming triangle buffer.
// The soft core is evaluated across the ribbon, not stamped at every point.
class Filaments{
 constructor(parent){
  const max=16384,g=new T.BufferGeometry()
  this.p=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  this.c=new T.BufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
  const indices=new Uint16Array((max/2-1)*6)
  for(let i=0;i<max-2;i+=2)indices.set([i,i+1,i+2,i+1,i+2,i+3],3*i)
  g.setAttribute('position',this.p);g.setAttribute('tint',this.c)
  // Adjacent strips are separated by degenerate vertices and a pair with
  // explicitly zero alpha at either end.
  g.setIndex(new T.BufferAttribute(indices,1))
  const mat=new T.ShaderMaterial({
   vertexShader:`attribute vec4 tint; varying vec3 hue; varying vec2 local;
    void main(){
     hue=tint.rgb; local=vec2(mod(float(gl_VertexID),2.)*2.-1.,tint.a);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec3 hue; varying vec2 local;
    void main(){
     float a=abs(local.x);
     float gain=pow(1.-a,2.);
     if(gain*local.y<.019)discard;
     vec3 filament=hue+vec3(.38)*pow(1.-a,9.);
     gl_FragColor=vec4(filament,clamp(gain*local.y,0.,1.));
     #include <colorspace_fragment>
    }`,
   depthWrite:false,blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,toneMapped:false
  })
  mat.forceSinglePass=true
  this.mesh=new T.Mesh(g,mat);parent.add(this.mesh)
  this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.name='Power / ribbons'
  this.begin()
 }
 begin(){this.used=0}
 line(n,ink,width,alpha,path,taper=true){
  if(alpha<.01||this.used+2*(n+3)>this.p.count)return
  const color=rgb(ink)
  let prev=path(0),cur=prev
  for(let i=0;i<=n;i++){
   const next=i<n?path((i+1)/n):cur
   const dx=next[0]-prev[0],dy=next[1]-prev[1]-.10*(next[2]-prev[2])
   const scale=width*(taper?Math.pow(Math.max(0,sin(pi*i/n)),.54):1)/Math.max(.001,Math.hypot(dx,dy))
   const sx=-dy*scale,sy=dx*scale
   if(i===0){
    this.p.setXYZ(this.used,...cur);this.c.setXYZW(this.used++,0,0,0,0)
    this.p.setXYZ(this.used,...cur);this.c.setXYZW(this.used++,0,0,0,0)
   }
   for(let j=-1;j<=1;j+=2){
    this.p.setXYZ(this.used,cur[0]+sx*j,cur[1]+sy*j,cur[2]);this.c.setXYZW(this.used++,color.r,color.g,color.b,alpha)
   }
   if(i===n){
    this.p.setXYZ(this.used,...cur);this.c.setXYZW(this.used++,0,0,0,0)
    this.p.setXYZ(this.used,...cur);this.c.setXYZW(this.used++,0,0,0,0)
   }
   prev=cur;cur=next
  }
 }
 finish(){
  this.mesh.visible=this.used>0
  if(!this.used)return
  this.p.clearUpdateRanges();this.c.clearUpdateRanges()
  this.p.addUpdateRange(0,this.used*3);this.c.addUpdateRange(0,this.used*4)
  this.mesh.geometry.setDrawRange(0,(this.used-2)*3)
  this.p.needsUpdate=true;this.c.needsUpdate=true
 }
 dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
