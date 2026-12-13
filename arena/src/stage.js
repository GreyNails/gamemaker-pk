import {T,pi,tau,sin,cos,group,box,oval,ring,cyl,rod,arc,add,paint,batch,glow,seedRandom} from './art.js'
import {asset,stages,clamp} from './data.js'

// A distant panorama beyond the playable geometry. The amount of parallax
// depends only on camera orientation. Its contents never deform with the lens.
function panorama(root,texture,reef,clock){
 const crop=new T.Vector4(.5,.5,1,1),look=new T.Vector3()
 const mat=new T.ShaderMaterial({
  uniforms:{back:{value:texture},crop:{value:crop},clock,reef:{value:reef}},
  depthTest:false,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:`varying vec2 s;
  void main(){s=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 s;
   uniform sampler2D back;
   uniform float clock;
   uniform vec4 crop;
   uniform bool reef;
   void main(){
    vec2 uv=crop.xy+(s-.5)*crop.zw;
    vec2 edge=2.*s-1.;
    float fog=1.-smoothstep(.0,.64,uv.y);
    vec3 bg=texture2D(back,uv).rgb;
    // One extra pixel of diffusion behind the actors, preserving the skyline.
    vec2 q=vec2(.00062,.00104);
    float focus=(1.-smoothstep(.28,.98,abs(edge.x)))*.65;
    vec3 softLight=(texture2D(back,uv+q).rgb+texture2D(back,uv-q).rgb+
                    texture2D(back,uv+q*vec2(-1.,1.)).rgb+texture2D(back,uv+q*vec2(1.,-1.)).rgb)*.25;
    bg=mix(bg,softLight,focus);
    if(reef){
     float line=uv.x+.28*uv.y;
     float wave=.5+.5*cos(39.*line+.68*sin(6.*line+clock*.53));
     float line2=.5+.5*cos(63.*line-clock*.43+sin(9.*line+clock*.27));
     bg+=vec3(.07,.17,.19)*pow(wave*line2,2.0)*smoothstep(.36,1.,uv.y);
     bg=bg*(.52+.21*uv.y)+vec3(.002,.009,.023);
     bg=mix(bg,vec3(.005,.048,.136),.51*fog);
    }else{
     float r=mod(clock,10.7);
     float flash=exp(-abs(r-3.)*20.)+.54*exp(-abs(r-3.28)*15.);
     bg*=.52+.17*uv.y+.26*flash;
     bg+=vec3(.091,.105,.26)*flash*smoothstep(.45,1.,uv.y);
     bg=mix(bg,vec3(.023,.012,.052),.48*fog);
    }
    bg*=1.-.128*dot(edge,edge);
    gl_FragColor=vec4(bg,1.);
    #include <colorspace_fragment>
   }`
 })
 const sky=add(root,new T.PlaneGeometry(2,2),mat,0,0,0)
 sky.frustumCulled=false;sky.renderOrder=-20000
 return camera=>{
  if(!camera)return
  camera.getWorldDirection(look)
  const yaw=Math.atan2(look.x,-look.z),turn=Math.min(1,Math.abs(yaw)*1.24)
  const aspect=camera.aspect/(16/9),pitch=Math.asin(clamp(look.y,-1,1))
  const size=.991-turn*.22-Math.min(.23,Math.abs(pitch+.061)*.69)
  const w=Math.min(size*aspect,size),h=Math.min(size/aspect,size)
  crop.set(clamp(.5+yaw*.117+camera.position.x*.0023,w*.5,1-w*.5),
   clamp(.5+(pitch+.064)*.53,.5*h,1-.5*h),w,h)
 }
}
function surface(reef,floor,rand){
 return paint(3072,808,(ctx,w,h)=>{
  ctx.fillStyle=reef?'#0c303b':'#180f22';ctx.fillRect(0,0,w,h)
  const cols=reef?26:42,rows=reef?7:9,cw=w/cols,ch=h/rows
  const ink=reef?['#365b66','#466a74','#2f5366','#32536a','#476773']:['#38334e','#403551','#383454','#343553','#30334f']
  for(let i=-1;i<=cols;i++)for(let j=0;j<rows;j++){
   const x=i*cw+(j%2)*cw*.5,y=j*ch
   ctx.fillStyle=ink[Math.floor(rand()*ink.length)]
   ctx.fillRect(x+2,y+2,cw-3,ch-3)
   ctx.strokeStyle=reef?'#abd4d442':'#c88faa25';ctx.lineWidth=1.7
   ctx.strokeRect(x+3,y+3,cw-7,ch-6)
  }
  const pixels=ctx.getImageData(0,0,w,h),bytes=pixels.data
  for(let i=0;i<bytes.length;i+=4){
   const f=(rand()+rand()-1)*(reef?30:22)
   for(let c=0;c<3;c++)bytes[i+c]+=f
  }
  ctx.putImageData(pixels,0,0)
  for(let i=0;i<2500;i++){
   ctx.fillStyle=rand()>.5?'#0d0c294a':'#ffebdc1b'
   ctx.fillRect(w*rand(),h*rand(),rand()**3*167+1,rand()*2.6+.75)
  }
  ctx.lineWidth=6;ctx.strokeStyle=reef?'#85baad':'#f8b073';ctx.strokeRect(15,15,w-30,h-30)
  ctx.translate(w/2,h/2)
  if(reef){
   for(const r of [349,314,301,244,145,132,55]){
    ctx.lineWidth=r===244?4:6;ctx.strokeStyle=r===244?'#d89b55':'#9bc0ac'
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
   }
   ctx.fillStyle='#ebb87c'
   for(let n=0;n<64;n++){
    ctx.rotate(pi/32);ctx.fillRect(-2,319,4,n%4===0?23:12)
    if(n%8===0){ctx.beginPath();ctx.moveTo(-30,164);ctx.lineTo(0,288);ctx.lineTo(30,164);ctx.lineTo(0,219);ctx.closePath();ctx.fill()}
   }
   for(let n=-13;n<=13;n++)for(const d of [-1,1]){
    const x=n*112,y=d*(h*.5-48)
    ctx.beginPath();ctx.moveTo(x,y+11);ctx.lineTo(x-17,y);ctx.lineTo(x,y-11);ctx.lineTo(x+17,y);ctx.closePath();ctx.fill()
   }
  }else{
   ctx.lineWidth=9;ctx.strokeStyle='#e0c4a2'
   ctx.beginPath();ctx.moveTo(0,-h/2);ctx.lineTo(0,h/2);ctx.stroke()
   ctx.beginPath();ctx.arc(0,0,193,0,tau);ctx.stroke()
   ctx.lineWidth=2;ctx.strokeStyle='#d3a35e';ctx.beginPath();ctx.arc(0,0,182,0,tau);ctx.stroke()
   for(const d of [-1,1]){
    const x=d*(w*.5-60)
    ctx.strokeStyle='#f8b87d';ctx.lineWidth=9
    ctx.beginPath();ctx.arc(x,0,732,0,tau);ctx.stroke()
    ctx.fillStyle=d===1?'#57455d':'#2f4964'
    ctx.fillRect(x,-h*.31,-d*421,h*.62);ctx.strokeRect(x,-h*.31,-d*421,h*.62)
    ctx.beginPath();ctx.arc(x-d*421,0,h*.278,0,tau);ctx.stroke()
   }
  }
 })
}
// A slick, scuffed surface picks up the panorama and the light near the
// horizon. Derive the ripple phase from world positions to prevent swimming.
function platform(root,k,rand,plate,clock){
 const reef=k===1,floor=stages[k].floor,edge=reef?'#e0b175':'#555269'
 const deck=group(root)
 const tex=surface(reef,floor,rand)
 const material=new T.MeshStandardMaterial({map:tex,roughness:reef?.68:.39,metalness:reef?.14:.19})
 material.onBeforeCompile=shader=>{
  shader.uniforms.skyMap={value:plate};shader.uniforms.clock=clock
  shader.vertexShader='varying vec3 paving;varying vec4 clipPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    paving=(modelMatrix*vec4(transformed,1.)).xyz;
    clipPos=gl_Position;`)
  shader.fragmentShader=`varying vec3 paving;
   varying vec4 clipPos;
   uniform sampler2D skyMap;
   uniform float clock;
   float speck(vec2 p){return fract(sin(dot(p,vec2(121.4,17.3)))*17865.67);}
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 p=paving.xz;
     vec2 uv=.5+.5*clipPos.xy/clipPos.w;
     float grain=speck(floor(p*vec2(480.,600.)));
     float wet=.5+.5*sin(3.1*p.y+sin(2.7*p.x+cos(6.2*p.y))+.35*sin(16.*p.y)+.57*cos(7.2*p.x+p.y));
     float noise=.008*(grain-.5)+.003*cos(31.*p.x+101.*p.y);
     vec2 flip=vec2(uv.x+noise,clamp(.25+.72*(1.-uv.y)+noise*3.,.05,.98));
     vec3 sky=texture2D(skyMap,flip).rgb;
     ${reef?`
     vec2 u=p*2.6;
     float flow=.62*clock;
     float a=sin(2.12*u.x+.62*cos(u.y*2.+flow)+flow)+cos(2.44*u.y+sin(u.x+flow)+flow*.73);
     float c=sin(3.1*u.y+sin(flow-u.x*.7))+cos(3.94*u.x-.61*flow);
     float caustic=pow(max(0.,1.-abs(a+.38*c)*.97),8.);
     outgoingLight=outgoingLight*vec3(.71,1.09,1.13)+sky*.095+vec3(.019,.063,.069)*caustic*(.37+wet);
     `:`
     outgoingLight=outgoingLight*.77+sky*(.2+.3*wet)+vec3(.02,.008,.034);
     float stripe=pow(.5+.5*cos(9.55*p.x+noise*9.),24.)*(.11+.10*grain)*smoothstep(-.5,1.75,p.y);
     outgoingLight+=stripe*mix(vec3(.139,.31,.78),vec3(.72,.06,.25),step(0.,p.x));
     `}
     outgoingLight*=1.+(grain-.5)*.093;
     #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=>reef?'lagoon':'rooftop'
 const surfaceMesh=add(root,new T.PlaneGeometry(2*floor,3.82),material,0,.003,0)
 surfaceMesh.receiveShadow=true;surfaceMesh.rotation.x=-pi/2
 box(deck,reef?'#374c55':'#242432',0,-.287,0,2*floor+.06,.545,3.84,.056)
 box(deck,edge,0,-.067,1.93,2*floor,.082,.08,.023)
 box(deck,edge,0,-.54,1.88,2*floor+.09,.061,.178)
 box(deck,'#141626',0,-.72,0,2*floor-.34,.3,3.72,.051)
 const lamp=reef?'!#61dbc9':'!#fc9940'
 for(let i=-13;i<=13;i++){
  const x=i*(floor-.11)/13.5
  box(deck,lamp,x,-.132,1.929,.41,.017,.02)
  box(deck,edge,x,-.336,1.932,.418,.21,.041,.023)
  box(deck,'#131a27',x,-.336,1.956,.381,.177,.027)
  if(reef){
   ring(deck,'!#d1a968',x,-.336,1.975,.066,.008)
   box(deck,'!#9de9cc',x,-.336,1.977,.045,.045,.006).rotation.z=pi/4
  }else for(let j=0;j<4;j++)box(deck,j===3?lamp:'#63637e',x+j*.064-.11,-.34,1.976,.026,.105,.018).rotation.z=-.49
 }
 for(const d of [-1,1]){
  for(let j=0;j<4;j++)box(deck,edge,d*(floor-1.52-j*.42),-.91-j*.19,0,1,.28,3.12,.05)
  box(deck,edge,d*floor,-.16,0,.124,.31,3.87)
 }
 batch(deck)
}
function tidePool(root,rnd,fx){
 const edge=group(root)
 const limestone='#596779',copper='#c1a676',iris='!#96f9d8'
 for(const d of [-1,1]){
  for(let n=0;n<10;n++){
   const x=(n+.5)*1.92*d
   // The upper rail stops at ankle level. Break up the silhouette in the corners.
   const rise=n>3?.73+rnd()*.5:.16
   cyl(edge,limestone,x,-.96,-3.84,.118,.177,1.92+rise,10)
   cyl(edge,copper,x,rise*.5,-3.84,.18,.16,.092,12)
   cyl(edge,copper,x,rise*.5-.18,-3.84,.146,.132,.046,12)
   oval(edge,iris,x,rise*.5+.064,-3.84,.093,.091,.093)
   if(n<9){
    const e=n===3?.29:n>3?.39:.06
    arc(edge,copper,[[x,rise*.5,-3.84],[x+d*.96,e-.216,-3.84],[x+d*1.92,e,-3.84]],.021)
   }
  }
  for(let i=0;i<14;i++){
   const x=d*(5.5+rnd()*7),y=-.94+rnd()*.39,z=-2-rnd()*6
   const coral=['#c56461','#ba8154','#a96b98','#347d83'][i%4]
   add(edge,new T.DodecahedronGeometry(.72+rnd()*.37,0),'#1c415b',x,y-.16,z).scale.set(1.16,.73,.81)
   const branch=(x,y,z,a,len,n)=>{
    const radius=n===0?.012:n*.018
    const dx=sin(a)*len,dy=cos(a)*len,dz=.08*cos(i+n)
    rod(edge,coral,[x,y,z],[x+dx,y+dy,z+dz],radius,radius*.69,6)
    if(n>0)for(let j of [-1,1])branch(x+dx,y+dy,z+dz,a+j*(.19+rnd()*.75),len*(.52+rnd()*.32),n-1)
   }
   if(i<7)branch(x,y+.17,z,.34*d,.4+rnd()*.39,3)
  }
 }
 batch(edge)
 // Umbrellas have a translucent outer lip and a bioluminescent core. Each
 // cluster contracts slightly before gaining altitude.
 for(let i=0;i<14;i++){
  const x=(i%2?-1:1)*(1.5+rnd()*10.3),y=.21+rnd()*5.74,z=-5.4-rnd()*6.2
  const size=.44+.56*rnd(),j=group(root,x,y,z),cap=group(j)
  const color=['#ff86bf','#7ef8de','#b699ff'][i%3]
  const skin=new T.MeshStandardMaterial({color,transparent:true,depthWrite:false,roughness:.34,emissive:color,emissiveIntensity:.6,opacity:.57})
  add(cap,new T.SphereGeometry(.378,24,12,.0,tau,0,pi*.56),skin,0,.014,0).scale.set(1.2,.72,1.2)
  const lace=group(cap)
  ring(lace,'!'+color,0,-.034,0,.44,.009,true)
  oval(lace,color,0,.046,0,.26,.1,.26)
  for(let l=0;l<8;l++){
   const a=l*pi/4
   arc(lace,'!'+color,[[cos(a)*.27,.04,sin(a)*.27],[cos(a)*.177,-.21,sin(a)*.24],[cos(a)*.19+.071,-.4,sin(a)*.16],[cos(a)*.13,-.58-.106*sin(a*3),sin(a)*.24]],.0078)
  }
  batch(lace)
  const pulse=glow(j,color,0,.04,.19,1.71,.54)
  fx.push(t=>{
   const beat=t*2.9+i*1.7
   j.position.y=y+.28*sin(i+t*.92)+.08*sin(beat-.42)
   j.position.x=x+.38*cos(i*.6+t*.42)
   cap.scale.x=cap.scale.z=1-.16*sin(beat);cap.scale.y=.95+.16*sin(beat)
   pulse.material.opacity=.24+.068*cos(beat);j.scale.setScalar(size)
   j.rotation.z=.08+.25*sin(t*.29-i)
  })
 }
 const count=157,bubbles=new T.InstancedMesh(new T.TorusGeometry(.038,.003,5,14),new T.MeshBasicMaterial({color:'#a7ffec',opacity:.54,transparent:true,depthWrite:false}),count)
 const temp=new T.Object3D(),seeds=Array.from({length:count},()=>[rnd()*23-11.5,rnd()*8,-1.8-rnd()*5,rnd()])
 root.add(bubbles)
 fx.push(t=>{
  seeds.forEach(([x,y,z,v],i)=>{
   temp.position.set(x+.16*sin(t+i),-.87+(y+t*(.39+.62*v))%8,z)
   temp.rotation.set(.23,.05,.29*sin(i-t))
   temp.scale.setScalar(.22+v**2*.72);temp.scale.y*=.92+.12*sin(t*3+i)
   temp.updateMatrix();bubbles.setMatrixAt(i,temp.matrix)
  })
  bubbles.instanceMatrix.needsUpdate=true
 })
}
function roof(root,rnd,fx){
 const rail=group(root),black='#282431',stone='#544059'
 for(const s of [-1,1]){
  const x=s*6.13
  for(const side of [-.145,.145]){
   cyl(rail,black,x+side,1.28,-2.42,.041,.062,2.84)
   rod(rail,stone,[x+side,1.52,-2.42],[x+side,2.75,-2.12],.04,.03)
  }
  box(rail,stone,x,.11,-2.4,.64,.22,.56,.062)
  const bag=new T.MeshStandardMaterial({transparent:true,color:'#503155',opacity:.69,roughness:.35,metalness:.37})
  box(root,bag,x,2.81,-2.25,1.92,1.23,.076)
  for(const d of [-1,1]){
   const light=s>0?'!#ff7698':'!#78caff'
   box(rail,black,x+d*.974,2.81,-2.25,.117,1.34,.122)
   box(rail,black,x,2.81+d*.626,-2.25,1.96,.091,.126)
   box(rail,light,x+d*.93,2.81,-2.178,.032,1.21,.026)
   box(rail,light,x,2.81+d*.59,-2.178,1.86,.024,.024)
   box(rail,'!#ffe7d1',x+d*.318,2.857,-2.215,.017,.43,.009)
   box(rail,'!#ffe7d1',x,2.857+d*.208,-2.215,.65,.015,.009)
  }
  box(rail,black,x,2.59,-2.027,.23,.116,.457)
  ring(rail,'!#ff7936',x,2.63,-1.785,.358,.029,true)
  for(let i=0;i<16;i++)for(const d of [-1,1]){
   const a=i*pi/8
   const net=(u,r,h)=>[x+cos(u)*r,2.62-h,-1.785+sin(u)*r]
   arc(rail,'#dbc3b0',[net(a,.348,0),net(a+d*.38,.328,.16),net(a+d*.78,.248,.29),net(a+d*1.16,.223,.494)],.0061)
  }
  for(let n=0;n<16;n++){
   const p=(.5+n)*s*1.14
   box(rail,black,p,-.75,-3.44,.079,2.55,.08)
   box(rail,'!#ff967c',p,.49,-3.371,.067,.016,.018)
   if(n===2||n===5||n===8){
    box(rail,black,p,.34,-3.4,.52,.135,.19)
    box(rail,'!#f0c3ac',p,.34,-3.293,.437,.064,.021)
    glow(root,'#fc7b47',p,.34,-3.26,.85,.59)
   }
  }
 }
 box(rail,black,0,.47,-3.43,36,.046,.053)
 box(rail,stone,0,.129,-3.43,36,.026,.033)
 box(rail,black,0,-.017,-3.42,36,.22,.056)
 box(rail,'!#d65da8',0,.03,-3.37,36,.013,.027)
 // Rooftop audio meters run down the rail, clear of the stage title.
 for(let x=-64;x<=64;x++){
  const h=.025+rnd()*.084
  box(rail,x%4===0?'!#cf74ad':'!#674d92',x*.153,-.084+h/2,-3.36,.108,h,.031)
 }
 batch(rail)
 const drops=680,pos=new Float32Array(drops*6),rain=new T.BufferGeometry()
 const streaks=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
 rain.setAttribute('position',streaks)
 const veil=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xe7c6ed,transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending}))
 const particles=Array.from({length:drops},()=>[rnd()*24-12,rnd()*11,-9+rnd()*9.95,.72+rnd()*.56])
 veil.frustumCulled=false;root.add(veil)
 fx.push(t=>{
  particles.forEach(([x,y,z,v],i)=>{
   const step=11-((y+t*6.49*v)%11),k=i*6
   const px=x+step*.133
   pos[k]=px;pos[k+1]=step;pos[k+2]=z
   pos[k+3]=px+.023*v;pos[k+4]=step+.19*v;pos[k+5]=z
  })
  streaks.needsUpdate=true
 })
}
export async function scenery(scene,k){
 const root=group(scene),reef=k===1,clock={value:0},fx=[],rng=seedRandom(11905+19*k)
 scene.background=new T.Color(reef?'#092337':'#13091a')
 scene.fog=new T.FogExp2(reef?'#20618b':'#302047',reef?.045:.028)
 const src=asset('./media/'+(reef?'reef':'overtime')+'.webp')
 const plate=await new T.TextureLoader().loadAsync(src)
 plate.anisotropy=4;plate.colorSpace=T.SRGBColorSpace
 const frame=panorama(root,plate,reef,clock)
 platform(root,k,rng,plate,clock)
 if(reef)tidePool(root,rng,fx)
 else roof(root,rng,fx)
 return {root,update(t,hazard,camera){
  clock.value=t
  frame(camera)
  for(const run of fx)run(t,hazard)
 }}
}
