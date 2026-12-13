// Xiaoxiang moon court. The background plate is camera-relative; all paving,
// railings and wind-blown petals are real meshes in the fighters' world.
import {T,group,box,cyl,batch,glow,seedRandom,pi,sin,cos} from './art.js'
import {asset} from './data.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

function distantLake(root,plate,frame,clock){
 // A screen-filling projection gives a continuous horizon at every lens length.
 // Near the margins the framing compresses instead of revealing texture edges.
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,fog:false,toneMapped:false,
  uniforms:{lake:{value:plate},frame:{value:frame},clock},
  vertexShader:`varying vec2 screen;
   void main(){screen=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 screen;
   uniform sampler2D lake;
   uniform vec4 frame;
   uniform float clock;
   void main(){
    vec2 uv=(screen-.5)*frame.zw+frame.xy;
    float wet=1.-smoothstep(.32,.45,uv.y);
    uv.y+=wet*(.0005*sin(663.*uv.y+clock*1.16+21.*uv.x)+.00034*cos(157.*uv.y-clock*1.56));
    vec3 lit=texture2D(lake,uv).rgb;
    vec2 edge=2.*screen-1.;
    lit*=1.-.09*dot(edge,edge);
    gl_FragColor=vec4(lit,1.);
    #include <colorspace_fragment>
   }`
 })
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),material)
 sky.frustumCulled=false;sky.renderOrder=-20000;root.add(sky)
}

// Seamless multiscale stone. R is relief, G describes shallow basins, B is
// mineral variation. Both the colour and the normal derive from the same cracks.
function stoneField(){
 const rnd=seedRandom(773105),n=1024
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const c=canvas.getContext('2d'),img=c.createImageData(n,n),bytes=img.data
 const relief=new Float32Array(n*n),basins=new Float32Array(n*n)
 function octave(size,gainA,gainB){
  const grid=new Float32Array(size*size),step=n/size,m=size-1
  for(let i=0;i<grid.length;i++)grid[i]=rnd()-.5
  for(let y=0,p=0;y<n;y++){
   const j=(y/step)|0,y0=j*size,y1=((j+1)&m)*size
   let v=y/step-j;v=v*v*(3-2*v)
   for(let i=0;i<size;i++){
    const k=(i+1)&m
    const a=grid[y0+i]*(1-v)+grid[y1+i]*v
    const b=grid[y0+k]*(1-v)+grid[y1+k]*v-a
    for(let l=0;l<step;l++,p++){
     const u=l/step,value=a+b*u*u*(3-2*u)
     relief[p]+=gainA*value;basins[p]+=gainB*value
    }
   }
  }
 }
 octave(4,17,116);octave(8,22,64);octave(16,24,45);octave(32,26,29)
 octave(64,22,15);octave(128,25,11);octave(256,24,5);octave(512,22,2)
 for(let p=0;p<relief.length;p++){
  const fleck=rnd(),vein=Math.sin(p%n*.018+Math.floor(p/n)*.033+relief[p]*.027)
  bytes[4*p]=134+relief[p]+(fleck-.5)*28+vein*5+(fleck>.994?46:fleck<.009?-48:0)
  bytes[4*p+1]=125+basins[p]+(fleck-.5)*7
  bytes[4*p+2]=126+(rnd()-.5)*54+relief[p]*.74
  bytes[4*p+3]=255
 }
 c.putImageData(img,0,0);c.lineCap='round'
 function fracture(x,y,angle,len,width,branch){
  const path=new Path2D(),axis=angle;path.moveTo(x,y)
  for(let j=0;j<len;j++){
   angle=.47*angle+.53*axis+(rnd()-.5)*1.62
   const d=1+rnd()*6
   x+=cos(angle)*d;y+=sin(angle)*d;path.lineTo(x,y)
   if(branch&&j>3&&rnd()<.055)fracture(x,y,angle+1.14,4+rnd()*13,width*.55,false)
  }
  c.save();c.translate(0,.8);c.strokeStyle='#c8a09887';c.lineWidth=width*1.5;c.stroke(path);c.restore()
  c.strokeStyle='#38181549';c.lineWidth=width*3.2;c.stroke(path)
  c.strokeStyle='#0f2426df';c.lineWidth=width;c.stroke(path)
 }
 for(let i=0;i<32;i++)fracture(110+rnd()*805,110+rnd()*805,rnd()*pi*2,7+rnd()*57,.66+rnd()*1.67,true)
 for(let i=0;i<3900;i++){
  const x=rnd()*n,y=rnd()*n
  c.fillStyle=i%3?'#342d2b64':'#ece5d584';c.fillRect(x,y,.8+2.1*rnd(),.8+1.3*rnd())
 }
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
 return tex
}

