// Stage props made out of the shared, frame-local mesh and ribbon pools.
// Animation time comes from Fight, including the hold on a hard contact.
import {T,pi,tau,sin,cos} from './art.js'
const sat=x=>Math.max(0,Math.min(x,1))
const smooth=x=>(x=sat(x))*x*(3-2*x)
const ease=x=>1-(1-sat(x))**3
const frac=x=>x-Math.floor(x)
const hash=i=>frac(Math.sin(i*457.31+.43)*47333.219)
const ivory=0xfff3d3,red=0xff394c,flame=0xb94cff,sea=0x4aeaff,honey=0xffb92d
const pearl=0xffafd2,orchid=0xff659f,petals=[ivory,orchid,0xffafcc,0xff5189]
const sides=[-1,1]

// Merge tiny surface details in bind space once. A pair of translucent
// silhouettes does not need a second and third full-resolution character.
function silhouette(g){
 const {position,skinWeight,skinIndex}=g.attributes
 if(position.count<8000||!skinWeight||!skinIndex)return g
 const vertices=[],weights=[],joints=[],faces=[]
 const cells=new Map(),remap=new Uint32Array(position.count)
 const box=new T.Box3().setFromBufferAttribute(position)
 const span=box.getSize(new T.Vector3()),step=72/Math.max(span.x,span.y,span.z,.001)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const cell=Math.round((x-box.min.x)*step)+128*Math.round((y-box.min.y)*step)+16384*Math.round((z-box.min.z)*step)
  let index=cells.get(cell)
  if(index==null){
   index=cells.size;cells.set(cell,index)
   vertices.push(x,y,z)
   for(let a=0;a<4;a++){
    weights.push(skinWeight.getComponent(i,a))
    joints.push(skinIndex.getComponent(i,a))
   }
  }
  remap[i]=index
 }
 const id=i=>remap[g.index?g.index.getX(i):i]
 for(let j=0;j<(g.index?.count??position.count);j+=3){
  const a=id(j),b=id(j+1),c=id(j+2)
  if(a!==b&&b!==c&&a!==c)faces.push(a,b,c)
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 out.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 out.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 out.setIndex(faces);out.computeVertexNormals()
 return out
}

// Each of the two echoes freezes an actual posed frame of the skeleton.
class Pose{
 constructor(parent,skin,geometry){
  this.skin=skin
  const material=new T.ShaderMaterial({
   uniforms:{color:{value:new T.Color()},opacity:{value:0},drift:{value:0}},
   vertexShader:`#include <common>
    #include <skinning_pars_vertex>
    varying vec3 N;
    varying vec3 world;
    uniform float drift;
    void main(){
     #include <skinbase_vertex>
     #include <beginnormal_vertex>
     #include <skinnormal_vertex>
     #include <begin_vertex>
     #include <skinning_vertex>
     transformed.x+=drift;
     transformed.z-=.115;
     N=normalMatrix*objectNormal;world=transformed;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
    }`,
   fragmentShader:`varying vec3 N,world;
    uniform vec3 color;
    uniform float opacity;
    void main(){
     float rim=pow(1.-abs(normalize(N).z),2.);
     float light=pow(.5+.5*cos(world.y*44.+world.x*2.),12.);
     gl_FragColor=vec4(color*(.46+rim*1.2+light*.45),opacity*(.43+.45*rim));
     #include <colorspace_fragment>
    }`,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })
  const ghost=this.ghost=new T.SkinnedMesh(geometry,material)
  const bones=skin.skeleton.bones.map(()=>new T.Bone())
  ghost.bind(new T.Skeleton(bones,skin.skeleton.boneInverses.slice()),skin.bindMatrix)
  ghost.visible=false;ghost.renderOrder=-1;ghost.frustumCulled=false
  ghost.name='Power / echo';parent.add(ghost)
 }
 sample(t,dir,ink){
  this.at=t;this.dir=dir
  const {skin,ghost}=this
  for(let j=0;j<ghost.skeleton.bones.length;j++)
   ghost.skeleton.bones[j].matrixWorld.copy(skin.skeleton.bones[j].matrixWorld)
  ghost.material.uniforms.color.value.set(ink)
 }
 draw(t){
  const q=(t-this.at)/.194
  this.ghost.visible=q>=0&&q<1
  if(!this.ghost.visible)return
  const u=this.ghost.material.uniforms
  u.opacity.value=.88*(1-q*q);u.drift.value=-this.dir*q*.19
 }
 dispose(){
  this.ghost.removeFromParent()
  this.ghost.skeleton.dispose()
  this.ghost.material.dispose()
 }
}
export class Echoes{
 constructor(root){this.root=root;this.poses=[];this.cache=new Map()}
 reset(){for(const s of this.poses){s?.two.forEach(v=>v.dispose())}this.poses.length=0}
 dispose(){
  this.reset()
  for(const [g,mesh] of this.cache)if(g!==mesh)mesh.dispose()
  this.cache.clear()
 }
 prepare(actor){
  let skin
  actor?.root?.children[0]?.traverse(o=>{if(o.isSkinnedMesh&&(!skin||o.geometry.attributes.position.count>skin.geometry.attributes.position.count))skin=o})
  if(skin&&!this.cache.has(skin.geometry))this.cache.set(skin.geometry,silhouette(skin.geometry))
  return skin
 }
 draw(p,actor,t){
  let state=this.poses[p.i]
  const dashing=p.move?.k===3&&p.c!==1&&!p.out&&p.lives
  if(dashing&&p.t<.31&&(!state||state.move!==p.move||t-state.last>.087)){
   if(!state){
    const skin=this.prepare(actor)
    if(!skin)return
    state=this.poses[p.i]={two:[0,1].map(()=>new Pose(this.root,skin,this.cache.get(skin.geometry))),index:0}
   }
   state.last=t;state.move=p.move
   state.two[state.index++%2].sample(t,p.dir,[flame,sea,orchid,0x66f1cc,0xffb434,0x7bafff][p.c])
  }
  if(state)for(const ghost of state.two)ghost.draw(t)
 }
}

