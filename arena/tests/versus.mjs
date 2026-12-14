import assert from 'node:assert/strict'
import {Contest} from '../src/contest.js'
import {Fight,tick} from '../src/fight.js'
import {frameData} from '../src/versus.js'
import {acts} from '../src/demonstration.js'
import {cutButtons} from '../src/repertoire.js'

const config=(a=0,b=2)=>({time:90,best:3,stage:0,level:1,slots:[{char:a},{char:b}],seed:127,lives:1,versus:true})
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' != '+b)
function pair(a=0,b=2,x=1.04,extra={}){
 const events=[]
 const f=new Fight({...config(a,b),...extra},e=>events.push(e))
 const [p,q]=f.players
 p.x=-x/2;q.x=x/2
 const step=(n=1,u={},v={})=>{for(let i=0;i<n;i++)f.update([u,v])}
 function until(test,limit=150,u={},v={}){
  for(let i=0;i<=limit;i++){
   if(test())return
   step(1,u,v)
  }
  assert.fail('deadline '+test+'  '+events.map(e=>e.type).join(' '))
 }
 return {f,events,p,q,step,until}
}
const jab={light:true},heavy={heavy:true},throwing={...jab,...heavy},guard={guard:true}
const low={down:true,guard:true},sweep={down:true,heavy:true}
const light={k:0,dmg:5,power:4,angle:.4,tier:'mid'}
const special={k:3,dmg:12,power:7,angle:.3,tier:'mid'}
const nop=()=>{}
function sane(p){
 for(const key of ['x','y','t','vx','vy','inv','stun','shield','energy','walk','lock','damage','total']){
  assert(Number.isFinite(p[key]),key+' @ '+p.state)
 }
 for(const key of ['energy','damage','shield'])assert(p[key]>=0&&p[key]<=100)
}

