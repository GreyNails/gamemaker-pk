import {T,arc,group,box,oval,rod,cyl,ring,glow,add,pi,tau,sin,cos,mat,soft} from './art.js'
import {asset,roster,colors,clamp} from './data.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
const loader=new GLTFLoader,models={},D=pi/180
export function preload(ids){
 return Promise.all(ids.filter(c=>c<3).map(c=>models[c]??=loader.loadAsync(asset('./media/'+roster[c].id+'.glb')).catch(e=>{delete models[c];throw e})))
}
export function ball(p,r=.14){
 const b=group(p)
 oval(b,'#ff6a11',0,0,0,r)
 for(let i=0;i<3;i++)ring(b,'#311122',0,0,0,r,.026*r).rotation.y=pi*i/3
 ring(b,'#39142b',0,0,0,r,.025*r,true)
 return b
}
function fan(p,rose){
 let a=group(p),gold='#e6af50'
 for(let i=-4;i<=4;i++){
  let f=group(a);f.rotation.z=i*.213
  rod(f,gold,[0,0,0],[0,.19,0],.006)
  oval(f,rose?i%2?'#ff92ae':'#ffe5e4':i%2?'#39bbbf':'#bafaec',0,.21,0,.038,.106,.013)
 }
 oval(a,gold,0,0,0,.034)
 return a
}
// Three original pivot rigs. Their axes and rest positions match the imported skeletons.
function custom(c){
 const owl=c===4,monkey=c===5,ink='#141630',gold='#ffb443',main=owl?'#08747e':monkey?'#af2026':'#ef4909',light=owl?'!#5dffef':'!#ffed79',white='#fff5d5',edge=owl?'#40dccc':'#fea415'
 function part(p,name,...pos){const a=group(p,...pos);a.name=name;a.joint=true;return a}
 const root=new T.Group(),hip=part(root,'Hips',0,.87,0),back=part(hip,'Spine',0,.04,0),chest=part(back,'Spine2',0,.31,0),head=part(chest,'Head',0,.265,0)
 oval(hip,ink,0,.035,0,.212,.15,.165);cyl(back,main,0,.19,0,.238,.17,.37,9);cyl(back,gold,0,.047,0,.199,.199,.053,12)
 oval(chest,main,0,.01,0,.261,.179,.18)
 cyl(chest,ink,0,.153,0,.102,.096,.145)
 if(monkey){
  const fur='#943410',skin='#ffb66f',red='#c81a25',peach='#ff8666'
  oval(head,fur,0,.047,0,.256,.259,.219)
  for(let s of [-1,1]){
   oval(head,fur,s*.254,.048,.008,.102,.121,.071)
   oval(head,skin,s*.269,.054,.05,.067,.081,.047)
   oval(head,peach,s*.27,.051,.075,.041,.052,.028)
   for(let j=0;j<3;j++){
    const a=.09-j*.07
    rod(head,j===1?'#ce5417':fur,[s*.156,a,.063],[s*(.32-j*.024),a-.092,.061],.077,.001)
   }
   oval(head,skin,s*.09,.071,.14,.131,.149,.096)
   oval(head,white,s*.087,.054,.205,.079,.088,.049)
   oval(head,ink,s*.079,.056,.222,.061,.079,.053)
   oval(head,'#f19d1c',s*.074,.054,.259,.042,.054,.021)
   oval(head,ink,s*.074,.058,.267,.033,.049,.018)
   oval(head,'!#ffffff',s*.064,.082,.283,.014)
   oval(head,'#411720',s*.106,.135,.237,.108,.024,.023).rotation.z=s*.329
   rod(head,fur,[s*.057,.212,-.017],[s*.16,.354,-.13],.113,.007)
   arc(head,gold,[[s*.18,.16,.148],[s*.1,.216,.196],[s*.028,.195,.222],[s*.036,.156,.224],[s*.081,.183,.202]],.016)
   oval(chest,gold,s*.224,.102,0,.14,.069,.175).rotation.z=-s*.29
   rod(chest,red,[s*.118,.136,-.109],[s*.17,.024,-.52],.063,.021)
   rod(chest,gold,[s*.16,.065,.16],[s*.1,-.169,.178],.021)
  }
  rod(head,fur,[0,.23,0],[.023,.405,-.198],.13,.008)
  oval(head,skin,0,-.055,.172,.178,.107,.098)
  oval(head,'#752820',0,-.011,.26,.038,.021,.016)
  arc(head,'#7c2925',[[-.08,-.056,.253],[-.024,-.077,.27],[.049,-.073,.259],[.094,-.042,.251]],.007)
  ring(head,gold,0,.183,.002,.229,.024,true).scale.y=.905
  cyl(chest,red,0,.15,0,.185,.196,.095)
  oval(chest,gold,0,-.059,.194,.083,.084,.026)
  ring(chest,red,0,-.059,.212,.052,.011)
  const tail=part(hip,'Tail',0,.038,-.109)
  arc(tail,fur,[[0,0,0],[.082,-.143,-.196],[.132,-.088,-.48],[.119,.22,-.576],[.076,.32,-.55],[0,.277,-.451]],.041)
  oval(tail,gold,0,.277,-.451,.052)
 }else if(owl){
  oval(head,ink,0,.067,0,.274,.259,.235)
  for(let s of [-1,1]){
   oval(head,white,.108*s,.067,.128,.146,.165,.125)
   oval(head,gold,.103*s,.077,.229,.093,.099,.039)
   oval(head,ink,.102*s,.086,.247,.075,.081,.039)
   oval(head,light,.09*s,.096,.281,.027,.042,.009)
   oval(head,white,.11*s,.122,.284,.014)
   rod(head,main,[s*.15,.2,0],[s*.32,.39,-.1],.113,.005)
   rod(head,gold,[s*.129,.22,.075],[s*.30,.36,-.038],.049,.004)
   rod(head,ink,[s*.012,.143,.254],[s*.269,.24,.172],.034,.057)
   rod(chest,gold,[s*.17,.12,.124],[-s*.086,-.166,.16],.02)
   for(let i=0;i<4;i++)oval(chest,i%2?main:edge,s*(.187+i*.036),.097-i*.019,-.06,.068,.081,.174).rotation.z=-s*.69
  }
  cyl(head,gold,0,-.006,.244,.06,.004,.12,5)
  cyl(head,main,0,.288,-.05,.105,.145,.1,8);cyl(head,gold,0,.355,-.05,.049,.097,.047,8)
  for(let i=0;i<3;i++)oval(chest,white,0,-.133-i*.041,.154,.062-i*.009,.058,.046)
 }else{
  box(head,edge,0,.067,0,.5,.403,.432,.129)
  box(head,ink,0,.054,.114,.481,.31,.296,.119)
  box(head,'#393054',0,.057,.154,.46,.255,.23,.1)
  box(head,'#12142a',0,.057,.179,.444,.238,.208,.09)
  for(let s of [-1,1]){
   box(head,light,s*.092,.091,.283,.048,.097,.015,.007).rotation.z=-s*.34
   oval(head,ink,.25*s,.046,0,.072,.14,.138)
   oval(head,main,.279*s,.046,0,.062,.11,.103)
   ring(head,light,.33*s,.046,0,.051,.01).rotation.y=pi/2
   rod(chest,white,[s*.233,.083,.104],[s*.129,-.16,.147],.024)
   ring(chest,white,.045*s,-.043,.182,.058,.013).scale.x=.64
  }
  box(head,light,.035,-.014,.282,.094,.015,.01).rotation.z=.11
  box(head,main,0,.242,.044,.342,.085,.356,.04)
  for(let i=-1;i<=1;i++)box(head,ink,.06*i,.287,.019,.017,.009,.124)
  rod(head,ink,[-.15,.234,0],[-.193,.38,-.026],.014)
  oval(head,light,-.193,.38,-.026,.043)
  ring(chest,white,0,.142,0,.137,.025,true)
 }
 for(let s of [-1,1]){
  const n=s>0?'Left':'Right',a=part(chest,n+'Arm',s*.24,.052,0),el=part(a,n+'ForeArm',s*.26,0,0),hand=part(el,n+'Hand',s*.223,0,0)
  oval(a,ink,0,0,0,.104);rod(a,ink,[0,0,0],[s*.26,0,0],.079,.066)
  rod(a,main,[s*.02,0,0],[s*.16,0,0],.114,.103)
  rod(a,edge,[s*.117,0,0],[s*.158,0,0],.112)
  oval(el,ink,0,0,0,.082)
  rod(el,main,[0,0,0],[s*.209,0,0],owl?.088:.113,owl?.154:.079,12)
  rod(el,gold,[s*.166,0,0],[s*.194,0,0],owl?.15:.091)
  oval(hand,ink,s*.061,0,0,.103,.086,.096)
  for(let j=-1;j<=1;j++)oval(hand,owl?gold:edge,s*.102,j*.038,.047,.064,.025,.056)
  if(s===-1&&owl)fan(hand,false).position.set(-.074,.035,.094)
  const leg=part(hip,n+'UpLeg',s*.115,0,0),k=part(leg,n+'Leg',0,-.39,0),ft=part(k,n+'Foot',0,-.372,0)
  cyl(leg,ink,0,-.192,0,.097,.085,.373)
  cyl(leg,main,0,owl?-.262:-.109,0,.125,owl?.159:.131,owl?.55:.272,10)
  cyl(leg,gold,0,owl?-.494:-.213,0,.159,.159,.029,10).scale.setScalar(owl?1:.86)
  oval(k,ink,0,0,0,.092);cyl(k,ink,0,-.17,0,.084,.062,.34)
  if(!owl){oval(k,edge,0,0,.043,.087,.109,.067);cyl(k,white,0,-.254,0,.077,.089,.117)}
  box(ft,main,0,0,.049,.217,.154,.33,.065)
  box(ft,owl?ink:white,0,-.068,.061,.224,.064,.346,.031)
  box(ft,edge,0,-.008,.197,.16,.048,.036,.016)
 }
 return root
}
const normalName=b=>b.name.replace(/^(mixamorig|Daiyu|Custom|Robe):?/,'')
// The packed GLBs store normalized gravity, sleeve, skirt and short-cloth masks in RGBA.
function cloth(mesh,uniform,colliders){
 const g=mesh.geometry
 if(!g.hasAttribute('_gravity_weight'))throw Error('Missing garment weights')
 mesh.material=mesh.material.clone()
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.motion=uniform;shader.uniforms.joints={value:colliders}
  shader.vertexShader=`attribute vec4 _gravity_weight;
   uniform vec4 motion;
   uniform vec3 joints[6];
   vec3 constrainFabric(vec3 p, vec3 a, vec3 b, float radius, float mask){
     vec3 axis=b-a;
     vec3 d=p-a-axis*clamp(dot(p-a,axis)/max(dot(axis,axis),0.001),0.,1.);
     float len=max(.001,length(d));
     return p+(d/len)*min(.054,max(0.,radius-len))*mask;
   }
   `+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    vec4 fabric=_gravity_weight;
    float w=fabric.x;
    if(w>0.001){
     float loose=sin(position.x*9.0+position.y*3.4+motion.x*6.0);
     transformed.z+=w*(motion.y+loose*0.011);
     transformed.y-=w*motion.z;
     transformed.x+=sign(position.x)*w*(.012+.012*fabric.z);
     if(fabric.y>0.)transformed=constrainFabric(transformed,joints[0],joints[1],.196,fabric.y);
     if(fabric.z>0.){
      transformed=constrainFabric(transformed,joints[2],joints[3],.10,fabric.z);
      transformed=constrainFabric(transformed,joints[4],joints[5],.10,fabric.z);
     }
    }
    transformed.y=max(transformed.y, .006-motion.w);
   `)
 }
}
export async function actor(scene,c,i){
 const def=roster[c],root=group(scene),pivot=group(root),obj=c<3?clone((await models[c]).scene):custom(c)
 const scale=def.h/[1.82,1.4,1.68,1.82,1.88,1.88][c]
 pivot.scale.setScalar(scale);pivot.add(obj)
 const inverse=new T.Matrix4(),capsules=Array.from({length:6},()=>new T.Vector3()),bones={},gravity={value:new T.Vector4()},q=new T.Quaternion(),e=new T.Euler(),base=new T.Quaternion()
 obj.traverse(o=>{
  if(o.isSkinnedMesh){o.frustumCulled=false;if(c!==1)cloth(o,gravity,capsules)}
  if(o.isBone||o.joint){o.rest=o.quaternion.clone();bones[normalName(o)]=o}
 })
 const shadow=add(root,new T.PlaneGeometry(2,1.16),new T.MeshBasicMaterial({map:soft,color:'#130e23',transparent:true,opacity:.84,depthWrite:false}),0,.01,0);shadow.rotation.x=-pi/2
 const marker=ring(root,'!'+colors[i],0,.024,0,.495,.016,true)
 const charge=ring(root,'!'+def.color,0,.035,0,.615,.031,true)
 const shell=oval(root,new T.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.21,depthWrite:false}),0,def.h*.46,0,.89,1.05,.89)
 const shellEdge=ring(root,'!'+colors[i],0,def.h*.46,0,.92,.017)
 const halo=glow(root,def.color,0,.74,-.21,2.45)
 const flame=obj.getObjectByName('VioletFlame')
 const prop=c===3?ball(pivot,.178):c===2?fan(bones.RightHand,true):null
 if(c===2){prop.position.set(0,.056,.012);prop.rotation.set(1.28,0,-.27);prop.scale.setScalar(.86)}
 let yaw=0,spin=0,first=true,drag=0,speed=0,lift=0,land=0,prev=0,amount=1
 function rotate(name,x=0,y=0,z=0,order='XYZ'){
  const b=bones[name];if(!b)return
  // express model-space delta relative to the parent's rest basis
  const parent=b.parent.restWorld||base
  q.copy(parent).invert().multiply(tmp.setFromEuler(e.set(x*D,y*D,z*D,order))).multiply(parent).multiply(b.rest)
  b.quaternion.slerp(q,amount)
 }
 const tmp=new T.Quaternion()
 obj.updateMatrixWorld(true)
 for(let b of Object.values(bones))b.restWorld=b.getWorldQuaternion(new T.Quaternion())
 function update(p,time,dt,portrait=false){
  root.visible=!!p.lives&&!p.out;if(!root.visible){first=true;return}
  dt=Math.min(.05,dt)
  const k=p.move?.k,s=p.state,run=s==='run',air=p.ground<0,star=c===1,lin=c===2,guard=p.guard,hit=s==='hit'
  const walk=run?sin(p.run*2.88):0,breathe=sin(time*3.6+i),down=guard||s==='duck'||s==='charge'||k===5||s==='dodge'
  if(p.ground>=0&&prev<0)land=1
  prev=p.ground;land*=Math.exp(-dt*13)
  const punch=p.move?clamp((p.t+.034)/(p.move.wind+.034),0,1)*clamp((p.move.duration-p.t)/(.42*p.move.duration),0,1):0
  const beat=c===3&&time%2.5<.55,superMove=k===6
  let target=portrait?-.41:p.dir*(star?.71:1.04)
  if(first)yaw=target
  yaw+=(target-yaw)*(1-Math.exp(-dt*21))
  if((k===1&&(star||lin)||k===6&&c===3||k===4&&c===0)&&p.t<p.move.duration)spin=p.dir*tau*clamp((p.t-.035)/(.79*p.move.duration),0,1)
  else spin=0
  pivot.rotation.y=yaw+spin
  const targetZ=p.ground>0?-.77:0
  const z=root.position.z+(targetZ-root.position.z)*(1-Math.exp(-dt*(p.ground>0?29:52)))
  root.position.set(p.x,p.y,z)
  amount=first?1:1-Math.exp(-dt*(k!=null?37:18))
  first=false
  const lean=(run?16:hit?-22:s==='dodge'?24:down?16:c===0?9:2)+punch*(k===3?31:k===4?-16:k===6?-13:10)
  const crouch=(down?.65:0)+land*.45+(k===5&&star?.56:0)
  let lower=(star?.042:lin?.043:.121)*crouch+(run&&!lin?.042*Math.abs(walk):0)
  pivot.position.y=.008+.007*breathe-lower
  gravity.value.set(time,drag*.045,.028+lift*.008,pivot.position.y/scale)
  if(c===5){
   const roll=k===3?tau*clamp(p.t/.416,0,1):0
   pivot.rotation.order='YXZ';pivot.rotation.x=roll
   pivot.position.y+=def.h*.51*(1-cos(roll))+.148*Math.abs(sin(roll))
   pivot.position.x=-.5*def.h*sin(roll)*sin(yaw)
   pivot.position.z=-.5*def.h*sin(roll)*cos(yaw)
   rotate('Tail',drag*21+sin(time*4)*11,16*breathe,11*walk)
  }
  const goal=clamp(-p.vx*p.dir*.134,-1.32,1.32)
  speed+=(goal-drag)*132*dt;speed*=Math.exp(-dt*14);drag+=speed*dt
  lift+=(clamp(p.vy*.13,-1.6,1.6)-lift)*(1-Math.exp(-dt*10))
  rotate('Spine',lean*.57,(k===1?-33:k===3?-22:8)*punch,2*breathe)
  rotate('Spine2',lean*.43,-10+(k===0?(p.combo===2?-27:33):k===2?22:0)*punch,0)
  rotate('Head',-lean*.55+2*breathe,portrait?19:6,hit?13:star?4*breathe:0)
  rotate('HeadTip',breathe*6+drag*13,0,walk*5)
  for(let side of [-1,1]){
   const l=side===1,n=l?'Left':'Right',main=side===(p.combo===2&&k===0?1:-1)
   let lowerArm=(lin?35:star?39:60)+breathe*3,forward=l?22:38,curl=lin?22:star?20:l?36:58
   if(run){forward=side*walk*42;curl=48;lowerArm=54}
   if(air){lowerArm=24+lift*15;forward=l?36:-17;curl=22}
   if(guard){lowerArm=45;forward=62;curl=89}
   if(hit){lowerArm=23;forward=-32;curl=15}
   if(s==='charge'){lowerArm=l?28:60;forward=l?36:-41;curl=44}
   if(s==='dodge'){forward=-42;lowerArm=47;curl=26}
   if(portrait&&c===3&&!l){lowerArm=33;forward=44;curl=67}
   if(k!=null){
    let pose=k===0?main?[5,78,9]:[56,-15,61]:
     k===1?[11,l?-5:64,13]:k===2?[l?19:5,l?27:79,22]:
     k===3?[l?48:21,l?-46:79,14]:k===4?[l?27:-57,l?-11:26,19]:
     k===5?[45,48,30]:[-43,22,21]
    if(star){
     if(k===0)pose=[12,69,4]
     if(k===1)pose=[-7,13,5]
     if(k===5)pose=[-36,18,11]
    }
    if(lin||c===4){
     if(k===2)pose=l?[38,-19,23]:[-13,68,10]
     if(k===3)pose=l?[11,-45,22]:[21,41,27]
     if(k===5)pose=[31,22,14]
     if(k===6)pose=l?[-36,27,21]:[-64,14,14]
    }
    if(c===5){
     if(k===1)pose=l?[18,-27,15]:[14,64,71]
     if(k===3)pose=[42,39,69]
     if(k===4)pose=[-23,18,23]
     if(k===5)pose=l?[39,-25,15]:[33,57,52]
    }
    if(c===3){
     if(k===1||k===4)pose=l?[35,-14,15]:[-58+85*clamp((p.t-.12)/.19,0,1),50,17]
     if(k===2)pose=[-35,52,14]
     if(k===5)pose=[53,59,13]
    }
    lowerArm+=(pose[0]-lowerArm)*punch;forward+=(pose[1]-forward)*punch;curl+=(pose[2]-curl)*punch
   }
   if(lin)lowerArm=Math.min(43,lowerArm)
   rotate(n+'Arm',0,-side*forward,-side*lowerArm,'ZYX')
   rotate(n+'ForeArm',-curl*.78,-side*curl*.48,side*curl*.14)
   rotate(n+'Hand',-10,0,side*8)
   const leg=run?side*walk:air?(l?-.74:.51):l?-.22:.18
   let thigh=leg*(star?23:lin?12:34)-crouch*32,knee=run?Math.max(0,-side*cos(p.run*2.88))*41:air?l?31:19:7
   if(lin){thigh*=.62;knee*=.3}
   knee+=crouch*(lin?29:53)
   if(c===5&&k===3){thigh-=42*punch;knee+=76*punch}
   rotate(n+'UpLeg',thigh,side*8,side*(lin?1:star?3:7))
   rotate(n+'Leg',knee);rotate(n+'Foot',-(thigh+knee)*.69)
   rotate(n+'Sleeve',clamp(-drag*8+curl*.24,-15,19),0,side*lowerArm*.76)
   rotate(n+'Cuff',drag*10+lift*4,0,side*(lowerArm*.19+sin(time*4)*4))
   rotate(n+'Skirt',leg*5-drag*6,0,side*(1+Math.abs(lift)))
   rotate(n+'Hem',-drag*10+sin(time*5)*3,0,side*3)
   rotate(n+'Shirt',-drag*10+sin(time*5)*3,0,side*2)
   rotate(n+'Strap',clamp(-thigh*.47-drag*9,-19,19),0,0)
  }
  if(c===2){
   pivot.updateWorldMatrix(true,true);inverse.copy(pivot.matrixWorld).invert()
   ;['Hips','Spine2','LeftLeg','LeftFoot','RightLeg','RightFoot'].forEach((name,j)=>capsules[j].setFromMatrixPosition(bones[name].matrixWorld).applyMatrix4(inverse))
  }
  if(c===3){
   prop.visible=k!==2&&k!==5
   prop.position.set(-.55,portrait?1.52:run||s==='idle'?.22+Math.abs(sin(time*6))*.76:1.04,.36)
   prop.rotation.z=time*3
  }
  if(flame)flame.scale.setScalar(.94+.16*breathe+punch*.51)
  shadow.visible=!air;marker.visible=!air;charge.visible=beat||p.charge>0||p.energy>=100
  charge.scale.setScalar(1+.06*breathe+p.charge*.33)
  shell.visible=shellEdge.visible=!!(guard||p.buff||p.inv>.27)
  shell.material.opacity=guard?.16+.18*p.shield/100:.085
  halo.material.opacity=superMove?.93:hit?.28:p.mark?.45:p.charge*.46
  halo.material.color.set(p.mark?'#a133ff':def.color)
  if(portrait)shadow.visible=marker.visible=charge.visible=halo.visible=false
 }
 return {root,update,dispose(){root.removeFromParent();obj.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();if(c!==1)o.material.dispose()}});halo.material.dispose();shell.material.dispose();shadow.material.dispose();shadow.geometry.dispose()}}
}