// A foam skirt follows the expanding edge. Projected droplets have individual
// takeoff speeds and return to the platform before their fade.
export function breaker(fx,x,y,z,r,h,q,power){
 if(q<0||q>=1)return
 const w=r*ease(q*1.35),height=(.37+.78*sin(q*pi))*(1-q*q)*h
 const a=1-smooth((q-.48)/.52),ink=power?honey:sea
 fx.brush.draw('tide',x,y+.024,z,w,height,w*.78,ink,.87*a,q*.07,q*.66)
 fx.brush.draw('tide',x,y+.038,z,w*.88,height*.54,w*.69,power?red:0x078aee,.82*a,0,-q*1.42)
 for(let i=0;i<23;i++){
  const t=sat(q*(1+hash(i)*.45)),theta=i*2.4,d=r*(.24+.93*hash(i+24))*ease(t)
  const size=.034+.078*hash(i*3)
  fx.brush.draw('shard',x+cos(theta)*d,y+.02+4*t*(1-t)*h*(.51+hash(i+16)),z+.71*sin(theta)*d,
   size*.44,size*1.24,size*.44,i%3?ink:ivory,a*(1-t*t),cos(theta)*(t-.5)*3)
 }
}
export function fracture(fx,x,y,z,q,r,ink,power=1){
 if(q<0||q>=1)return
 const span=r*ease(q*3.1),alpha=1-smooth((q-.34)/.66)
 fx.brush.draw('fissure',x,y+.018,z,span,1,span*.72,ink,alpha*.88)
 for(let i=0;i<28;i++){
  const t=sat(q*(1+hash(i)*.79)),angle=i*2.4,d=r*(.39+.54*hash(i+4))*(.56+.61*ease(t))
  const h=4*t*(1-t)*(.25+hash(i+45))*power
  const w=(.036+hash(i+2)**2*.112)*(1-smooth((t-.76)/.24))
  fx.brush.draw('basalt',x+d*cos(angle),y+w*.76+h,z+sin(angle)*d*.65,w,w*.81,w*.71,
   i%6===0?ink:i%3?0x7c5763:0x472e51,alpha,angle+t*7.4,-angle+t*4.3)
 }
}

