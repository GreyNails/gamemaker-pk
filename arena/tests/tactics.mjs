// Live rule tests. Cinematic and training previews alone don't exercise
// block height, charge timers, linked attacks, simultaneous hits or respawns.
import assert from 'node:assert/strict'
import {Fight,tick} from '../src/fight.js'
import {clock,meterLabel} from '../src/tactics.js'
import {acts} from '../src/demonstration.js'
import {cutButtons} from '../src/repertoire.js'
import {ballotFrame,ballotWindow} from '../src/tricks.js'

function setup(c,options={}){
 const log=[]
 const f=new Fight({versus:true,slots:[{char:c},{char:0}],stage:0,time:99,lives:1,seed:42,...options},e=>log.push(e))
 const [p,q]=f.players
 // Isolate each contact from previous hit-stun and the combo scaling window.
 function strike(k,extra={},target={}){
  Object.assign(q,{streak:0,streakOwner:null,guard:false,manual:false,back:false,low:false,
   stun:0,inv:0,blockstun:0,ground:0,y:0,fall:false,damage:0,airHits:0,...target})
  p.stun=0;f.freeze=0
  const m={k,angle:.4,dmg:k===1?12:9,combo:1,wind:.15,power:5,tier:'mid',y:.8,...extra}
  f.hit(q,p,m,1)
  return log.at(-1)
 }
 return {f,p,q,strike,log}
}
{
 const {p,q,strike}=setup(3)
 const page=()=>strike(2,{kind:'scroll'})
 assert.equal(strike(2,{kind:'scroll'},{guard:true}).type,'block')
 assert.equal(p.plans,0)
 page()
 assert.equal(meterLabel(p),'计策 1/2')
 page();page()
 assert.equal(p.plans,2)
 assert.equal(strike(1,{},{guard:true}).type,'block')
 assert.equal(p.plans,2)
 assert.equal(strike(1).dmg,17)
 assert.equal(q.mute,1.2)
 assert.equal(p.plans,0)
 assert.equal(strike(1).dmg,12)
 strike(5,{kind:'formation',tier:'low'})
 assert.equal(q.tie,1.5)
}
{
 const {f,p,q,strike}=setup(4)
 f.freeze=3*tick
 for(let i=0;i<3;i++)f.update()
 assert.equal(p.beatClock,0)
 p.blockstun=.21
 for(let i=0;i<149;i++)f.update()
 assert.equal(meterLabel(p),'聚光 0.1s')
 f.update()
 assert.equal(meterLabel(p),'聚光 +4')
 assert.equal(strike(2,{kind:'basket',tier:'low'},{guard:true,low:true}).type,'block')
 assert.equal(p.beatClock,2.5)
 strike(2,{kind:'basket',tier:'low'},{guard:true,low:true,manual:true,guardEdge:f.time})
 assert.equal(p.beatClock,2.5)
 for(const k of [6,7,8]){
  assert.equal(strike(k,k===7?{kind:'throw'}:{}).dmg,9)
  assert.equal(p.beatClock,2.5)
 }
 assert.equal(strike(2,{kind:'basket',tier:'low'},{guard:true}).dmg,13)
 assert.equal(p.beatClock,0)
 assert.equal(strike(0).dmg,9)
 assert.equal(q.damage,9)
}
for(const [damage,other,sudden,bonus] of [[14,0,false,0],[29,14,false,5],[26,12,false,0],[49,0,true,0],[56,27,false,5]]){
 const {f,p,q,strike}=setup(5,{sudden})
 p.energy=2;p.damage=damage;q.damage=other
 clock(f,p,tick)
 assert.equal(p.behind,!!bonus)
 strike(1,{},{guard:true,damage:other})
 assert.equal(p.damage,damage)
 p.energy=2
 strike(1,{},{damage:other})
 assert.equal(p.damage,damage-bonus)
 assert.equal(p.comeback,bonus)
 assert.equal(p.energy,2+bonus+12*1.13+3)
 if(bonus){
  p.damage=68
  strike(1)
  assert.equal(p.damage,68)
  for(let i=0;i<299;i++)clock(f,p,tick)
  assert.equal(meterLabel(p),'逆转 0.1s')
  clock(f,p,tick)
  assert.equal(p.comeback,0)
  p.energy=99
  strike(1)
  assert.equal(p.damage,63)
  assert.equal(p.energy,100)
 }
 strike(5)
 assert.equal(q.mute,1.25)
}
for(const c of [3,4,5]){
 const {f,p}=setup(c,{lives:2,versus:false})
 Object.assign(p,{plans:2,beatClock:2.5,comeback:4,behind:true,damage:100})
 f.judge()
 assert.equal(p.lives,1)
 assert.deepEqual([p.plans,p.beatClock,p.comeback,p.behind],[0,0,0,false])
}
for(const [c,reach] of [[3,5.6],[4,3.4],[5,4.9]]){
 for(const d of [-1,1])for(const offset of [-.06,.06]){
  const {f,p,q}=setup(c)
  p.x=-d*(reach+offset)/2;q.x=-p.x;p.dir=d;q.dir=-d;p.energy=100
  f.update([{ult:true},{}])
  for(let i=0;i<162;i++)f.update()
  assert.equal(q.damage>0,offset<0,'ultimate range '+[c,d,offset])
 }
}
// Reach is measured after the approach. Test both seats and guard heights.
for(const d of [-1,1])for(const hold of [0,45]){
 const reach=hold?2.18:1.84
 for(const [gap,guard,down,damage] of [[1.09,false,false,true],[reach-.045,false,false,true],
  [reach+.05,false,false,false],[1.58,true,false,false],[1.58,true,true,!!hold]]){
  const {f,p,q,log}=setup(4)
  p.dir=d;q.dir=-d;p.x=-d*gap*.5;q.x=-p.x
  let contact
  for(let i=0;i<91;i++){
   f.update([{heavy:i<=hold},{guard,down}])
   if(!contact&&q.damage)contact=Math.abs(p.x-q.x)
  }
  const landed=log.some(e=>e.type==='hit')
  assert.equal(landed,damage,'shoulder '+[gap,d,hold,guard,down])
  if(landed){
   assert.equal(q.damage,hold?24:12)
   assert(contact>=.78&&contact<1,'remote shoulder contact')
  }
  if(guard&&!landed)assert(log.some(e=>e.type==='block'))
 }
}
function special(id,{air=false,sudden=false,energy=20,guard=false,lift=1.6,dist,plans=0,vote}={}){
 const a=acts.find(v=>v.extra?.id===id),k=a.k
 const {f,p,q,log}=setup(a.c,{sudden})
 p.x=-(dist??a.extra.span)/2;q.x=-p.x
 p.energy=energy;q.energy=40;p.damage=25;p.plans=plans
 if(air)Object.assign(q,{ground:-1,y:1.2,vy:5})
 if(k===13)Object.assign(p,{ground:-1,y:lift,vy:1})
 let old,first,shield
 for(let i=0;i<a.frames+15;i++){
  const cmd=i===0?{...cutButtons[k-8],trick:true,left:k===10,right:k===9}:{}
  if(vote&&i)cmd.trick=vote(f.cut?f.cut.n+1:0)
  f.update([cmd,{guard}])
  if(f.cut&&!old){old=f.cut;shield=q.shield;first=[f.left,p.beatClock,p.comeback]}
  if(old&&!f.cut)break
  if(old&&!old.hit)assert.deepEqual([f.left,p.beatClock,p.comeback],first)
 }
 const n=log.filter(e=>e.type==='impactCut').length
 if(!old){assert.equal(n,0);return null}
 assert.equal(n,1,id)
 assert.equal(old.hit,true,id);assert.equal(f.cut,null)
 return {p,q,s:old,wear:shield-q.shield}
}
{
 const {p,q}=special('fleet')
 assert.equal(q.energy,40-18+11*.73)
 assert.equal(p.energy,20+18+11*.88+2)
 for(const id of ['gate','crossover']){
  const {p,q}=special(id)
  assert(p.x>q.x&&q.stun>0)
  assert.equal(special(id,{air:true}),null)
 }
 assert.equal(special('debate').q.mute,2.1)
 assert.equal(special('lanterns').p.damage,25)
 assert.equal(special('lanterns',{air:true}).p.damage,18)
 assert.equal(special('lanterns',{air:true,sudden:true}).p.damage,25)
 assert.equal(special('bag',{guard:true}).wear,35)
 assert.equal(special('bag',{guard:true}).p.plans,1)
 assert.equal(special('bag',{guard:true,plans:2}).p.plans,2)
 assert.equal(special('bag',{guard:false}).p.plans,0)
 assert.equal(special('bag',{air:true}),null)
 assert.equal(special('tripod').q.tie,1.4)
 assert.equal(special('clock').p.beatClock,2.5)
 assert.equal(special('encore',{dist:1.13}),null)
 const encore=special('encore')
 assert(Math.abs(Math.abs(encore.p.x-encore.q.x)-1.41)<1e-6)
 assert.equal(special('tipoff',{air:true}).s.dmg-special('tipoff').s.dmg,5)
 assert.equal(special('solo',{guard:true}).s.dmg,12)
 assert.equal(special('solo',{air:true}),null)
 const votes=vote=>special('buzzer',{lift:1.27,vote}).s
 const base=votes()
 assert.equal(base.bonus,3)
 assert.equal(votes(()=>true).bonus,base.bonus,'holding does not count twice')
 for(const offset of [-ballotWindow-1,-ballotWindow,0,ballotWindow,ballotWindow+1]){
  const s=votes(n=>n===ballotFrame+offset),valid=Math.abs(offset)<=ballotWindow
  assert.equal(!!s.voted,valid)
  assert.equal(s.dmg,base.dmg+Number(valid))
 }
 assert.equal(votes(n=>n%2===1).bonus,4,'one extra vote per ticket')
 const capped=special('buzzer',{lift:2.25,vote:n=>n===ballotFrame}).s
 assert.equal(capped.bonus,5)
 assert(!capped.voted)
 assert.equal(special('coffee').q.slow,2.2)
 assert.equal(special('double',{energy:19}).s.dmg,10)
 const doubled=special('double')
 assert.equal(doubled.s.dmg,17)
 assert.equal(doubled.p.energy,17*.88+2)
 assert.equal(special('disconnect').q.tie,1.9)
 assert.equal(special('rocket',{air:true}).s.dmg-special('rocket').s.dmg,4)
 assert.equal(special('desk',{guard:true}).wear,30)
 assert.equal(special('parachute').p.energy,20+12+13*.88+2)
}
console.log('Recruit meters, hit-stop, height, block, comeback, limits, respawns and all 18 stunts passed')
