import assert from 'node:assert/strict'
import {Fight,tick} from '../src/fight.js'
import {roster,stages,defaults} from '../src/data.js'
import {LENGTH,cues,motion} from '../src/duel.js'

const cfg={lives:3,stage:0,time:100,items:false,hazards:false,seed:88}
const near=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<=tolerance,actual+' != '+expected)
function advance(f,n,a,b){
 for(let i=0;i<n;i++)f.update([a,b])
}
function pair(a=0,b=1,options={}){
 const events=[]
 const f=new Fight({...cfg,slots:[{char:a},{char:b}],...options},event=>events.push({...event,frame:f.movie?.n??f.transform?.n}))
 const [p,q]=f.players
 p.x=-.53;q.x=.53
 return {f,p,q,events}
}
function assertWorld(f){
 assert.equal(f.players.length,2)
 for(const p of f.players){
  for(const k of ['x','y','vx','vy','damage','energy','total','t'])assert(Number.isFinite(p[k]),k+' in '+p.state)
  assert(p.damage>=0&&p.damage<=100)
  assert(p.energy>=0&&p.energy<=100)
  assert(Math.abs(p.x)<=f.stage.floor)
 }
}
assert.equal(defaults.length,2)
assert.deepEqual(roster.map(c=>c.id),['iori','star','lin','zhuge','cai','lu'])
assert.deepEqual(roster.slice(4).map(c=>c.name),['KUN','五五开'])
assert.equal(LENGTH,456)
near(LENGTH*tick,7.60)
assert.deepEqual(cues.map(([frame])=>frame),[0,30,81,130,164,239,266,326,361])

// Every playable input is exercised through the same fixed-step path as a match.
const press=[{light:true},{heavy:true},{skill:true},{skill:true,right:true},
 {skill:true,up:true},{skill:true,down:true},{ult:true}]
const dmg=[[4,24,12,10,10,13,27],[6,24,14,15,10,16,27],[4,24,8,10,10,13,27],[4,24,9,11,10,11,26],[4,24,10,9,11,12,28],[4,24,10,11,9,10,27]]
for(const [c,phase] of [[0,1],[1,1],[2,1],[1,2],[3,1],[4,1],[5,1]])for(let k=0;k<press.length;k++){
 const {f,p,q,events}=pair(c,c===0?1:0)
 if(phase===2)assert(f.setPhase(p,2))
 if(k===6){p.energy=100;p.x=-1.49;q.x=1.49}
 advance(f,k===1?45:1,press[k])
 if(k===1){
  assert.equal(p.charge,1)
  assert.equal(events.filter(e=>e.type==='fullcharge').length,1)
  advance(f,1)
 }
 assert.equal(p.move?.k,k,roster[c].name+' / '+roster[c].moves[k])
 if(k===6&&!f.movie){
  const left=f.left
  assert.equal(f.intro.n,0);advance(f,59)
  assert.equal(p.total,0);near(f.left,left);near(p.introTime,59/60)
  advance(f,1);assert.equal(f.intro,null);near(f.left,left)
 }
 advance(f,f.movie?LENGTH:76)
 const expected=phase===1?dmg[c][k]:[7,29,17,18,12,19,32][k]
 near(p.total,expected)
 near(q.damage,expected)
 assert.equal(events.filter(e=>e.type==='hit'||e.key==='crash').length,1)
 if(phase===2){
  for(const type of ['start','cast','hit']){
   const e=events.find(v=>v.type===type)
   assert(e&&e.k===k&&e.sourcePhase===2)
   assert.equal(e.phase,type==='hit'?1:2)
  }
  assert(!events.some(e=>e.type==='transform'))
 }
 assertWorld(f)
}
// At close range the falling rock must not stack with a melee hit.
{
 const {f,p,q,events}=pair(1,0)
 p.energy=100
 advance(f,1,{ult:true});advance(f,136)
 near(p.total,27);near(q.damage,27)
 assert.equal(events.filter(e=>e.type==='hit').length,1)
}
console.log('All 42 attacks and 7 powered attacks connected, including single-hit rock at close range')