// Count startup and freeze on the simulation clock. Both strike hitboxes
// have to be sampled before either reaction clears the incoming action.
for(const c of [0,1,2]){
 const {p,q,step,f,events}=pair(c,c)
 const wind=c===1?7:4
 step(wind,jab,jab);assert.equal(p.damage+q.damage,0)
 step();assert(p.damage>0);assert.equal(p.damage,q.damage)
 assert.equal(events.filter(e=>e.type==='hit').length,2)
 const time=f.time,pose=f.poseTime,left=f.left
 step(2);near(f.time,time);near(f.poseTime,pose);near(f.left,left)
 step();near(f.time,time+tick)
}
for(const [kind,tier,command,should] of [
 [jab,'mid',guard,true],[sweep,'low',guard,false],[sweep,'low',low,true],
 [{down:true,light:true},'low',guard,false],[heavy,'over',low,false],[heavy,'over',guard,true]
]){
 const {p,q,step,events}=pair()
 step(8,{},command)
 step(kind===heavy?22:1,kind,command)
 step(22,{},command)
 assert.equal(events.find(e=>e.type==='cast').tier,tier)
 assert.equal(q.damage===0,should)
 assert.equal(events.some(e=>e.type==='block'),should)
 if(should)assert(q.shield<99)
 if(kind===sweep&&!should)assert(q.fall||q.downAge!=null)
 assert.equal(p.damage,0)
}
{
 const {p,q,f,step,events}=pair()
 step(1,{},guard);step(frameData.perfect-1)
 f.hit(q,p,light,1)
 assert.equal(q.damage,0);assert(p.stun>0&&q.energy===38)
 assert(events.some(e=>e.type==='parry'))
}
{
 const {p,q,f,step,events}=pair()
 step(8,{},guard)
 q.damage=98
 f.hit(q,p,special,1);f.hit(q,p,special,1)
 assert.equal(q.damage,99)
 q.shield=7;f.hit(q,p,light,1)
 near(q.stun,frameData.guardCrush*tick);assert(!q.guard&&q.posture>0)
 assert(events.some(e=>e.type==='shatter'))
 q.energy=100;step(9,{},{guard:true,heavy:true})
 assert(!events.some(e=>e.type==='split'))
}
{
 const {p,q,f,step,events}=pair()
 step(1,{},{right:true})
 assert.equal(q.dir,-1);assert(q.vx>0)
 f.hit(q,p,light,1)
 assert(!q.damage&&events.some(e=>e.type==='block'))
}
{
 const {p,q,step,events}=pair()
 step(1,sweep,{jump:true});step(23)
 assert.equal(q.damage,0);assert(q.y>.54)
 assert(!events.some(e=>e.type==='hit'));sane(p)
}
for(const back of [false,true]){
 const {p,step}=pair(0,1,5)
 const tap=back?{left:true}:{right:true}
 step(1,tap);step(2);step(1,tap)
 assert.equal(p.state,'dodge');assert.equal(p.backstep,back)
 near(p.inv,back?5*tick:0)
 assert.equal(p.dir,1)
 step(frameData[back?'retreat':'dash']+1)
 assert(!p.dash)
}
for(const back of [false,true])for(const tech of [-1,0,1,frameData.tech,frameData.tech+1]){
 const {p,q,step,until,events,f}=pair()
 step(frameData.throw,{...throwing,left:back},tech===0?throwing:guard)
 if(tech!==0){
  assert(f.grapple)
  if(tech>0){step(tech-1);step(1,{},throwing)}
 }
 until(()=>!f.grapple)
 const escape=tech>=0&&tech<=frameData.tech
 assert.equal(events.some(e=>e.type==='tech'),escape)
 assert.equal(q.damage,escape?0:13)
 if(!escape){
  assert.equal(q.state,'down');assert.equal(p.x>q.x,back)
  until(()=>q.downAge==null);assert.equal(q.state,'idle')
  assert(events.some(e=>e.type==='getup'))
 }
}
{
 const {step,p,q,f,events,until}=pair()
 step(1,jab);until(()=>q.damage)
 step(1,jab);step(1)
 until(()=>q.streak===2)
 assert.equal(p.combo,2)
 step(1,{right:true,skill:true,guard:true});step(1)
 until(()=>q.streak===3)
 assert.equal(p.move.k,3);assert.equal(p.move.ex,true)
 assert(events.find(e=>e.type==='hit'&&e.ex&&e.scale<1))
 assert.equal(events.filter(e=>e.type==='link').length,2)
 assert.equal(f.done,false)
}
{
 const {q,step,p,until,f,events}=pair(2,0)
 p.energy=100
 step(1,jab);until(()=>q.damage)
 assert(q.inv>0)
 step(1,{ult:true})
 until(()=>f.movie,14)
 assert.equal(p.energy,0)
 assert(!events.some(e=>e.type==='tag'))
}
for(const slot of [0,1]){
 const {f,events}=pair(0,0,.89)
 for(let i=0;i<56;i++){
  const inputs=[{},{}]
  inputs[slot]=i===0||i===10?jab:i===20?heavy:i===36?{skill:true,[slot?'left':'right']:true}:{}
  f.update(inputs)
 }
 const hits=events.filter(e=>e.type==='hit')
 assert.deepEqual(hits.map(e=>e.streak),[1,2,3,4])
 assert.deepEqual(hits.map(e=>e.k),[0,0,1,3])
}
for(const penalty of ['mute','tie','cd']){
 const {p,step}=pair()
 p[penalty]=.5
 step(2,{right:true,guard:true,skill:true})
 assert(!p.move);assert.equal(p.energy,25)
}
{
 const {f,p,q,step,events}=pair()
 q.energy=50
 f.hit(q,p,special,1)
 const start=q.energy
 step(1,{},{guard:true,heavy:true});step(4)
 assert.equal(q.energy,start-50);assert(!q.stun&&p.stun)
 assert(events.some(e=>e.type==='split'))
}
for(const [state,key] of [['charge','counter'],['posture','punish']]){
 const {f,p,q,events}=pair()
 q[state]=.36;f.hit(q,p,special,1)
 const e=events.find(e=>e.type==='hit')
 assert(e[key]&&e.dmg>special.dmg)
}
for(const opponent of [0,1,2]){
 const {p,q,f,step}=pair(2,opponent)
 if(opponent===1)f.setPhase(q,2)
 q.damage=91;p.energy=100
 step(1,{ult:true});step(325);assert(!f.done)
 step(1);assert(q.defeated&&q.downAge===0)
 step(130);assert(f.done&&f.winner===0)
 for(let j=0;j<190;j++){
  f.afterRound(tick)
  assert(q.state==='down'&&q.y===0&&q.downAge!=null)
  sane(p);sane(q)
 }
 assert(p.celebrate>2)
}
console.log('Trades, four-frame parries, stance, tech windows, hit-stop cancels, EX, breakouts and grounded KO passed')


