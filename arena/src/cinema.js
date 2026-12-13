import {T,group,oval,arc,glow,pi,tau,sin,cos,seedRandom,add,batch} from './art.js'
import {Willow} from './willow.js'
import {motion,keys,ramp,unit} from './duel.js'
const V=T.Vector3
const rise=(t,begin,end)=>ramp(t,begin,end)
const band=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d))
// Every shot uses world-space targets. Cuts are on the turn of a wrist,
// the instant a root tears free, first contact, and the opponent landing.
const cuts=[
 [0,[[0,0,1.14,4.55,0,.981,0,0],[.54,.17,1.12,4.22,-.08,.972,.06,0]]],
 [.54,[[.54, .04,1.36,1.03,-1.14,1.34,.162,.042],
 [1.08,-.32,1.59,1.07,-1.16,1.48,.151,.009],[1.5,-.53,1.503,1.18,-1.16,1.49,.147,-.04],[1.78,-.38,1.29,1.52,-1.07,1.27,.087,-.056]]],
 [1.78,[[1.78,-.31,1.66,2.72,-1,.83,0,.067],[2.12,-.03,1.2,2.72,-.934,.66,.01,.041],[2.4,.2,.71,2.54,-.91,.71,.08,.02]]],
 [2.40,[[2.40,-1.84,.28,1.73,-.86,.43,.017,-.112],[2.75,-1.86,.17,1.79,-.79,.56,.05,-.097],[3.06,-1.71,.1,2.38,-.84,1.27,.083,-.025]]],
 [3.06,[[3.06,.47,.705,5.97,-.58,1.82,.1,.04],[3.52,.66,.52,6.59,-.39,1.966,.094,.025],[3.93,.9,.78,6.08,-.31,1.85,.079,.0]]],
 [3.93,[[3.93,-1.66,2.43,3.26,-.62,1.41,.07,-.131],[4.19,-.74,2.03,3.48,-.41,1.35,.064,-.045],[4.35,.33,1.31,3.95,.087,1.18,.097,.061]]],
 [4.35,[[4.35,1.16,1.05,2.98,1.07,1.153,.02,.081],[4.44,1.59,.88,2.35,1.21,1.12,.033,.048],[4.64,1.85,.981,2.66,1.37,1.19,.03,.031]]],
 [4.64,[[4.64,-.26,1.31,5.37,.371,1.171,0,-.023],[5.04,.76,1.41,5.82,1.095,1.27,0,-.061],[5.35,1.98,1.042,5.121,1.791,1,0,-.014]]],
 [5.35,[[5.35,3.97,.362,3.28,2.93,.716,0,-.035],[5.48,4.03,.19,3.24,3.01,.586,.02,-.021],[5.98,4.73,.51,3.45,2.62,.687,0,.008]]],
 [5.98,[[5.98,.04,1.12,1.75,-1.014,1.228,.06,.018],[6.46,-.16,1.54,1.73,-1.03,1.381,.06,-.011],[6.92,-.16,1.55,2.16,-1.064,1.333,.08,-.012]]],
 [6.92,[[6.92,.84,1.31,5.52,.9,1.015,0,0],[7.60,.934,1.26,5.24,.95,1.02,0,0]]]
]
const colors=['#fde7da','#f87196','#ffaeaf','#f8d792','#fffaf6']
function scatter(root,count,geometry,material,random,palette){
 const particles=new T.InstancedMesh(geometry,material,count)
 particles.instanceMatrix.setUsage(T.DynamicDrawUsage);particles.frustumCulled=false
 for(let i=0;i<count;i++)particles.setColorAt(i,new T.Color(palette[Math.floor(random()*palette.length)]))
 root.add(particles);return particles
}
function silk(){
 const g=new T.PlaneGeometry(2,2,5,6)
 const p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const u=p.getX(j),v=p.getY(j)
  p.setXYZ(j,u*.719*Math.sqrt(Math.max(.0001,1-.99*v*v))*(1+.31*v),v-.24*Math.exp(-u*u*19)*Math.max(0,v)**5,u*u*.23+v*v*.28)
 }
 g.computeVertexNormals();return g
}
function blossom(parent){
 const root=group(parent),geo=silk(),ink=[]
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const c=new T.Color('#a01e48').lerp(new T.Color('#ffd9cc'),rise(p.getY(i),-.97,.8))
  ink.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 const satin=new T.MeshStandardMaterial({vertexColors:true,emissive:0x921935,side:T.DoubleSide,roughness:.43})
 for(let i=0;i<12;i++){
  const ring=group(root),inner=i>6
  ring.rotation.z=tau*(inner?(i-7+.48)/5:i/7)
  const lobe=add(ring,geo,satin,0,inner?.022:.039,inner?.016:0)
  lobe.scale.setScalar(inner?.034:.048);lobe.rotation.set(inner?.6:.18,.24,.1)
 }
 const heart=group(root)
 oval(heart,'!#ffffae',0,0,.027,.01)
 for(let k=0;k<23;k++){
  const a=k*2.4,l=.009+k*.0006
  oval(heart,'!#ffce72',l*sin(a),l*cos(a),.033+.009*sin(k*5),.0025)
 }
 batch(heart)
 return root
}
function terrace(parent,rng){
 const fissure=group(parent)
 for(let i=0;i<11;i++){
  const angle=i*2.411,len=.56+rng()*.94
  const line=[]
  for(let j=0;j<7;j++){
   const d=len*j/6,a=angle+(rng()-.5)*.44
   line.push([d*cos(a),.01+rng()*.003,d*sin(a)])
  }
  arc(fissure,i%4===2?'!#cd7856':'#261820',line,.004+rng()*.008)
 }
 return fissure
}
export class Cinema{
 constructor(scene){
  this.root=group(scene);this.root.visible=false
  this.tree=new Willow(this.root)
  const r=seedRandom(127671)
  this.random=Array.from({length:340},()=>[r(),r(),r(),r(),r(),r(),r()])
  this.petals=scatter(this.root,290,silk(),new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide,emissive:0x330513}),r,colors)
  this.stones=scatter(this.root,123,new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({roughness:.95,flatShading:true}),r,['#523933','#9e7761','#685c5c','#40404a'])
  this.stones.castShadow=true
  this.dust=scatter(this.root,196,new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),r,['#e2bf74','#ffcdd6','#ff94ae','#fff1b5'])
  this.fissure=terrace(this.root,r)
  this.light=glow(this.root,'#ff7298',0,0,0,1.1,.5);this.earth=glow(this.root,'#f66b4e',0,0,0,1.3,.5)
  this.flower=blossom(this.root)
  this.object=new T.Object3D();this.axis=new V()
 }
 position(m,cam,lens,p,q){
  const t=m.t,d=m.d,mid=m.mid
  let shot=0
  while(shot+1<cuts.length&&cuts[shot+1][0]<=t)shot++
  const [x,y,z,tx,ty,tz,bank]=keys(t,cuts[shot][1])
  const kick=ts=>t<ts?0:Math.exp(-(t-ts)*14)
  const pulse=kick(4.433)*1.4+kick(5.433)+kick(2.73)*.56
  const shake=pulse*sin(110*t)*.021,scale=Math.max(1,1.58/cam.aspect)
  const target=new V(mid+tx*d,ty+(q.c===1&&shot===6?-.23:0),tz)
  cam.position.set(mid+x*d+shake,y+shake,z)
  cam.position.sub(target).multiplyScalar(scale).add(target)
  cam.lookAt(target);cam.rotateZ(d*(bank+pulse*.012*sin(94*t)));cam.updateMatrixWorld(true)
  lens.dist=target.distanceTo(cam.position);lens.point.copy(target).project(cam);lens.origin.copy(target)
  lens.flash=pulse*.57;lens.color.set('#ffbd88');lens.time=t;lens.intro=.58*band(t,.39,.79,5.41,6.4)
  lens.x=target.x;lens.y=target.y
  return shot
 }
 update(f,actors,cam,lens,fx){
  const m=f.movie
  this.root.visible=!!m
  if(!m)return
  const t=m.t,d=m.d,p=f.players[m.i],q=f.players[m.j],o=this.object
  const u=motion(t),tree=this.tree
  this.shot=this.position(m,cam,lens,p,q)
  const stump=p.x+d*.59
  this.fissure.scale.setScalar(band(t,2.06,2.87,5.61,6.85))
  this.fissure.position.set(stump,0,.09)
  tree.root.rotation.set(u.b,0,-d*u.a,'ZXY')
  this.axis.set(0,1,0).applyQuaternion(tree.root.quaternion)
  tree.root.position.set(p.x+d*u.x,u.y,u.z).addScaledVector(this.axis,-.934)
  tree.update(t,rise(t,2.054,2.86),d*unit(u.wind*.66),1-rise(t,4.557,5.23))
  const fan=actors[m.i].anchors.right
  const flower=band(t,.49,.99,1.94,2.19),toFloor=rise(t,1.47,2.12)
  const flare=this.flower.position
  flare.copy(fan).add(new V(.098*d,.128,.205)).lerp(new V(stump,.062,.09),toFloor)
  this.flower.rotation.set(.18*sin(5*t),d*.5*(1-toFloor),t*2.31)
  this.flower.scale.setScalar(flower*(1+.07*sin(14*t)))
  this.light.position.copy(flare);this.light.material.opacity=flower*.48
  this.earth.position.set(stump,.116,.11);this.earth.material.opacity=.73*band(t,1.98,2.42,2.84,3.47)
  if(flower>.06)fx.flash(flare.x,flare.y,flare.z+.19,'#ff96ac',.22*flower)
  if(t>1.97&&t<3.44)fx.flash(stump,.36,.29,'#ff9276',1.81*band(t,1.97,2.47,2.84,3.44))
  if(t>=4.43&&t<4.72)fx.flash(q.x-.22*d,1.19,.62,'#ffe2ac',1.65*Math.exp(-16*(t-4.43)))
  let pc=0,sc=0,dc=0
  for(let i=0;i<290;i++){
   const [a,b,c,j,h,v,l]=this.random[i],ang=a*tau
   let x,y,z,s
   if(i<65){
    // Fan-borne petals spiral down into the crack in the stone.
    const age=t-.42-b*.79,k=unit(age/(1.71-b*.76)),theta=ang+5.4*k
    s=(.012+j*.032)*band(age,0,.17,1.67-b*.76,2.04-b*.76)
    x=flare.x+cos(theta)*(.12+.35*c)*sin(k*pi)
    y=flare.y+sin(theta)*.37*sin(k*pi)+.41*sin(k*pi)
    z=flare.z+sin(theta)*.4*sin(k*pi)
   }else if(i<208){
    const age=t-3.048-a*1.89
    const k=unit(age/1.86),theta=ang+(.64+v)*age*4.74
    s=(.015+j*.032)*band(age,0,.164,1.9,2.57)
    x=p.x+d*(.5+k*3.1+cos(theta)*(c*1.83+.44))
    y=.1+((b*2.47+.8)*(1-k)+.35)*(.83+.27*sin(theta))
    z=sin(theta)*(.36+h*1.09)
   }else{
    const age=t-4.38-b*.45
    s=(.019+j*.037)*band(age,0,.071,1.9,2.94)
    x=m.mid+d*(1.07+(1-Math.exp(-2.3*age))*(a*4-1.4))
    y=Math.max(.018,1.11+age*(c*3+.11)-2.24*age*age)
    z=(v-.5)*2.11*age
   }
   if(s>.0002){
    o.position.set(x,y,z);o.rotation.set(ang+t*(l*6-3),j+t*2.4,v*6+t*(h*6-3))
    o.scale.set(s,s,s);o.updateMatrix();this.petals.setMatrixAt(pc++,o.matrix)
   }
   if(i>=196)continue
   const age=t-(i<71?2.45:i<134?4.395:5.426)-v*.121
   if(age>0&&age<1.32){
    const root=i<71,air=!root&&i<134
    const speed=(.51+b)*(air?5:2.6)
    const dx=(air?d*(a*2-.54):cos(ang))*speed,dy=.81+j*(root?4.57:3.2)
    let x0=(root?m.mid-.81*d:m.mid+d*(air?1.17:2.97))+dx*age
    let y0=(air?1.17:.014)+dy*age-6.8*age*age,z0=.123+age*(h-.5)*2.79
    if(!air){
     let k=age-dy/6.8
     if(k>0)y0=dy*.28*k-6.8*k*k
     const w=(.009+c*c*.084)*(1-rise(age,.72,1.25))
     o.position.set(x0,Math.max(w*.52,y0),z0);o.scale.set(w,w*.76,w*.65)
     o.rotation.set(ang+age*3,c*4,c+Math.min(.65,age)*h*12);o.updateMatrix()
     this.stones.setMatrixAt(sc++,o.matrix)
    }
    const twinkle=unit(1-age/.77)*(.004+.01*c)
    if(twinkle>0&&y0>0){
     o.position.set(x0,y0,z0);o.scale.set(twinkle,twinkle*(air?8:3),twinkle)
     o.rotation.set(0,0,-Math.atan2(dx,dy-13.6*age));o.updateMatrix()
     this.dust.setMatrixAt(dc++,o.matrix)
    }
   }
  }
  for(const [part,n] of [[this.petals,pc],[this.stones,sc],[this.dust,dc]]){
   part.visible=n>0;part.count=n;part.instanceMatrix.needsUpdate=true
  }
  const power=band(t,3.96,4.397,4.565,4.91)
  if(power>0){
   for(let j=0;j<7;j++)fx.brush.stroke(35,j%2?.026:.088,j%2?'#ffd89d':'#ff5f93',power*(j%2?.71:.52),v=>{
    const angle=u.a-1.45*(1-v)+.087*sin(j*4.4+v*5)
    const r=1.34+.238*j
    return {x:p.x+d*(u.x+r*sin(angle)),y:u.y+r*cos(angle),z:.37*cos(v*5+j)-.2}
   })
  }
  const glint=band(t,4.41,4.433,4.449,4.56)
  if(glint){
   fx.lit.put(q.x-d*.17,1.16,.52,.43,.43,0,1,new T.Color('#ffca9c'),glint*.49)
   fx.lit.put(q.x-d*.17,1.16,.52,1.66,.084,.047,7,new T.Color('#fff3c3'),glint*.68)
  }
 }
}