// Cast on either controller, facing either direction, with every opponent.
// Supers bypass ordinary guard. Dodge invulnerability rejects the cast.
function willow(slot,direction,target,guarded=false){
 const {f,events}=pair(slot?target:2,slot?2:target)
 const p=f.players[slot],q=f.players[1-slot]
 p.x=-direction*1.49;q.x=direction*1.49
 p.dir=-direction;q.dir=direction
 if(guarded){
  const a=[{},{}];a[q.i].guard=true
  advance(f,18,...a)
  assert(q.guard&&q.guardTime>.11)
 }
 q.energy=0
 const shieldBefore=q.shield
 f.pulses.push({kind:'fire',x:0,y:0,vx:0,vy:0,life:2,hits:new Set()})
 const a=[{},{}];a[slot].ult=true
 if(guarded)a[q.i].guard=true
 f.update(a)
 const m=f.movie,left=f.left,time=f.time,shield=q.shield
 // Slot zero can pay one normal guard tick before slot one's cast.
 assert(shieldBefore-shield<=15*tick)
 assert(m&&m.n===0&&m.i===slot&&m.j===q.i)
 assert.equal(m.d,direction)
 assert.equal(p.dir,direction);assert.equal(q.dir,-direction)
 assert.equal(p.energy,0);assert.equal(f.pulses.length,0)
 for(let frame=1;frame<=LENGTH;frame++){
  f.update([{right:true,light:true,jump:true},{left:true,guard:true,skill:true}])
  assertWorld(f);assert.equal(f.left,left);assert.equal(f.time,time)
  assert.equal(m.n,frame);near(m.t,frame/60)
  near(q.damage,frame<266?0:27)
  near(p.total,frame<266?0:27)
  if(frame<LENGTH){
   assert.equal(f.movie,m);assert.equal(p.state,'skill6')
   assert.equal(q.state,frame<266?'idle':'hit')
   near(p.sceneTime,m.t);near(q.reactTime,m.t)
   assert((q.x-p.x)*direction>0)
  }
  if(frame===266)assert.equal(q.impact.dir,direction)
  if(frame===300)assert(q.y>.73&&q.ground===-1)
  if(frame===326)assert(q.y<.01&&q.ground===0)
 }
 assert.equal(f.movie,null)
 near(q.energy,19.71);near(q.shield,shield);near(p.damage,0)
 assert.equal(events.some(e=>['block','parry','hit','cast'].includes(e.type)),false)
 const markers=events.filter(e=>e.type==='willow')
 assert.deepEqual(markers.map(e=>[e.frame,e.key]),cues.filter(([,k])=>k!=='lift'))
 assert(markers.every(e=>e.i===slot&&e.dir===direction&&e.c===2&&e.targetC===target))
 for(const v of [p,q]){
  assert.equal(v.state,'idle');assert.equal(v.ground,0)
  assert.equal(v.move,null);assert.equal(v.impact,null)
  assert.equal(v.sceneTime,undefined);assert.equal(v.reactTime,undefined)
  near(v.y,0);near(v.vx,0);near(v.vy,0)
  near(v.lock,0);near(v.stun,0)
  assert.equal(v.jumps,2);assert.equal(v.airSkill,true)
 }
 f.update([{jump:true},{jump:true}])
 assert(p.y>0&&q.y>0);assert(f.left<left)
}
for(const slot of [0,1])for(const dir of [-1,1])for(const target of [0,1,2]){
 willow(slot,dir,target)
 willow(slot,dir,target,true)
}
for(let n=0;n<=LENGTH;n++){
 const pose=motion(n*tick)
 assert([...pose.body,pose.x,pose.y,pose.z,pose.a,pose.b,pose.grip,pose.fan,pose.wind].every(Number.isFinite))
 assert(pose.grip>=0&&pose.grip<=1)
}
assert.equal(motion(2.73).grip,1)
assert.equal(motion(4.43).fan,0)
assert.equal(motion(7.6).grip,0)
assert.equal(motion(7.6).fan,1)
console.log('Willow: 24 side / direction / opponent / guard variants, 456 frames, cues and contact')

