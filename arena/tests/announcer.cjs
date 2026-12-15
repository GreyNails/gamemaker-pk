// Offline speech, audio priority and menu transition checks.
// Optional WAV output is the exact in-engine audition mix.
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const {writeWav}=require('../tools/willow-sound.cjs')
const src=path.resolve(__dirname,'../src')
const js=buildSync({
 stdin:{contents:`
  export {Sound} from './audio.js'
  export {recording,speechOffset,takeLength} from './voice.js'
  export {gestures} from './ring-audio.js'
  export {calls,entrances} from './calls.js'
  export {lines} from './repertoire.js'
 `,resolveDir:src},write:false,bundle:true,format:'iife',globalName:'rr'
}).outputFiles[0].text

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:js})
  const report=await page.evaluate(async()=>{
   const {Sound,recording,gestures,calls,entrances,lines}=rr
   const hz=48000,create=sec=>new Sound(new OfflineAudioContext(2,Math.round(sec*hz),hz),2909)
   const check=(valid,text)=>{if(!valid)throw Error(text)}
   function measure(buf){
    let power=0,hash=29,peak=0
    for(let k=0;k<buf.numberOfChannels;k++){
     for(const x of buf.getChannelData(k)){
      if(!Number.isFinite(x))throw Error('Invalid PCM')
      peak=Math.max(peak,Math.abs(x));power+=x*x
      hash=Math.imul(hash^Math.round(x*32768),16777619)
     }
    }
    return {hash,peak,rms:Math.sqrt(power/(buf.length*buf.numberOfChannels))}
   }
   const names=[
    ...Object.entries(lines).flatMap(([id,a])=>a.flatMap((v,k)=>v?[id+'-'+k]:[])),
    ...Object.entries(entrances).flatMap(([id,a])=>Object.keys(a).map(k=>id+'-'+k)),
    ...Object.keys(calls).map(k=>'ref-'+k)
   ]
   const sound=create(2),cache=new Map(),takes=new Set(),fx=new Set()
   for(const name of names){
    const b=recording(sound.ctx,name,cache),v=measure(b)
    check(v.rms>.018&&v.peak<1&&b.duration>.18,'silent / broken recording '+name)
    check(!takes.has(v.hash),'duplicate '+name)
    takes.add(v.hash)
   }
   check(takes.size===148&&Object.keys(calls).length===26,'voice manifest')
   // Each original quote must survive the real-time stop guard. In
   // particular, the last word of Zhuge's retort is well past 3.57 s.
   for(const [c,k,key,duration] of [[3,10,'zhuge-10',3.957],[4,10,'cai-10',1.558],[5,13,'lu-13',2.785]]){
    const s=create(5),e={type:'trick',c,k},at=.15
    s.dialogue.say(e,at)
    const v=s.dialogue.current,buf=recording(s.ctx,key,s.dialogue.cache)
    const end=at+rr.speechOffset(e)+buf.duration
    check(v.src.buffer===buf&&v.src.playbackRate.value===1,'wrong speech take or tempo '+key)
    check(Math.abs(duration-buf.duration)<.001&&rr.takeLength(key)===buf.duration,'quote length '+key)
    check(Math.abs(s.dialogue.until-end)<.001&&Math.abs(v.end-end)<.001,'cut off '+key)
    const audio=await s.ctx.startRendering()
    const tail=audio.getChannelData(0).slice(Math.floor((end-.25)*hz),Math.floor(end*hz))
    check(tail.some(x=>Math.abs(x)>.018),'missing last syllable '+key)
   }
   for(const key of Object.keys(gestures)){
    const m=create(1.75)
    m.caller.cue(key,0,.1)
    check(m.voices.size===gestures[key].length,'missing layer '+key)
    const z=measure(await m.ctx.startRendering())
    check(z.rms>.0005&&z.peak<.977&&!fx.has(z.hash),'invalid gesture '+key)
    fx.add(z.hash)
   }
   const silent=create(2)
   silent.mix({dialogue:0,announcer:0,effects:0,music:0})
   check(!silent.caller.announce('ready',3,.5)&&!silent.caller.fighter(2,'win',.2),'mute ignored')
   silent.caller.cue('vs',0,.7)
   silent.dialogue.say({type:'trick',c:1,k:8},.3)
   check(measure(await silent.ctx.startRendering()).peak<.000001,'muted channel leak')

   // A voice should carve out its frequency range, leaving the lower thud
   // alone. Check the real mixer response before, during and after a call.
   const eq=create(2),tones=eq.ctx.createBuffer(1,hz*2,hz),samples=tones.getChannelData(0)
   const phase=f=>Math.PI*2*f/hz
   for(let i=0;i<samples.length;i++)samples[i]=.055*(Math.sin(phase(100)*i)+Math.sin(phase(1670)*i))
   eq.play(tones,0,1,1);eq.clearSpeech(.51,1.04,1)
   const response=(await eq.ctx.startRendering()).getChannelData(0)
   function amplitude(start,f){
    let real=0,imag=0
    for(let j=start*hz;j<(start+.2)*hz;j++){
     real+=response[j]*Math.cos(j*phase(f));imag+=response[j]*Math.sin(j*phase(f))
    }
    return Math.hypot(real,imag)
   }
   for(const [f,expected] of [[100,1],[1670,.5]]){
    const ref=amplitude(.25,f)
    check(ref>100&&Math.abs(amplitude(.75,f)/ref-expected)<.028,'presence check '+f)
    check(Math.abs(amplitude(1.5,f)/ref-1)<.01,'effect tail '+f)
   }

   // A first strike 100 ms before the end of a cry waits for the opening.
   const c=sound.caller,log=[]
   let now=0
   Object.defineProperty(sound.ctx,'currentTime',{get:()=>now,configurable:true})
   c.onCall=id=>log.push(id)
   check(c.fighter(2,'parry'),'fighter')
   now=sound.dialogue.until-.1
   check(c.comment('first')&&c.remark?.id==='first'&&!log.length,'queued line')
   now+=.17;c.update()
   check(log.join()==='first'&&!c.remark&&!c.fighter(0,'throw'),'short call priority')
   check(c.announce('ko',3),'KO priority')
   const end=c.current.end
   sound.dialogue.say({type:'trick',c:1,k:12},now)
   const line=sound.dialogue.current
   check(line.end-line.src.buffer.duration>=end,'protected call overlapped')
   sound.stop()
   check(!c.remark&&!sound.voices.size&&!sound.dialogue.current,'stale round audio')
   c.last=now-2.1
   check(c.comment('parry')&&c.remark,'late parry')
   now+=.82;c.update()
   check(!c.remark&&log.at(-1)==='ko','expired call')
   const s=create(28),judge=s.caller
   s.mix({master:.88,dialogue:1,announcer:.93,music:.61,effects:.89})
   const enter=(t,key,c)=>{
    judge.cue(key,0,t)
    check(s.dialogue.until<t,'overlapping entrance')
    check(judge.fighter(c,'select',t+.13),'failed entrance')
   }
   const say=(at,e)=>{
    const before=s.dialogue.until
    s.dialogue.say(e,at)
    const v=s.dialogue.current
    check(v&&v.end-v.src.buffer.duration>before&&v.end>at+.51,'sample overlap '+e.k)
   }
   enter(.05,'lin',2)
   say(2.09,{type:'trick',k:10,c:2})
   say(4.712,{type:'willow',key:'bed',c:2})
   enter(7.63,'star',1)
   say(10.02,{type:'trick',k:12,c:1})
   say(12.17,{type:'trick',k:8,c:1})
   say(14.39,{type:'transform',c:1})
   say(16.27,{type:'trick',k:8,c:1,phase:2})
   enter(18.63,'iori',0)
   for(const [id,e,t] of [['round1','round',21.13],['fight','fight',22.53],['ko','ko',23.92],['one','victory',25.27]]){
    judge.cue(e,0,t-.06)
    check(t>Math.max(s.dialogue.until,judge.current?.end||0)&&judge.announce(id,3,t),'missed announcement')
   }
   const mix=await s.ctx.startRendering(),pcm=new Int16Array(mix.length*2)
   for(let k=0;k<2;k++){
    const d=mix.getChannelData(k)
    for(let i=0;i<d.length;i++)pcm[2*i+k]=Math.round(d[i]*32767)
   }
   window.pcm=new Uint8Array(pcm.buffer)
   return {takes:takes.size,calls:Object.keys(calls).length,fx:fx.size,layers:Object.values(gestures).flat().length,
    ...measure(mix),size:pcm.byteLength,hz}
  })
  assert(report.peak<.94&&report.rms>.041&&report.fx>=30)
  if(process.argv[2]){
   const data=Buffer.alloc(report.size)
   for(let at=0;at<data.length;at+=1048576){
    const raw=await page.evaluate(at=>{
     const d=window.pcm.subarray(at,at+1048576)
     let seq=''
     for(let j=0;j<d.length;j+=16384)seq+=String.fromCharCode(...d.subarray(j,j+16384))
     return btoa(seq)
    },at)
    Buffer.from(raw,'base64').copy(data,at)
   }
   writeWav(path.resolve(process.argv[2]),data,report.hz)
  }
  console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1})