export function transform(fx,p,q,z){
 const {x,y}=p,t=q*1.45,wind=smooth(t/.57),reveal=sat((t-.56)/.89)
 const a=(1-reveal*reveal)*smooth(t/.15)
 for(let j=0;j<3;j++){
  const scale=(1.31-.87*wind)+reveal*1.61
  fx.ink.line(42,j===2?ivory:j===0?sea:honey,.084+.029*j,a*.95,u=>{
   const angle=t*8.3+j*2.094+u*5.7,r=scale*(1-.33*u)
   return [x+r*cos(angle),y+.05+u*(.54+wind*1.63)+reveal*.73,z+sin(angle)*r*.85]
  })
 }
 for(let j=0;j<32;j++){
  const rise=frac(t*1.1+j*.6123),d=(.68+hash(j)*.87)*(1-rise*.49),theta=j*2.4+rise*2.3
  const size=.025+hash(j+4)*.059
  fx.brush.draw('bubble',x+cos(theta)*d,y+.13+rise*(.61+wind*2.44),z+.62*sin(theta)*d,
   size,size,size,j%2?honey:sea,a*sin(pi*rise))
 }
 fx.glow(x,y+.86,z-.54,.59+wind*1.26,wind>.86?honey:sea,a*.87,1.17+wind*.87)
 if(t<.52)return
 const v=sat((t-.52)/.93),wave=sat((t-.56)/.76)
 breaker(fx,x,y,z,2.34,1.17,wave,true)
 fracture(fx,x,y,z,wave,1.87,honey,.86)
 for(let i=0;i<10;i++){
  const angle=tau*i/10+t*.82,r=.46+ease(v)*1.41,k=.096+.143*hash(i)
  fx.brush.draw('star',x+cos(angle)*r,y+1.31+r*.78*sin(angle),z-.68+.22*sin(angle*3),
   k,k,k,i%2?honey:ivory,(1-v*v)*.91,angle+t*3,t*.48)
 }
}

