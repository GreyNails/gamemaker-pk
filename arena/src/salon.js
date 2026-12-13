// Player selection and scouting use the existing renderer. Each displayed
// fighter has a real armature and its own pose and fabric history.
import {T,pi,seedRandom,soft} from './art.js'
import {asset,roster} from './data.js'
import {preload,actor} from './actors.js'
import {Fight} from './fight.js'
const clamp=x=>Math.max(0,Math.min(1,x))
export const picture=id=>asset('./media/'+id+'.webp')
export function installStyle(){
 for(const [face,id,weight] of [['Brush','title','400'],['Roman','cinzel','400 900']]){
  if(!globalThis.FontFace)break
  const f=new FontFace(face,'url("'+asset('./media/'+id+'.woff2')+'")',{weight,display:'swap'})
  document.fonts.add(f)
  f.load().catch(()=>document.fonts.delete(f))
 }
 document.documentElement.style.setProperty('--summit','url("'+picture('eclipse')+'")')
}
class Sparks{
 constructor(){
  const rand=seedRandom(631)
  const c=this.canvas=document.createElement('canvas')
  c.id='embers';c.setAttribute('aria-hidden','true')
  document.body.insertBefore(c,document.getElementById('app'))
  this.ctx=c.getContext('2d')
  this.ash=Array.from({length:175},()=>({a:rand(),b:rand(),depth:rand()**2,v:.53+rand()*.61,phase:rand()*2*pi}))
 }
 draw(t,select){
  const w=innerWidth,h=innerHeight,c=this.ctx
  const ratio=Math.min(1.25,devicePixelRatio)
  if(this.w!==w||this.h!==h){
   this.canvas.width=Math.floor(w*ratio);this.canvas.height=Math.floor(h*ratio)
   this.w=w;this.h=h;c.setTransform(ratio,0,0,ratio,0,0)
  }
  c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter'
  for(const {a,b,v,phase,depth:d} of this.ash){
   const age=(t*(.054+.037*d)*v+b)%1
   const pulse=.56+.43*Math.sin(t*(4+d*3)+phase)
   const x=w*((a+.25*age*v+.012*Math.sin(age*9+phase))%1)
   const y=h*(1.07-age*.87+.022*Math.cos(t*1.36+phase))
   const opacity=Math.sin(age*pi)*pulse*(select?.62:.99)
   c.globalAlpha=opacity
   c.strokeStyle=d<.17?'#e7bb76':d<.6?'#ff6828':'#ffc791'
   c.lineWidth=.64+d*1.42
   c.beginPath();c.moveTo(x,y);c.lineTo(x+d*(1+1.5*v),y-(.6+3.66*d));c.stroke()
   if(d>.6){c.globalAlpha=opacity*.13;c.fillStyle='#ff5625';c.beginPath();c.arc(x,y,5*d,0,2*pi);c.fill()}
  }
  c.globalAlpha=1
 }
}
export class Salon{
 constructor(view){
  this.view=view;this.embers=new Sparks()
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-2,2,1,-1,.1,20)
  this.scene.add(new T.HemisphereLight(0xfff2cb,0x88868e,1.34))
  for(const [color,strength,x,y,z] of [[0xffdfbd,2.51,-1.55,4,5],[0xff973c,5.8,1.6,3,-3],[0x7fbfff,3.22,-1,2,-3],[0xfff2df,.38,1,1,6]]){
   const beam=new T.DirectionalLight(color,strength)
   beam.position.set(x,y,z);this.scene.add(beam)
  }
  this.pair=[null,null];this.cache=new Map();this.loaded=null;this.time=0
  this.loadChain=Promise.resolve()
 }
 request(i,c,locked){
  const old=this.pair[i]
  if(old?.c===c){
   if(old.locked!==locked){old.locked=locked;old.confirm=locked?this.time:-5}
   return
  }
  if(old?.model)old.model.root.visible=false
  document.body.classList.remove('posed','castReady'+i)
  const key=c+'-'+i
  const p=new Fight({slots:[{char:c}],lives:1,stage:0}).players[0]
  const card=this.pair[i]={c,i,p,locked,model:null,confirm:locked?this.time:-5}
  p.i=i;p.dir=i?-1:1
  const get=async()=>{
   await preload([c])
   const avatar=await actor(this.scene,c,i)
   avatar.root.visible=false
   const plane=new T.Mesh(new T.PlaneGeometry(1.68,.29),new T.MeshBasicMaterial({map:soft,color:0x08080b,opacity:.89,depthWrite:false,transparent:true}))
   plane.position.set(0,.015,-.14);avatar.root.add(plane)
   return avatar
  }
  if(!this.cache.has(key))this.cache.set(key,get())
  this.cache.get(key).then(model=>{
   if(this.pair[i]!==card)return
   card.model=model;model.reset();card.enter=this.time
  }).catch(err=>{this.cache.delete(key);console.error(err)})
 }
 show(page,slots,ready,stage){
  const entering=this.page!==page
  this.page=page;this.loaded=null
  if(page==='pick'){
   if(entering)this.size=''
   for(let i=0;i<2;i++)this.request(i,slots[i].char,ready[i])
  }
  if(page==='map'){
   if(this.map===stage&&this.view.zone===this.view.levels[stage]&&this.view.zone){
    this.view.resize();this.loaded=stage;this.showMap()
   }else{
    this.map=stage
    // A slow texture fetch cannot replace a newer selection or a running fight.
    this.loadChain=this.loadChain.then(async()=>{
     if(this.page!=='map'||this.map!==stage)return
     await this.view.open(new Fight({slots:[],stage,lives:1}))
     if(this.page!=='map'||this.map!==stage)return
     this.loaded=stage;this.showMap()
    }).catch(e=>console.error(e))
   }
  }
 }
 async exit(){
  this.page='';this.loaded=this.map=null
  const working=this.cache
  this.cache=new Map();this.pair=[null,null]
  for(const a of working.values())a.then(m=>m.dispose()).catch(()=>{})
  await this.loadChain
 }
 showMap(){
  this.levelAt=this.time
  document.body.classList.add('scouted')
 }
 paintFighters(){
  const {web,canvas}=this.view,cam=this.camera,w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const aspect=w/h,narrow=innerWidth/innerHeight<1.04
  if(this.size!==w+'/'+h){
   this.size=w+'/'+h
   web.setPixelRatio(Math.min(1.6,devicePixelRatio,1920/w));web.setSize(w,h,false)
   const H=narrow?1.98:Math.max(1.94,2.53/Math.max(.85,aspect))
   cam.left=-H*aspect/2;cam.right=-cam.left;cam.top=H/2;cam.bottom=-cam.top
   cam.position.set(0,narrow?.89:1.01,5.1);cam.lookAt(0,narrow?.89:1.01,0);cam.updateProjectionMatrix()
  }
  for(const [i,b] of this.pair.entries()){
   if(!b?.model)continue
   if(!document.body.classList.contains('castReady'+i))document.body.classList.add('castReady'+i)
   const p=b.p,d=p.dir,u=this.time-b.enter,mark=this.time-b.confirm
   const dt=Math.min(.046,Math.max(0,this.time-(b.last??this.time-.02)))
   b.last=this.time
   const slide=this.view.reduced?0:(1-clamp(u/.42))**3
   const stageX=(narrow?.52:aspect<1.38?.57:.607)*cam.right
   const size=narrow?1.03:1.108
   p.t=u;p.x=0;p.y=0;p.idle=u
   p.presentation={time:this.time,entry:u,mark,hold:b.locked,still:this.view.reduced}
   b.model.update(p,this.time,dt,true)
   const model=b.model.root
   model.scale.setScalar(size*(p.c===1?1.018:p.c===0?.972:1))
   model.position.x=-d*(stageX+slide*.36)
   model.position.y=(narrow?-.08:-.24)+(p.c===1?(narrow?.104:.196):0)
   model.visible=true
  }
  web.setRenderTarget(null);web.setClearColor(0,0);web.render(this.scene,cam)
  if(this.pair.every(x=>x?.model))document.body.classList.add('posed')
 }
 frame(dt){
  this.time+=Math.min(.09,dt)
  const t=this.time
  if(this.page==='pick')this.paintFighters()
  if(this.page==='map'&&this.loaded===this.map){
   const v=this.view,cam=v.camera,d=v.reduced?0:t-this.levelAt
   const time=this.view.reduced?1:t
   const dist=[11.8,11.4,13.4][this.map]+Math.max(0,1.45-d)**3*.76
   cam.position.set(.68*Math.sin(d*.29),[2.4,2.86,3.67][this.map],dist)
   cam.lookAt(0,[1.6,1.44,1.93][this.map],0)
   v.rig.time=time;v.rig.dist=dist;v.zone.update(time,null,cam)
   v.lens.render(v.world,cam,v.rig,!v.low)
  }
  if(!this.view.reduced&&this.page!=='map')this.embers.draw(t,this.page!=='home')
 }
}
