import assert from 'node:assert/strict'
import {acts,stageAct} from '../src/demonstration.js'
import {cutButtons} from '../src/repertoire.js'
import {specs} from '../src/data.js'
import {Fight} from '../src/fight.js'
import {beats,examStart,examEnd} from '../src/tricks.js'
import {speechCue,speechOffset,takeLength} from '../src/voice.js'
import {voiceSource} from '../src/voice-sources.js'
const extras=acts.filter(a=>a.extra)
assert.equal(extras.length,42)
let hits=0,closest=10,worst=0
function bout(a,{dir=1,wall=0,opp=0,block=false,owner=0,perfect=true,avoid=false,ko=false,answer}={}){
 const events=[]
 const slots=[{char:a.c},{char:opp}]
 if(owner)slots.reverse()
 const f=new Fight({slots,lives:1,stage:1,seed:88},e=>events.push(e))
 const p=f.players[owner],q=f.players[1-owner],x=dir*(wall===0?-a.extra.span/2:wall===1?6.4-a.extra.span:-6.4)
 p.x=x;p.dir=dir;q.x=x+dir*a.extra.span;q.dir=-dir
 p.damage=18;q.damage=ko?99:0;p.energy=0;q.energy=48
 if(a.powered)f.setPhase(p,2)
 let frames=0,landed,clock
 for(let n=0;n<a.frames+30;n++){
  const k=a.k
  const left=dir>0?k===10:k===9,right=dir>0?k===9:k===10
  const cmd=n===(k===13?35:13)?{...cutButtons[k-8],left,right,trick:true}:k===13&&n===13?{jump:true}:{}
  if(perfect&&f.cut&&a.extra.id==='riff'&&beats.includes(f.cut.n+1))cmd.trick=true
  const other={guard:block}
  if(answer&&f.cut?.quiz){
   const key=answer(f.cut.n+1,f.cut.quiz.key)
   other.left=key<0;other.right=key>0
  }
  if(a.extra.id==='screen'&&n===21&&!avoid)other.light=true
  if(avoid&&n===40)other.jump=true
  const input=owner?[other,cmd]:[cmd,other]
  const old=f.cut
  f.update(input)
  if(f.cut){
   if(!frames)clock=f.left
   assert.equal(clock,f.left)
   assert.equal(f.cut.a.id,a.extra.id)
   assert(!f.done)
   assert(Math.abs(q.x)<=f.stage.floor&&Math.abs(p.x)<=f.stage.floor)
   const distance=Math.hypot(q.x-p.x,q.cue.z-p.cue.z)
   closest=Math.min(closest,distance)
   worst=Math.max(worst,Math.abs(q.cue.roll))
   assert(distance>.78,a.name+' '+[n,distance])
   frames++
  }
  if(old&&!f.cut){landed=old;break}
 }
 assert.equal(events.filter(e=>e.type==='trick').length,1)
 return {f,p,q,landed,frames,events}
}
for(const a of extras){
 for(const dir of [1,-1])for(const wall of [-1,0,1])for(const opp of [0,1,2,3,4,5])for(const owner of [0,1]){
  const {landed,q,frames,events}=bout(a,{dir,wall,opp,owner})
  const word=[a.name,dir,wall,opp,owner].join(' ')
  assert(landed,word)
  assert.equal(events.filter(e=>e.type==='impactCut').length,1,word)
  assert.equal(frames,a.extra.frames,word)
  assert.equal(q.damage,landed.dmg,word)
  hits++
 }
 assert.equal(bout(a,{ko:true}).f.winner,0,a.name)
 const {f,p,q}=bout(a)
 switch(a.extra.id){
  case 'ink':{
   assert(q.mute>2)
   q.energy=100
   for(const key of ['trick','skill','ult']){
    f.update([{}, {[key]:true}])
    assert(!q.prep&&!q.move&&!f.intro)
   }
   assert.equal(q.energy,100)
   f.update([{}, {light:true}])
   assert.equal(q.move.k,0)
   for(let i=0;i<160;i++)f.update()
   assert.equal(q.mute,0)
   f.update([{}, {skill:true}])
   assert.equal(q.move.k,2)
   break
  }
  case 'salon':assert(q.mark&&q.fringe);break
  case 'strap':{
   assert(q.tie>1)
   for(const keys of [{jump:true},{up:true,skill:true},{left:true,guard:true}]){
    f.update([{},keys])
    assert(q.ground===0&&!q.move&&!q.dodge)
   }
   for(let i=0;i<110;i++)f.update()
   f.update([{}, {jump:true}])
   assert(q.ground<0&&q.y>0)
   break
  }
  case 'mayo':{
   assert(q.slow>1)
   const pool=f.gags[0]
   assert(pool.spent&&pool.n===23)
   assert.equal(pool.duration-pool.n,a.powered?276:216)
   const damage=q.damage
   q.x=pool.x;q.slow=0
   for(let n=0;n<pool.duration-23;n++){
    f.update()
    assert(q.slow>0&&!f.cut&&damage===q.damage)
   }
   f.update()
   assert.equal(f.gags.length,0)
   for(let n=0;n<20;n++)f.update()
   assert.equal(q.slow,0)
   break
  }
  case 'flood':assert(q.x-p.x>4);break
  case 'credit':assert.equal(p.damage,11);break
  case 'screen':assert(p.x>q.x);assert(!bout(a,{avoid:true}).landed);break
  case 'brain':{
   assert(q.muddle>1)
   const x=q.x
   for(let i=0;i<6;i++)f.update([{}, {right:true}])
   assert(q.x<x&&q.dir<0)
   for(let i=0;i<150;i++)f.update()
   f.update([{}, {right:true}])
   assert(q.vx>0&&q.dir>0)
   break
  }
  case 'pot':assert(!bout(a,{avoid:true}).landed);break
  case 'wallet':assert(p.energy>30);break
  case 'phone':assert(q.x-p.x<=1.25&&q.stun>.2);break
  case 'riff':assert.equal(q.damage-bout(a,{perfect:false}).q.damage,6)
   break
  case 'sister':assert.equal(q.damage,17);break
  case 'council':assert(p.x>q.x&&q.stun>.1);break
  case 'quiz':{
   assert.equal(q.damage,a.powered?20:17)
   for(const owner of [0,1]){
    const reply=answer=>bout(a,{owner,answer})
    // Holding a key from before the question, or pressing after the
    // deadline, must not count. The first answer locks in the choice.
    const early=reply((n,key)=>n<=examStart+1||n>examEnd?key:0)
    assert.equal(early.landed.quiz.pick,0)
    const bad=reply((n,key)=>n===examStart?-key:n===examEnd?key:0)
    assert.equal(bad.q.damage,q.damage)
    assert.equal(bad.events.filter(e=>e.type==='answer').length,1)
    const good=reply((n,key)=>n===examEnd?key:0)
    assert.equal(good.q.damage,q.damage-good.landed.quiz.points)
   }
   break
  }
 }
 const {landed}=bout(a,{block:true,opp:0})
 assert.equal(!!landed,['salon','bag','solo','desk'].includes(a.extra.id),a.name)
 const demo=stageAct(a,()=>{})
 for(let n=1;n<a.frames;n++)demo.step(n)
 assert(!demo.f.cut&&demo.f.players[0].total>0)
}
console.log('Cuts',hits,'minimum root separation',closest.toFixed(3),'max roll',worst.toFixed(3),'radians')

