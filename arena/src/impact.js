import {T,sin,cos,pi,tau,seedRandom} from './art.js'
import {roster,clamp} from './data.js'
const cut=v=>Math.max(0,Math.min(1,v))
const colors=['#af51ff','#51eaff','#ff749c','#60eac2','#ff9426','#43cfff']
const accents=['#fc285f','#ff95c7','#ffe9ba','#ffc877','#ffda61','#ba80ff']
const particleType=[10,4,3,3,9,11]
const gold='#ffb83d',coral='#ff3d55'
// One billboard buffer for the whole fight. The particle's major axis follows
// its velocity in world space, so a heavy contact reads from either camera side.
const vertex=`
attribute vec3 centre;
attribute vec4 params,paint;
varying vec2 v;
varying vec4 col;
varying float kind;
void main(){
 v=position.xy;col=paint;kind=params.w;
 vec2 d=v*params.xy;float a=params.z;
 vec4 pos=modelViewMatrix*vec4(centre,1.);
 pos.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
 gl_Position=projectionMatrix*pos;
}`
const fragment=`
varying vec2 v;
varying vec4 col;
varying float kind;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.0796,.0367))));}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
 float r=dot(v,v),a=1.;
 vec3 rgb=col.rgb;
 if(kind<.5){
  a=max(0.,1.-abs(v.x)-abs(v.y));rgb+=pow(a,2.)*vec3(1.8);
 }else if(kind<1.5){
  a=pow(max(0.,1.-r),2.8);
 }else if(kind<2.5){
  float f=noise(v*3.)*.7+noise(v*9.)*.27;
  a=pow(max(0.,1.-r),1.5)*(.45+f);
 }else if(kind<3.5){
  float x=v.x-.16;
  a=1.-smoothstep(.48,.59,r-.27*v.x+.46*smoothstep(.6,.85,v.x)*exp(-v.y*v.y*40.));
  rgb=mix(rgb,vec3(1.,.65,.88),.62*abs(v.y)+.16+.18*x);
 }else if(kind<4.5){
  a=(1.-smoothstep(.86,1.,r))*(.12+.83*smoothstep(.49,.9,r));
  float shine=1.-smoothstep(.09,.29,length(v-vec2(-.38,.53)));
  rgb+=shine*1.6;a+=shine;
 }else if(kind<5.5){
  float spine=abs(v.y-v.x*v.x*.32+.1);
  a=1.-smoothstep(.46,.67,abs(v.x)*.63+spine*.59);
  a*=.66+.34*sin(v.x*37.-spine*12.);rgb+=.38*(1.-smoothstep(.015,.073,spine));
 }else if(kind<6.5){
  float d=1.-abs(v.x)-abs(v.y);a=smoothstep(.15,.34,d);rgb+=.37*step(0.,v.y);
 }else if(kind<7.5){
  a=pow(max(0.,1.-abs(v.y)),5.)*(1.-smoothstep(.15,1.,abs(v.x)));
 }else if(kind<8.5){
  a=1.-smoothstep(.001,.033,abs(r-.83));
 }else if(kind<9.5){
  float turn=atan(v.y,v.x),rad=length(v);
  float edge=.67+.26*cos(turn*5.);
  a=1.-smoothstep(edge-.044,edge+.018,rad);
  rgb+=vec3(.85,.51,.28)*pow(1.-min(1.,rad),2.);
 }else if(kind<10.5){
  float fire=abs(v.x+.19*sin(v.y*5.7))*.81+abs(v.y)*.48;
  a=(1.-smoothstep(.14,.51,fire))*(1.-r);
  rgb=mix(rgb,vec3(1.42,.44,.91),1.-smoothstep(.04,.31,fire));
 }else{
  float curl=length(v)-.29*cos(5.*atan(v.y,v.x));
  a=1.-smoothstep(.46,.61,curl);
  rgb+=vec3(1.,.53,.19)*(1.-smoothstep(.05,.2,r));
 }
 if(a<.002)discard;
 gl_FragColor=vec4(rgb,clamp(a*col.a,0.,1.));
 #include <colorspace_fragment>
}`
class Sprites{
 constructor(scene,max,additive){
  this.limit=max;this.size=0
  const g=this.geometry=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  for(let [key,stride] of [['centre',3],['params',4],['paint',4]]){
   const a=new T.InstancedBufferAttribute(new Float32Array(max*stride),stride).setUsage(T.DynamicDrawUsage)
   g.setAttribute(key,a);this[key]=a
  }
  const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending})
  const mesh=this.mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=additive?9:3;scene.add(mesh)
 }
 put(x,y,z,w,h,r,t,col,opacity){
  if(this.size===this.limit||opacity<=.002)return
  const n=this.size++
  this.centre.setXYZ(n,x,y,z);this.params.setXYZW(n,w,h,r,t)
  this.paint.setXYZW(n,col.r,col.g,col.b,opacity)
 }
 flush(){
  const n=this.size
  this.geometry.instanceCount=n;this.mesh.visible=n>0
  for(const a of [this.centre,this.params,this.paint]){
   a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
  }
  this.size=0
 }
}
const palette=new Map()
function tint(c){if(c.isColor)return c;if(!palette.has(c))palette.set(c,new T.Color(c));return palette.get(c)}
// Tapered travelling strokes. The centre line and both edges are sampled in
// 3D. Thin hot cores ride a translucent, broken outer sheet.
class Strokes{
 constructor(scene){
  this.n=0;this.g=new T.BufferGeometry()
  this.max=7800
  for(const [name,size] of [['position',3],['paint',4],['edge',2]]){
   const a=new T.BufferAttribute(new Float32Array(this.max*2*size),size).setUsage(T.DynamicDrawUsage)
   this[name]=a;this.g.setAttribute(name,a)
  }
  const indices=[]
  for(let j=0;j<this.max-1;j++){
   let i=j*2;indices.push(i,i+1,i+3,i,i+3,i+2)
  }
  this.g.setIndex(indices)
  this.mesh=new T.Mesh(this.g,new T.ShaderMaterial({
   vertexShader:`attribute vec4 paint; attribute vec2 edge; varying vec4 col; varying vec2 coord;
   void main(){col=paint;coord=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec4 col; varying vec2 coord;
   void main(){
    float y=abs(coord.y);float f=coord.x*36.+y*23.;
    float a=pow(max(0.,1.-y),1.8)*(.82+.18*sin(f+sin(coord.x*17.)));
    vec3 rgb=col.rgb+vec3(.9)*pow(1.-y,9.);
    gl_FragColor=vec4(rgb,col.a*a);
    #include <colorspace_fragment>
   }`,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true
  }))
  this.mesh.renderOrder=6;this.mesh.frustumCulled=false;scene.add(this.mesh)
 }
 stroke(count,width,col,alpha,path){
  if(this.n+count+1>=this.max||alpha<.01)return
  const c=tint(col)
  let a=path(0),b=path(1/count)
  for(let j=0;j<=count;j++){
   const u=j/count,r=Math.pow(Math.max(0,sin(u*pi)),.56),dx=b.x-a.x,dy=b.y-a.y
   let scale=width*r/Math.max(.0001,Math.hypot(dx,dy))
   for(let side of [-1,1]){
    const i=this.n*2+(side===1?1:0)
    this.position.setXYZ(i,a.x-side*scale*dy,a.y+side*scale*dx,a.z)
    this.edge.setXY(i,u,side)
    this.paint.setXYZW(i,c.r,c.g,c.b,j===0||j===count?0:r*alpha)
   }
   this.n++;a=b;if(j+2<=count)b=path((j+2)/count)
  }
 }
 flush(){
  this.mesh.visible=!!this.n;this.g.setDrawRange(0,Math.max(0,(this.n-1)*6))
  for(const a of [this.position,this.edge,this.paint]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*2*a.itemSize);a.needsUpdate=true}
  this.n=0
 }
}
const pnt=(x,y,z)=>({x,y,z})
function power(e){
 return e.k===6?1:e.k===1?.69+(e.charged??0)*.26:e.k===0&&e.combo!==3?.28:e.dmg>=13?.69:.5
}
export class Impact{
 constructor(scene){
  this.lit=new Sprites(scene,760,true);this.soft=new Sprites(scene,470,false);this.brush=new Strokes(scene)
  this.light=new T.PointLight(0xffd997,0,5,1.5)
  scene.add(this.light);this.open()
 }
 open(){
  this.r=seedRandom(60905);this.specks=[];this.effects=[];this.queue=[]
  this.tick=0;this.handTracks=Array.from({length:4},()=>({left:[],right:[]}))
  this.light.intensity=0;this.flare=0;this.elapsed=0
 }
 emit(e){if(this.queue.length<100)this.queue.push(e)}
 flash(x,y,z,color,intensity){
  if(this.light.intensity>intensity)return
  this.light.position.set(x,y,z);this.light.intensity=intensity;this.light.color.set(color)
 }
 particle(t,col,x,y,z,vx,vy,vz,w,h,life,g=0,drag=1,spin=0,alpha=1,floor=-10){
  if(this.specks.length>=880)return
  this.specks.push({t,col:tint(col),x,y,z,vx,vy,vz,w,h,life,g,drag,spin,alpha,floor,a:0,angle:this.r()*tau})
 }
 dust(x,y,z,scale,direction,stage){
  const r=this.r
  const c=['#d2ac9b','#84e2f7','#c68bad'][stage]
  for(let j=0;j<scale*11;j++){
   const d=(r()-.5)*6+direction,rad=(.18+r()*.41)*scale
   this.particle(stage===1&&j%3===0?4:2,c,x+(r()-.5)*.26,y+.035,z+r()*.18,d*scale,r()*scale*.82,(r()-.36)*1.25,rad,rad*.65,.19+r()*.39,-.23,2.54,.74,.65)
  }
 }
 spawn(e,actors,f){
  const {type:t,k,c,i,dir}=e,source=e.by??c
  const hot=source===1&&(e.by!=null?e.sourcePhase:e.phase)===2
  const col=hot?gold:colors[source]||'#ffb243',acc=hot?coral:accents[source]||'#fff7ac'
  const r=this.r,z0=actors[i]?.root.position.z||0
  const stage=f.cfg.stage
  let x=e.x,y=e.y,z=z0+.22
  const keep=(life,more={})=>this.effects.push({...e,x,y,z,col,acc,life,hot,a:0,...more})
  if(t==='transform'){keep(1.45);return}
  if(t==='step'||t==='land'||t==='jump'||t==='dash'){
   const foot=actors[i]?.anchors?.[e.foot?'leftFoot':'rightFoot']
   if(t==='step'&&foot)x=foot.x
   const scale=t==='step'?.34:t==='land'?clamp(e.force*.066,.61,1.42):.77
   this.dust(x,y,z,scale,t==='dash'?-dir*2:0,stage)
   if(t!=='step')keep(.32,{scale})
  }else if(t==='cast'&&[0,1,3,4].includes(k)){
   if(e.tier==='low'){
    this.dust(x+dir*.73,y,z,k===1?1:.36,dir,stage)
    this.flash(x+dir*.79,y+.25,z+.36,col,k===1?1.32:.53)
    return
   }
   keep(k===0?.232:k===3?.367:k===4?.43:.372)
   if(k!==0)this.dust(x,y,z,.73,-dir,stage)
   if((k===1&&c!==4)||k===4)this.flash(x+dir*.56,y+1,z+.36,col,1.35+(e.charged??0)*.86)
  }else if(t==='cast'&&k===6){
   keep(c===0?.91:.77)
   this.dust(x,y,z,1.14,-dir,stage)
  }else if(t==='hit'||t==='parry'||t==='block'||t==='ko'){
   const parry=t==='parry',block=t==='block',ko=t==='ko',force=parry?.74:block?.27:ko?1.22:power(e)*(hot?1.15:1)
   const ink=parry?'#73fcff':block?'#77aeff':col
   x-=dir*(block||parry?.61:.176)
   y+=e.hitY||.95;z+=.16
   const hand=actors[e.source]?.anchors?.[e.by===4&&e.k===1&&e.high&&!e.air?'shoulder':e.combo===2?'left':'right']
   if(hand&&!e.kind&&t==='hit'&&e.k!==6&&Math.abs(hand.y-y)<.4&&Math.abs(hand.x-x)<.52){
    y+=.41*(hand.y-y);x+=.23*(hand.x-x)
   }
   const drive=t==='hit'&&e.by===4&&e.k===1&&e.high&&!e.air&&!e.kind
   keep(ko?.86:drive?.34:.52,{force:drive?force*.56:force,col:ink,drive})
   this.flash(x,y,z+.61,parry||block?ink:'#ffbb8b',force*(drive?.83:e.key==='crash'?1.3:2.98))
   for(let j=0;j<force*(drive?11:34)+6;j++){
    const a=(r()-.45)*(j%4?2.14:tau),v=(2.25+r()*10.48)*(.37+force*.88)
    const vx=dir*cos(a)*v,vy=sin(a)*v+v*.16
    const col=j%4===0?acc:j%3===0?ink:j%2?'#ffb35b':'#fff9ce'
    this.particle(0,col,x,y,z,vx,vy,(r()-.52)*4,.088+.026*v,.007+r()*.014,.138+r()*.46,9.7,3.34,0,1.65,e.y)
   }
   for(let j=0;j<9*force;j++){
    this.particle(2,parry?'#6affff':'#ae8a83',x,y,z-.18,dir*r()*3,r()*3-.86,r()-.5,.42,.35,.26+r()*.43,-1,2.74,1,.33)
   }
   if(!parry&&!block&&!ko)for(let j=0;j<14*force;j++)this.motif(e.by,x,y,z,dir*1.6,1.5,force,hot)
  }else if(t==='fullcharge'||t==='spawn'||t==='pickup'||t==='bounce'){
   const bounce=t==='bounce'
   if(bounce)this.dust(x,y-.26,z,.4,dir,stage)
   keep(bounce?.17:.45)
   for(let j=0;j<13;j++){
    const a=j/13*tau
    this.particle(0,col,x,y+.37,z,sin(a)*2.3,1.97+r()*3,cos(a)*1.11,.154,.013,.185+r()*.25,3,1.5)
   }
  }
 }
 motif(c,x,y,z,vx,vy,size,hot=false){
  if(c==null)return
  const r=this.r,t=r()<.74?particleType[c]:[0,9,11,11,0,9][c],s=(.039+r()*.103)*size
  const color=hot?(r()<.55?gold:coral):r()<.55?colors[c]:accents[c]
  this.particle(t,color,x,y,z,vx+r()*4-2,vy+r()*3-1.35,(r()-.5)*2,s,t===10?s*1.62:s*.88,.32+r()*.44,[.4,-1.6,4.1,1.71,2.37,.34][c],1.41,r()*14-7,1.03)
 }
 track(p,a,dt,age){
  const k=p.move?.k,c=p.c,hot=c===1&&p.phase===2,col=hot?gold:colors[c],alt=hot?coral:accents[c],r=this.r
  const engaging=k!=null&&p.t<p.move.wind+p.move.active+.055&&(!p.move.drive||p.t>=.46*p.move.wind)
  for(const side of ['left','right']){
   const shoulder=c===4&&(p.move?.drive||p.charge>0&&!p.low&&p.ground>=0)
   const h=shoulder?(side==='right'?a.anchors?.shoulder:null):a.anchors?.[side]
   if(!h||p.sceneTime!=null)continue
   const trail=this.handTracks[p.i][side],l=side==='left'
   if(!a.root.visible){trail.length=0;continue}
   if(p.charge>0&&!l){
    const n=p.charge*(shoulder?.51:1)
    this.lit.put(h.x,h.y,h.z,.31+n*.36,.31+n*.36,0,1,tint(col),n*.84)
    if(r()<dt*48){
     const ang=r()*tau,rad=.38+n*.4
     this.particle(0,r()<.35?alt:col,h.x+cos(ang)*rad,h.y+sin(ang)*rad,h.z,-cos(ang)*rad*4.41,-sin(ang)*rad*4.41,0,.109,.012,.185,0,0)
    }
    this.flash(h.x,h.y,h.z+.56,col,.84*n)
   }
   const lead=c===1||k===6||(l===(k===0&&p.combo===2))
   if(age>0&&engaging){
    if(trail.length&&trail[0].v.distanceToSquared(h)>2.8)trail.length=0
    trail.unshift({v:h.clone(),stamp:this.tick})
    if(lead&&r()<age*(k===0?68:43)&&p.t>.016)this.motif(c,h.x,h.y,h.z,-p.dir*.79,.2,.73,hot)
   }
   const time=k===1?.163:k===0?.102:.142
   while(trail.length&&this.tick-trail[trail.length-1].stamp>time)trail.pop()
   if(trail.length>1){
    const fade=cut(1-(this.tick-trail[0].stamp)/time)
    this.brush.stroke(trail.length-1,(k===1?.14:.093)*(lead?1:.62),l?alt:col,fade*(lead?.91:.54),u=>trail[Math.min(trail.length-1,Math.round(u*(trail.length-1)))].v)
   }
  }
  if((k===3||p.state==='dodge')&&p.t<.31&&r()<age*47){
   this.particle(7,col,p.x-p.dir*.36,p.y+.31+r()*1.07,.14,-p.dir*4,.11,0,.54,.034,.127,0,1,0,.75)
  }
 }
 // Shape the contact around the strike. These short-lived strokes are
 // independent of the hand trails, which are tied to the animated skeleton.
 signature(e,q){
  if(e.key==='crash'||e.by==null||q>.64)return
  const {x,y,z,by,force:F,dir:d,col,acc}=e
  const v=q/.64,s=1-(1-v)**3,fade=1-v*v,r=(.18+.55*F)*(.54+.81*s)
  if(e.drive){
   // A compression wave rolls outwards from the leading shoulder, clear
   // of the attacker's back. Keep the centre readable during hit-stop.
   for(let i=0;i<3;i++)this.brush.stroke(21,.039-i*.008,i===1?acc:col,fade,u=>{
    const a=(u-.5)*2.57,radius=.26+.123*i+.51*s
    return pnt(x+d*radius*(cos(a)-.27),y+radius*sin(a),z+.074)
   })
  }else if(by===0){
   const mark=e.word==='紫印',n=mark?6:3
   for(let i=0;i<n;i++){
    const u=(i%3-1)*.143,reverse=i>2?-1:1
    this.brush.stroke(15,.065*F,i%3?col:acc,.94*fade,t=>{
     const slide=2*t-1
     return pnt(x+d*(r*slide+u),y+u+reverse*(slide*.64+.29*sin(t*pi))*r,z+.086)
    })
   }
   if(mark)this.lit.put(x,y,z,r*1.24,r*1.24,0,8,tint(acc),fade)
  }else if(by===1){
   const rays=e.k===6?10:5
   for(let i=0;i<rays;i++){
    const a=i/rays*tau+s*.57,dx=cos(a),dy=sin(a)
    this.brush.stroke(8,.058,i%2?col:acc,fade*.79,u=>pnt(
     x+dx*r*(u+s*.56),y+dy*r*(u+s*.56),z+.047))
   }
   this.soft.put(x,y,z+.105,r*.91,r*.91,d*s,9,tint(e.hot?'#ff971f':'#ff80a2'),.59*fade)
  }else if(by===3){
   // Four split strokes and four solid ones echo the ground formation.
   for(let i=0;i<8;i++){
    const a=i*pi/4+d*s*.45,sx=cos(a),sy=sin(a)
    const stroke=(start,width)=>this.brush.stroke(6,.032*F,i%2?col:acc,.86*fade,u=>{
     const v=(start+width*u)*r
     return pnt(x+sx*r-sy*v,y+sy*r+sx*v,z+.11)
    })
    if(i%2){stroke(-.29,.21);stroke(.08,.21)}
    else stroke(-.29,.58)
   }
  }else if(by===4){
   // Rotating seam lines in a round orange impact.
   for(let j=-1;j<=1;j++)this.brush.stroke(23,j?.031:.053,j?acc:col,.85*fade,u=>{
    const a=tau*u,x0=r*cos(a)*(j?1:.89),y0=r*sin(a)*(j?.36:.89),b=d*(s*1.31+j*pi*.28)
    return pnt(x+x0*cos(b)-y0*sin(b),y+y0*cos(b)+x0*sin(b),z+.126)
   })
  }else if(by===5){
   // Four terminal corners with brief, offset scan lines.
   for(let i of [-1,1])for(let j of [-1,1]){
    this.brush.stroke(6,.039*F,i*j>0?acc:col,.86*fade,u=>pnt(
     x+r*i*(1-Math.max(0,.61-1.22*u)),y+.79*r*j*(1-Math.max(0,1.22*u-.61)),z+.145))
   }
   for(let j=-1;j<=1;j++)this.brush.stroke(6,.02,j?col:acc,.76*fade,u=>
    pnt(x+d*r*(u*1.5-.75+j*.36+.25*sin(v*24+j)),y+.23*j*r,z+.169))
  }else{
   for(let i=0;i<5;i++){
    const a=i*1.257+s*.76
    this.brush.stroke(16,.035,i%2?col:acc,.77*fade,u=>{
     const length=r*sin(pi*u),theta=a+u*1.39
     return pnt(x+length*cos(theta),y+length*sin(theta),z+.061+.23*u)
    })
   }
  }
 }
 awakening(e,p){
  const t=p.transformTime??e.a
  if(t<0||p.phase===2&&t<.49)return
  const x=p.x,y=p.y+.98,z=e.z
  const n=cut(t/.59),pulse=Math.exp(-((t-.62)**2)/.008)
  this.flash(x,y,z+.78,t<.48?'#37bfff':'#ffac39',1.49*n*(1-cut(t-.44))+pulse*3.41)
  this.lit.put(x,y,z+.23,1.76,.113,0,7,tint('#fff4dc'),pulse)
  this.lit.put(x,y,z+.11,1.75,1.75,0,8,tint('#fffa9e'),pulse*.81)
  if(e.burst||t<.59)return
  e.burst=true
  this.dust(x,p.y,z,1.34,0,1)
  for(let i=0;i<39;i++){
   const a=i*2.399,r=this.r(),s=.043+r*.085,v=2+this.r()*5.4
   this.particle(i%4===0?9:0,i%3?'#ffd046':'#ff9b55',x+.38*cos(a),y+.41*sin(a),z,
    v*cos(a),v*sin(a)+2,(r-.5)*3,i%4===0?s:s*2.24,i%4===0?s:.014,
    .36+r*.51,6.4,2.81,5.43,1.21,p.y)
  }
 }
 drawEffect(e,p,dt){
  const {col,acc,x,y,z,c,k,dir:d,type:t}=e,br=this.brush,lit=this.lit,r=this.r
  if(t==='transform'){this.awakening(e,p);return}
  const a=cut(e.a/e.life),fade=1-a*a,s=1-(1-a)**3
  if(t==='hit'||t==='parry'||t==='block'||t==='ko'){
   const F=e.force,close=e.key==='crash',hot=cut(1-e.a/(close?.097:.091+.093*F)),parry=t==='parry'||t==='block'
   if(t==='hit')this.signature(e,a)
   if(hot>0){
    const rad=(.34+F*.55)*(.88+1.86*a)*(close?.59:e.drive?.51:1)
    lit.put(x,y,z,rad,rad,0,1,tint(col),hot*.8)
    lit.put(x,y,z+.02,rad*.54,rad*.47,0,1,tint('#fff4cc'),hot*1.25)
    for(let j=0;j<3;j++)lit.put(x,y,z+.04,rad*(j===0?1.43:.9),rad*.112,.17+d*j*1.27,7,tint(j===0?col:'#ffeab5'),hot*(j===0?.98:.68))
   }
   if(parry)lit.put(x,y,z,.45*s,.88*s,d*.29,8,tint(col),fade*.9)
   if(!e.drive&&(e.k===1||e.k===6||parry)&&a<.66)for(let j of [-1,1]){
    br.stroke(17,.038*(1-a),col,fade*.82,u=>{
     const th=(u-.5)*1.84+(j>0?0:pi)+a
     return pnt(x+cos(th)*s*(.69+F*.46),y+sin(th)*s*(.69+F*.46),z-.12)
    })
   }
   return
  }
  if(t==='land'||t==='dash'||t==='jump'||t==='spawn'||t==='bounce'){
   if(t==='land'||t==='jump'||t==='dash'){
    for(const side of [-1,1])br.stroke(11,.027*fade,col,.54*fade,u=>pnt(x+cos(u*pi)*(.41+.84*s)*e.scale,y+.028+sin(pi*u)*a*.085,z+side*sin(u*pi)*.46*s))
   }
   return
  }
  if(t!=='cast'||a>=1)return
  if(k===6){
   const h=c===0?1.57:1.13
   this.flash(x,y+h,z+.51,col,(c===0?3.19:2.76)*fade)
   if(c===0)for(let j=0;j<2;j++){
    const side=j===0?-1:1
    br.stroke(25,.088,acc,fade*.65,u=>pnt(x+side*s*(.33+3.67*u),y+.061+sin(pi*u)*(1.51-a),z-.49))
   }
   return
  }
  const air=k===4,dash=k===3,heavy=k===1,light=k===0
  const mx=air||dash?p.x:x,my=air||dash?p.y:y
  const intensity=heavy?1.25:light?.71:1
  const radius=heavy?(1.32+.34*(e.charged??0)):light?.99:air?1.13:.93
  const slide=1-(1-a)**2,hand=d*(e.combo===2?-1:1)
  const draw=(n,wide,color,op,fn)=>br.stroke(n,wide,color,op*fade,fn)
  const slash=(u,offset=0,rad=radius)=>{
   const angle=(u-1)*(.79+slide*1.59)+slide*1.66-.51
   const x0=rad*(.28+.94*cos(angle)),y0=rad*.78*sin(angle)
   if(air)return pnt(mx+d*(.73*cos(angle+.4)+offset),my+.67+y0*1.24,z+.24*sin(angle))
   if(dash)return pnt(mx+d*(u*2.79-1.79),my+.83+.38*sin(u*3.47+slide)+offset,z+.23*sin(u*pi))
   return pnt(mx+d*x0,my+.96-y0*hand*d+offset,z+.34*sin(angle))
  }
  const spin=(u,n,dy,width=1)=>{
   const angle=(slide*3.87+(u-1)*3.43+n)*d
   return pnt(mx+cos(angle)*radius*width,my+dy+.24*sin(angle+.5),z+.86*width*sin(angle))
  }
  // Each fighter has four melee signatures in addition to the prop-based skills.
  if(c===0){
   const count=heavy?4:light?e.combo===3?4:2:3
   for(let j=0;j<count;j++){
    const sep=(j-1)*.102
    draw(22,(heavy?.147:.091)*intensity,j===count-1?acc:col,1.03,u=>{
     const v=slash(u,sep,radius*(1+.068*j))
     v.y+=dash?.081*sin(9*u+j+a*7):air?.42*u:.039*sin(u*8+j);v.z+=j*.045
     return v
    })
   }
   if(heavy)draw(28,.19,acc,.63,u=>pnt(x+d*(.21+u*1.31),y+.19+u*1.51,z+.31*sin(u*pi)))
   if(air||dash)for(let j=0;j<3;j++)this.lit.put(mx-d*j*.19,my+.42-j*.12,z,.16,.67,air?.2:-1.2,1,tint(col),fade*.71)
  }else if(c===1){
   if(air){
    const capY=my+.05+.082*sin(e.a*18)
    draw(25,.09,acc,.89,u=>pnt(mx+.66*cos(pi*u),capY+.32*sin(pi*u),z))
    for(let j=-2;j<=2;j++)draw(15,.04,col,.92,u=>pnt(mx+j*.28+.078*sin(u*9+j+a*15),capY-u*(.75+.1*j),z-.15))
   }else if(heavy){
    for(let n=0;n<4;n++)draw(33,.137,n%2?col:acc,.81,u=>spin(u,n*1.57,.57+n*.099,.92+n*.077))
   }else if(dash){
    for(let j=0;j<2;j++)draw(20,.148,j?acc:col,.76,u=>pnt(mx+d*(2.5*u-1.67),my+.115+.51*(u**3)+.08*sin(11*u+j*3),z+j*.15))
   }else for(const j of [-1,1]){
    draw(16,.077,j>0?col:acc,.89,u=>pnt(mx+.22*d+d*u*.88,my+1+j*(1-u)*(.54-s*.28),z+.26*sin(u*pi)))
   }
   for(let j=0;j<8;j++){
    const angle=j*2.4+a*3.9
    const rad=.037+(j%4)*.023
    this.soft.put(mx+cos(angle)*radius*s,my+.56+sin(angle)*radius*.51*s+a,z+.13,rad,rad,angle,4,tint(j%2?col:acc),fade*.81)
   }
  }else if(c===2){
   if(heavy){
    for(let j=0;j<5;j++)draw(29,.054+j*.015,j%2?col:acc,.84,u=>spin(u,j*1.27,.35+j*.21,1.19+.13*sin(u*pi*2)))
   }else if(air){
    for(let j=0;j<3;j++)draw(25,.081,j?col:acc,.9,u=>{
     const th=u*4.13+j*2.1+slide*4
     return pnt(mx+cos(th)*(.51+.28*u),my-.81+u*2.25,z+sin(th)*.54)
    })
   }else if(dash){
    for(let j of [-1,1])draw(25,.117,col,.81,u=>pnt(mx+d*(u*3.4-2.69),my+.81+j*.39*sin(5.46*u+a*6),z-.21*j))
   }else{
    draw(25,.174,col,.81,u=>slash(u,.07))
    for(let j=1;j<5;j++)draw(17,.023,acc,.68,u=>slash(u,.025,.63+j*.123))
   }
   for(let j=0;j<3;j++)if(r()<dt*21){
    const v=heavy?spin(r(),j*1.9,.68):slash(r())
    this.motif(c,v.x,v.y,v.z,d*.57,.65,.94)
   }
  }
 }
 update(f,dt,actors){
  this.actors=actors;this.light.intensity*=Math.exp(-dt*16)
  const real=Math.min(.065,dt),age=clamp(f.time-this.tick,0,.08)
  this.tick=f.time
  const step=real*(f.freeze>0?.46:1)
  for(const e of this.queue)this.spawn(e,actors,f)
  if(f.transform&&!this.effects.some(e=>e.type==='transform'&&e.i===f.transform.i)){
   const p=f.players[f.transform.i]
   this.spawn({type:'transform',c:p.c,i:p.i,x:p.x,y:p.y},actors,f)
  }
  if(!f.movie)for(const b of f.pulses){
   if(b.kind==='rock'&&b.y<3.7)this.flash(b.x,b.y+.43,.83,(b.sourcePhase??b.owner?.phase)===2?gold:colors[1],1.73)
   if(b.kind==='fire')this.flash(b.x,b.y+.16,.34,colors[0],.87)
  }
  this.queue.length=0
  for(const p of f.players)this.track(p,actors[p.i],real,age)
  for(const e of this.effects){
   if(e.type==='transform'&&f.transform?.i===e.i)e.a=f.transform.t
   else e.a+=e.first?step:Math.min(.022,step)
   e.first=true
   if(e.a<e.life)this.drawEffect(e,f.players[e.i],step)
  }
  this.effects=this.effects.filter(e=>e.a<e.life)
  let active=0
  for(let p of this.specks){
   p.a+=step
   if(p.a>=p.life)continue
   const a=p.a/p.life,dt0=Math.min(p.a,.027)===p.a?p.a:step,damp=1/(1+dt0*p.drag)
   p.x+=p.vx*dt0;p.y+=p.vy*dt0;p.z+=p.vz*dt0
   p.vx*=damp;p.vy=p.vy*damp-dt0*p.g;p.vz*=damp
   if(p.y<p.floor+.016&&p.vy<0){p.vy*=-.35;p.y=p.floor+.016;p.vx*=.68}
   const streak=p.t===0,mist=p.t===2,opaque=p.t>=2&&p.t<=5||p.t===9||p.t===11
   let spin=streak?Math.atan2(p.vy,p.vx):p.t===7?0:p.angle+p.a*p.spin
   const v=streak?clamp(Math.hypot(p.vx,p.vy)*.127,.23,1.2):1
   const size=mist?.6+a*1.31:1-a*a*.67
   const w=p.w*size*v*(p.t===3?.18+.82*Math.abs(cos(spin)):1)
   ;(opaque?this.soft:this.lit).put(p.x,p.y,p.z,w,p.h*size,spin,p.t,p.col,p.alpha*(1-a)**(mist?1.85:1.06))
   this.specks[active++]=p
  }
  this.specks.length=active
  this.brush.flush();this.lit.flush();this.soft.flush()
 }
}
