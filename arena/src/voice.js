import takes from './voice-takes.json' with {type:'json'}
import extra from './calls.json' with {type:'json'}
import {voiceId,lines} from './repertoire.js'
// Have the final syllable of the willow line land before the roots snap.
export const speechOffset=e=>e.type==='willow'?.174:e.type==='transform'?.036:.008
export function speechCue(e){
 let k=e.k
 if(e.type==='willow'&&e.key==='bed')k=6
 else if(e.type==='transform')k=7
 else if(e.type==='charge'&&e.k===6)k=6
 else if(e.type==='start'&&e.k!==6&&(e.k!==0||e.combo===3))k=e.k
 else if(e.type!=='trick')return
 const id=voiceId(e.c??2,e.phase)
 if(!lines[id][k])return
 return {name:id+'-'+k,line:lines[id][k],k,id}
}
const table=Float32Array.from({length:256},(_,i)=>{
 const value=(~i)&255
 const magnitude=(((value&15)*8+132)<<((value>>4)&7))-132
 return (value&128?-magnitude:magnitude)/32768
})
const exists=name=>Object.hasOwn(takes,name)||Object.hasOwn(extra,name)
export function takeLength(name){
 const data=takes[name]??extra[name]
 return data?(data.length*.75-(data.endsWith('==')?2:data.endsWith('=')?1:0))/24000:0
}
const overrides=new Map()
const store='performances'
let opening
function saved(){
 if(!opening)opening=new Promise((yes,no)=>{
  const req=indexedDB.open('rr-voices',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(store)
  req.onblocked=()=>no(new Error('浏览器暂时无法保存'))
  req.onerror=()=>no(req.error)
  req.onsuccess=()=>yes(req.result)
 })
 return opening
}
async function access(run,mode='readonly'){
 const db=await saved()
 return new Promise((yes,no)=>{
  const tx=db.transaction(store,mode)
  const result=run(tx.objectStore(store))
  tx.oncomplete=()=>yes(result.result)
  tx.onabort=()=>no(tx.error)
  tx.onerror=()=>no(tx.error)
 })
}
async function decode(ctx,file){
 const buf=await ctx.decodeAudioData(await file.arrayBuffer())
 if(!buf.length||!isFinite(buf.duration))throw Error('无法解码录音')
 // Smooth the end of an overlong replacement without changing its pitch.
 return buf
}
export function hasRecording(name){return overrides.has(name)}
let loaded
export async function loadRecordings(ctx){
 if(!globalThis.indexedDB)return
 if(!loaded)loaded=(async()=>{
  let keys
  try{keys=await access(s=>s.getAllKeys())}catch{return}
  for(const key of keys){
   if(!exists(key))continue
   try{
    const f=await access(s=>s.get(key))
    const audio=await decode(ctx,f)
    overrides.set(key,audio)
   }catch{/* A missing codec should never prevent the built-in take playing. */}
  }
 })()
 return loaded
}
export async function replaceRecording(ctx,name,file){
 if(!exists(name))throw Error('未找到这条台词')
 if(file?.size>12*1024*1024)throw Error('请选择小于 12 MB 的短录音')
 await loadRecordings(ctx)
 const voice=file?await decode(ctx,file):null
 if(voice&&extra[name]&&voice.duration>(name.startsWith('ref-')?1.65:2.3))throw Error('录音过长，请缩短至 '+(name.startsWith('ref-')?'1.65':'2.3')+' 秒内')
 let stored=true
 try{await access(s=>file?s.put(file,name):s.delete(name),'readwrite')}catch{stored=false}
 if(voice)overrides.set(name,voice)
 else overrides.delete(name)
 return stored
}
export function recording(ctx,name,cache){
 if(overrides.has(name))return overrides.get(name)
 if(!cache.has(name)){
  const raw=atob(takes[name]??extra[name])
  const b=ctx.createBuffer(1,raw.length,24000),a=b.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=table[raw.charCodeAt(i)]
  cache.set(name,b)
 }
 return cache.get(name)
}
export class Dialogue{
 constructor(sound){
  this.sound=sound;this.cache=new Map();this.on=true
  if(sound.ctx.startRendering===undefined){
   try{this.on=localStorage.getItem('rr-lines')!=='off'}catch{}
   this.ready=loadRecordings(sound.ctx)
  }
  this.reset()
 }
 reset(){this.last=-10;this.until=-10;this.current=null}
 enable(on){
  this.on=on
  if(!on&&this.current){this.sound.release(this.current,this.sound.ctx.currentTime);this.reset()}
  try{localStorage.setItem('rr-lines',on?'on':'off')}catch{}
 }
 say(e,t){
  const s=this.sound,c=speechCue(e)
  if(!this.on||!c||!s.speechLevel)return
  if(s.caller?.current?.end>t&&c.k<6)return
  if(c.k<6&&(t<this.until+.067||t-this.last<.85))return
  if(this.current&&this.until>t){
   if(c.k<6)return
   s.release(this.current,t)
  }
  s.caller?.yieldToFighter(t)
  const b=recording(s.ctx,c.name,this.cache)
  const volume=c.k===7?.655:c.k>=6?.789:.633
  // Leave the vowel on the far side of the switch at frame 36. Give a
  // mandatory referee cue the floor before playing a big opening move.
  const afterCall=s.caller?.rank>=3?(s.caller?.current?.end??0)+.026:0
  const start=Math.max(t+speechOffset(e),afterCall)
  const pan=Math.max(-.31,Math.min(.31,(e.x||0)*.047))
  this.current=s.play(b,start,volume,1,pan,0,3,'line')
  this.last=t;this.until=start+b.duration
  // Let long built-in lines finish at their recorded tempo. Bound the
  // duration of user recordings separately to avoid overlap.
  const limit=c.k<6?1.43:c.k===6&&e.c===2?5.77:3.57
  const original=takeLength(c.name)
  const stopAt=start+Math.max(limit,original)
  if(this.current&&stopAt<this.until){
   this.current.gain.gain.setTargetAtTime(0,stopAt-.054,.011)
   this.current.src.stop(stopAt)
   this.current.end=this.until=stopAt
  }
  if(this.current)s.clearSpeech(start,this.until,s.speechLevel)
  s.duck(t,c.k>=6?.24:.61,Math.min(this.until-t,Math.max(2.61,original)))
 }
}
