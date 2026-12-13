// A complete, uprootable weeping willow. Y=0 is the old soil line. The first
// metre of bole stays almost straight so the wrists can close around it.
// The animation is evaluated from absolute time and works when scrubbed.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {seedRandom} from './art.js'

const {sin,cos,PI}=Math,tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const C=hex=>new T.Color(hex)
const sat=x=>Math.min(1,Math.max(0,x))

// Seamless layers of grains for the soil clinging to the root crown.
function soilMap(){
 const random=seedRandom(99019),n=256,data=new Float32Array(n*n)
 for(let freq=4;freq<=n;freq*=2){
  const grid=Float32Array.from({length:freq*freq},()=>random()-.5)
  const pixel=(x,y)=>grid[(y%freq)*freq+(x%freq)]
  const amp=.73*freq**-.18
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*freq/n,y=j*freq/n,a=Math.floor(x),b=Math.floor(y)
   const u=x-a,v=y-b
   data[j*n+i]+=amp*((1-v)*((1-u)*pixel(a,b)+u*pixel(a+1,b))+v*((1-u)*pixel(a,b+1)+u*pixel(a+1,b+1)))
  }
 }
 const rgb=new Uint8Array(n*n*4)
 for(let i=0;i<data.length;i++){
  const h=sat(.78+data[i]*.66)
  rgb.set([255*h,255*h**1.12,255*h**1.24,255],i*4)
 }
 const tex=new T.DataTexture(rgb,n,n)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

