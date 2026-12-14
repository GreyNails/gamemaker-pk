// Build-time transparent portraits, photographed on the actual game skeleton.
import {T} from '../src/art.js'
import {actor,preload} from '../src/actors.js'
import {Fight} from '../src/fight.js'

const web = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
web.setSize(920,1120,false)
const scene = new T.Scene()
scene.add(new T.HemisphereLight(0xfff3dc,0x9594b3,1.65))
for (const [color,p,x,y,z] of [
  [0xffdfbd,2.7,-1.55,4,5],[0xffad5f,5.8,1.6,3,-3],[0x7fbfff,4.02,-1,2,-3],[0xfff2df,.55,1,1,6]
]) {
  const l=new T.DirectionalLight(color,p)
  l.position.set(x,y,z)
  scene.add(l)
}
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,20)
const config=[
  {h:1.19,y:1.36,x:.01},
  {h:1.36,y:.96,x:0},
  {h:1.13,y:1.31,x:.035},
  {h:1.67,y:1.00,x:0},
  {h:1.29,y:1.36,x:.012}
]
window.shoot=async slot=>{
  const c=[0,1,2,1,3][slot]
  const f=new Fight({slots:[{char:c}],stage:0,lives:1})
  const p=f.players[0]
  const {x,y,h}=config[slot]
  if(slot===3)f.setPhase(p,2)
  await preload([c])
  const fighter=await actor(scene,c,0)
  cam.right=h*.5*920/1120
  cam.left=-cam.right;cam.top=h*.5;cam.bottom=-cam.top
  cam.position.set(x,y,5.1);cam.lookAt(x,y,0);cam.updateProjectionMatrix()
  p.x=p.y=0;p.dir=1
  for(let i=0;i<110;i++){
    p.idle=p.t=i/60
    p.presentation={time:p.t,entry:p.t,mark:2,hold:false,still:false}
    fighter.update(p,p.t,1/60,true)
  }
  web.setClearColor(0,0)
  web.render(scene,cam)
  const data=web.domElement.toDataURL('image/png')
  fighter.dispose()
  return data.split(',')[1]
}