// Landing from a cinematic must replenish both players' aerial actions.
for(const slot of [0,1]){
 const {f,p,q}=pair(slot?0:2,slot?2:0)
 for(const v of [p,q])Object.assign(v,{ground:-1,y:.6,jumps:0,coyote:0,airSkill:false})
 const a=[{},{}];a[slot].ult=true
 f.update(a)
 assert(f.movie)
 advance(f,LENGTH)
 for(const v of [p,q]){
  assert.equal(v.ground,0);assert.equal(v.y,0)
  assert.equal(v.jumps,2);assert.equal(v.airSkill,true)
 }
 f.update([{jump:true},{jump:true}])
 assert(p.y>0&&q.y>0)
}
// Failed attempts leave meter intact. The bounds themselves are inclusive.
for(const [dx,dy,inv,available,valid] of [
 [3.9,1.7,0,100,true],[3.901,0,0,100,false],[2,1.701,0,100,false],
 [1,0,.14,100,false],[1,0,0,99,false]
]){
 const {f,p,q}=pair(2,0)
 p.x=0;p.energy=available;q.x=dx;q.y=dy;q.inv=inv
 f.update([{ult:true}])
 assert.equal(!!f.movie,valid)
 assert.equal(p.energy,valid?0:available)
}
{
 const {f,p,q}=pair(2,0)
 f.update([{}, {guard:true,right:true}])
 assert(q.state==='dodge'&&q.inv>0)
 f.update([{ult:true}])
 assert.equal(f.movie,null);assert.equal(p.energy,100)
}
for(const lives of [1,2]){
 const {f,p,q,events}=pair(2,0,{lives})
 q.damage=83;f.update([{ult:true}])
 advance(f,266)
 assert.equal(q.damage,100);assert.equal(q.lives,lives)
 assert(!f.done&&f.movie)
 advance(f,LENGTH-266)
 assert.equal(q.lives,lives-1)
 assert.equal(p.ko,1);assert.equal(q.falls,1)
 assert.equal(events.filter(e=>e.type==='ko').length,1)
 if(lives===1){
  assert(f.done);assert.equal(f.winner,0)
  assert.equal(events.at(-1).type,'end')
 }else{
  assert(!f.done&&q.out>0)
  advance(f,93)
  assert.equal(q.damage,0);assert(q.inv>0&&q.out===0)
 }
}
console.log('Range, invulnerability, energy, delayed KO, winner and respawn passed')

