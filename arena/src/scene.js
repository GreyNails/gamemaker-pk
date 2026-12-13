import {Titles} from './titles.js'
import {Feature} from './feature.js'
import {direct} from './director.js'
import {flourish} from './flourish.js'
import {T,pi,cos,sin} from './art.js'
import {colors,clamp} from './data.js'
import {actor,preload} from './actors.js'
import {scenery} from './stage.js'
import {court} from './court.js'
import {Fight} from './fight.js'
import {CameraRig,Lens} from './lens.js'
import {Impact} from './impact.js'
import {Powers} from './powers.js'
import {Cinema} from './cinema.js'
function lighting(scene){
 const fill=new T.HemisphereLight(0xe3ecff,0xb6959e,.86)
 const key=new T.DirectionalLight(0xffe4cc,2.21)
 key.position.set(-3.3,6.2,4.6)
 key.castShadow=true
 const sh=key.shadow
 sh.camera.left=sh.camera.bottom=-8;sh.camera.right=sh.camera.top=8
 sh.camera.near=.1;sh.camera.far=24;sh.camera.updateProjectionMatrix()
 sh.mapSize.set(1536,1536);sh.bias=-.00024;sh.normalBias=.008;sh.radius=2
 const rim=new T.DirectionalLight(0x8acfff,3.62)
 rim.position.set(1.28,3.4,-4.2)
 const kicker=new T.DirectionalLight(0xff858b,.77)
 kicker.position.set(4.4,1.45,.71)
 scene.add(fill,key,rim,kicker)
 return {fill,key,rim,kicker}
}
export class StageView{
 constructor(canvas,overlay){
  this.web=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  this.web.shadowMap.enabled=true;this.web.shadowMap.type=T.PCFSoftShadowMap
  this.camera=new T.PerspectiveCamera(36,16/9,.1,100)
  this.canvas=canvas;this.overlay=overlay;this.ctx=overlay.getContext('2d')
  this.actors=[];this.levels=[];this.world=new T.Scene()
  this.rig=new CameraRig();this.lens=new Lens(this.web);this.lights=lighting(this.world)
  this.powers=new Powers(this.world);this.feature=new Feature(this.world,this.powers);this.impact=new Impact(this.world);this.cine=null
  this.titles=new Titles();this.subtitles=localStorageSafe('rr-subtitles')!=='off'
  this.labels=[];this.low=localStorageSafe('rr-lite')==='1'
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 }
 resize(){
  const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio,1.67,(this.low?1180:1950)/w)
  this.web.setPixelRatio(p);this.web.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  this.overlay.width=Math.round(w*p);this.overlay.height=Math.round(h*p);this.ctx.setTransform(p,0,0,p,0,0)
  this.w=w;this.h=h;this.lens.resize()
 }
 async portrait(c){
  this.resize();await preload([c])
  const f=new Fight({stage:0,lives:3,slots:[{char:c}]})
  const a=await actor(this.world,c,0),p=f.players[0]
  p.x=0;a.update(p,.3,.02,true)
  const camera=this.camera
  camera.position.set(-.02,1.43,2.07);camera.lookAt(0,1.367,0);this.web.render(this.world,camera)
 }
 reset(){
  this.titles.reset();this.feature.reset();this.powers.open();this.impact.open();this.labels=[];this.rig.clear()
  this.cinematic=false
  if(this.cine)this.cine.root.visible=false
  this.actors.forEach(a=>a.reset())
 }
 async open(f){
  this.resize()
  await preload(f.players.map(p=>p.c))
  const k=f.cfg.stage,s=this.world
  this.actors.forEach(a=>a.dispose());this.actors=[]
  this.levels.forEach(a=>a.root.visible=false)
  if(!this.levels[k]){
   const environment=k===0?await court(s):await scenery(s,k)
   this.levels[k]={...environment,fog:s.fog,background:s.background}
  }
  const zone=this.levels[k];zone.root.visible=true;s.fog=zone.fog;s.background=zone.background
  this.zone=zone;this.k=k
  if(!this.cine&&f.players.some(p=>p.c===2))this.cine=new Cinema(s)
  this.actors=await Promise.all(f.players.map(p=>actor(s,p.c,p.i)))
  for(const a of this.actors)a.root.children[0].traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
  this.reset()
  this.draw(f,.016)
 }
 emit(e){
  this.titles.emit(e)
  if(e.type==='willow'){
   if(e.key==='crash'||e.key==='fall'){
    this.impact.emit({...e,type:e.key==='crash'?'hit':'land',dmg:27,force:17,k:6,by:2,y:0,hitY:1.16})
   }
   return
  }
  if(e.type==='feature')this.labels=[]
  this.rig.emit(e);this.powers.emit(e);this.impact.emit(e)
  if(e.word&&e.type!=='super'||['hit','ko','parry','pickup'].includes(e.type)){
   this.labels.push({...e,life:e.type==='ko'?.89:.59,age:0})
  }
 }
 draw(f,dt,show=false,advanceOnly=false){
  const cam=this.camera,s=this.world,rig=this.rig,m=f.movie
  this.cinematic=!!(m||f.cut||f.intro||f.transform)
  const t=f.poseTime||f.time+(m?.t||f.cut?.t||f.intro?.t||f.transform?.t||0)
  for(const p of f.players){
   const a=this.actors[p.i],cut=f.transform||f.intro
   p.brace=cut&&cut.i!==p.i?Math.sin(Math.PI*cut.n/(f.transform?87:60))**2:0
   a.update(p,t,dt)
   a.decorations[0].visible=false
   a.decorations[1].visible=!m&&p.charge>0
  }
  if(!m)this.powers.update(f,dt,this.actors,advanceOnly?null:this.feature)
  else if(!this.wasCine){this.feature.reset();this.powers.open()}
  this.wasCine=!!m
  if(!m)rig.update(cam,f,dt,false,this.reduced,show)
  this.cine?.update(f,this.actors,cam,rig,this.impact)
  flourish(f,this.actors,cam,rig,this.impact,this.reduced)
  direct(f,this.actors,cam,rig,this.reduced)
  this.impact.update(f,dt,this.actors)
  this.titles.tick(dt)
  if(advanceOnly)return
  this.zone.update(t,f.hazard,cam)
  const {fill,key,rim}=this.lights
  key.intensity=this.k===0?1.96:2.14
  rim.intensity=this.k===0?3.97:2.47
  fill.intensity=this.k===0?.86:1.35
  if(m||f.cut){key.intensity+=.31*rig.intro;rim.intensity+=.68*rig.intro}
  this.lens.render(s,cam,rig,!this.low)
  const c=this.ctx;c.clearRect(0,0,this.w,this.h)
  if(!this.cinematic&&!show&&!f.cfg.showcase)this.overlayFX(f,dt)
  if(!show)this.titles.draw(c,f,this.w,this.h,this.reduced,this.subtitles)
 }
 overlayFX(f,dt){
  const c=this.ctx,w=this.w,h=this.h,point=new T.Vector3()
  const px=(x,y,z=.27)=>{point.set(x,y,z).project(this.camera);return [(point.x+1)*w/2,(1-point.y)*h/2]}
  const fs=clamp(h*.026,13,32),u=px(1,1)[0]-px(0,1)[0]
  const label=(str,x,y,size,col,side='center')=>{
   c.font='italic 900 '+size+'px Arial, sans-serif';c.textAlign=side;c.lineJoin='round'
   c.lineWidth=size*.12;c.strokeStyle='#130e18b8';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)
  }
  const h0=f.hazard
  if(h0){
   const {x,dir,type,start}=h0,a=f.time-start,[cx,cy]=px(x,0)
   if(type===1){
    c.fillStyle=a<0?'#ffe57143':'#6dfff147';c.fillRect(cx-u,cy-4.3*u,u*2,u*4.3)
    for(let i=0;i<17;i++){
     c.strokeStyle='#defffa';c.lineWidth=1.4;c.beginPath()
     c.arc(cx+.89*u*sin(i*3.5),cy-((f.time*2+i*.21)%1)*4.31*u,u*(.04+i%3*.042),0,pi*2);c.stroke()
    }
   }
   if(a<0||type===0)label((a<0?Math.ceil(-a*2)+'  ':'')+f.stage.event+(type===1?' ↑':dir>0?'  ▶▶':'  ◀◀'),w*.5,h*.165,fs,'#ffde92')
  }
  for(const p of f.players){
   if(!p.lives||p.out)continue
   const [x,y]=px(p.x,p.y+p.def.h+.125,this.actors[p.i].root.position.z)
   const status=p.mute?'封招 '+p.mute.toFixed(1):p.muddle?'左右颠倒 '+p.muddle.toFixed(1):p.tie?'缠足 '+p.tie.toFixed(1):p.mark?'紫印':p.slow?'迟滞':p.idle>1.5&&p.c===1?'休息 +2':''
   if(status&&!f.cfg.versus)label(status,x,Math.max(y,h*.17),fs*.8,'#ffd0d5')
   if(p.guard||p.charge){
    const q=p.guard?p.shield*.01:p.charge
    c.fillStyle='#121421ad';c.fillRect(x-u*.29,y,u*.58,4)
    c.fillStyle=p.guard?'#90fffb':'#ffc073';c.fillRect(x-u*.29,y,u*.58*q,4)
   }
  }
  for(const item of this.labels){
   item.age+=dt
   const e=item,a=clamp(item.age/item.life,0,1),col=colors[e.source??e.i]||'#fff'
   if(f.cfg.versus&&(e.type==='ko'||e.streak>1||e.counter||e.punish||e.kind==='throw'||['parry','shatter','split','cutin','tech'].includes(e.type)))continue
   const [x,y]=px(e.x,e.y+1.61)
   c.save();c.globalAlpha=1-a*a
   if(e.type==='ko')label('击 倒',.5*w,h*.43,fs*3.2,'#ffda95')
   else if(e.streak>1&&e.source!=null){
    if(!this.labels.some(l=>l.source===e.source&&l.age<e.age&&l.streak>1)){
     const left=e.source===0
     label(e.streak+' 连击',left?w*.05:w*.95,h*.27-fs*a*.51,fs*1.54,col,left?'left':'right')
     label(Math.round(e.sum)+' 伤害',left?w*.05:w*.95,h*.27+fs*(1.31-a*.51),fs*.85,'#f8e8c4',left?'left':'right')
    }
   }else if(e.word)label(e.word,x,Math.max(h*.2,y-fs*a),fs*.91,'#fff8c7')
   c.restore()
  }
  this.labels=this.labels.filter(e=>e.age<e.life)
 }
}
function localStorageSafe(k){try{return localStorage.getItem(k)}catch{return null}}