function paving(root,plate,frame){
 const rnd=seedRandom(27763)
 const width=1.28,depth=.69,tile=new RoundedBoxGeometry(width-.005,.105,depth-.005,1,.013)
 const count=21*13,field=stoneField()
 const mat=new T.MeshStandardMaterial({bumpMap:field,bumpScale:.0094,roughness:.57,metalness:.04})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.courtLake={value:plate};shader.uniforms.courtFrame={value:frame}
  shader.vertexShader='varying vec3 courtPos; varying vec2 slab;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    courtPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    slab=position.xz;
    vBumpMapUv=courtPos.xz*.361;`)
  shader.fragmentShader='varying vec3 courtPos; varying vec2 slab; uniform sampler2D courtLake; uniform vec4 courtFrame;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
     vec2 st=courtPos.xz;
     vec3 rock=texture2D(bumpMap,vBumpMapUv).rgb;
     vec3 bed=texture2D(bumpMap,st*.173).rgb;
     float wet=smoothstep(.53,.603,.74*bed.g+.26*rock.g);
     float seam=smoothstep(-.014,-.0004,courtPos.y);
     float edge=min(.64-abs(slab.x),.345-abs(slab.y));
     float mortar=smoothstep(.006,.123,edge+rock.r*.117-.062);
     float wear=clamp(.21+rock.r*1.13+rock.b*.287+bed.r*.19,.24,1.68);
     diffuseColor.rgb*=mix(.29,1.0,seam)*mix(.57,1.,mortar)*wear;
     diffuseColor.rgb+=vec3(.014,.009,.003)*smoothstep(.57,.71,rock.b)*mortar;
     diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.63,.68),wet);
     float moss=smoothstep(1.74,2.69,-st.y)*smoothstep(.38,.65,rock.r);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.83,.64),moss);
    `)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=clamp(.67+(rock.b-.5)*.54-wet*.367,.226,.81);
    `)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     normal=normalize(mix(normal,nonPerturbedNormal,wet*.65));
    `)
   .replace('#include <opaque_fragment>',`
     vec3 eye=normalize(cameraPosition-courtPos);
     vec3 wn=inverseTransformDirection(normal,viewMatrix);
     vec3 reflected=mat3(viewMatrix)*reflect(-eye,wn);
     vec2 mirror=vec2(.5)+reflected.xy/vec2(1.16,.65)/max(.32,-reflected.z);
     vec2 uv=courtFrame.xy+(mirror-.5)*courtFrame.zw;
     uv+=vec2(rock.r-.5,bed.b-.5)*vec2(.04,.08);
     uv=clamp(uv,vec2(.008,.47),vec2(.992,.995));
     vec3 env=texture2D(courtLake,uv,1.55).rgb;
     env*=smoothstep(.32,.53,mirror.y);
     // Reflected light from the two nearest lanterns. Their images stretch
     // over the wet parts of each stone and disappear on coarse edges.
     vec3 lamp=vec3(sign(st.x)*(abs(st.x)>5.49?8.235:2.745),.58,-2.75);
     vec3 toLamp=lamp-courtPos;
     vec3 d=normalize(toLamp);
     vec3 diff=reflect(-eye,wn)-d;
     float spark=exp(-dot(diff.xz,diff.xz)*324.-diff.y*diff.y*69.);
     env+=vec3(.72,.243,.041)*spark;
     env+=vec3(.093,.047,.012)/(dot(toLamp,toLamp)+.23);
     float fres=pow(1.-clamp(dot(eye,wn),.001,1.),3.);
     float shine=seam*(.052+.38*fres+wet*(.37+.36*fres));
     outgoingLight+=env*shine;
     #include <opaque_fragment>`)
 }
 const slabs=new T.InstancedMesh(tile,mat,count),m=new T.Matrix4(),color=new T.Color()
 for(let row=0,i=0;row<13;row++)for(let col=-10;col<=10;col++,i++){
  const x=width*(col+(row%2)*.5)+.13,z=(row-3.86)*depth
  slabs.setMatrixAt(i,m.makeTranslation(x,-.05255-rnd()*.0017,z))
  const shade=.47+rnd()*.224
  slabs.setColorAt(i,color.set(['#63696a','#606465','#626665','#686866','#646768'][Math.floor(rnd()*5)]).multiplyScalar(shade))
 }
 slabs.receiveShadow=true;root.add(slabs)
 // Aged brass double lines, interrupted by tiny lozenge joints on the stone axes.
 const brass=group(root)
 for(const z of [-2.02,1.12]){
  for(const shift of [-.032,.032])box(brass,'#937955',0,.0009,z+shift,23,.002,.008)
  for(let j=-17;j<=17;j++){
   box(brass,'#b79b6c',j*.64+.13,.0013,z,.037,.0017,.037).rotation.y=pi/4
   box(brass,'#6b5c48',j*.64+.13,.002,z,.017,.0018,.017).rotation.y=pi/4
  }
 }
 batch(brass)
 brass.traverse(o=>{if(o.isMesh){o.material.metalness=.56;o.material.roughness=.34;o.receiveShadow=true}})
}

