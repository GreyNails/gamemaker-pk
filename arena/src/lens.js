import {T,pi,sin,cos} from './art.js'
import {roster,clamp} from './data.js'
const sat=x=>clamp(x,0,1)
const fall=(dt,rate)=>1-Math.exp(-dt*rate)
const vertex='varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
// Depth is linearised before calculating the focal blur. Keep both endpoints
// of the fighting lane and the raised platforms inside the sharp zone.
const grade=`
varying vec2 v;
uniform sampler2D image,depthMap,bloom;
uniform vec2 pixel;
uniform float focus,intro,impact,clock,iris;
uniform vec3 tint;
uniform vec2 centre;
float linearZ(vec2 uv){
 return 10./(100.-texture2D(depthMap,uv).x*99.9);
}
void main(){
 vec2 uv=v;
 vec3 original=texture2D(image,uv).rgb;
 float z=linearZ(uv);
 float back=smoothstep(1.26,5.75,z-focus);
 float amount=back*(0.26+0.6*intro+.27*iris);
 vec3 col=original;
 vec2 size=pixel*(1.3+amount*5.8);
 if(amount>.015){
  vec3 sum=vec3(0.);float w=0.;
  vec2 r=vec2(.37,.93);
  for(int j=0;j<12;j++){
   r=mat2(-.73737,.67549,-.67549,-.73737)*r;
   vec2 u=uv+r*size*sqrt(float(j+1)*.085);
   float b=smoothstep(1.,2.4,linearZ(u)-focus);
   sum+=texture2D(image,u).rgb*b;w+=b;
  }
  col=mix(col,(sum+original)/(w+1.),clamp(.43+amount,0.,1.));
 }
 vec3 aura=texture2D(bloom,uv).rgb;
 vec3 ax=texture2D(bloom,uv+vec2(pixel.x*11.,0.)).rgb+texture2D(bloom,uv-vec2(pixel.x*11.,0.)).rgb;
 col+=aura*(.175+intro*.043)+ax*.026;
 float lum=dot(col,vec3(.23,.69,.08));
 col=mix(col,vec3(lum),back*(.14+intro*.38));
 col*=1.-back*(.22+intro*.54+impact*.22);
 vec2 rel=(uv-centre)*vec2(1.,.62);
 col+=tint*(.035*intro+.11*impact)*max(0.,1.-length(rel)*3.);
 col=mix(col,vec3(dot(col,vec3(.22,.69,.09))),impact*.19);
 // Soft-clip hot embers without crushing low-value textiles.
 vec3 lo=min(col,vec3(.67));
 vec3 hi=max(col-.67,vec3(0.));
 col=lo+.33*(1.-exp(-hi*2.9));
 col=col*vec3(1.027,1.009,1.01)+vec3(.0016,.003,.0065);
 col=pow(max(col,vec3(0.)),vec3(1.064,1.052,1.025));
 vec2 edge=(v-.5)*vec2(1.28,1.);
 col*=1.-smoothstep(.06,.66,dot(edge,edge))*(.41+intro*.27);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 float grain=fract(52.982*fract(dot(vec2(0.06711056,0.00583715),gl_FragCoord.xy+mod(floor(clock*24.),17.))));
 gl_FragColor.rgb+=(grain-.5)*.012;
}`
const blur=`
varying vec2 v;
uniform sampler2D image;
uniform vec2 stepUV;
uniform float extract;
vec3 tap(vec2 uv){
 vec3 c=texture2D(image,uv).rgb;
 if(extract>0.)c*=smoothstep(.58,1.20,max(max(c.x,c.y),c.z));
 return min(vec3(2.25),c);
}
void main(){
 vec3 c=tap(v)*.227027;
 c+=(tap(v+stepUV*1.384615)+tap(v-stepUV*1.384615))*.316216;
 c+=(tap(v+stepUV*3.230769)+tap(v-stepUV*3.230769))*.07027;
 gl_FragColor=vec4(c,1.);
}`
function shader(fragmentShader,values){
 const uniforms=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]))
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthWrite:false,depthTest:false})
}
export class Lens{
 constructor(renderer){
  this.web=renderer
  this.pass=new T.Scene();this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  this.target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  this.b1=new T.WebGLRenderTarget(1,1,{depthBuffer:false});this.b2=this.b1.clone()
  this.blur=shader(blur,{image:this.target.texture,stepUV:new T.Vector2(),extract:1})
  this.finish=shader(grade,{image:this.target.texture,depthMap:this.target.depthTexture,bloom:this.b2.texture,
   pixel:new T.Vector2(),tint:new T.Color(),centre:new T.Vector2(),focus:12,intro:0,impact:0,clock:0,iris:0})
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.finish)
  this.quad.frustumCulled=false;this.pass.add(this.quad)
 }
 resize(){
  const v=this.web.getDrawingBufferSize(new T.Vector2())
  this.target.setSize(v.x,v.y);this.b1.setSize(Math.ceil(v.x/4),Math.ceil(v.y/4));this.b2.setSize(this.b1.width,this.b1.height)
  this.finish.uniforms.pixel.value.set(1/v.x,1/v.y).multiplyScalar(Math.max(.85,v.y/840))
 }
 render(world,cam,lens,enabled){
  const web=this.web
  if(!enabled){web.render(world,cam);return}
  web.setRenderTarget(this.target);web.render(world,cam)
  this.quad.material=this.blur
  const b=this.blur.uniforms
  b.image.value=this.target.texture;b.stepUV.value.set(1.25/this.b1.width,0);b.extract.value=1
  web.setRenderTarget(this.b1);web.render(this.pass,this.cam)
  b.image.value=this.b1.texture;b.stepUV.value.set(0,1.25/this.b1.height);b.extract.value=0
  web.setRenderTarget(this.b2);web.render(this.pass,this.cam)
  this.quad.material=this.finish
  const u=this.finish.uniforms
  u.focus.value=lens.dist;u.intro.value=lens.intro;u.impact.value=lens.flash
  u.tint.value.copy(lens.color);u.clock.value=lens.time
  u.centre.value.set(.5+lens.point.x*.5,.5+lens.point.y*.5)
  u.iris.value=sat((11-lens.dist)/6)
  web.setRenderTarget(null);web.render(this.pass,this.cam)
 }
}
export class CameraRig{
 constructor(){
  this.point=new T.Vector3();this.origin=new T.Vector3();this.color=new T.Color()
  this.clear()
 }
 clear(){
  this.x=0;this.y=1.4;this.dist=11;this.time=0;this.trauma=0;this.roll=0
  this.focusTime=0;this.punch=0;this.flash=0;this.intro=0;this.caster=null;this.direction=1;this.fresh=true
  this.origin.set(0,1,0);this.color.set('#ff9041')
 }
 emit(e){
  const t=e.type
  if(t==='super'){
   this.caster=e.i;this.focusTime=.78;this.direction=e.dir
   this.origin.set(e.x,e.y+1,0);this.color.set(roster[e.c].color);return
  }
  if(!['hit','ko','block','parry','land','fullcharge'].includes(t))return
  const power=t==='ko'?1.15:t==='block'?.14:t==='land'?sat((e.force-12)*.018):t==='fullcharge'?.125:
   t==='parry'?.64:e.k===6?1:e.k===1?.62+.34*(e.charged??0):e.combo===3?.53:clamp(.16+e.force*.014,.21,.62)
  if(power<=.001||power<this.trauma*.65)return
  this.direction=e.dir;this.trauma=power
  if(t==='hit'||t==='parry'||t==='ko'){
   this.punch=Math.max(this.punch,power)
   this.flash=Math.min(.96,power*.94)
   this.origin.set(e.x,e.y+(e.hitY||.9),0)
   this.color.set(t==='parry'?'#59ffff':roster[e.by]?.color||'#ffb852')
  }
 }
 update(cam,f,dt,wide=false,reduced=false,show=false){
  this.time+=dt
  const live=f.players.filter(p=>(p.lives||p.defeated)&&!p.out)
  if(!live.length||show){
   cam.position.set(0,4.2,15.8);cam.lookAt(0,1.83,0);this.dist=15.8;this.point.set(0,0,0);return
  }
  const crowded=live.length>2,cinema=!wide&&!reduced
  let x1=Infinity,x2=-Infinity,lo=Infinity,hi=-Infinity
  for(const p of live){
   const x=p.x+clamp(p.vx*.081,-.95,.95),y=p.y+clamp(p.vy*.067,-.81,.77)
   x1=Math.min(x1,p.x,x);x2=Math.max(x2,p.x,x)
   lo=Math.min(lo,p.y,y);hi=Math.max(hi,p.y+p.def.h,y+p.def.h)
  }
  const actionCentre=(x1+x2)/2
  // Include incoming objects, but don't let a missed shot pull the view away.
  for(const b of f.pulses){
   if(Math.abs(b.x-actionCentre)>6.7||b.vx*(b.x-actionCentre)>0)continue
   if(b.kind==='rock'||b.kind==='cyclone'||b.kind==='mega'){
    hi=Math.max(hi,b.y+b.r*.63);lo=Math.min(lo,b.y-b.r*.4)
   }
   x1=Math.min(x1,b.x-.3);x2=Math.max(x2,b.x+.3)
  }
  if(f.hazard?.type===2&&f.time<f.hazard.start){
   if(f.hazard.dir>0)x1=Math.min(-7.5,x1);else x2=Math.max(7.5,x2)
  }
  if(lo<-.5)hi=Math.max(hi,1.3)

  this.focusTime=Math.max(0,this.focusTime-dt)
  const intro=cinema?Math.min(sat((.78-this.focusTime)*11),sat((this.focusTime-.13)*3)):0
  this.intro=intro*(crowded?.65:1)
  const lead=f.players[this.caster]
  let cx=(x1+x2)*.5,cy=(lo+hi)*.5-.115
  const spanX=x2-x1,spanY=hi-lo
  if(lead&&intro>0)cx+=clamp(lead.x-cx,-.48,.48)*intro*(crowded?.31:.67)
  if(crowded)cx*=.95
  const demo=!!f.cfg.demo
  if(wide){cx*=.42;cy=Math.max(1.63,cy)}
  const alpha=this.fresh?1:fall(dt,8.7)
  this.x+=(cx-this.x)*alpha;this.y+=(cy-this.y)*alpha
  const minW=demo?4.4:wide?16.5:crowded?10.7:4.96
  const baseH=demo?3.56:wide?9.26:crowded?6.05:2.85
  const range=Math.max(baseH,spanY+1.05,(Math.max(minW,spanX+(demo?2.75:2.51)))/cam.aspect)
  const slope=2*Math.tan(cam.fov*pi/360)
  const tighten=cinema?(.065*this.punch+intro*(demo?.13:crowded?.028:.089)):0
  let target=range/slope*(1-tighten)
  if(f.cfg.demo&&lead?.move?.k===6&&lead.t>.26)target=Math.max(target,8.3)
  const speed=target>this.dist?8.2:intro>0?9.6:4.1
  this.dist+=(target-this.dist)*(this.fresh?1:fall(dt,speed))
  // The safety frame grows instantly for a launch; the dolly catches up smoothly.
  const reachX=Math.max(x2-this.x,this.x-x1),reachY=Math.max(hi-this.y,this.y-lo)
  this.dist=Math.max(this.dist,(reachX+.78)*2/(slope*cam.aspect),(reachY+.25)*2/slope)
  this.fresh=false
  const sign=this.direction,jolt=cinema?this.trauma:0,t=this.time
  const sx=sin(t*93+sign)*.042*jolt,sy=sin(t*82-1.6)*.037*jolt
  const arc=(cinema?(intro*.056*sign+sin(t*.52)*.012):0)+.005
  const elevation=wide?.143:.05+.068*sat((this.dist-5.3)/9)-intro*.037
  cam.position.set(this.x+this.dist*arc+sx,this.y+this.dist*elevation+sy,this.dist)
  cam.lookAt(this.x+sx,this.y+sy,0)
  cam.rotateZ((cos(t*85)*.007*jolt+.015*intro*sign)*(crowded?.44:1))
  cam.updateMatrixWorld(true)
  this.point.copy(this.origin).project(cam)
  this.trauma*=Math.exp(-dt*14);this.punch*=Math.exp(-dt*7)
  this.flash*=reduced?0:Math.exp(-dt*18)
 }
}
