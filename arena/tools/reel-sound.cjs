// node tools/reel-sound.cjs events.json reel.wav [--music]
// The outer "at" is capture time. Fight's e.at pauses during hit stop and movies.
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const fs=require('node:fs')
const path=require('node:path')
const {writeWav}=require('./willow-sound.cjs')
const hz=48000
async function render({duration,events,stage=0},file,music=false){
 const length=Math.round(hz*duration)
 if(!Number.isFinite(duration)||length<1||length*4>0xffffffff-36)throw Error('Invalid WAV duration')
 if(!Number.isInteger(stage)||stage<0||stage>2)throw Error('Invalid stage index')
 if(!Array.isArray(events)||events.some(v=>!Number.isFinite(v?.at)||v.at<0||typeof v.e?.type!=='string'))
  throw Error('Expected events: [{at: seconds, e: fightEvent}, ...]')
 const timeline=events.filter(v=>v.at<duration).sort((a,b)=>a.at-b.at)
 const src=buildSync({entryPoints:[path.resolve(__dirname,'../src/audio.js')],write:false,bundle:true,format:'iife',globalName:'gameAudio'})
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:src.outputFiles[0].text})
  const {peak,rms}=await page.evaluate(async({hz,length,timeline,stage,music})=>{
   const ctx=new OfflineAudioContext(2,length,hz)
   const s=new gameAudio.Sound(ctx,11)
   s.stage=stage
   // A full match can create thousands of scheduled nodes. Keep the graph
   // small by queuing a few seconds at a time, ahead of each render block.
   let frame=0,index=0
   function queue(until){
    while(index<timeline.length&&timeline[index].at<until){
     const {at,e}=timeline[index++]
     if(music)while(frame/60<at)s.music(stage,frame++/60)
     s.fx(e,at)
    }
    if(music)while(frame/60<until)s.music(stage,frame++/60)
   }
   const end=length/hz,step=3.2
   let until=Math.min(end,step)
   queue(until)
   let paused=until<end?ctx.suspend(until-.12):null
   const rendering=ctx.startRendering()
   while(paused){
    await paused
    until=Math.min(end,until+step)
    queue(until)
    paused=until<end?ctx.suspend(until-.12):null
    await ctx.resume()
   }
   const audio=await rendering,l=audio.getChannelData(0),r=audio.getChannelData(1)
   const pcm=new Int16Array(2*length)
   let peak=0,sum=0
   const fadeFrames=Math.min(hz*.045,length*.05)
   for(let i=0;i<length;i++){
    const fade=Math.min(1,(length-1-i)/fadeFrames)
    const a=l[i]*fade,b=r[i]*fade
    peak=Math.max(peak,Math.abs(a),Math.abs(b));sum+=a*a+b*b
    pcm[2*i]=Math.round(a*32767);pcm[2*i+1]=Math.round(b*32767)
   }
   window.reelPCM=new Uint8Array(pcm.buffer)
   return {peak,rms:Math.sqrt(sum/(length*2))}
  },{hz,length,timeline,stage,music})
  if(!Number.isFinite(peak+rms)||peak>=.98)throw Error('Invalid or clipped reel')
  const payload=Buffer.alloc(length*4)
  // Bound the size of each browser transfer even for multi-minute reels.
  const batch=1024*1024
  for(let from=0;from<payload.length;from+=batch){
   const raw=await page.evaluate(({from,batch})=>{
    const bytes=window.reelPCM.subarray(from,from+batch)
    let binary=''
    for(let j=0;j<bytes.length;j+=24576)binary+=String.fromCharCode(...bytes.subarray(j,j+24576))
    return btoa(binary)
   },{from,batch})
   const block=Buffer.from(raw,'base64')
   if(block.length!==Math.min(batch,payload.length-from))throw Error('Incomplete PCM block')
   block.copy(payload,from)
  }
  writeWav(file,payload,hz)
  const db=v=>(20*Math.log10(v)).toFixed(2)
  console.log(file,timeline.length+' events',duration.toFixed(3)+'s',hz+' Hz stereo / peak',db(peak),'dBFS / RMS',db(rms),'dBFS')
  return {peak,rms}
 }finally{await browser.close()}
}
if(require.main===module){
 const [input,output,...flags]=process.argv.slice(2)
 if(!input||!output)throw Error('Usage: node tools/reel-sound.cjs events.json reel.wav [--music]')
 render(JSON.parse(fs.readFileSync(input,'utf8')),output,flags.includes('--music'))
  .catch(e=>{console.error(e);process.exitCode=1})
}
module.exports={render}