function finishTransform(f,p){
 const cut=f.transform,left=f.left,time=f.time,q=f.players[1-p.i]
 const snapshot=()=>[q.x,q.y,q.vx,q.vy,q.t,q.state,q.lock,q.stun,q.phase,q.energy,q.damage,q.ai,
  f.nextDrop,f.warn,f.pulses.length,f.pulses[0]?.life,f.drops.length,f.drops[0]?.ttl]
 const before=snapshot()
 assert.deepEqual(cut,{i:p.i,n:0,t:0})
 assert.equal(p.transformTime,0);assert.equal(p.phase,1)
 assert.equal(p.stun,0);assert.equal(p.ground,0)
 assert.equal(f.beginTransform(p),false)
 for(let n=1;n<=87;n++){
  f.update([{right:true,light:true,jump:true},{heavy:true,left:true}])
  assert.equal(f.left,left);assert.equal(f.time,time)
  assert.equal(f.movie,null);assert.deepEqual(snapshot(),before)
  assert.equal(cut.n,n);near(cut.t,n/60)
  assert.equal(p.phase,n<36?1:2);near(p.def.h,n<36?1.56:1.77)
  if(n<87){assert.equal(f.transform,cut);near(p.transformTime,n/60)}
 }
 assert.equal(f.transform,null);assert.equal(p.transformTime,undefined)
 assert.equal(p.state,'idle');assert.equal(p.move,null)
 near(p.def.mass,1.44);near(roster[1].mass,1.28);near(roster[1].h,1.56)
}
// The threshold is inclusive. Existing actions, items, projectiles and clocks
// stand still through the full cut and resume on the following tick.
{
 const {f,p,q,events}=pair(1,0,{hazards:true,items:true})
 p.damage=49.99;advance(f,3)
 assert.equal(f.transform,null)
 f.pulses.push({kind:'fire',x:5,y:0,vx:1,vy:0,r:.2,life:.7,hits:new Set()})
 f.drops.push({kind:0,x:4,y:3,ttl:5})
 f.begin(q,1);f.time=10;p.damage=50
 const lock=q.lock
 f.update([{jump:true}]);finishTransform(f,p)
 assert.equal(p.damage,50);assert.equal(q.lock,lock)
 assert.equal(f.hazard,null);assert.equal(f.pulses[0].life,.7)
 f.update();assert(q.lock<lock&&f.hazard&&f.pulses[0].life<.7)
 assert.equal(events.filter(e=>e.type==='transform').length,1)
}
// A real jab reaches 50. Healing on the first live tick and buffering a jump
// during recovery must neither erase the trigger nor start it in the air.
{
 const {f,p,q,events}=pair(0,1)
 q.damage=46;advance(f,5,{light:true})
 assert.equal(q.damage,50);assert(q.stun>0&&q.ground===-1)
 assert.equal(f.transform,null)
 f.drops.push({kind:0,x:q.x,y:.53,ttl:1})
 for(let n=0;n<90&&!f.transform;n++)f.update([{}, {jump:n%2===0}])
 assert(q.damage<50&&events.some(e=>e.type==='pickup'))
 finishTransform(f,q)
 assert.equal(events.filter(e=>e.type==='transform').length,1)
 const e=events.find(v=>v.type==='transform')
 assert.equal(e.frame,0);assert.equal(e.i,1);assert.equal(e.c,1)
 assert.equal(e.phase,1);assert.equal(e.sourcePhase,1);near(e.duration,1.45)
 // Same life, same form even after healing and crossing 50 again.
 q.damage=51;advance(f,180)
 assert(q.damage<50);q.damage=57;advance(f,6)
 assert.equal(q.phase,2);assert.equal(events.filter(e=>e.type==='transform').length,1)
}
// A willow hit is applied at frame 266. Its target may transform only after
// frame 456 and a lethal hit takes priority over transformation.
for(const slot of [0,1])for(const starting of [23,73]){
 const {f,events}=pair(slot?1:2,slot?2:1)
 const q=f.players[1-slot]
 q.damage=starting
 if(starting===73)q.stun=.18 // Already below half but still reeling from a previous hit.
 const inputs=[{},{}];inputs[slot].ult=true
 f.update(inputs);advance(f,266)
 assert.equal(q.damage,starting+27)
 assert.equal(f.beginTransform(q),false)
 advance(f,LENGTH-267)
 assert(f.movie&&!f.transform&&q.phase===1)
 assert(!events.some(e=>e.type==='transform'))
 f.update();assert.equal(f.movie,null)
 if(starting===23){
  assert.equal(events.at(-1).type,'transform')
  finishTransform(f,q)
  assert.equal(events.filter(e=>e.type==='transform').length,1)
 }else{
  assert.equal(f.transform,null);assert(q.out>0&&q.falls===1)
  advance(f,140)
  assert.equal(q.phase,1);assert(!events.some(e=>e.type==='transform'))
 }
}
// Simultaneous requests must serialize. The base definition stays shared
// until the frame that swaps each model, without changing the other player.
{
 const {f,p,q,events}=pair(1,1)
 p.damage=q.damage=50
 f.update();finishTransform(f,p)
 assert.equal(q.def,roster[1]);assert.equal(q.phase,1)
 f.update();finishTransform(f,q)
 assert.notEqual(p.def,q.def)
 assert.deepEqual(events.filter(e=>e.type==='transform').map(e=>e.i),[0,1])
 assert.equal(f.time,0)
 f.setPhase(p,1);assert.equal(p.def,roster[1]);assert.equal(q.phase,2)
}
{
 const {f,p,events}=pair(1,0)
 for(let life=3;life>0;life--){
  assert.equal(p.phase,1);assert.equal(p.def,roster[1])
  p.damage=55;f.update();finishTransform(f,p)
  p.damage=100;f.update()
  assert.equal(p.lives,life-1);assert.equal(f.transform,null)
  if(life>1)advance(f,220)
 }
 assert(f.done&&f.winner===1)
 assert.deepEqual(events.filter(e=>e.type==='spawn').map(e=>e.phase),[1,1])
 assert.deepEqual(events.filter(e=>e.type==='ko').map(e=>e.phase),[2,2,2])
 assert.equal(events.filter(e=>e.type==='transform').length,3)
}
// Practice trigger and phase snapshot on a bubble already in flight.
{
 const {f,p,q,events}=pair(1,0)
 assert(!f.beginTransform(q)&&!f.setPhase(q,2))
 assert(f.beginTransform(p));finishTransform(f,p)
 for(const dmg of [7,8,12]){f.begin(p,0);assert.equal(p.move.dmg,dmg)}
 p.ground=-1;f.begin(p,5);assert.equal(p.move.dmg,16)
 f.begin(p,2);f.projectile(p,p.move)
 f.setPhase(p,1);f.world()
 const hit=events.find(e=>e.type==='hit')
 assert.equal(hit.kind,'bubble');assert.equal(hit.sourcePhase,2);assert.equal(hit.dmg,17)
}
for(const type of ['block','parry']){
 const {f,p,q,events}=pair(1,1)
 f.setPhase(p,2)
 if(type==='block')advance(f,16,{}, {guard:true})
 else advance(f,4,{light:true})
 advance(f,12,{light:true},{guard:true})
 const e=events.find(e=>e.type===type)
 assert(e&&e.sourcePhase===2&&e.phase===1&&e.by===1&&e.source===0)
 assert.equal(q.damage,0)
}
console.log('Star transformation, cue timing, willow follow-up, mirror, stocks and contact phases passed')

