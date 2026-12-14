// Run node tests/sound.cjs [optional-preview.wav] for headless Web Audio
// regression tests. No device or server is required.
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const path=require('node:path')
const os=require('node:os')
const fs=require('node:fs')
const film=require('../tools/willow-sound.cjs')
const reel=require('../tools/reel-sound.cjs')

async function recording(){
 const {Fight}=await import('../src/fight.js')
 // Keep e.at intact. During the film that clock stands still even as the
 // outer recording advances. Also exercise the >1 MiB PCM transfer path.
 const events=[]
 let frame=0
 const f=new Fight({stage:0,lives:2,time:60,slots:[{char:2},{char:0}],seed:3},
  e=>events.push({at:.25+frame/60,e}))
 f.update([{ult:true}])
 for(frame=1;frame<=456;frame++)f.update()
 assert(events.some(v=>v.e.key==='crash'))
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reel-'))
 try{
  const wav=path.join(dir,'sample.wav')
  const result=await reel.render({duration:8,events:events.reverse()},wav)
  const data=fs.readFileSync(wav)
  assert.equal(data.readUInt16LE(22),2);assert.equal(data.readUInt32LE(24),48000)
  assert.equal(data.readUInt16LE(34),16);assert.equal(data.readUInt32LE(40),48000*8*4)
  assert.equal(data.length,44+48000*8*4)
  assert(data.subarray(44,44+.25*48000*4).every(v=>!v))
  assert(result.peak<.96&&result.rms>.01)
  let peak=0
  const byte=t=>44+Math.round(t*48000)*4
  for(let n=byte(4.67);n<byte(4.79);n+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(n)))
  assert(peak>10000)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}

