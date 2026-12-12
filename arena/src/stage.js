import {mat,T,pi,tau,sin,cos,group,box,oval,ring,cyl,rod,arc,add,paint,panel,batch,glow,seedRandom} from './art.js'
import {stages} from './data.js'
const palette=[['#130f37','#514882','#ff9891','#361e48'],['#038bba','#26cbd9','#1069a4','#062551'],['#0c0932','#39216f','#f85185','#130b32']]
function sky(k,rand){
 return paint(1920,1080,(c,w,h)=>{
  const [top,mid,low,dark]=palette[k],grad=c.createLinearGradient(0,0,0,h)
  ;[top,mid,low,dark].forEach((x,i)=>grad.addColorStop([0,.39,.64,1][i],x))
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<420;i++){
   c.fillStyle='rgba(232,249,255,'+(.08+rand()*.59)+')';c.beginPath();c.arc(rand()*w,rand()*h*.65,rand()*1.9,0,tau);c.fill()
  }
  const x=[1260,820,656][k],y=[290,76,330][k]
  let sun=c.createRadialGradient(x,y,40,x,y,k===1?650:380)
  sun.addColorStop(0,['#ffdbba','#b0fffc','#ff7654'][k]);sun.addColorStop(1,'#fff0')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
  if(k!==1){
   c.save();c.beginPath();c.arc(x,y,k?146:123,0,tau);c.clip()
   c.fillStyle=k?'#ffb549':'#fff1cc';c.fillRect(x-150,y-150,300,300)
   if(k){
    c.fillStyle='#d34972';for(let j=0;j<10;j++)c.fillRect(x-150,y+j*16,300,1+j)
   }else{c.fillStyle='#ffe9c6';for(let i=0;i<36;i++){c.beginPath();c.arc(x-120+rand()*230,y-114+rand()*227,rand()*20,0,tau);c.fill()}}
   c.restore()
  }else{
   for(let i=0;i<36;i++){const xx=rand()*w;c.fillStyle='#d5fff917';c.beginPath();c.moveTo(xx,0);c.lineTo(xx+rand()*110,0);c.lineTo(xx+330,800);c.closePath();c.fill()}
   for(let i=0;i<200;i++){c.strokeStyle='#aff7ff30';c.beginPath();c.ellipse(rand()*w,rand()*h,rand()*12,rand()*12,0,0,tau);c.stroke()}
  }
  if(k!==2){
   for(let j=0;j<4;j++){
    c.fillStyle=(k?['#186c9e','#145990','#114374','#0c3159']:['#976990','#705680','#473e6d','#2d2851'])[j]
    c.beginPath();c.moveTo(0,h)
    for(let xx=0;xx<=w+8;xx+=8){
     const height=513+j*73+sin(xx*.011+j*5)*72+cos(xx*.02+j)*25+sin(xx*.039+j*9)*13+rand()*6
     c.lineTo(xx,height)
    }c.lineTo(w,h);c.fill()
   }
  }
 })
}
function pagoda(p,x,y,z,s){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 for(let j=0;j<4;j++){
  const r=1.62-.19*j,h=j*1.2
  box(g,'#66283c',0,h,0,r*1.26,1.15,r*1.13)
  for(let i=-1;i<=1;i++){box(g,'!#ffac58',i*.42,h,.57*r,.23,.56,.03);box(g,'#3a1d32',i*.42,h,.59*r,.025,.56,.03)}
  for(let side of [-1,1])cyl(g,'#ac4436',side*r*.76,h,r*.62,.064,.083,1.24,8)
  cyl(g,'#241d41',0,h+.78,0,r*.38,r*1.55,.86,4).rotation.y=.785
  cyl(g,'#e09849',0,h+.37,0,r*1.55,r*1.53,.064,4).rotation.y=.785
  for(let side of [-1,1])rod(g,'#3b2542',[side*r*.71,h+.41,r],[side*r*1.25,h+.62,r],.114,.025)
 }
 cyl(g,'#fad279',0,5.26,0,.015,.09,1,8)
}
function tree(p,x,y,z,scale,flip){
 const g=group(p,x,y,z);g.scale.set(flip*scale,scale,scale)
 const bark='#432336'
 rod(g,bark,[0,0,0],[-.27,2.1,0],.41,.23)
 rod(g,bark,[-.27,2.1,0],[.58,3.9,0],.24,.15)
 for(let [a,b,c,d] of [[-.16,2.1,-1.72,3.3],[.2,3,2.65,3.45],[.55,3.86,1.45,4.59],[.39,3.58,-.88,4.2]]){
  rod(g,bark,[a,b,0],[c,d,0],.115,.039)
  for(let j=0;j<7;j++){
   const xx=c+cos(j*3.6)*.8,yy=d+sin(j*1.5)*.28
   add(g,new T.DodecahedronGeometry(.65),['#e47493','#fe99a9','#bf4766','#f5bcc3'][j%4],xx,yy,j*.097).scale.set(1,.6,.72)
  }
 }
}
function court(c,w,h){
 c.fillStyle='#342842';c.fillRect(0,0,w,h)
 for(let i=0;i<36;i++){c.fillStyle=i%2?'#ffffff09':'#0000000e';c.fillRect(i*w/36,0,w/36-1,h)}
 c.strokeStyle='#ffab68';c.lineWidth=5;c.strokeRect(10,9,w-20,h-18)
 c.beginPath();c.arc(w/2,h/2,91,0,tau);c.stroke();c.fillStyle='#facda2';c.fillRect(w*.5-2,8,4,h-16)
 for(let s of [0,w]){c.beginPath();c.arc(s,h*.5,227,0,tau);c.stroke();c.strokeRect(s,h*.18,s?-142:142,h*.64)}
}
function floorTex(k){
 return paint(1536,320,(c,w,h)=>{
  if(k===2){court(c,w,h);return}
  c.fillStyle=k?'#236591':'#713f48';c.fillRect(0,0,w,h)
  for(let i=0;i<48;i++){
   c.fillStyle=i%2?'#ffffff12':'#0002';c.fillRect(i*32,0,31,h)
   c.fillStyle='#0003';c.fillRect(i*32,0,2,h)
  }
  c.strokeStyle=k?'#62fff2':'#fabe82';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12)
  for(let i=0;i<3;i++){c.beginPath();c.arc(w*.5,h*.5,119-i*19,0,tau);c.stroke()}
  for(let x=40;x<w;x+=43){c.save();c.translate(x,21);c.rotate(.785);c.strokeRect(-6,-6,12,12);c.restore()}
 })
}
export function scenery(scene,k){
 const root=group(scene),land=group(root),decor=group(root),fx=[],rnd=seedRandom(916+k*57),stage=stages[k],a=stage.accent
 const bg=panel(root,sky(k,rnd),0,1.6,-30,69,39,false)
 bg.material.fog=false
 scene.background=new T.Color(palette[k][3])
 scene.fog=new T.FogExp2(k===1?0x3188a9:k===0?0x71547a:0x41255e,.021)
 const floor=stage.floor,bottom=['#5c273b','#115277','#30214d'][k],rim=['#f5b250','#46fbdc','#fb638b'][k]
 let tile=panel(root,floorTex(k),0,.004,0,2*floor,3.5,false)
 tile.rotation.x=-pi/2
 box(land,bottom,0,-.31,0,floor*2,.59,3.5,.11)
 box(land,'!'+a,0,-.085,1.759,2*floor-.1,.048,.05)
 box(land,rim,0,-.55,0,2*floor-.18,.08,3.55)
 box(land,'#191930',0,-.72,0,2*floor-1.5,.33,3,.08)
 for(let j=-6;j<7;j++){
  const g=group(land,j,-.33,1.761)
  if(k===0){
   box(g,'#932d30',0,0,0,.087,.47,.078)
   box(g,'!#ffcf80',.5,0,.018,.13,.13,.02).rotation.z=pi/4
  }else if(k===1)ring(g,'!#8efcff',0,0,0,.129,.025)
  else for(let n=0;n<6;n++)box(g,n%3===0?'!#ffbd65':'#842969',-.4+n*.168,.01,0,.091,rnd()*.29+.07,.025).rotation.z=-.19
 }
 const ledges=group(land,0,0,-.81)
 for(const [x,y,w] of stage.ledges){
  box(ledges,bottom,x,y-.135,0,w*2,.26,1.06,.088)
  box(ledges,'!'+a,x,y-.026,0,w*2,.063,1.09,.02)
  box(ledges,rim,x,y-.23,0,w*1.84,.062,1.09)
  for(const s of [-1,1])box(ledges,'!#ffedcb',x+w*s*.86,y-.155,.557,.13,.13,.026).rotation.z=.785
 }
 for(const s of [-1,1]){
  for(let j=0;j<4;j++)box(land,bottom,s*(floor-1.52-j*.42),-1-j*.19,0,1,.28,2.9)
  if(k===0){
   tree(decor,s*10,-1,-3,1.7,-s);pagoda(decor,s*10.8,-1.35,-11,1.54)
   pagoda(decor,s*16.4,-1.6,-16,2.1)
   for(let j=0;j<4;j++){
    let x=s*(4+j*1.6),y=4.68+j*.38
    if(j===0)continue
    cyl(decor,'#4b263f',x,y+.8,-3,.017,.017,1.5,6)
    oval(decor,'!#fd693b',x,y,-3,.26,.37,.26)
    for(const v of [-.34,.34])cyl(decor,'#ffd684',x,y+v,-3,.16,.18,.094)
    cyl(decor,'!#f4c96f',x,y-.55,-3,.019,.04,.28,8)
    const lamp=glow(root,'#ff8e40',x,y,-2.68,1.91,.6)
    fx.push((t,h)=>lamp.material.opacity=h?.type===0?.93+.3*sin(t*15):.54+.11*sin(t*3+j))
   }
   for(let j=0;j<10;j++){
    const x=s*(j*1.38+.15)
    box(decor,'#ac4c41',x,-1.21,-4,.1,2.9,.1)
    box(decor,'#edb867',x,.24,-4,.17,.13,.17)
   }
  }else if(k===1){
   for(let j=0;j<13;j++){
    const x=s*(7+rnd()*5),y=-2+rnd()*1.1,z=-2-rnd()*8,cc=['#ed6d7b','#f8a538','#9256bb','#50d593'][j%4]
    const h=rnd()*2+.68
    rod(decor,cc,[x,y,z],[x,y+h,z],.15,.088)
    for(let f of [-1,1])arc(decor,cc,[[x,y+h*.48,z],[x+f*.44,y+h*.73,z],[x+f*.41,y+h*1.12,z]],.085)
    add(decor,new T.DodecahedronGeometry(1.55),'#26507c',x,y-.45,z)
   }
  }else{
   for(let j=0;j<18;j++){
    const x=s*(rnd()*16+.4),z=-6-rnd()*14,h=rnd()*10+2
    box(decor,j%2?'#211937':'#17172b',x,-4,z,1.55,h*2,1.5)
    for(let row=0;row<9;row++)for(let l=-1;l<=1;l++)if(rnd()>.56)box(decor,['!#ee587e','!#643fd2','!#3fb9e7'][j%3],x+l*.39,h-4.52-row*.49,z+.76,.236,.137,.02)
   }
   const x=s*6.62
   cyl(decor,'#171728',x,1.44,-2.7,.103,.118,3)
   box(decor,'#322c5b',x,2.95,-2.48,1.95,1.26,.112,.08)
   for(const v of [-1,1]){box(decor,'!#59ddff',x+v*.93,2.95,-2.41,.044,1.21,.03);box(decor,'!#59ddff',x,2.95+v*.58,-2.41,1.86,.044,.03)}
   ring(decor,'!#ff791a',x,2.69,-2.01,.41,.045,true)
   for(let f=0;f<10;f++)rod(decor,'#fff3e5',[x+cos(f*.628)*.406,2.68,-2.01+sin(f*.628)*.406],[x+cos(f*.628+.75)*.245,2.15,-2.01+sin(f*.628+.75)*.245],.013)
  }
 }
 if(!k){
  box(decor,'#97322e',0,.1,-4,27,.106,.15)
  arc(decor,'#45233d',[[-11,7.48,-3],[-6,6.01,-3],[0,5.71,-3],[6,6.01,-3],[11,7.48,-3]],.02)
 }else if(k===1){
  for(let i=0;i<19;i++){
   let j=group(root,(rnd()-.5)*26,rnd()*7-1,-5-rnd()*12)
   const c=['#ffaad4','#84fff3','#957dfb'][i%3]
   oval(j,c,0,0,0,.47,.29,.47)
   for(let l=0;l<4;l++)arc(j,c,[[l*.16-.23,-.07,0],[l*.154-.32,-.35,.07],[l*.159-.19,-.65,.06]],.02)
   batch(j);glow(j,c,0,0,.26,1.4,.49)
   let sy=j.position.y;fx.push(t=>{j.position.y=sy+sin(i+t*1.35)*.25;j.scale.y=.95+.18*sin(t*3+i)})
  }
 }else{
  let board=panel(root,paint(960,196,(c,w,h)=>{c.fillStyle='#201438';c.fillRect(0,0,w,h);c.strokeStyle='#eb5cff';c.lineWidth=16;c.strokeRect(0,0,w,h);c.fillStyle='#ffd76c';c.font='italic 1000 142px Arial,sans-serif';c.textAlign='center';c.fillText('OVERTIME',480,148)}),0,5.85,-6.2,6.2,1.27)
  for(let j=0;j<28;j++){const q=box(root,j%3?'!#9270ff':'!#fc6391',(j-13.5)*.43,1,-5,.21,1,.1)
   fx.push(t=>{q.scale.y=.46+1.46*absin(j+t*4.5);q.position.y=q.scale.y/2-.25})}
 }
 batch(decor);batch(land)
 const count=88,piece=new T.InstancedMesh(k===1?new T.TorusGeometry(.052,.009,4,12):new T.SphereGeometry(.035,5,3),mat(['!#ffc3d1','!#a3f9ff','!#feac81'][k]),count)
 root.add(piece);const o=new T.Object3D(),motes=Array.from({length:count},()=>[rnd()*27,rnd()*13,-rnd()*7-1,rnd()])
 return {root,update(t,hazard){
  for(const f of fx)f(t,hazard)
  motes.forEach(([x,y,z,v],i)=>{
   o.position.set((x+t*(k===1?.13:.6+v))%27-13.5,(y+(k?1:-1)*t*(.36+v*.63)+1300)%13-3,z)
   o.rotation.set(t+v*12,i,t*1.32+v*4)
   o.scale.set(k===0?1.9:1,.93,k===0?.44:1).multiplyScalar(.46+v)
   o.updateMatrix();piece.setMatrixAt(i,o.matrix)
  });piece.instanceMatrix.needsUpdate=true
 }}
}
function absin(x){return Math.abs(sin(x))}