// Outside the cinematic, block, parry, buffered inputs and floor limits apply.
{
 const {f,p,q,events}=pair()
 advance(f,10,{light:true},{guard:true})
 assert.equal(q.damage,0);assert(events.some(e=>e.type==='parry'))
 assert(p.stun>0)
}
{
 const {f,p,q,events}=pair()
 advance(f,18,{}, {guard:true})
 const initial=q.shield
 advance(f,12,{light:true},{guard:true})
 assert.equal(q.damage,0);assert(q.shield<initial-5)
 assert(events.some(e=>e.type==='block'));assert.equal(p.total,0)
}
{
 const {f,p}=pair()
 f.freeze=3*tick
 f.update([{jump:true}]);advance(f,3)
 assert(p.y>0)
 advance(f,14);const y=p.y
 f.update([{jump:true}]);advance(f,10)
 assert(p.y>y+.6)
 advance(f,240,{left:true})
 assert.equal(p.lives,3);assert.equal(p.ground,0)
 near(p.x,-f.stage.floor+.35)
}
{
 const {f,p,q}=pair(0,1)
 f.hit(q,p,{k:2,dmg:12,power:6,angle:.3},1);assert.equal(q.mark,4)
 q.inv=0;f.hit(q,p,{k:0,dmg:4,power:4,angle:.31},1)
 near(q.damage,22);near(q.mark,0)
}
{
 const {f,p}=pair(1,0);p.damage=15;advance(f,150)
 assert(p.damage>12.9&&p.damage<13.1)
}
{
 const {f,p}=pair(2,0)
 p.y=4;p.vy=-8;p.ground=-1;p.last={jump:true}
 f.update([{jump:true}]);near(p.vy,-3.8)
}
for(let kind=0;kind<3;kind++){
 const {f,p}=pair();p.damage=40
 f.drops.push({kind,x:p.x,y:.53,ttl:12});f.world()
 assert.equal(f.drops.length,0);near([p.damage,p.energy,p.buff][kind],[14,40,9][kind])
 const {f:h}=pair(0,1,{stage:kind,hazards:true})
 h.time=10;h.world();assert.equal(h.hazard.type,kind)
 h.time=h.hazard.start+.01;h.update()
 if(kind===0)assert(h.players[0].vx>0)
 if(kind===1){h.players[0].x=h.hazard.x;h.update();assert(h.players[0].vy>10)}
 if(kind===2)assert.equal(h.pulses[0].kind,'court')
}
console.log('Block, parry, jump buffering, floor, passives, pickups and hazards passed')

// Exercise mirrored and mixed CPU matches at all three difficulty levels.
let bouts=0,transformCues=0,poweredHits=0
for(let stage=0;stage<stages.length;stage++)for(let a=0;a<roster.length;a++)for(let b=0;b<roster.length;b++){
 const seen=[false,false]
 const f=new Fight({...cfg,slots:[a,b].map(char=>({char,cpu:true})),stage,level:(a+b+stage)%3,
  items:true,hazards:true,time:45,lives:2,seed:99+bouts},e=>{
  if(e.type==='spawn')seen[e.i]=false
  if(e.type==='transform'){
   assert(e.c===1&&e.phase===1&&!seen[e.i])
   seen[e.i]=true;transformCues++
  }
  if(e.type==='hit'&&e.sourcePhase===2){
   assert.equal(e.by,1);poweredHits++
  }
 })
 for(let j=0;j<12500&&!f.done;j++){
  f.update()
  if(j%30===0)assertWorld(f)
 }
 assertWorld(f)
 assert(f.done&&[-1,0,1].includes(f.winner))
 assert(f.players.some(p=>p.total>0))
 bouts++
}
assert(transformCues>0&&poweredHits>0)
console.log(bouts+' CPU bouts passed, '+transformCues+' transformation cues, '+poweredHits+' powered hits')