function balustrade(root){
 const rails=group(root),lamps=[]
 const w=1.83,z=-2.75
 const stone='#595d59',dark='#282c2b',gold='#82603c',wood='#4a3128'
 box(rails,dark,0,-.049,z-.118,26,.149,.286)
 box(rails,dark,0,.025,z,26,.068,.32)
 box(rails,stone,0,.071,z,26,.039,.341)
 for(let i=-7;i<=7;i++){
  const x=w*(i+.5)
  box(rails,stone,x,.18,z,.142,.275,.142,.006)
  box(rails,dark,x,.184,z+.071,.089,.093,.008)
  box(rails,gold,x,.184,z+.077,.059,.059,.007).rotation.z=pi/4
  box(rails,stone,x,.184,z+.083,.033,.033,.007).rotation.z=pi/4
  box(rails,dark,x,.111,z,.182,.036,.182)
  box(rails,gold,x,.251,z,.161,.017,.161)
  box(rails,stone,x,.302,z,.185,.051,.185)
  box(rails,dark,x,.335,z,.146,.019,.146)
  cyl(rails,stone,x,.372,z,.053,.094,.066,8).rotation.y=pi/8
  cyl(rails,gold,x,.418,z,.017,.054,.036,8)
  if(i<7){
   const center=x+w*.5
   for(const y of [.14,.253])box(rails,wood,center,y,z,w-.08,.032,.042)
   box(rails,gold,center,.276,z,w-.077,.008,.051)
   for(let k=1;k<=6;k++){
    const xx=x+k*w/7
    box(rails,wood,xx,.195,z,.02,.106,.024)
    for(let side of [-1,1])box(rails,dark,xx+side*.038,.199,z,.013,.087,.023).rotation.z=side*.97
   }
  }
  if(![1,4].includes(Math.floor(Math.abs(i+.5))))continue
  const brass='#7f6041'
  cyl(rails,dark,x,.416,z,.135,.076,.078,8)
  cyl(rails,gold,x,.463,z,.129,.131,.018,8)
  const tint=['!#d5762a','!#e18e33','!#fab249','!#ffd66e','!#ffe093','!#ffba58','!#f79b37','!#db7628']
  for(let k=0;k<8;k++){
   cyl(rails,tint[k],x,.482+k*.025,z,.1,.1,.0251,8)
   const a=k*pi/4
   box(rails,dark,x+cos(a)*.101,.575,z+sin(a)*.101,.012,.21,.012)
  }
  for(let y of [.489,.506,.651,.664])cyl(rails,brass,x,y,z,.106,.106,.006,8)
  cyl(rails,gold,x,.682,z,.119,.119,.016,8)
  cyl(rails,dark,x,.697,z,.156,.156,.018,8)
  cyl(rails,brass,x,.712,z,.139,.167,.012,8)
  cyl(rails,dark,x,.734,z,.074,.135,.042,8)
  cyl(rails,dark,x,.772,z,.032,.074,.046,8)
  cyl(rails,gold,x,.799,z,.043,.048,.014,8)
  cyl(rails,gold,x,.828,z,.012,.037,.054,8)
  lamps.push(glow(root,'#ffa452',x,.58,z+.126,.9,.44))
 }
 batch(rails)
 rails.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial){o.receiveShadow=true;o.castShadow=true}})
 return lamps
}