// Phase two keeps a low ring of rising spray and embers close to the fists.
// The high-intensity layers last only as long as the actual swing.
export function aura(fx,p,actor,z){
 const t=fx.t+(p.transformTime||0),active=p.move&&p.t<p.move.wind+p.move.active,n=active?1:.34
 const phase=t*5.64+p.i
 for(let s of sides){
  const hand=actor?.anchors?.[s<0?'left':'right']
  if(!hand)continue
  const {x,y,z}=hand
  const rad=(.184+.055*sin(phase+s))*(active?1.26:1)
  fx.glow(x,y,z-.072,rad*1.94,s<0?honey:red,.55*n)
  fx.halo(x,y,z,rad,honey,.89*n,.036,.84,phase*s,4.8,.69)
  for(let j=0;j<4;j++){
   const rise=frac(t*2.54+j*.25),angle=phase+j*2.4
   fx.brush.draw('shard',x+.132*cos(angle),y-.041+rise*.54,z+.12*sin(angle),
    .013,.063,.014,j%2?honey:ivory,(1-rise)*n,-.54*s)
  }
 }
 if(p.ground<0)return
 for(let j=0;j<12;j++){
  const q=frac(t*1.29+j*.618),theta=phase*.45+j*2.4,w=(.016+.028*hash(j))*(1-q*.5)
  fx.brush.draw('bubble',p.x+cos(theta)*(.52+.16*q),p.y+.046+q*q*.61,z+sin(theta)*.44,w,w,w,j%2?honey:sea,.71*sin(pi*q))
 }
}
export function marks(fx,p,z){
 if(p.mark>0){
  const r=.143+.014*sin(fx.t*9),y=p.y+p.def.h*.72,v=sat(p.mark*3)
  fx.brush.draw('crescent',p.x,y,z+.48,r,r,r,flame,v,fx.t*3)
  fx.glow(p.x,y,z+.41,.34,flame,v*.64)
 }
 if(p.slow>0){
  for(let i=0;i<4;i++){
   const angle=i*pi*.5+fx.t*3.2
   fx.brush.draw('shard',p.x+cos(angle)*.46,p.y+.20+.066*sin(angle*2),z+sin(angle)*.34,.033,.082,.02,sea,sat(p.slow*3),.65)
  }
 }
}
export function melee(fx,e,p,actor,q,age){
 const {c,k,dir:d,z}=e,b=fx.brush,air=k===4,dash=k===3,heavy=k===1
 const x=air||dash?p.x:e.x,y=air||dash?p.y:e.y
 const v=smooth(1-q),op=(1-q*q),arc=ease(q)
 const charge=e.charged||0,combo=e.combo||1
 const hot=e.phase===2,ink=hot?honey:sea
 const ground=air&&!e.air?Math.max(0,e.y-.61):e.y
 if(c===0){
  if(heavy){
   const r=1.2+.31*charge,turn=d*(1.27-arc*2.13)
   b.draw('claw',x+d*.21,y+1.04,z+.14,d*r,r*.82,.42,red,v*.91,turn,.11,d*.27)
   b.draw('crescent',x+d*1.02,y+1.12,z-.4,.72,.72,.72,red,.52*v,turn)
   for(let i=0;i<11;i++){
    const u=hash(i),angle=(u-.45)*1.91+turn
    b.draw('flame',x+d*r*cos(angle),y+1.03+r*.62*sin(angle),z-.16,.15,.3*op,.23,i%2?red:flame,v,-d*.65)
   }
  }else if(dash){
   for(let i=0;i<5;i++){
    const u=i/5,dx=(x-e.x)*u
    b.draw('flame',e.x+dx,y+.06,z-.14,.45,.51*v,.62,flame,op,-d*.83)
   }
  }else if(air){
   for(let j=0;j<8;j++){
    const u=j/8,a=u*5.1+age*11
    const px=x+cos(a)*.52,py=y+.85-u*1.51
    if(py>=ground)b.draw('flame',px,py,z+sin(a)*.48,.32,.65*(1-.67*u),1,j%2?flame:0x6322ff,op*.78,-.36*d)
   }
   b.draw('crescent',x+d*.16,y+1.34,z-.39,.69,.69,.69,flame,v,-1.76+arc*2.16)
  }else{
   const hand=actor?.anchors?.[combo===2?'left':'right']
   if(hand)b.draw('flame',hand.x,hand.y-.13,hand.z,.24,.32+.041*combo,1,combo===3?red:flame,v,-d*.49)
   if(combo===3)b.draw('crescent',x+d*1.12,y+1.1,z-.06,.38,.38,.38,flame,v,arc*3)
  }
  return
 }
 if(c===1){
  if(heavy){
   for(let i=0;i<5;i++){
    const a=i*1.257+age*9.2*d,r=(.56+arc*1.29)*(.83+charge*.17)
    const h=.19+.095*charge
    b.draw('star',x+cos(a)*r,y+.83+.29*sin(a),z+.65*sin(a),h*.84,h*.84,h*.84,i%2?ink:pearl,op,a*2,a*.61)
   }
   breaker(fx,x,y,z,1.98,.63,q,hot)
  }else if(dash){
   const r=.46+.19*v
   const height=.23*op+.071
   b.draw('rock',x+d*.28,y+height,z-.23,r*1.32,height,r,hot?0xffbb6c:ivory,op,d*(.074+.044*sin(age*37)),.23)
   for(let i=0;i<10;i++){
    const u=i/10,px=x-d*(.1+u*1.36)
    b.draw('basalt',px,y+.044+.28*sin(u*pi)*(1-q),z+.27*sin(i*2.41),.064,.094,.063,i%2?ink:0xb18a66,v,u*7+age*13)
   }
  }else if(air){
   const top=y+.081+.082*sin(age*18),w=.73+.083*sin(age*24)
   b.draw('bell',x,top,z-.22,w,.46,w*.78,hot?0xff6133:0xe15adc,op,0,age)
   for(let i=0;i<7;i++){
    const a=i*tau/7
    fx.ink.line(17,i%2?ink:pearl,.054,.89*op,u=>[x+cos(a)*w*.74+.116*sin(10*u+age*21+i),top-u*(.56+.37*hash(i)),z-.21+sin(a)*.41])
   }
   breaker(fx,e.x,ground,z,.97,.56,q,hot)
  }else{
   const hand=actor?.anchors?.[combo===2?'left':'right']
   const px=hand?.x??x+d*.68,py=hand?.y??y+.93
   const w=.16+.056*combo
   b.draw('thumbs',px+d*.19,py+.13*arc,z+.24,d*w,w,w,hot?honey:ivory,op,d*(arc-.76)*.73)
   for(let j=0;j<3;j++){
    const a=j*2.09+age*8.2,r=.21+.14*arc
    b.draw('star',px+d*.19+cos(a)*r,py+.14+sin(a)*r,z+.28,.069,.069,.069,j%2?ink:pearl,v,a)
   }
   if(combo===3||hot)fx.halo(px,py,z+.04,.16+arc*.41,ink,v,.069,.88,age*11,5.95,.14)
  }
  if(hot){
   for(let j=0;j<2;j++){
    fx.ink.line(21,j?ivory:honey,j?.041:.114,v,u=>{
     const a=(u-.46)*2.66-.71+arc+.24*j,r=.74+.53*u
     return [x+d*r*cos(a),y+.83+r*sin(a),z+.38*sin(pi*u)+.027*sin(u*37+age*47)]
    })
   }
  }
  return
 }
 const px=x+d*.21,py=y+1.03
 if(heavy){
  for(let j=0;j<3;j++){
   const a=age*7.3*d+j*2.094,r=1.24+arc*.68
   b.draw('silk',x,y+.86+j*.138,z,r,r,.81,j===1?ivory:orchid,.89*op,0,a,1.36)
   b.draw('lotus',x+cos(a)*r,y+.24+q*.32,z+sin(a)*.63,.195,.195,.195,ivory,v,a,0,-.61)
  }
 }else if(dash){
  for(let j=0;j<4;j++){
   const u=j/4,t=sat((q-u*.36)*1.81),w=(.166+.116*sin(pi*t))*sin(pi*t)
   b.draw('lotus',e.x+(x-e.x)*u,y+.102,z,w,w,w,ivory,op,age*2+j,0,-1.22)
  }
 }else if(air){
  for(let j=0;j<4;j++){
   const scale=.398*ease(q*5)*(.78+hash(j)*.38),a=j*2.4+age*3
   b.draw('lotus',e.x+cos(a)*.44,ground+.11+.111*j,z-.19+sin(a)*.43,scale,scale,scale,ivory,op,a,.25,-.83)
  }
  for(let j=0;j<8;j++){
   const a=j*2.4
   const thread=u=>{
    const h=ground+.08+u*(y-ground+.45),angle=a+age*3+u*2.3
    return [x+.77*cos(angle)*sin(pi*u),h,z+.46*sin(angle)]
   }
   fx.ink.line(21,j%2?0xbfe6a2:ivory,.033,op*.86,thread)
   for(let i=0;i<5;i++){
    const u=frac(j*.31+age*1.59+i*.2)
    const [px,py,pz]=thread(u)
    b.draw('leaf',px,py,pz,.049,.184,.057,i%2?0x9de488:0xfff5d7,op*sin(pi*u),pi+.7*sin(a+u*7),u*4)
   }
  }
 }else{
  const r=.83+.12*combo,angle=(combo===2?-1:1)*d*(.49-arc*1.42)
  b.draw('silk',px,py,z,d*r,r*.83,.64,combo===3?ivory:pearl,op,angle,0,.32)
 }
 // Petals start on the moving fan edge, on the footpath, or in the updraft.
 for(let j=0;j<(heavy?33:17);j++){
  const u=hash(j),a=u*tau+age*6,rad=heavy?1.1+arc*.94:.36+.65*arc
  const xx=air?x+cos(a)*.72:dash?e.x+(x-e.x)*u:heavy?x+cos(a)*rad:px+d*rad*cos((u-.5)*2.3)
  const yy=air?ground+u*(y-ground+1.44):dash?y+.11+u+.15*sin(a):heavy?y+.47+u+.21*sin(a):py+.81*sin((u-.5)*2.3)
  b.draw('leaf',xx,yy,z+.47*sin(a),.09,.17,.09,petals[j%4],op,a*2,age*9+j,.41)
 }
}

