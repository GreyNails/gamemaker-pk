// Record a real local two-player bout from the title through the score.
// The game receives only menu choices and standard keyboard events.
// This recorder keeps WebAudio and CSS animations on the same 60 Hz clock.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {buildSync}=require('esbuild')
const {writeWav}=require('./willow-sound.cjs')
const root=path.resolve(__dirname,'..'),dir=path.resolve(process.argv[2]||'showcase')
fs.mkdirSync(dir,{recursive:true})
const width=Number(process.env.WIDTH||1920),height=width*9/16
const review=!!process.env.PROOFS
const fps=60,hz=48000,duration=43,frames=fps*duration
const menu={96:'pair',200:'lock',238:'choose 3',320:'lock',405:'map 2',489:'map 1',591:'start'}
const bout=[[34,'/dt'],[240,'lt'],[250,'/j'],[436,'l',20],[441,'/r',10],
 [461,'/k',2],[472,'g',7],[482,'j'],[492,'j'],[502,'k'],[522,'ls'],
 [559,'/ljk'],[659,'r',17],[681,'dk'],[858,'/lgs'],[909,'/jk'],[918,'jk'],[958,'s'],[1010,'x']]
function setup({duration,hz,bout,menu}){
 const state=window.fixture={time:0}
 const ctx=new OfflineAudioContext(2,duration*hz,hz)
 Object.defineProperty(ctx,'currentTime',{get:()=>state.time/1000,configurable:true})
 Object.defineProperty(ctx,'state',{get:()=>'running',configurable:true})
 window.AudioContext=function(){return ctx}
 Object.defineProperty(performance,'now',{value:()=>state.time})
 let raf=0,callbacks=new Map()
 window.requestAnimationFrame=fn=>{callbacks.set(++raf,fn);return raf}
 window.cancelAnimationFrame=id=>callbacks.delete(id)
 const timers=new Map()
 let id=5000000
 const realDelay=window.setTimeout,realClear=window.clearTimeout
 window.setTimeout=(fn,delay,...args)=>{
  if(delay!==1360&&delay!==2800)return realDelay(fn,delay,...args)
  timers.set(++id,{fn,due:state.time+delay});return id
 }
 window.clearTimeout=k=>timers.delete(k)||realClear(k)
 localStorage.setItem('rr3-versus',JSON.stringify({stage:0,slots:[{char:2,device:'k0',cpu:false},{char:0,device:'k1',cpu:true}],lives:1,best:1,time:90,level:1,items:false,hazards:false}))
 const keys=[{l:'KeyA',r:'KeyD',u:'KeyW',d:'KeyS',j:'KeyJ',b:'Space',k:'KeyK',s:'KeyL',x:'KeyU',g:'KeyI',t:'KeyO'},
 {l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',b:'Numpad0',j:'Numpad1',k:'Numpad2',s:'Numpad3',x:'Numpad4',g:'Numpad5',t:'Numpad6'}]
 const type=(code,t)=>document.dispatchEvent(new KeyboardEvent(t,{code,bubbles:true,cancelable:true}))
 const animStart=new WeakMap()
 let pressed=new Set(),combat=-1
 state.step=async n=>{
  state.time=n*1000/60
  for(const [k,t] of timers)if(state.time>=t.due){timers.delete(k);t.fn()}
  await Promise.resolve()
  if(n===0)document.dispatchEvent(new PointerEvent('pointerdown'))
  if(n===66){type('ArrowDown','keydown');type('ArrowDown','keyup')}
  if(menu[n]){
   const btn=document.querySelector('[data-do="'+menu[n]+'"]')
   if(!btn)throw Error('Missing '+menu[n]+' at '+n)
   btn.click()
  }
  if(window.inspectBout().mode==='fight'){
   combat++
   const next=new Set()
   for(const [frame,notes,count=1] of bout)if(combat>=frame&&combat<frame+count)
    notes.split('/').forEach((s,i)=>{for(const ch of s)next.add(keys[i][ch])})
   for(const code of pressed)if(!next.has(code))type(code,'keyup')
   for(const code of next)if(!pressed.has(code))type(code,'keydown')
   pressed=next
  }
  const list=callbacks
  callbacks=new Map()
  for(const cb of list.values())cb(state.time)
  for(const a of document.getAnimations()){
   if(!animStart.has(a)){animStart.set(a,state.time);a.pause()}
   a.currentTime=state.time-animStart.get(a)
  }
  if(n%60===0)return {n,combat,...window.inspectBout()}
 }
 state.render=async()=>{
  delete ctx.currentTime;delete ctx.state
  const mix=await ctx.startRendering(),pcm=new Int16Array(mix.length*2)
  const a=mix.getChannelData(0),b=mix.getChannelData(1)
  let peak=0,total=0
  for(let n=0;n<mix.length;n++){
   const gain=Math.min(1,(mix.length-n-1)/(hz*.41))
   for(const [i,k] of [[n*2,a[n]],[n*2+1,b[n]]]){
    const value=k*gain
    peak=Math.max(peak,Math.abs(value));total+=value*value
    pcm[i]=Math.round(Math.max(-1,Math.min(value,1))*32767)
   }
  }
  state.pcm=new Uint8Array(pcm.buffer)
  return {peak,rms:Math.sqrt(total/pcm.length),length:state.pcm.length}
 }
}
; (async()=>{
 const source=fs.readFileSync(path.join(root,'src/main.js'),'utf8')
 const meter=`
  window.modelsReady=()=>Promise.all([...salon.cache.values()]).then(()=>true)
  window.inspectBout=()=>({mode,hp:match?.f.players.map(p=>Math.ceil(100-p.damage)),timer:match?.f.time,
   calls:board?.match.mark,cut:match?.f.cut?.a.id,line:document.getElementById('speaks')?.textContent})
  const scheduled=[],playClip=sound.play.bind(sound),fadeClip=sound.release.bind(sound)
  sound.play=(...args)=>{
   const v=playClip(...args)
   if(v&&(v.owner==='judge'||v.owner==='line')){
    const name=[...call.cache,...sound.dialogue.cache].find(([,b])=>b===args[0])?.[0]
    scheduled.push({name,t:args[1],v,end:v.end})
   }
   return v
  }
  sound.release=(v,t)=>{
   const clip=scheduled.find(clip=>clip.v===v)
   if(clip)clip.end=Math.min(clip.end,t)
   return fadeClip(v,t)
  }
  window.boutAudio=()=>scheduled.map(({name,t,end})=>({name,at:+t.toFixed(3),end:+end.toFixed(3)}))
 `
 const bundle=buildSync({stdin:{contents:source.replace(' function frame(ms){',meter+'\n function frame(ms){'),resolveDir:path.join(root,'src')},nodePaths:[process.env.NODE_PATH].filter(Boolean),write:false,bundle:true,format:'iife'}).outputFiles[0].text
 const b=await chromium.launch({executablePath:process.env.PW_BIN||undefined,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[]
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
  await p.addInitScript(setup,{hz,duration,bout,menu})
  await p.route('**/arena.js',r=>r.fulfill({body:bundle,contentType:'application/javascript'}))
  await p.goto(process.env.GAME_URL||require('node:url').pathToFileURL(path.join(root,'dist/index.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  const client=await p.context().newCDPSession(p)
  for(let n=0;n<frames;n++){
   if(errors.length)throw Error(errors[0])
   const r=await p.evaluate(n=>window.fixture.step(n),n)
   if(r)console.log(JSON.stringify(r))
   if(n===96||n===238)await p.evaluate(()=>window.modelsReady())
   const wait=({320:'.scouted',405:'.scouted',489:'.scouted',674:'.playing'})[n]
   if(wait)await p.waitForSelector(wait,{state:'attached',timeout:16000})
   if(review&&n%60!==10)continue
   const shot=await client.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true,optimizeForSpeed:true})
   assert(shot.data.length>10000,'empty framebuffer '+n)
   fs.writeFileSync(path.join(dir,'frame-'+String(n).padStart(5,'0')+'.jpg'),Buffer.from(shot.data,'base64'))
  }
  const last=await p.evaluate(()=>inspectBout())
  assert.equal(last.mode,'end');assert.deepEqual(last.hp,[49,0])
  const clips=await p.evaluate(()=>boutAudio())
  console.table(clips)
  fs.writeFileSync(path.join(dir,'voices.json'),JSON.stringify(clips,null,2))
  for(const key of ['ref-choose','ref-arena','ref-ready','ref-round1','ref-fight','ref-ko','ref-one','lin-select','star-select','lin-6','star-7','star-12']){
   assert(clips.some(c=>c.name===key&&c.end-c.at>.66),'missing voice '+key)
  }
  const levels=await p.evaluate(()=>fixture.render())
  console.log(levels)
  assert(levels.peak<.996&&levels.rms>.005)
  const buffer=Buffer.alloc(levels.length)
  for(let from=0;from<buffer.length;from+=1048576){
   const bytes=await p.evaluate(i=>{
    const b=fixture.pcm.subarray(i,i+1048576)
    let s=''
    for(let t=0;t<b.length;t+=16384)s+=String.fromCharCode(...b.subarray(t,t+16384))
    return btoa(s)
   },from)
   Buffer.from(bytes,'base64').copy(buffer,from)
  }
  writeWav(path.join(dir,'game.wav'),buffer,hz)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1400));process.exitCode=1})