async function run(){
 const source=buildSync({entryPoints:[path.resolve(__dirname,'../src/audio.js')],write:false,bundle:true,format:'iife',globalName:'testAudio'})
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:source.outputFiles[0].text})
  const report=await page.evaluate(async ({marks,duration})=>{
   const {Sound}=testAudio
   const hz=44100
   function stats(buffer,start=0,len=buffer.duration-start){
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
    const i0=Math.floor(start*hz),i1=Math.min(l.length,i0+Math.floor(len*hz))
    let peak=0,s1=0,s2=0,hash=37,nonzero=0,side=0
    for(let i=i0;i<i1;i++){
     const a=l[i],b=r[i]
     if(!Number.isFinite(a+b))throw Error('Invalid PCM')
     peak=Math.max(peak,Math.abs(a),Math.abs(b));s1+=a*a;s2+=b*b
     side+=(a-b)**2
     if(Math.abs(a)>.0001)nonzero++
     hash=(Math.imul(hash,131)+(a*8192|0))>>>0
    }
    return {peak,rms:Math.sqrt((s1+s2)/2/(i1-i0)),lr:s1/Math.max(.00001,s2),side:Math.sqrt(side/(i1-i0)),nonzero,hash}
   }
   async function render(seconds,events){
    const ctx=new OfflineAudioContext(2,Math.ceil(hz*seconds),hz)
    const s=new Sound(ctx,101)
    events(s)
    return ctx.startRendering()
   }
   const castStats=[],bass=[]
   for(const [c,phase] of [[0,1],[1,1],[2,1],[1,2],[3,1],[4,1],[5,1]])for(let k=0;k<7;k++){
    const cast=await render(.62,s=>{
     const samples=[],play=s.play.bind(s)
     s.play=(name,...rest)=>{samples.push(name);return play(name,...rest)}
     s.fx({type:'cast',c,k,x:1,phase})
     // Waveform hashes alone can differ just from procedural noise.
     // Check the character's own material and detail layers too.
     if(c>=3){
      const key=['plume','dribble','clack'][c-3]
      if(!samples.includes(key))throw Error('Lost '+key+' on '+c+'/'+k)
      const mark=[
       ['bamboo','drum','flipPage','hinge','chime','gong','reed'],
       ['sneaker','grit','dribble','sneaker','spring','slapBass','gong'],
       ['clack','piston','staticZap','staticZap','login','buckle','till']
      ][c-3][k]
      if(!samples.includes(mark))throw Error('Lost '+mark+' on '+c+'/'+k)
     }
    })
    const level=stats(cast)
    castStats.push(level)
    if(c===1)bass.push(level.rms*Math.sqrt(lowBand(cast)))
   }
   const boost=bass.slice(7).map((b,i)=>b/bass[i])
   const combo=[]
   for(const c of [0,1,2,3,4,5])for(const n of [1,2,3]){
    const jab=await render(.42,s=>s.fx({type:'cast',c,k:0,combo:n}))
    combo.push(stats(jab).hash)
   }
   const contact=[]
   for(const phase of [1,2])for(const sourcePhase of [1,2]){
    const impact=await render(.33,s=>s.fx({type:'hit',c:1,by:1,k:1,phase,sourcePhase,dmg:23,force:12}))
    contact.push(stats(impact).hash)
   }
   const transform=await render(1.7,s=>s.fx({type:'transform',c:1,phase:1},.1))
   const change={lead:stats(transform,0,.1).peak,peak:stats(transform).peak,wind:stats(transform,.1,.55).rms,
    punch:stats(transform,.7,.12).rms,tail:stats(transform,1.23,.28).rms,peakAt:peakTime(.1,1.55,transform)-.1}
   const strike=(dmg,force,k,x=0)=>render(.5,s=>s.fx({type:'hit',k,dmg,force,x,c:0,by:2}))
   const light=stats(await strike(4,3,0)),heavy=stats(await strike(24,14,1))
   const left=stats(await strike(13,8,3,-7)),right=stats(await strike(13,8,3,7))
   const stages=[]
   for(let stage=0;stage<3;stage++){
    const a=await render(4,s=>{for(let j=0;j<240;j++)s.music(stage,j/60)})
    stages.push(stats(a))
   }
   let maxVoices=0
   const crowd=stats(await render(2,s=>{
    for(let j=0;j<32;j++){
     const i=j%2,c=j%3,t=Math.floor(j/2)*.096,x=4*i-2
     for(const type of ['step','start','cast','super','hit','ko','transform']){
      s.fx({type,k:6,c,i,by:(c+2)%3,dmg:27,force:23,x,phase:2,sourcePhase:2},t)
      maxVoices=Math.max(maxVoices,s.voices.size)
     }
     s.music(0,t)
    }
   }))
   const stopped=stats(await render(1,s=>{
    s.fx({type:'willow',key:'bed'});s.fx({type:'willow',key:'root'});s.stop()
   }),.08)
   const toggled=stats(await render(.5,s=>{
    s.toggle();s.fx({type:'super',c:1});s.music(0)
   }))
   const actions=['click','count','go','warn','guard','parry','block','drop','pickup','spawn','ko','step','land','jump','dash','bounce','charge','fullcharge','tag','super','end']
   const misc=await render(actions.length*1.55,s=>actions.forEach((type,j)=>{
    s.fx({type,c:j%3,k:1,force:16,stage:j%3,x:2},j*1.55)
   }))
   const quietest=Math.min(...actions.map((type,j)=>stats(misc,j*1.55,.37).rms))
   const keys=marks.slice(1).map(x=>x[1])
   const cues={}
   function lowBand(buf){
    let lp=0,energy=0,all=0
    for(let v of buf.getChannelData(0)){
     lp+=(v-lp)*.019
     energy+=lp*lp;all+=v*v
    }
    return energy/all
   }
   for(const key of keys){
    const event={type:'willow',key,c:2,dir:1,x:0,targetC:0}
    const buf=await render(1.6,s=>s.fx(event,.07))
    const signal=stats(buf,.07,.38)
    if(stats(buf,0,.065).peak!==0)throw Error('Cue leaked before marker: '+key)
    if(signal.rms<.004)throw Error('Silent cue: '+key)
    cues[key]={rms:signal.rms,low:lowBand(buf),hash:signal.hash}
    if(key==='sweep'){
     cues[key].before=stats(buf,.072,.053).lr
     cues[key].after=stats(buf,.208,.147).lr
    }
   }
   const preview=await render(duration,s=>{
    for(const [at,key,x] of marks)s.fx({type:'willow',key,c:2,x,dir:1,targetC:0},at)
   })
   function peakTime(start,end,buffer=preview){
    let peak=0,at=0
    for(let i=start;i<end-.03;i+=.01){
     const level=stats(buffer,i,.03).rms
     if(level>peak){peak=level;at=i}
    }
    return +at.toFixed(2)
   }
   const peaks=[peakTime(2.16,3.42),peakTime(4.1,5.42),peakTime(5.39,6.02)]
   return {cues,quietest,light,heavy,left:left.lr,right:right.lr,crowd,maxVoices,stopped,toggled,stages,boost,change,
    jabs:new Set(combo).size,contacts:new Set(contact).size,
    moves:new Set(castStats.map(x=>x.hash)).size,minMove:Math.min(...castStats.map(x=>x.rms)),preview:stats(preview),peaks}
  },{marks:film.cues,duration:film.duration})
  const db=x=>(20*Math.log10(Math.max(1e-9,x))).toFixed(1)
  console.log('Unique gestures:',report.moves,'minimum dBFS:',db(report.minMove))
  console.log('Powered cast bass gain dB:',report.boost.map(db))
  console.log('Transform peak time:',report.change.peakAt.toFixed(3),'s / dBFS:',db(report.change.peak))
  console.log('0.5s RMS dBFS, light/heavy:',db(report.light.rms),db(report.heavy.rms),'score:',report.stages.map(x=>db(x.rms)))
  console.log('L:R power on opposite sides:',report.left.toFixed(2),report.right.toFixed(2))
  console.log('1v1 stress RMS/peak dBFS:',db(report.crowd.rms),db(report.crowd.peak),'max voices:',report.maxVoices)
  console.log('Stop / mute:',db(report.stopped.rms),db(report.toggled.rms),'preview RMS/peak:',db(report.preview.rms),db(report.preview.peak))
  const {cues}=report
  console.log('Willow cue RMS dBFS:',Object.fromEntries(Object.entries(cues).map(([k,v])=>[k,db(v.rms)])))
  console.log('Root / leaf bass ratio:',cues.root.low.toFixed(3),cues.tail.low.toFixed(3),'sweep L:R',cues.sweep.before.toFixed(2),cues.sweep.after.toFixed(2))
  assert.equal(new Set(Object.values(cues).map(x=>x.hash)).size,7)
  assert(cues.root.low>cues.tail.low*2)
  assert(cues.sweep.before>1.15&&cues.sweep.after<.9)
  assert(cues.crash.rms>cues.petal.rms*1.7&&cues.crash.rms>cues.breath.rms*2)
  assert(report.quietest>.001)
  assert.equal(report.moves,49)
  assert.equal(report.jabs,18);assert.equal(report.contacts,4)
  assert(report.boost.every(v=>v>1.04))
  const {change}=report
  console.log('Transform wind / strike / tail dBFS:',[change.wind,change.punch,change.tail].map(db))
  assert(change.lead===0&&change.peak<.96&&change.tail>.002)
  assert(change.punch>change.wind*1.55&&change.punch>change.tail*2)
  assert(Math.abs(change.peakAt-.6)<.055)
  assert(report.minMove>.008)
  assert(report.heavy.rms>1.4*report.light.rms)
  assert(report.left>1.8&&report.right<.55)
  assert(report.stages.every(s=>s.rms>.007&&s.rms<report.heavy.rms&&s.side>.001))
  assert.equal(new Set(report.stages.map(x=>x.hash)).size,3)
  assert(report.crowd.peak<.96&&report.crowd.rms<.25&&report.maxVoices<=62)
  assert(report.stopped.rms<.0007&&report.toggled.rms<.00001)
  assert(report.preview.peak>.25&&report.preview.nonzero>250000)
  console.log('Peak times for roots, impact and landing:',report.peaks)
  assert(report.peaks.every((v,i)=>Math.abs(v-[2.7,4.43,5.43][i])<.08))
 }finally{await browser.close()}
 await recording()
 if(process.argv[2])await film.render(process.argv[2])
}
run().catch(e=>{console.error(e);process.exitCode=1})