// A foreshortened dark disc forms over the caster. Each wave starts with
// a fissure, then a jet of fire and a short-lived filament of white heat.
export function eclipse(fx,e,x,y,q){
 const z=e.z,grow=ease(q*5+.09),fade=1-smooth((q-.48)/.52),radius=(e.r||4.25)*grow
 const h=y+2.39+.22*sin(q*pi),disk=(1.53+.19*grow)*grow
 fx.brush.draw('eclipse',x,h,z-1.79,disk,disk,1,flame,fade,-.32+q*.74)
 fx.glow(x,h,z-1.83,disk*1.82,0x4e07ff,.67*fade)
 for(const s of sides){
  const r=disk*(.65+.073*sin(q*9+s))
  fx.halo(x,h,z-1.53,r,s===1?ivory:red,.83*fade,.051,.97,s*3.1+q*3.1,1.88,.23)
 }
 fracture(fx,x,y,z,q,radius,0xec48ff,1.11)
 fx.halo(x,y+.066,z,radius,flame,fade,.126,.07,q*4,tau,.49)
 for(let i=-6;i<=6;i++){
  const local=(q-.024*Math.abs(i))*1.17
  if(local<0||local>1)continue
  const burst=ease(local*4.2)*(1-smooth((local-.31)/.69))
  const lateral=i*.61,dx=x+lateral,depth=z-.52-.22*cos(i*3.12)
  const height=(.47+hash(i+38)*.74+.52*Math.abs(i)/6)*burst
  fx.brush.draw('flame',dx,y,depth,.89,height*1.18,1,i%2?flame:0x7133ff,fade,-lateral*.068)
  fx.brush.draw('flame',dx,y+.021,depth+.21,.44,height*.87,1,0xff68d1,fade*.86,lateral*.048,.59)
  fx.glow(dx,y+.24,depth,.95,flame,.59*fade,.63+height*.93)
  if(i!==0&&i%2===0)for(let j=0;j<2;j++){
   const k=Math.floor(local*17)
   fx.ink.line(31,j?ivory:flame,j?.039:.112,burst*.88,u=>{
    const shake=hash(k*3+Math.floor(u*26)+i*43)-.5
    return [dx-lateral*(u**2)*.76+shake*.32*u,y+.061+u*(2.08+hash(i)*1.39),depth-.37*u]
   })
  }
 }
 for(let i=0;i<68;i++){
  const u=frac(q*1.37+i*.418),px=x+radius*(hash(i)-.5)*2
  fx.brush.draw('shard',px+.29*u*sin(8*i+q*8),y+.04+u*u*3.89,z+.37*cos(i),
   .014+.013*hash(i+30),.063+.099*hash(i+7),.017,i%3?flame:ivory,fade*(1-u*u),sin(i)*.48)
 }
}