function blossoms(root){
 const rnd=seedRandom(7196)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute([
  -.5,.08,0,-.2,.17,-.29,.2,.24,-.35,.49,.21,-.11,.38,.08,0,.49,.24,.13,.21,.17,.31,-.18,.08,.29,0,0,0
 ],3))
 geom.setIndex([8,1,0,8,2,1,8,3,2,8,4,3,8,5,4,8,6,5,8,7,6,8,0,7])
 geom.computeVertexNormals()
 const count=920,wind=86
 const petals=new T.InstancedMesh(geom,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.74}),count+wind)
 const p=new T.Object3D(),inks=['#eab2ac','#efe1c6','#c77b77','#d99b9b','#f3c9ba','#b18088']
 const breeze=[]
 for(let i=0;i<count+wind;i++){
  let x=(rnd()-.5)*22,z=rnd()*6-2.91
  if(i<count){
   if(i%2!==0)z=rnd()<.6?-2.39+rnd()*.52:1.74+(rnd()-.5)*.73
   p.position.set(x,.0037+rnd()*.002,z)
   p.rotation.set((rnd()-.5)*.13,rnd()*6.28,(rnd()-.5)*.18)
   p.scale.setScalar(.019+rnd()*.045)
   p.updateMatrix();petals.setMatrixAt(i,p.matrix)
  }else breeze.push([rnd()*16,rnd()*6,-.32-rnd()*2.17,.15+rnd()*.27])
  petals.setColorAt(i,new T.Color(inks[(rnd()*inks.length)|0]))
 }
 petals.frustumCulled=false;petals.receiveShadow=true;root.add(petals)
 return t=>{
  breeze.forEach(([x,y,z,v],i)=>{
   p.position.set(((x+t*v*.68)%16)-8+.15*sin(t+i),6-((y+t*v)%6),z+.17*cos(t*.9+i))
   p.rotation.set(t*1.35+i*.7,i+t*.35,t*.73+2*i)
   p.scale.setScalar(.024+v*.051)
   p.updateMatrix();petals.setMatrixAt(count+i,p.matrix)
  })
  petals.instanceMatrix.needsUpdate=true
 }
}

export async function court(scene){
 const root=group(scene)
 scene.background=new T.Color('#182d39')
 scene.fog=new T.FogExp2('#294755',.0205)
 const clock={value:0},frame=new T.Vector4(.5,.5,.99,.99)
 const plate=await new T.TextureLoader().loadAsync(asset('./media/court.jpg'))
 plate.colorSpace=T.SRGBColorSpace;plate.anisotropy=4
 distantLake(root,plate,frame,clock)
 paving(root,plate,frame)
 const lamps=balustrade(root),drift=blossoms(root),look=new T.Vector3()
 function update(t,hazard,camera){
  clock.value=t;drift(t)
  lamps.forEach((l,i)=>{l.material.opacity=.41+.018*sin(t*6+i)+.031*sin(t*2+i*1.7)+(hazard?.type===0?.25:0)})
  if(camera){
   camera.getWorldDirection(look)
   const yaw=Math.atan2(look.x,-look.z),turn=Math.min(1,Math.abs(yaw)*1.2)
   const pitch=Math.asin(T.MathUtils.clamp(look.y,-1,1))
   const tilt=T.MathUtils.clamp((pitch+.052)*.69,-.236,.169)
   const size=.996-Math.abs(tilt)*1.66-turn*.14
   const sw=Math.min(size*camera.aspect/(16/9),size)
   const sh=Math.min(size*(16/9)/camera.aspect,size)
   const margin=(1-sw)*.49
   const u=T.MathUtils.clamp(.5+yaw*.114+camera.position.x*.0025,.5-margin,.5+margin)
   frame.set(u,T.MathUtils.clamp(.5+tilt,sh*.5+.001,.999-sh*.5),sw,sh)
  }
 }
 return {root,update}
}
