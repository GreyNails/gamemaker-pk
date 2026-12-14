// Measure one full stride in metres. Contact is the fraction of that
// stride spent on one foot. Small legs require a short, bouncy flight.
const human={length:1.94,contact:.314,lift:.222,pitch:29,width:.137}
const robe={length:1.57,contact:.264,lift:.104,pitch:17,width:.085}
const star={length:1.137,contact:.182,lift:.069,pitch:13,width:.095}
const muscle={length:1.378,contact:.232,lift:.093,pitch:19,width:.128}
const court={length:1.745,contact:.255,lift:.215,pitch:31,width:.15}
const arcade={length:1.48,contact:.315,lift:.148,pitch:21,width:.157}
const gait=[human,star,robe,robe,court,arcade]
export const gaitOf=p=>p.c===1&&p.phase===2?muscle:gait[p.c]
const mod=x=>x-Math.floor(x)
export const legPhase=p=>p.walk/gaitOf(p).length+(p.dir>0?.25:-.25)
export function advanceFeet(f,p){
 if(p.walk==null)return
 p.travelSpeed=0
 if(p.ground!==0||!(p.state==='run'||p.state==='idle'&&Math.abs(p.vx)>.05))return
 const distance=p.x-p.fromX
 p.travelSpeed=distance*60
 if(Math.abs(distance)<.0001)return
 const {contact}=gaitOf(p)
 const side=distance*p.dir>0?1:-1
 const strike=()=>Math.floor(2*legPhase(p)+side*contact)
 const prev=strike()
 p.walk+=distance*p.dir
 const next=strike()
 if(next!==prev&&Math.abs(p.travelSpeed)>.86&&f.time-(p.lastStep??-1)>.092){
  p.lastStep=f.time
  f.fx('step',p,{foot:Math.max(prev,next)&1,speed:Math.abs(p.travelSpeed),stage:f.cfg.stage})
 }
}
// A cycloidal swing has zero velocity and acceleration at both ends in
// stage space. During support, ankle displacement cancels root motion
// exactly. Walking backwards runs the same plant through the other heel.
export function traceFoot(p,side,out){
 const g=gaitOf(p)
 const t=mod(legPhase(p)+(side<0?.5:0))
 const half=g.contact*.5
 const s=mod(t-.5+half)-half
 const u=Math.max(0,(s-half)/(1-g.contact))
 const wave=Math.sin(Math.PI*u),height=wave*wave
 const glide=u-Math.sin(2*Math.PI*u)/(2*Math.PI)
 const forward=(p.travelSpeed??p.vx)*p.dir>=0
 out.travel=(glide-s)*g.length
 out.lift=g.lift*height*(1+(forward?.42:-.26)*Math.cos(Math.PI*u))
 out.pitch=g.pitch*height*(.58+(forward?1:-1)*Math.cos(Math.PI*u)*1.42)
 out.width=g.width
 return out
}