export function meteor(fx,b,h){
 const {x,y,r}=b,z=h.z,t=fx.t,age=t-h.start
 const hot=(b.sourcePhase??b.owner?.phase)===2,ink=hot?honey:sea
 const landing=h.landing??(h.landing=y-5.8-b.vy*(1.05-b.life)),d=y-landing
 const q=sat(1-(d-r)/(5.8-r)),a=smooth(b.life/.16)
 const crush=ease((r-d)/(1.11*r))
 const w=r*(1+.11*crush),h0=r*(1-.57*crush)
 const height=Math.max(landing+.86*h0,y)
 const v=a*smooth((d+.44)/1.1)
 if(d>.23){
  fx.halo(x,landing+.046,z,r,red,a,.078,.08)
  fx.halo(x,landing+.063,z,r*(1-q*.81),ivory,a,.069,.08)
  fx.glow(x,landing+.064,z,1.44*r,hot?honey:red,.58*a,.25)
  for(let j=0;j<5;j++){
   const theta=j*tau/5+age*2
   const px=x+r*cos(theta),pz=z+r*.67*sin(theta)
   fx.brush.draw('star',px,landing+.089,pz,.11,.11,.11,ink,a,-theta,0,-1.31)
  }
 }
 if(v>.02){
  fx.brush.draw('rock',x,height,z-.23,w,h0,w,hot?0xffbe73:ivory,v,-.11+age*.54,.37*sin(age*3.2))
  fx.glow(x,height,z-.77,w*1.82,ink,.64*v)
  for(let j=0;j<7;j++){
   const th=j*tau/7+age*4.4,front=sin(th)>.45
   fx.ink.line(26,j%2?ivory:ink,j%2?.064:.116,v*(front?.41:.87),u=>{
    const angle=th+u*1.62,rad=w*(1.04-.41*u)
    return [x+cos(angle)*rad,height-.34+u*2.79,z+sin(angle)*rad*.82]
   })
  }
  for(let i=0;i<19;i++){
   const theta=i*2.4+age*3,u=frac(age*2.5+i*.633)
   const size=(.053+.082*hash(i))*(1-u*.71)
   const px=x+cos(theta)*w*(1.02+.15*u),pz=z+.71*sin(theta)*w
   fx.brush.draw(i%4?'bubble':'basalt',px,height+u*2.44,pz,size,size*(1+u),size,i%2?ink:pearl,v*(1-u),age*6)
   if(hot&&i%2)fx.brush.draw('flame',px,height+.16,pz,.36,.97,.4,honey,v,-.16*cos(theta))
  }
 }
 if(d<r&&h.splash==null)h.splash=t
 if(h.splash!=null){
  const q=(t-h.splash)/.58
  fracture(fx,x,landing,z,q,r*1.67,hot?honey:0xff8374,1.53)
  breaker(fx,x,landing,z,r*1.83,1.61,q,hot)
  fx.splash(x,landing,z,q,r*1.39,hot)
 }
}
