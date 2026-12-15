import {StageView} from '../src/scene.js'
import {Fight,tick} from '../src/fight.js'
import {T} from '../src/art.js'

const $=id=>document.getElementById(id)
const v=new StageView($('world'),$('fx'))
const temp=new T.Vector3()
const v3=q=>q.toArray()
let f,p,q
const pose=(i)=>{
 const result={}
 for(const [name,d] of Object.entries(v.actors[i].anchors))result[name]=v3(d)
 const part=v.actors[i].root.children[0]
 part.traverse(o=>{
  if(o.isBone&&o.matrixWorld.elements.some(v=>!Number.isFinite(v)))throw Error('Invalid bone '+o.name)
  if(o.name==='JadeFeatherFan')result.feather=v3(o.getWorldPosition(temp))
  if(o.name==='PlumSilkFan'){
   result.prop=v3(o.getWorldPosition(temp))
   o.traverse(m=>{if(m.morphTargetInfluences)result.closure=m.morphTargetInfluences.slice()})
  }
  if(o.isBone&&/(Head|Hips|LeftFoot|RightFoot|RightHand|RightForeArm|LeftHand|LeftForeArm|RightToeBase|LeftToeBase)$/.test(o.name))result[o.name.split(':').at(-1)]=v3(o.getWorldPosition(temp))
 })
 return result
}
const start=async(c,d,stage=0,x=1.09,phase=1,face=1,opts={})=>{
 document.body.className='photo'
 f=new Fight({versus:true,lives:1,slots:[c,d].map(char=>({char})),stage,time:99,seed:253,...opts},e=>v.emit(e))
 ;[p,q]=f.players
 p.x=-x*.5*face;q.x=x*.5*face;p.dir=face;q.dir=-face
 if(phase===2)f.setPhase(c===1?p:q,2)
 await v.open(f)
}
function process(kind,n){
 const args=[{},{}],a=args[0],b=args[1]
 const dir=p.dir>0?'right':'left',back=dir==='left'?'right':'left'
 if(kind==='forward'||kind==='back'||kind==='tech'||kind==='throwko'){
  if(n===0){
   a.light=a.heavy=true
   if(kind==='back')a[back]=true
   if(kind==='throwko')q.damage=94
  }
  if(n===9&&kind==='tech')b.light=b.heavy=true
 }
 if(kind==='sweep'||kind==='ko'||kind==='low'){
  if(n===0){
   if(kind==='ko')q.damage=96
   if(kind==='low')a.light=true
   else a.heavy=true
  }
  if(n<31)a.down=true
 }
 if(kind==='willow'&&n===0){q.damage=95;p.energy=100;a.ult=true}
 if(kind==='air'){if(n===1)a.jump=true;if(n>10&&n<38)a[dir]=true;if(n===21)a.light=true}
 if(kind==='dash'){if([2,6,28,32].includes(n))a[n<10?dir:back]=true}
 if(kind==='charge')a.heavy=n<=30
 if(kind==='shoulder'||kind==='tap')a.heavy=n<=(kind==='tap'?0:45)

 if(kind==='chain'&&[0,11,22].includes(n))a.light=true
 if(kind==='run'){if(n<28)a[dir]=true;else if(n>38&&n<79)a[back]=true}
 if(kind==='guard'){
  b.guard=true;b.down=n>=54
  if([10,36,65].includes(n))a.light=true
 }
 if(kind==='boost'&&n===0){a.skill=a.guard=true;a[dir]=true}
 if(kind==='parry'){if(n===0)a.light=true;if(n===2)b.guard=true}
 if(kind==='break'){if(n===0)a.light=true;if(n===9)b.guard=b.heavy=true}
 if(f.done)f.afterRound(tick)
 else f.update(args)
}
let cursor=-1
// Independent cross-check against Three's full skinning implementation.
// A hip anchor alone cannot tell whether a hand or the back is on the deck.
function surface(){
 if(q.c!==1||q.downAge==null||q.y>.001)return null
 let min=Infinity,back=Infinity,foot=Infinity
 const part=v.actors[1].root.children[0]
 part.traverseVisible(o=>{
  if(!o.isSkinnedMesh)return
  const {position,skinIndex}=o.geometry.attributes
  const bones=o.skeleton.bones
  for(let j=0;j<position.count;j++){
   const h=o.getVertexPosition(j,temp).applyMatrix4(o.matrixWorld).y
   const name=bones[skinIndex.getX(j)].name
   min=Math.min(min,h)
   if(name.includes('Spine'))back=Math.min(back,h)
   if(name.includes('Foot'))foot=Math.min(foot,h)
  }
 })
 return {min,back,foot}
}
async function roll({kind,at,init,shot=false}){
 if(init){await start(...init);cursor=-1}
 const stats=[]
 while(cursor<at){
  process(kind,++cursor)
  v.draw(f,tick,false,cursor!==at)
  stats.push({n:cursor,states:[p.state,q.state],stun:+q.stun.toFixed(3),dir:q.dir,damage:q.damage,phase:q.phase,
   x:[+p.x.toFixed(3),+q.x.toFixed(3)],y:+q.y.toFixed(3),dash:p.dash,down:q.downAge,def:q.defeated,g:f.grapple?.n,a:pose(0),b:pose(1)})
 }
 // The browser invalidates the backbuffer after presentation. Read it here.
 return {stats,ground:surface(),img:shot&&v.canvas.toDataURL('image/jpeg',.94).split(',')[1],gl:v.web.getContext().getError()}
}
window.motionTrial=roll