// Fine longitudinal bark ridges and weathered scars. Rings sample UV by arc
// length, so the grain follows each individual fork instead of sliding on it.
function barkMap(){
 const random=seedRandom(5137),canvas=document.createElement('canvas')
 const w=canvas.width=512,h=canvas.height=1024
 const c=canvas.getContext('2d')
 c.fillStyle='#947964';c.fillRect(0,0,w,h);c.lineCap='round'
 function crack(x,y,l,thick,bend,shade){
  c.lineWidth=thick;c.strokeStyle=shade;c.beginPath()
  c.moveTo(x,y)
  c.bezierCurveTo(x+bend,y+l*.36,x-bend*.84,y+l*.73,x+bend*.37,y+l)
  c.stroke()
 }
 for(let i=0;i<5600;i++){
  const x=w*random(),y=h*random(),l=(.3+random()**2)*(i<800?186:46)
  const width=(.18+random()**3)*(i<800?9.7:2.4),bend=l*(random()-.5)*.28
  const color=random()>.67?'#35262b63':'#48322951'
  for(const xx of [x,x<w*.5?x+w:x-w]){
   for(const yy of [y,y-h]){
    if((yy+l<0)||xx<-18||xx>w+18)continue
    crack(xx,yy,l,width,bend,color)
    crack(xx-width*.63,yy,l*.93,width*.23,bend,'#ffd49f60')
   }
  }
 }
 for(let i=0;i<126;i++){
  const x=w*random(),y=h*random()
  for(let j=0;j<37;j++){
   c.fillStyle=j%3?'#49513362':'#ceb1735d'
   c.beginPath();c.ellipse(x+18*(random()-.5),y+57*(random()-.5),.8+random()*2.38,1+random()*4,.1,0,tau);c.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}

// The leaf surface has a folded central vein, not a transparent leaf card.
function leafMap(){
 const canvas=document.createElement('canvas'),w=canvas.width=96,h=canvas.height=384
 const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,w,0)
 for(const [stop,shade] of [[0,'#eeeacf'],[.35,'#e4e6cf'],[.48,'#e3e5d0'],[.5,'#fffdce'],[.53,'#f6f9e7'],[.85,'#ebeed6'],[1,'#fffbe2']]){
  g.addColorStop(stop,shade)
 }
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let j=0;j<21;j++)for(let s of [-1,1]){
  const y=(j+.35)*20
  c.beginPath();c.moveTo(48,y);c.quadraticCurveTo(48+s*17,y-9,48+s*48,y-51)
  c.strokeStyle='#fffddd98';c.lineWidth=1.3;c.stroke()
 }
 c.fillStyle='#ffffce';c.fillRect(47,0,2,h)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

const layout={position:3,uv:2,color:3,centre:3,pendant:4,timing:3}
class Geometry{
 length=0;indices=[]
 constructor(capacity=16384){this.reserve(capacity)}
 reserve(capacity){
  this.capacity=capacity
  for(const [name,size] of Object.entries(layout)){
   const a=new Float32Array(capacity*size)
   if(this[name])a.set(this[name])
   this[name]=a
  }
 }
 vertex(pos,rgb,u,v,centre,anchor,weight,birth,phase,shed){
  if(this.length===this.capacity)this.reserve(Math.ceil(this.capacity*1.35))
  const i=this.length++,j=i*3
  pos.toArray(this.position,j);rgb.toArray(this.color,j)
  this.uv[i*2]=u;this.uv[i*2+1]=v
  centre.toArray(this.centre,j)
  anchor.toArray(this.pendant,i*4);this.pendant[i*4+3]=weight
  this.timing[j]=birth;this.timing[j+1]=phase;this.timing[j+2]=shed
 }
 quad(a,b,c,d){this.indices.push(a,b,c,c,b,d)}
 finish(){
  const g=new T.BufferGeometry()
  for(const [name,size] of Object.entries(layout)){
   g.setAttribute(name,new T.BufferAttribute(this[name].subarray(0,this.length*size),size))
  }
  g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
}

function growTree(){
 const rand=seedRandom(79891),pick=(a,b)=>a+(b-a)*rand(),signed=()=>rand()*2-1
 const wood=new Geometry(),brush=new Geometry(17000),leaves=new Geometry(120000),earth=new Geometry(),bloom=new Geometry()
 const scatter=[],clods=[0,1,2].map(d=>mergeVertices(new T.IcosahedronGeometry(1,d)))
 const grain=C(0xf4e4d6),baseColor=C(0x82695d),brown=C(0x886e56)
 const branches=[],endpoints=[]
 const basis=V(0,1,0)
 function branch(points,r0,r1,begin,end,opts={}){
  const {sides=7,steps=points.length*3,anchor=null,phase=rand()*tau,color=grain,root=false,twig=false,main=false}=opts
  const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p.clone():V(...p)))
  curve.arcLengthDivisions=Math.max(16,steps*3)
  const length=curve.getLength(), frames=curve.computeFrenetFrames(steps,false)
  const geom=twig?brush:wood,styleX=pick(.15,.85),styleY=pick(.01,.99)
  const twist=pick(-.64,.64),shade=pick(.82,1.11)
  const at=t=>begin+(end-begin)*t
  for(let j=0;j<=steps;j++){
   const u=j/steps,pos=curve.getPointAt(u)
   // Narrow the first ring to tuck the cut end into its parent bole. The
   // next rings flare out and ease into the taper of the live bough.
   const collar=main||twig?1:j===0?.38:j===1?.9:j===2?1.07:1
   const taper=main?1-.11*Math.exp(-((u-.21)**2)/.017):1
   const r=(r1+(r0-r1)*(1-u)**.93)*collar*taper
   const nm=frames.normals[j],binorm=frames.binormals[j]
   const weight=anchor?u*u:0
   const ring=geom.length
   const bark=twig?color.clone().multiplyScalar(shade*(.78+.37*u)):color.clone().multiplyScalar(shade*(root?.63+.13*u:.93+.11*u))
   for(let k=0;k<=sides;k++){
    const t=tau*k/sides+twist*u
    const ridge=main?.091:.045
    const irregular=1+ridge*(sin(t*5+u*4.4+phase)+.52*sin(t*8-u*3)+.31*sin(13*t+u*9))
    const buttress=main?Math.max(0,1-u*7)*(.12+.31*Math.max(0,cos(7*t))):0
    const R=r*(irregular+buttress)
    const pt=pos.clone().addScaledVector(nm,cos(t)*R).addScaledVector(binorm,sin(t)*R)
    const rgb=bark.clone().multiplyScalar(1+.09*cos(4*t-u*6)+.057*sin(12*t+phase))
    if((main||root)&&pos.y<.58&&sin(t*4+u*13+phase)>.18)rgb.lerp(C(0x699447),.55)
    geom.vertex(pt,rgb,styleX+k/sides,styleY+u*length*(main?.98:1.36),pos,anchor||pos,weight,at(u),phase,0)
    if(j>0&&k>0){
     const a=ring-sides-1+k-1,b=ring+k-1
     geom.quad(a,a+1,b,b+1)
    }
   }
  }
  return {point:t=>curve.getPointAt(t),at,curve,phase}
 }
 function stone(point,size,color,birth,loose){
  const g=earth,clod=clods[size>.072?2:size>.034?1:0],attr=clod.attributes,n=g.length
  const phase=rand()*tau,rx=pick(.74,1.3),ry=pick(.69,1.17),rz=pick(.7,1.23)
  const turn=new T.Quaternion().setFromEuler(new T.Euler(rand(),rand(),phase))
  const pt=V(),rgb=C(0)
  for(let i=0;i<attr.position.count;i++){
   pt.fromBufferAttribute(attr.position,i).applyQuaternion(turn)
   const height=1+.13*sin(pt.x*6+pt.z*2+phase)*cos(6*pt.y-phase)+.093*sin(pt.z*11+pt.y*5)
   rgb.copy(color).multiplyScalar((.91+.23*pt.y)*(.38+.62*height))
   pt.multiplyScalar(size*height)
   pt.x*=rx;pt.y*=ry;pt.z*=rz;pt.add(point)
   g.vertex(pt,rgb,attr.uv.getX(i),attr.uv.getY(i),point,point,0,birth,phase,loose)
  }
  for(let i=0;i<clod.index.count;i++)g.indices.push(n+clod.index.getX(i))
 }
 function leaf(p,direction,side,l,w,color,anchor,weight,birth,phase,scatterPetal){
  const normal=V().crossVectors(side,direction).normalize()
  const ridge=rand()*.09+.082,hook=pick(.08,.24),origin=leaves.length
  const shed=rand()
  if(scatterPetal)scatter.push({p,anchor,weight,shed,phase})
  for(let j=0;j<5;j++){
   const u=j*.25,extent=[.03,.94,.86,.48,.008][j]*w
   const frame=p.clone().addScaledVector(direction,u*l).addScaledVector(normal,l*hook*u*u).addScaledVector(basis,-l*.18*u*u)
   const rgb=color.clone().multiplyScalar(.87+.28*u)
   for(let k=-1;k<=1;k++){
    const pt=frame.clone().addScaledVector(side,k*extent).addScaledVector(normal,(1-Math.abs(k))*extent*ridge)
    leaves.vertex(pt,rgb,.5+.5*k,u,p,anchor,weight,birth,phase,shed)
   }
   if(!j)continue
   for(let k=0;k<2;k++){
    const i=origin+(j-1)*3+k
    leaves.quad(i,i+1,i+3,i+4)
   }
  }
 }
 // An irregular root collar holding soil. Secondary roots fork beneath it,
 // and third-order feeder roots hang clear when the collar is lifted.
 for(let i=0;i<12;i++){
  const yaw=i*2.399+signed()*.19,d=V(cos(yaw),0,sin(yaw)),side=V(-d.z,0,d.x)
  const rootLength=pick(.32,.68),depth=i===0?.85:pick(.31,.79)
  const pt=(radius,h,a)=>d.clone().multiplyScalar(radius).addScaledVector(basis,h).addScaledVector(side,a)
  const root=branch([pt(.05,.22+rand()*.2,0),pt(.13,.06,.04),pt(.25,-.072,0),
   pt(.71*rootLength,-depth*.31,.05*signed()),pt(rootLength,-depth*.62,.06*signed()),
   pt(.91*rootLength,-depth,.12*signed())],pick(.046,.102),.006,.005,.222,{sides:10,root:true})
  for(let j=0;j<4;j++){
   const t=pick(.21,.82),a=root.point(t),s=j%2?1:-1
   const b=a.clone().addScaledVector(side,s*pick(.066,.17)).addScaledVector(d,.075).addScaledVector(basis,-.043)
   const c=b.clone().addScaledVector(side,pick(-.1,.1)).addScaledVector(basis,-pick(.083,.187))
   const end=c.clone().addScaledVector(d,.06*signed()).addScaledVector(basis,-.065)
   end.y=Math.max(-.86,end.y)
   branch([a,b,c,end],pick(.012,.026),.001,root.at(t)+.04,.29,{sides:5,root:true,steps:7})
   for(let k=0;k<3;k++){
    const h=V().lerpVectors(b,c,rand())
    const h2=h.clone().addScaledVector(d,.08*signed()).addScaledVector(basis,-.07)
    const h3=h2.clone().addScaledVector(side,.07*signed()).addScaledVector(basis,-.081)
    h3.y=Math.max(-.9,h3.y)
    branch([h,h2,h3],.0063,.0004,.16,.35,{sides:3,root:true,steps:4})
   }
   stone(a,pick(.026,.093),baseColor.clone().multiplyScalar(pick(.63,1.28)),.13,rand()>.65?rand()+.1:0)
   scatter.push({p:a})
  }
  for(let j=0;j<8;j++){
   const r=pick(.06,.34),p=pt(r,pick(-.25,-.035),signed()*.097)
   stone(p,pick(.047,.137),brown.clone().multiplyScalar(pick(.54,1.39)),.104,j%3===2?.16+rand():0)
  }
 }
 for(let i=0;i<97;i++){
  const a=rand()*tau,r=rand()*.355
  stone(V(r*sin(a),-.18*rand(),r*cos(a)),pick(.006,.035),brown.clone().multiplyScalar(pick(.66,1.71)),.17,.2+rand())
 }
 clods.forEach(g=>g.dispose())

 // Slight S-curve and a windward lean. The two-hand grip lives between
 // y=.32 and y=1.22. Main scaffolds beyond the fork are asymmetric in 3D.
 const trunk=branch([[0,-.095,0],[.008,.15,.011],[-.015,.4,.01],[.011,.83,-.014],[0,1.13,0],
   [-.071,1.4,.021],[-.018,1.69,.039],[.185,1.99,.013],[.205,2.19,.032],[.098,2.47,-.04],[.21,2.82,-.128],[.41,3.03,-.09]],
   .148,.038,.015,.446,{main:true,sides:24,steps:55,color:C(0xfbeee0)})
 const forks=[
  [.46,[-.32,1.65,.15],[-.59,2.06,.12],[-1.06,2.34,.21],[-1.66,2.43,.33]],
  [.56,[.41,1.89,.12],[.86,2.23,.22],[1.42,2.35,.02],[1.91,2.48,-.18]],
  [.63,[-.24,2.25,-.26],[-.49,2.61,-.54],[-.95,2.73,-.86],[-1.19,2.91,-1.04]],
  [.69,[.31,2.48,.37],[.58,2.88,.65],[.79,3.07,.95],[1.1,3.12,1.17]],
  [.74,[-.19,2.52,.18],[-.72,2.86,.46],[-1.23,2.96,.53],[-1.57,2.91,.38]],
  [.79,[.39,2.66,-.28],[.73,2.92,-.46],[1.34,2.97,-.59],[1.61,3.03,-.63]],
  [.86,[-.14,2.98,-.04],[-.42,3.21,.15],[-.62,3.27,.37],[-1.03,3.25,.33]],
  [.91,[.43,3.12,.09],[.66,3.25,.06],[.96,3.28,.07],[1.19,3.2,.22]],
  [.96,[.22,3.16,-.17],[.123,3.31,-.18],[-.07,3.38,-.12],[-.45,3.42,-.26]]
 ]
 for(let i=0;i<forks.length;i++){
  const [t,...points]=forks[i]
  const origin=trunk.point(t-.044),heel=trunk.point(t).lerp(V(...points[0]),.18)
  const arm=branch([origin,heel,...points],.101-.0068*i,.015,trunk.at(t)+.025,.58+rand()*.041,{sides:12,steps:22})
  branches.push(arm)
  for(let j=0;j<4;j++){
   const u=.21+.201*j+rand()*.118,p=arm.point(u)
   const sign=j%2?1:-1,far=pick(.28,.61),angle=Math.atan2(p.z,p.x)+sign*pick(.46,1.4)
   const axis=V(cos(angle),0,sin(angle))
   const q=(t,r,h)=>p.clone().addScaledVector(axis,t*far).addScaledVector(V(axis.z,0,-axis.x),r).addScaledVector(basis,h)
   const lift=Math.min(pick(.17,.432),3.42-p.y)
   const limb=branch([p,q(.37,signed()*.05,lift*.64),q(.69,signed()*.11,lift),q(1,0,lift-.061)],
    .028+(1-u)*.025,.005,arm.at(u)+.023,.642+rand()*.054,{sides:7,steps:12})
   branches.push(limb)
   for(let k=0;k<3;k++){
    const w=.33+rand()*.66,base=limb.point(w),angle=rand()*tau
    const offset=V(cos(angle)*.29,pick(-.076,.146),sin(angle)*.29)
    const twig=branch([base,base.clone().addScaledVector(offset,.44).addScaledVector(basis,.045),base.clone().add(offset)],
     .012,.0032,limb.at(w)+.017,.73+rand()*.04,{sides:5,steps:6,twig:true,color:C(0x889051)})
    branches.push(twig)
    endpoints.push({parent:twig,u:1},{parent:twig,u:pick(.23,.79)})
   }
   endpoints.push({parent:limb,u:pick(.53,1)})
  }
 }
 // Drooping tendrils are built on the branch surface, with alternating narrow,
 // pointed leaves. Open the central foreground for both hands and the face.
 const shades=[0x2c5e3e,0x2c6f56,0x45804f,0x699837,0x598956,0x85b957,0x87ae48,0xafc767]
 for(const {parent,u} of endpoints){
  const p=parent.point(u),birth=parent.at(u)+.014
  const phase=tau*rand(),zFront=p.z>-.26&&Math.abs(p.x)<.75,depth=Math.sqrt(p.x*p.x+p.z*p.z)
  const spread=V(p.x,0,p.z).normalize()
  const out=pick(.073,.26),len=Math.min(p.y-(zFront?1.8:.53),pick(.49,1.99)*(depth>.96?1:.8))
  const off=V(signed()*.106,0,signed()*.078)
  const curve=[]
  for(let j=0;j<=5;j++){
   const v=j/5
   curve.push(p.clone().addScaledVector(spread,out*(1-(1-v)**4)).addScaledVector(off,sin(v*PI*1.48))
    .addScaledVector(basis,-len*v**1.17))
  }
  const shade=shades[Math.floor(rand()*shades.length)]
  const tendon=branch(curve,.0066,.0015,birth,.932+rand()*.034,{twig:true,sides:3,steps:11,phase,anchor:p,color:C(0xb3a95c)})
  const count=Math.max(9,Math.round(len*pick(15,23)))
  const avgLen=pick(.119,.208)
  for(let i=0;i<count;i++){
   const v=(i+rand()*.61)/count,s=tendon.point(v)
   const a=phase+i*2.42+rand()*.47,width=pick(.009,.022),length=avgLen*pick(.74,1.2)
   const dir=V(cos(a),-pick(1.13,2.96),sin(a)).normalize()
   const side=V(-sin(a),signed()*.24,cos(a)).normalize()
   const color=C(shade).lerp(C(0xc1dc7a),v*v*.28).multiplyScalar((p.z<0?.78:1)*pick(.66,1.24))
   leaf(s,dir,side,length,width,color,p,v*v,tendon.at(v)+.009,phase,i%9===0)
  }
 }
 // Soft new growth near the ends of the wooden boughs gives a rounded crown.
 for(const arm of branches)for(let i=0;i<17;i++){
  const u=rand(),p=arm.point(u),angle=rand()*tau
  const out=V(cos(angle),signed()*.67,sin(angle)).normalize()
  const col=C(shades[Math.floor(rand()*shades.length)]).lerp(C(0xb7c462),.25)
  leaf(p,out,V(-sin(angle),.12,cos(angle)).normalize(),pick(.12,.24),pick(.012,.028),col,p,0,arm.at(u)+.05,angle,i===0)
 }
 for(let i=0;i<78;i++)scatter.push({p:trunk.point(rand())})

 // Cupped petals keep a visible profile during the release, even edge-on.
 for(let i=0;i<scatter.length;i++){
  const a=rand()*tau,size=pick(.038,.094),t=rand()
  const {p,anchor=p,weight=0,phase=a,shed=t}=scatter[i]
  const color=C([0xffbecf,0xffe2dc,0xe65f91,0xff95b7,0xfff3e4][i%5])
  const start=bloom.length
  for(let j=0;j<5;j++){
   const u=j*.25,w=[.045,.36,.51,.434,.183][j]
   for(let k=-1;k<=1;k++){
    const point=V(k*w,u-.49-(j===4&&k===0?.114:0),.122*k*k+.18*u*u).multiplyScalar(size).add(p)
    const tone=C(0xd02965).lerp(color,.28+.72*Math.sqrt(u)).multiplyScalar(.94+.095*Math.abs(k))
    bloom.vertex(point,tone,.5+k*.5,u,p,anchor,weight,shed,phase,.5+.5*sin(a*8.21))
   }
   if(j===0)continue
   for(let k=0;k<2;k++){
    const h=start+(j-1)*3+k
    bloom.quad(h,h+1,h+3,h+4)
   }
  }
 }
 return {wood:wood.finish(),brush:brush.finish(),leaves:leaves.finish(),earth:earth.finish(),bloom:bloom.finish()}
}
const prelude=`
 attribute vec3 centre;
 attribute vec4 pendant;
 attribute vec3 timing;
 uniform float treeClock,treeGrowth,treeFade,treeLift,treeMotion,treeLevel;
 uniform vec3 treeDown,treeRight;
 varying float canopyAlpha;
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 // A flower begins at its moving leaf, including the bend at the end of
 // the pendulous shoot. Reduce this constraint as the petal peels away.
 vec3 droop(){
  vec3 origin=pendant.xyz;
  vec3 stem=centre-origin;
  float phase=timing.y;
  float weight=sqrt(pendant.w);
  float level=smoothstep(1.22,3.36,origin.y);
  float phase2=sin(treeClock*1.84+origin.y);
  vec3 offset=vec3(.024*phase2-.071*treeMotion,0.,.021*sin(treeClock*1.79+origin.x))*level;
  float len=length(stem);
  if(weight>.0 && len>.00001){
   float gust=sin(phase+treeClock*2.74);
   float drag=smoothstep(.025,.84,weight);
   float sway=sin(treeClock*2.65+phase-weight*2.3);
   vec3 goal=normalize(treeDown+.001+treeRight*(.12*sway-treeMotion*.93)
                       +vec3(.032*gust,0.,.073*phase2));
   vec3 bend=normalize(stem/len+goal*(.31+.62*drag));
   offset+=len*(bend-stem/len);
   offset+=treeRight*(.058*sway-.16*treeMotion)*pendant.w;
  }
  return offset;
 }
 vec3 rotateBlade(vec3 blade){
  float phase=timing.y;
  float sway=sin(treeClock*2.65+phase-sqrt(pendant.w)*2.3);
  blade.xz=turn(.39*sway+.22*sin(treeClock*5.1+phase*3.1)+treeMotion*.61)*blade.xz;
  blade.xy=turn(.21*sin(phase+treeClock*2.74)-treeMotion*.27)*blade.xy;
  return blade;
 }
 float flightTime(){
  float bloom=(1.-treeFade)*smoothstep(.91,1.,treeGrowth);
  return clamp((bloom-.36*timing.x)/.64,0.,1.);
 }
 vec3 rotatePetal(vec3 chip){
  float phase=timing.y+2.46*timing.z;
  float fly=flightTime();
  chip.xy=turn(phase+fly*8.)*chip.xy;
  chip.xz=turn(phase*3.+fly*9.+treeClock*.7)*chip.xz;
  chip.yz=turn(phase*1.21+fly*14.)*chip.yz;
  return chip;
 }
`
const rotateNormals=`
 #include <beginnormal_vertex>
 #ifdef LEAF
  objectNormal=rotateBlade(objectNormal);
 #endif
 #ifdef PETAL
  objectNormal=rotatePetal(objectNormal);
 #endif
`
const animate=`
 vec3 transformed=position;
 float phase=timing.y;
 float gust=sin(phase+treeClock*2.74);
 float wind=treeMotion;
 float gone=1.-treeFade;
 float bloomTime=gone*smoothstep(.91,1.,treeGrowth);
 float high=smoothstep(1.22,3.36,centre.y);
 float delay=timing.x;
 float unfurl=smoothstep(delay-.013,delay+.074,treeGrowth);
 canopyAlpha=treeFade;
 #ifdef PETAL
  float fly=flightTime();
  canopyAlpha=smoothstep(.0,.12,fly)*(1.-smoothstep(.48,1.,fly));
  vec3 chip=rotatePetal(position-centre);
  float spread=sin(phase*2.+timing.z*4.81)*(.8+timing.z*1.49);
  transformed=centre+chip+droop()*(1.-smoothstep(.08,.81,fly))
            +treeRight*(spread*fly+wind*fly*.67)
            +treeDown*(fly*fly*3.2-fly*(.5+timing.z*2.3))
            +vec3(.38*sin(fly*6.+phase),.17*gust,cos(phase*3.))*fly;
 #else
  transformed=centre+(position-centre)*unfurl;
  canopyAlpha*=smoothstep(.012,.21,unfurl);
  #ifdef WOOD
   // Wind affects young shoots most strongly, with a rigid base below the grip.
   transformed.x+=high*(.024*sin(treeClock*1.84+centre.y)-.071*wind);
   transformed.z+=high*.021*sin(treeClock*1.79+centre.x);
   canopyAlpha*=1.-smoothstep(.18,.69,bloomTime+.14*high);
  #endif
  #ifdef SOIL
   float s=clamp(treeLift*(.89+timing.z*.68)-timing.z*.11,0.,1.);
   if(timing.z>.0){
    transformed+=treeDown*s*s*(.68+timing.z)+treeRight*(s*sin(phase)*.53-.47*s*wind);
    transformed.z+=s*.38*cos(phase);
    canopyAlpha*=1.-smoothstep(.53,.88,s);
   }
  #endif
  #ifdef FOLIAGE
   transformed+=droop();
   #ifdef LEAF
    vec3 blade=(position-centre)*unfurl;
    transformed+=rotateBlade(blade)-blade;
    float shed=smoothstep(timing.z*.32,timing.z*.32+.29,bloomTime);
    canopyAlpha*=1.-shed;
    #ifdef USE_COLOR
     vColor.rgb=mix(vColor.rgb,vec3(1.,.53,.56),shed);
    #endif
   #else
    canopyAlpha*=1.-smoothstep(.027,.52,bloomTime);
   #endif
  #endif
  // Delay lateral mass until the main trunk is up.
  transformed.y*=.29+.71*smoothstep(.0,.61,treeGrowth);
  transformed.xz*=.44+.56*smoothstep(.0,.78,treeGrowth);
 #endif
 // The lower arm pushes the root ball out in front of the waist, while the
 // trailing branches flex around the far shoulder of the other fighter.
 // Leave the short section inside the hands rigid throughout the sweep.
 float sweep=smoothstep(.16,.38,1.+treeDown.y);
 if(sweep>.0){
  vec3 back=cross(treeRight,treeDown);
  float base=1.-smoothstep(-.11,.81,centre.y);
  float crown=max(smoothstep(1.55,2.48,max(centre.y,pendant.y)),
   smoothstep(.18,.74,abs(centre.x))*smoothstep(.74,1.62,max(centre.y,pendant.y)));
  float nearArm=max(.0,.86-dot(centre,back));
  float curl=.87*nearArm*nearArm/(nearArm+.22);
  float scatterAway=1.;
  #ifdef PETAL
   scatterAway=1.-smoothstep(.21,.81,fly);
  #endif
  transformed+=back*sweep*scatterAway*(crown*curl-.68*base);
 }
 // Bend the crown against the floor when the actor sweeps the tree. Preserve
 // the section of timber, curl the thinner twigs and splay them sideways.
 // Let roots drag against the ground once the collar pulls free of it.
  bool attached=true;
  #ifdef SOIL
   attached=timing.z<=0.;
  #endif
  bool feeder=centre.y<.29;
  if(attached && (feeder?treeLevel>.09:abs(treeDown.y)<.995)){
   float gap=treeLevel-dot(treeDown,transformed);
   float radius=.014+.015*abs(sin(phase+centre.z));
   float zone=.6;
   #ifdef WOOD
    vec3 radial=(position-centre)*unfurl;
    gap+=dot(treeDown,radial);
    radius+=length(radial);
    zone=feeder?.29:.62;
   #endif
   #ifdef SOIL
    gap+=dot(treeDown,position-centre);
    radius=.061;
    zone=.29;
   #endif
   #ifdef FOLIAGE
    float curl=.55+.38*sin(phase+treeClock*6.4+sqrt(pendant.w)*4.7);
    radius+=.139*curl*(1.-smoothstep(-.8,.02,gap));
   #endif
   if(gap<zone){
    float overlap=zone-gap,h=max(.01,zone-radius);
    float push=overlap+h*(exp(-overlap/h)-1.);
    if(feeder){
     vec3 away=centre-treeDown*dot(centre,treeDown);
     transformed+=push*smoothstep(.09,.34,treeLevel)*(-treeDown+away*.89);
    }else{
     vec3 forward=normalize(vec3(0.,1.,0.)-treeDown*treeDown.y);
     vec3 across=cross(forward,treeDown);
     float depth=dot(centre,across);
     transformed+=push*(-treeDown+.39*forward+.48*across*clamp(depth,-1.,1.));
    }
   }
  }
`
function foliageMaterial(type,params,uniforms,shadow=false){
 const flags={
  wood:{WOOD:1},brush:{FOLIAGE:1},leaves:{FOLIAGE:1,LEAF:1},
  earth:{SOIL:1},bloom:{PETAL:1}
 }
 const m=shadow?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):new T.MeshStandardMaterial({
  roughness:.87,vertexColors:true,transparent:true,depthWrite:true,
  side:type==='leaves'||type==='bloom'?T.DoubleSide:T.FrontSide,...params
 })
 m.defines={...m.defines,...flags[type]}
 if(shadow)m.defines.TREE_SHADOW=1
 m.forceSinglePass=true
 m.customProgramCacheKey=()=> 'willow-v1-'+type+shadow
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=prelude+shader.vertexShader
   .replace('#include <beginnormal_vertex>',rotateNormals)
   .replace('#include <begin_vertex>',animate)
  shader.fragmentShader='varying float canopyAlpha;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
   diffuseColor.a*=canopyAlpha;
   #ifdef TREE_SHADOW
    if(diffuseColor.a<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
   #endif
   if(diffuseColor.a<.034) discard;
   #include <alphatest_fragment>
  `)
 }
 return m
}

export class Willow{
 constructor(scene){
  this.root=new T.Group()
  this.root.name='Uprooted willow'
  scene.add(this.root)
  this.art=new T.Group();this.root.add(this.art)
  this.rotation=new T.Quaternion();this.position=V()
  this.uniforms={
   treeClock:{value:0},treeGrowth:{value:0},treeMotion:{value:0},treeFade:{value:1},treeLift:{value:0},treeLevel:{value:0},
   treeDown:{value:V(0,-1,0)},treeRight:{value:V(1,0,0)}
  }
  this.bark=barkMap();this.leaf=leafMap();this.soil=soilMap()
  const mesh=growTree(),params={
   wood:{map:this.bark,bumpMap:this.bark,bumpScale:.011,roughness:.98},
   leaves:{map:this.leaf,roughness:.75,emissive:0x0a1004},
   bloom:{emissive:0x44161e,roughness:.62},
   brush:{roughness:.86},earth:{map:this.soil,bumpMap:this.soil,bumpScale:.002,roughness:.98}
  }
  for(const name of ['wood','brush','leaves','earth','bloom']){
   const part=new T.Mesh(mesh[name],foliageMaterial(name,params[name],this.uniforms))
   part.name='Willow / '+name;part.renderOrder=name==='bloom'?2:0
   part.frustumCulled=false
   if(name!=='bloom'){
    part.castShadow=true;part.receiveShadow=true
    part.customDepthMaterial=foliageMaterial(name,params[name],this.uniforms,true)
   }
   this.art.add(part)
   if(name==='bloom')this.petals=part
  }
  this.update(0,0,0,1)
 }
 update(time,growth=1,motion=0,fade=1){
  const u=this.uniforms
  const scale=Math.abs(this.root.scale.x)
  this.art.visible=growth>.001&&fade>.001&&scale>.00001
  if(!this.art.visible)return
  this.root.getWorldQuaternion(this.rotation).invert()
  this.root.getWorldPosition(this.position)
  u.treeDown.value.set(0,-1,0).applyQuaternion(this.rotation)
  u.treeRight.value.set(1,0,0).applyQuaternion(this.rotation)
  u.treeClock.value=time;u.treeGrowth.value=sat(growth)
  u.treeMotion.value=Math.max(-1,Math.min(1,motion));u.treeFade.value=sat(fade)
  u.treeLevel.value=this.position.y/scale
  u.treeLift.value=sat(u.treeLevel.value*2.24)*sat((growth-.87)*9)
  this.petals.visible=fade<.999&&growth>.91
 }
 dispose(){
  this.root.removeFromParent()
  this.art.children.forEach(o=>{o.customDepthMaterial?.dispose();o.material.dispose();o.geometry.dispose()})
  this.bark.dispose();this.leaf.dispose();this.soil.dispose()
 }
}