// All cinematic follow-throughs keep running at KO. The fallen player must
// stay on the floor through the handoff to the end-of-round clock.
for(const a of acts.filter(a=>a.extra)){
 const {p,q,f,events}=pair(a.c,0,a.extra.span)
 if(a.powered)f.setPhase(p,2)
 q.damage=99
 let depth=0
 for(let n=0;n<a.frames+60&&!f.done;n++){
  const u=n===(a.k===13?35:13)?{...cutButtons[a.k-8],right:a.k===9,left:a.k===10,trick:true}:n===13&&a.k===13?{jump:true}:{}
  f.update([u,n===21&&a.extra.id==='screen'?jab:{}])
  if(q.finishFall!=null){assert(q.finishFall>=depth);depth=q.finishFall}
  sane(p);sane(q)
 }
 assert.equal(events.filter(e=>e.type==='impactCut').length,1,a.name)
 assert.equal(f.winner,0,a.name)
 assert(depth>.98&&q.downAge===0&&q.state==='down',a.name)
 f.afterRound(tick)
 assert(q.y===0&&q.state==='down')
}
{
 const c=new Contest(config(1,0)),signals=[]
 const step=n=>{for(let i=0;i<n;i++)c.advance(tick,()=>[{},{}],(...e)=>signals.push(e))}
 step(105)
 assert.equal(c.phase,'fight');assert.equal(c.mark,'round1')
 assert.deepEqual(signals.slice(0,3).map(e=>e[0]),['round','fight','live'])
 c.f.players[1].damage=100;step(1)
 assert(c.ko&&c.perfect);assert.deepEqual(c.wins,[1,0]);assert(!c.over)
 step(194+105)
 assert.equal(c.mark,'round2')
 c.f.players[0].damage=35;c.f.left=tick
 step(1)
 assert(!c.ko);assert.deepEqual(c.wins,[1,1])
 step(194+105)
 assert.equal(c.mark,'final')
 c.f.left=tick;step(1)
 assert(c.extra&&!c.over);step(194)
 assert.equal(c.mark,'extra')
 assert.equal(c.number,3)
 assert.equal(c.f.left,15)
 assert.equal(c.f.players[0].phase,2)
 step(105+181)
 assert(c.f.players.every(p=>p.damage===99))
 c.f.players[1].damage=100
 step(195)
 assert(c.over&&c.phase==='end');assert.deepEqual(c.wins,[2,1])
 assert.equal(signals.filter(e=>e[0]==='results').length,1)
 assert(signals.some(e=>e[0]==='score'&&e[1]==='draw'))
}
{
 const c=new Contest({...config(0,0),best:1})
 for(let n=0;n<105;n++)c.advance(tick,()=>[{},{}],nop)
 for(const p of c.f.players){p.damage=99;p.x=p.i?.55:-.55}
 for(let n=0;n<6;n++)c.advance(tick,()=>[jab,jab],nop)
 assert(c.extra&&c.f.winner===-1&&c.f.players.every(p=>p.defeated))
 assert.deepEqual(c.wins,[0,0])
}
{
 const cfg=config(0,2);cfg.slots[1].cpu=true
 const c=new Contest(cfg,true)
 for(const p of c.f.players)p.x=p.i?.49:-.49
 const advance=(a,n)=>{for(let i=0;i<n;i++)c.advance(tick,()=>[a,{}],nop)}
 advance(jab,1);advance({},10)
 assert.equal(c.f.report.startup,4);assert.equal(c.f.report.hits,1)
 assert(c.history.includes('轻'))
 advance({},128)
 assert.equal(c.f.left,90);assert(!c.f.done)
 assert(c.f.players.every(p=>p.energy===100&&!p.damage))
 for(const stance of ['low','high','reply','auto']){
  c.setDummy(stance);c.rewind()
  assert.equal(c.f.cfg.dummy,stance);advance({},123)
  for(const p of c.f.players)sane(p)
 }
}
for(const a of [0,1,2,3,4,5])for(const b of [0,1,2,3,4,5])for(const stage of [0,1,2]){
 const cfg={...config(a,b),slots:[{char:a,cpu:true},{char:b,cpu:true}],best:1,level:stage,stage,items:stage===1,hazards:stage===2}
 const c=new Contest(cfg)
 for(let n=0;n<2000&&c.phase!=='end';n++){
  c.advance(1/10,()=>[{},{}],nop)
  for(const p of c.f.players)sane(p)
 }
 assert.equal(c.phase,'end','CPU '+[a,b,stage])
}
console.log('All 42 cinematic finishes, match points, extra round, lab, mirrored and CPU contests passed')
