import {T,pi,tau,group,box,oval,rod,arc,add,ring,glow,mat,cos,sin} from './art.js'
import {roster,stages,colors,clamp} from './data.js'
import {actor,ball,preload} from './actors.js'
import {scenery} from './stage.js'
import {Fight} from './fight.js'
const orbColors=['#56ff95','#ffe734','#35edff']
const spectre=new T.MeshBasicMaterial({color:'#ffca55',transparent:true,opacity:.35,depthWrite:false})
const dode=new T.DodecahedronGeometry(1),oct=new T.OctahedronGeometry(.31)
function makeShot(parent,b,actors){
 const g=group(parent),kind=b.kind,c=b.owner?.def.color||'#ffa125',bright='!'+c
 if(typeof kind==='number'){
  const col=orbColors[kind];add(g,oct,col);ring(g,'!'+col,0,0,0,.39,.021).rotation.y=.4
  if(kind===0){box(g,'!#ffffff',0,0,.26,.25,.067,.04);box(g,'!#ffffff',0,0,.26,.067,.25,.04)}
  glow(g,col,0,0,0,1.5)
 }else if(kind==='peach'){
  for(const j of [-1,1]){
   oval(g,'#fc7786',j*.116,0,0,.238,.29,.26).rotation.z=-j*.25
   oval(g,'#7ad54d',j*.15,.286,.04,.207,.061,.082).rotation.z=j*.51
  }
  oval(g,'!#ffdbb1',-.16,.083,.25,.061)
  glow(g,'#ff934c',0,0,0,1.24)
 }else if(kind==='echo'){
  const ghost=actors[b.owner.i].root.children[0].clone()
  ghost.position.set(0,-.9,0)
  ghost.traverse(o=>{if(o.isMesh)o.material=spectre})
  g.add(ghost)
  ring(g,'!#ffcd54',0,-.88,0,.58,.023,true)
  glow(g,'#ffca39',0,0,0,2.36,.52)
 }else if(kind==='rock'){
  add(g,dode,'#8c4d51').scale.set(1.55,1.29,1.21)
  for(let z of [-1,1])rod(g,'#edb669',[0,1,0],[.47*z,1.76,0],.1)
  ring(g,'!#ffb58e',0,-.96,0,1.13,.062,true)
 }else if(['court','ball','mega'].includes(kind)){ball(g,b.r);glow(g,c,0,0,0,b.r*3.4)}
 else if(kind==='bubble'){
  ring(g,'!#ffffff',0,0,0,.38,.021);oval(g,'!#efffff',-.14,.204,.19,.094,.041,.056).rotation.z=.7;glow(g,'#6ee8ff',0,0,0,1.34,.95)
 }else if(kind==='flower'){
  for(let i=0;i<6;i++)oval(g,i%2?bright:'!#ffeaf6',.23*sin(i*pi/3),.23*cos(i*pi/3),0,.117,.17,.105).rotation.z=-i*pi/3
  oval(g,'!#fff899',0,0,.057,.14);glow(g,c,0,0,0,1.65)
 }else if(kind==='feather'){
  for(let s of [-1,1])oval(g,bright,0,s*.068,0,.465,.089,.043).rotation.z=s*.21
  box(g,'!#fffcd5',0,0,0,1.14,.039,.029)
 }else if(kind==='fire'){
  for(let i=0;i<6;i++)oval(g,i%2?'!#8932ff':bright,(i-2.5)*.109,.09,0,.118,.24+sin(i)*.131,.14).rotation.z=Math.sign(b.vx)*.39
  glow(g,c,0,.15,.1,1.87,.96)
 }else{
  for(let i=0;i<3;i++)ring(g,bright,0,i*(kind==='cyclone'?.89:.107)-.19,0,b.r*(.77+.1*i),.023,true)
  for(let i=0;i<18;i++){
   const a=i*tau/18
   oval(g,i%3?bright:'!#fffcdd',1.38*sin(a),i%4*.14,1.38*cos(a),.155,.042,.064).rotation.y=a
  }
  glow(g,c,0,0,0,3)
 }
 return g
}
function light(scene){
 scene.add(new T.HemisphereLight(0xfffaff,0xe9caff,1.71))
 const key=new T.DirectionalLight(0xffeed5,2.13);key.position.set(-3,7,5);scene.add(key)
 const rim=new T.DirectionalLight(0x99eeff,3.7);rim.position.set(1,3,-4);scene.add(rim)
}
export class StageView{
 constructor(canvas,overlay){
  this.web=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  this.camera=new T.PerspectiveCamera(36,16/9,.1,100)
  this.canvas=canvas;this.overlay=overlay;this.ctx=overlay.getContext('2d')
  this.shots=new Map;this.actors=[];this.fx=[];this.power=0;this.levels=[];this.world=new T.Scene()
  light(this.world)
 }
 resize(){
  const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio,1.55,1910/w)
  this.web.setPixelRatio(p);this.web.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  this.overlay.width=Math.round(w*p);this.overlay.height=Math.round(h*p);this.ctx.setTransform(p,0,0,p,0,0)
  this.w=w;this.h=h
 }
 async portrait(c){
  this.resize()
  const f=new Fight({stage:0,lives:3,slots:[{char:c}]})
  const a=await actor(this.world,c,0),p=f.players[0]
  p.x=0;a.update(p,.3,.02,true)
  const camera=this.camera
  camera.position.set(-.02,1.43,2.07);camera.lookAt(0,1.367,0);this.web.render(this.world,camera)
 }
 async open(f){
  this.resize()
  await preload(f.players.map(p=>p.c))
  const k=f.cfg.stage,s=this.world
  this.actors.forEach(a=>a.dispose());this.shots.forEach(g=>this.free(g));this.shots.clear();this.fx=[]
  this.levels.forEach(a=>a.root.visible=false)
  const zone=this.levels[k]??={...scenery(s,k),fog:s.fog,background:s.background}
  zone.root.visible=true;s.fog=zone.fog;s.background=zone.background
  this.zone=zone;this.k=k;this.cx=0;this.cy=1.83;this.dist=17.1;this.power=0
  this.actors=await Promise.all(f.players.map(p=>actor(s,p.c,p.i)))
  this.draw(f,.016)
 }
 free(g){g.removeFromParent();g.traverse(o=>{if(o.isSprite)o.material.dispose()})}
 emit(e){
  const kind=e.type
  if(kind==='hit'||kind==='ko'||kind==='super'){
   this.power=kind==='ko'?.295:kind==='super'?.205:Math.min(.193,e.force*.006)
  }
  const life=({hit:.43,parry:.44,block:.22,cast:e.k===6?.71:.29,jump:.24,land:.19,spawn:.6,ko:.87,dash:.21,pickup:.61,tag:.57})[kind]
  if(life)this.fx.push({...e,life,age:0,col:roster[e.by??e.c]?.color||'#ffee77',seed:Math.random()*16})
 }
 draw(f,dt,show=false){
  const cam=this.camera,w=this.w,h=this.h,c=this.ctx,t=f.time
  this.zone.update(t,f.hazard)
  let x1=-6.1,x2=6.1,top=4.6,bottom=-.6
  for(const p of f.players){
   this.actors[p.i].update(p,t,dt)
   if(!p.lives||p.out)continue
   x1=Math.min(x1,p.x);x2=Math.max(x2,p.x);top=Math.max(top,p.y+p.def.h);bottom=Math.min(bottom,p.y)
  }
  let ease=1-Math.exp(-dt*6)
  this.cx+=((x1+x2)*.5-this.cx)*ease
  this.cy+=(Math.max(1.45,(top+bottom)*.5-.21)-this.cy)*ease
  let dist=show?15.8:Math.max(14.7,(x2-x1+3.6)/(.626*cam.aspect),(top-bottom+2)/.48,16.4/(.631*cam.aspect))
  this.dist+=(dist-this.dist)*(show?1:ease)
  this.power*=Math.exp(-dt*12)
  cam.position.set(this.cx+(Math.random()-.5)*this.power*3,this.cy+this.dist*.15+(Math.random()-.5)*this.power*2,this.dist)
  cam.lookAt(this.cx,this.cy,0)
  const live=new Set([...f.pulses,...f.drops])
  for(const [b,g] of this.shots)if(!live.has(b)){this.shots.delete(b);this.free(g)}
  for(const b of live){
   if(!this.shots.has(b))this.shots.set(b,makeShot(this.world,b,this.actors))
   const g=this.shots.get(b);g.position.set(b.x,b.y,.36)
   if(['mega','court','ball','flower'].includes(b.kind))g.rotation.z=-t*(Math.sign(b.vx)||1)*7
   else if(['vortex','petals','cyclone'].includes(b.kind))g.rotation.y=t*5
   else if(!b.owner){g.rotation.y=t*3;g.position.y+=sin(t*4)*.096}
   if(b.kind==='echo'){
    const a=clamp(1-b.delay/.25,0,1)
    g.scale.setScalar(.14+.86*a)
    g.rotation.y=b.delay>0?.45:0
   }
   if(b.life<.16)g.scale.setScalar(Math.max(.05,b.life/.16))
  }
  this.web.render(this.world,cam)
  c.clearRect(0,0,w,h)
  if(show)return
  const point=new T.Vector3(),px=(x,y,z=.27)=>{point.set(x,y,z).project(cam);return [(point.x+1)*w/2,(1-point.y)*h/2]}
  const u=px(1,1)[0]-px(0,1)[0],fs=Math.max(11,Math.min(23,h*.023))
  const line=(x,y,a,b,size,col)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=size;c.strokeStyle=col;c.stroke()}
  const circle=(x,y,r,col,size=0,sy=1,start=0,end=tau)=>{c.beginPath();c.ellipse(x,y,r,r*sy,0,start,end);if(size){c.lineWidth=size;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
  function label(str,x,y,size,col='#fff'){
   c.font='italic 1000 '+size+'px Arial, sans-serif';c.textAlign='center';c.lineWidth=size*.2;c.strokeStyle='#0d0926';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)
  }
  const hazard=f.hazard
  if(hazard){
   const {x,dir,type,start}=hazard,a=t-start,[cx,cy]=px(x,0)
   if(type===1){
    c.fillStyle=a<0?'#ffe57150':'#6dfff172';c.fillRect(cx-u,cy-4.3*u,u*2,u*4.3)
    for(let i=0;i<17;i++)circle(cx+.89*u*sin(i*3.5),cy-((t*2+i*.21)%1)*4.31*u,u*(.04+i%3*.042),'#defffa',1.7)
   }
   if(a<0||type===0){
    if(type===0)for(let i=0;i<30;i++){
     let x1=((t*.66+i*.151)%1)*w;line(dir===1?x1:w-x1,h*(.13+i*.023),dir===1?x1+u:w-x1-u,h*(.13+i*.023)-5,1.6,'#ffd4e39e')
    }
    label((a<0?'⚠  '+Math.ceil(-a*2)+'  ':'')+f.stage.event+(type===1?' ↑':dir>0?'  ▶▶':'  ◀◀'),w*.5,h*.137,fs*1.27,'#ffde5b')
   }
  }
  for(const p of f.players){
   if(!p.lives||p.out)continue
   const [x,y]=px(p.x,p.y+p.def.h+.155,this.actors[p.i].root.position.z),col=colors[p.i]
   const yy=Math.max(fs*1.7,y)
   c.fillStyle=col;c.beginPath();c.moveTo(x,yy);c.lineTo(x-6,yy-7);c.lineTo(x+6,yy-7);c.fill()
   label(p.i+1+'P',x,yy-10,fs,col)
   if(p.hair)label('毫毛',x,yy-12-fs,fs*.8,'#ffdb66')
   else if(p.slow||p.mark||p.idle>1.5&&p.c===1)label(p.mark?'紫印':p.slow?'减速':'休息 +2',x,yy-12-fs,fs*.8,'#fff')
   if(p.charge>0||p.guard){const v=p.guard?p.shield/100:p.charge;line(x-u*.53,yy+3,x-u*.53+u*1.06*v,yy+3,4,p.guard?'#33edff':'#ffcc08')}
  }
  for(const e of this.fx){
   e.age+=dt
   const a=clamp(e.age/e.life,0,1),s=1-(1-a)**3,col=e.col,dir=e.dir
   let [x,y]=px(e.x,e.y+(['land','jump','dash'].includes(e.type)?0:.85))
   c.save();c.globalAlpha=1-a*a
   if(e.type==='cast'){
    let r=u*clamp(e.r||1.3,.85,2.6)*(.57+.43*s)
    c.shadowColor=col;c.shadowBlur=u*.21
    if(e.k===6){
     r=u*((e.c===2||e.c===5)?5.35:e.c===0?4.25:2.35)*s
     circle(x,y,r,col,u*.105,.56);circle(x,y,r*.94,'#fff',u*.046,.59)
     if(e.c===5){
      label('齐天',x,y-u*(.03+1.4*s),fs*2.3,'#fff2bc')
      for(let i=0;i<20;i++)circle(x+r*sin(i*.314),y+.42*r*cos(i*.314),u*(.24+i%3*.084),'#ffdf77',u*.044,.68)
     }
     if(e.c===2){
      for(let i=-5;i<=5;i++){
       c.beginPath();c.moveTo(x,y+.88*u);c.bezierCurveTo(x-i*12,y-3*u*s,x+i*r*.79/5,y-4*u*s,x+i*r*.71/5,y-.36*u*s)
       c.lineWidth=u*.071;c.strokeStyle=i%2?'#ffebf7':'#f6aac5';c.stroke()
       for(let j=0;j<7;j++)circle(x+i*r*.71/5+sin(j)*.11*u,y-(.4+j*.28)*u*s,u*.072,'#ffddcd')
      }
     }
    }else if(e.c===5&&(e.k===3||e.k===4)){
     for(let j=0;j<11;j++)circle(x+sin(j*3.55)*u*(.5+s*.71)-dir*s*u*.5,y+u*(.63+.35*s+cos(j*1.51)*.14),u*(.13+j%4*.06),j%2?'#ffcb58':'#fff3ce',0,.64)
    }else if(e.k===5||e.k===1&&[1,2].includes(e.c)){
     circle(x,y+.59*u,r,col,u*.112,.29);circle(x,y+.53*u,r*.89,'white',u*.041,.3)
    }else if(e.k!==2){
     const a0=(dir>0?0:pi)-(e.k===4?dir*1.13:0)+dir*(s-.5)*.8
     circle(x,y,r,col,u*.138,.69,a0-1.18,a0+1.18);circle(x,y,r*1.04,'white',u*.04,.69,a0-.88,a0+1.13)
    }
   }else if(['jump','land','dash'].includes(e.type))circle(x,y,u*(.16+s),col,2,.23)
   else{
    let ko=e.type==='ko'
    if(ko){x=clamp(x,w*.06,w*.94);y=clamp(y,h*.1,h*.75);label('OUT!',x,y-u*.62,fs*2.1,colors[e.i])}
    const r=u*(ko?3.46:1.1)
    for(let j=0;j<15;j++){let theta=j*2.418+e.seed,d=r*(.32+j%4*.196),dx=cos(theta)*d,dy=sin(theta)*d
     line(x+dx*a,y+dy*a,x+dx*s,y+dy*s,.8+(1-a)*u*.08,j%2?'#fffaaa':col)}
    circle(x,y,r*s,'#fff',1+u*.09*(1-a))
    if(e.dmg)label('+'+Math.round(e.dmg)+'%',x+dir*s*u*.68,y-s*u*1.19,fs*1.29,'#ffec95')
    if(e.word)label(e.word,x,y-s*u*.6,fs*1.31,col)
   }
   c.restore()
  }
  this.fx=this.fx.filter(e=>e.age<e.life)
 }
}
