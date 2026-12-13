import assert from 'node:assert/strict'
import {acts} from '../src/demonstration.js'
import {trial} from '../src/drill.js'
import {beats} from '../src/tricks.js'
import {cutButtons} from '../src/repertoire.js'
import {Input,freshKeys} from '../src/input.js'

let count=0
for(const act of acts.filter(a=>a.extra))for(const mirror of [false,true])for(const alternate of [false,true]){
 const drill=trial(act,()=>{},alternate,mirror)
 const p=drill.f.players[0]
 for(let n=0;n<175;n++)drill.command({})
 assert.equal(p.total,0)
 assert(!drill.started)
 const keys=cutButtons[act.k-8]
 if(act.k===13){drill.command({jump:true});for(let n=0;n<21;n++)drill.command()}
 drill.command({trick:true,...keys,...(mirror?{left:keys.right,right:keys.left}:{})})
 for(let n=0;n<350&&!drill.result;n++)drill.command({trick:beats.includes(drill.f.cut?.n+1)})
 assert(drill.result.success&&drill.result.damage===p.total,act.query)
 if(act.extra.id==='riff')assert.equal(drill.result.bonus,6)
 if(act.extra.id==='quiz'){
  const answer=trial(act,()=>{},alternate,mirror)
  answer.command({jump:true})
  for(let n=0;n<21;n++)answer.command()
  answer.command({trick:true})
  while(!answer.result){
   const s=answer.f.cut
   answer.command(s?.n===57?{left:s.quiz.key===-1,right:s.quiz.key===1}:{})
  }
  assert.equal(answer.result.damage,act.powered?10:9)
 }
 const miss=trial(act,()=>{},alternate,mirror)
 miss.command({trick:true,...(act.k===8?{down:true}:{})})
 for(let n=0;n<330&&!miss.result;n++)miss.command({})
 assert.equal(miss.result?.success,false,act.query)
 count++
}
globalThis.addEventListener=()=>{}
const storage={}
globalThis.localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
const old=freshKeys().map(s=>s.slice(0,10))
old[1][5]='KeyO'
storage['rr3-keys']=JSON.stringify(old)
const migrated=new Input()
assert.equal(migrated.layouts[1][5],'KeyO')
assert.equal(new Set(migrated.layouts.flat()).size,22)
assert.notEqual(migrated.layouts[0][10],'KeyO')
delete storage['rr3-keys']
const i=new Input(),seats=devices=>devices.map(device=>({device}))
const raw=seats(['u0','u1']),kbd=seats(['k0','k1'])
i.physical(0,1026);i.physical(0,0)
i.physical(1,1025)
const keys=i.get(raw)
assert(keys[0].trick&&keys[0].right&&keys[1].trick&&keys[1].left)
assert.deepEqual(i.get(raw).map(p=>p.trick),[false,true])
i.physical(1,0)
assert(i.get(raw).every(p=>!p.trick))
for(const key of ['KeyO','Numpad6'])i.key(key)
assert(i.get(kbd).every(p=>p.trick&&!p.ult))
i.clear()
i.bind(0,10,'KeyQ');i.key('KeyQ')
assert(new Input().layouts[0][10]==='KeyQ'&&i.get(kbd)[0].trick)
for(const [n,expected] of [[5,'ult'],[6,'guard'],[7,'trick']]){
 const button=i.pad({buttons:{[n]:{pressed:true}},axes:[0,0]})
 assert.deepEqual(Object.keys(button).filter(k=>button[k]),[expected])
}
console.log(count,'mirrored and alternate trials, missed inputs, keyboard migration, USB presses, LT/RB/RT split passed')