// Both fighters cast on the same frame. Outside the wall's reach only
// the reflected projectile can touch the caster.
for(const d of [1,-1]){
 for(const c of [0,1,2,3,4,5]){
  const events=[]
  const f=new Fight({stage:1,lives:1,slots:[{char:2},{char:c}]},e=>events.push(e))
  const [p,q]=f.players
  p.x=-d*3.02;q.x=d*3.02;p.dir=d;q.dir=-d
  f.update([{trick:true,left:d<0,right:d>0},{skill:true}])
  for(let n=1;n<68;n++)f.update()
  assert.equal(events.filter(e=>e.type==='parry'&&e.word==='原物奉还').length,1)
  assert.equal(p.damage,0)
  assert.equal(q.damage,specs[c][1]+3)
  assert.equal(q.hitBy,p)
  assert(!f.cut)
 }
 const events=[]
 const f=new Fight({stage:1,lives:1,slots:[{char:0},{char:2}]},e=>events.push(e))
 const [p,q]=f.players
 p.x=-1.6*d;q.x=1.6*d;p.dir=d;q.dir=-d;p.damage=19
 f.update([{trick:true,left:d>0,right:d<0},{}])
 for(let n=1;n<270;n++)f.update([{}, {jump:n===13}])
 const bounce=events.findIndex(e=>e.type==='propBeat'&&e.id==='credit'&&e.x*d>6)
 assert(bounce>=0&&events.findIndex(e=>e.type==='feature')>bounce)
 assert.equal(q.damage,9)
 assert.equal(p.damage,12)
}
console.log('Reflection, bank shot, status inputs, recovery and quiz deadlines passed')

const unique=new Set()
for(const a of acts){
 let n=0,impact
 const lines=[]
 const demo=stageAct(a,e=>{
  const cue=speechCue(e)
  if(cue)lines.push({cue,n,offset:speechOffset(e)})
  if(e.type==='impactCut')impact=n
 })
 for(n=1;n<a.frames;n++)demo.step(n)
 assert.equal(lines.length,1,a.name)
 const {cue,n:frame,offset}=lines[0]
 assert.equal(cue.name,a.id+'-'+a.k)
 const seconds=takeLength(cue.name)
 assert(seconds>.1&&frame+60*seconds<=a.frames,a.name)
 if(['debate','bag','tripod','encore','solo','buzzer','parachute'].includes(a.extra?.id)){
  assert.equal(voiceSource(cue.name),'原声剪辑')
  assert(frame+60*(offset+seconds)<a.contact+a.extra.frames,'dialogue outlasts '+a.name)
  if(a.extra.id==='debate'){
   const seal=(impact-frame)/60-offset
   assert(seal>=3.62&&seal<3.9,'seal must land on 人')
  }
 }
 unique.add(cue.name)
}
assert.equal(unique.size,acts.length)
console.log(unique.size,'voice cues, one per chapter, no overlapping takes')
