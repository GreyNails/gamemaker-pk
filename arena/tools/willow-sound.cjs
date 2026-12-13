// Render a 7.60-second stereo mix from the same Web Audio bank as the game.
// Usage: node tools/willow-sound.cjs [output.wav] [--dry] [--mirror]
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const fs=require('node:fs')
const path=require('node:path')
const duration=7.60
const cues=[
 // seconds, timeline event, horizontal position in world units
 [0,'bed',0],[.50,'petal',-1.7],[1.35,'breath',-1.7],[2.16,'root',-.9],
 [3.98,'sweep',-.73],[4.43,'crash',1.47],[5.43,'fall',3.44],[6.02,'tail',-1.61]
]

function writeWav(file,pcm,hz){
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(pcm.length+36,4);h.write('WAVEfmt ',8)
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(hz,24)
 h.writeUInt32LE(hz*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34)
 h.write('data',36);h.writeUInt32LE(pcm.length,40)
 fs.writeFileSync(file,Buffer.concat([h,pcm]))
}
async function render(file,dry=false,dir=1){
 const module=buildSync({entryPoints:[path.resolve(__dirname,'../src/audio.js')],write:false,bundle:true,format:'iife',globalName:'gameAudio'})
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:module.outputFiles[0].text})
  const hz=48000
  const {raw,peak,rms}=await page.evaluate(async({hz,duration,cues,dry,dir})=>{
   const len=Math.round(hz*duration),ctx=new OfflineAudioContext(2,len,hz)
   const s=new gameAudio.Sound(ctx,11)
   for(const [at,key,x] of cues)if(key!=='bed'||!dry)s.fx({type:'willow',key,c:2,targetC:0,x:x*dir,dir},at)
   const audio=await ctx.startRendering()
   const l=audio.getChannelData(0),r=audio.getChannelData(1)
   const pcm=new Int16Array(2*len)
   let peak=0,sum=0
   for(let i=0;i<len;i++){
    const fade=Math.min(1,(len-1-i)/(.088*hz))
    const a=l[i]*fade,b=r[i]*fade
    peak=Math.max(peak,Math.abs(a),Math.abs(b));sum+=a*a+b*b
    pcm[2*i]=Math.round(a*32767);pcm[2*i+1]=Math.round(b*32767)
   }
   const bytes=new Uint8Array(pcm.buffer)
   let raw=''
   for(let i=0;i<bytes.length;i+=24576)raw+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))
   return {raw,peak,rms:Math.sqrt(sum/(len*2))}
  },{hz,duration,cues,dry,dir})
  const payload=Buffer.from(raw,'base64')
  if(payload.length!==Math.round(hz*duration)*4||!(rms>.01&&peak<.98))throw Error('Invalid audio render')
  writeWav(file,payload,hz)
  console.log(file,duration.toFixed(2)+'s',hz+' Hz stereo / peak',(20*Math.log10(peak)).toFixed(2),'dBFS / RMS',(20*Math.log10(rms)).toFixed(2),'dBFS')
 }finally{await browser.close()}
}
if(require.main===module){
 const args=process.argv.slice(2)
 render(args.find(s=>!s.startsWith('--'))||'/tmp/daiyu-1v1.wav',args.includes('--dry'),args.includes('--mirror')?-1:1)
  .catch(e=>{console.error(e);process.exitCode=1})
}
module.exports={cues,duration,render,writeWav}
