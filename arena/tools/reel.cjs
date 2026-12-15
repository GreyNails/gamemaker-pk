// Capture the in-engine gallery at 30 or 60 fps, using parallel Chromium instances by chapter.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs')
const folder=path.resolve(process.argv[2]||'reel'),width=Number(process.env.WIDTH||1280)
const height=Math.round(width*9/16),fps=Number(process.env.FPS||30)
if(![30,60].includes(fps))throw Error('FPS must be 30 or 60')
const stride=60/fps
fs.mkdirSync(folder,{recursive:true})
function card(a,n){
 const layer=window.caption??=document.createElement('canvas')
 const scene=document.querySelector('#world')
 layer.width=scene.width;layer.height=scene.height
 const ctx=layer.getContext('2d')
 ctx.drawImage(scene,0,0);ctx.drawImage(document.querySelector('#fx'),0,0);ctx.scale(layer.width/1280,layer.height/720)
 const t=n/a.frames,accent=['#d19dfa','#8eedf1','#ffbdd0','#83f7cf','#ffab55','#73c8ff'][a.c]
 const shade=ctx.createLinearGradient(0,720,0,555)
 shade.addColorStop(0,'#030814ef');shade.addColorStop(.54,'#03081488');shade.addColorStop(1,'#03081400')
 ctx.fillStyle=shade;ctx.fillRect(0,555,1280,165)
 ctx.shadowColor='#030814';ctx.shadowBlur=9;ctx.fillStyle=a.powered?'#ffce7e':accent
 ctx.font='700 17px "Noto Sans CJK SC",sans-serif'
 ctx.fillText(a.fighter+'    /    '+a.label+(a.extra?'    ·    '+a.extra.type:''),49,625)
 ctx.fillStyle='#fff1d9';ctx.font='900 38px "Noto Serif CJK SC",serif'
 ctx.fillText(a.name,46,674)
 ctx.textAlign='right';ctx.font='bold 20px "Noto Sans CJK SC",sans-serif'
 ctx.fillText(a.entry?'生命值 ≤ 50':a.input||(['J × 3','K　长按','L','→ ＋ L','↑ ＋ L','↓ ＋ L','U','','O','前 ＋ O','后 ＋ O','↑ ＋ O','↓ ＋ O','起跳后 O'][a.k]),1230,668)
 ctx.font='bold 15px Arial';ctx.fillStyle='#f7dfaa'
 ctx.fillText(String(a.number).padStart(2,'0')+'    /    '+a.total,1230,633)
 ctx.shadowBlur=0
 ctx.fillStyle='#fff3da48';ctx.fillRect(48,695,1182,2)
 ctx.fillStyle=a.powered?'#ffce7e':accent;ctx.fillRect(48,695,1182*t,2)
 return layer.toDataURL('image/jpeg',.956).split(',')[1]
}
;(async()=>{
 const {acts,stageAct}=await import('../src/demonstration.js')
 // The original 53 chapters and the expansion are separate downloads.
 // Keep absolute chapter ids for the engine and local times for each MP4.
 const edits={
  spotlight:[67,77,74,76,78,64,63,65,62],
  signature:[62,75,91]
 }
 const cut=process.env.REEL_EDIT
 if(cut&&!Object.hasOwn(edits,cut))throw Error('REEL_EDIT must be spotlight or signature')
 const reel=cut?edits[cut].map(i=>acts[i]):acts.filter(a=>(a.c>=3)===!!process.env.RECRUITS)
 const events=[],times=[]
 let offset=0
 for(const a of reel){
  let n=0
  const {f,step}=stageAct(a,e=>events.push({at:(offset+n)/60,e}))
  if(cut==='spotlight'){
   if(a.c===4&&a.k===1)a.input='K  蓄力后松开'
   if(a.extra?.id==='buzzer')a.input='起跳 O · 入箱再按 O'
   if(a.extra?.id==='lanterns')a.input='对空 ↑ ＋ O'
   if(a.extra?.id==='bag')a.input='对方格挡时 ↓ ＋ O'
   if(a.extra?.id==='tipoff')a.input='对空 ↑ ＋ O'
  }
  a.offset=offset;a.total=reel.length;a.number=times.length+1
  times.push([a.index,offset/60,a.fighter,a.name])
  for(n=1;n<a.frames;n++)step(n)
  if(!a.entry&&f.players[0].total===0)throw Error('Missed '+a.name)
  offset+=a.frames
 }
 if(!process.env.NOMETA)fs.writeFileSync(path.join(folder,'events.json'),JSON.stringify({events,duration:offset/60,fps,cut}))
 if(!process.env.NOMETA)fs.writeFileSync(path.join(folder,'chapters.json'),JSON.stringify(times))
 console.log('frames',offset/stride,'duration',offset/60,'events',events.length)
 if(process.env.META)return
 const list=process.env.ACTS?process.env.ACTS.split(',').map(Number):reel.map(a=>a.index)
 if(!list.length||list.some(i=>!reel.includes(acts[i])))throw Error('Check ACTS and RECRUITS for this reel')
 const renderer=process.env.ARENA_GPU==='vulkan'?
  ['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--disable-features=UseSkiaRenderer','--disable-software-rasterizer','--enable-gpu','--ignore-gpu-blocklist']:
  ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--no-proxy-server',...renderer]})
 try{
  const page=await browser.newPage({viewport:{width,height}}),errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,580))})
  const url=process.env.GAME_URL||pathToFileURL(path.resolve('Rift-Rumble.html')).href
  await page.goto(url+acts[list[0]].query+'&record=1'+(process.env.SIDE==='2'?'&side=2':''))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:60000})
  await page.evaluate(fn=>{window.card=eval('('+fn+')')},card.toString())
  for(const index of list){
   const a=acts[index]
   await page.evaluate(i=>chooseMove(i),index)
   const proof=[58,70,35,24,21,32,99,46][a.k]
   const frames=process.env.PROOFS&&a.extra?[.127,.373,.561,.739,.819].map(t=>a.contact+Math.round(a.extra.frames*t)):process.env.PROOFS?Array.from(new Set([a.willow?70:a.k===6?46:a.entry?33:16,a.entry?54:proof,a.willow?348:a.k===6?108:a.entry?78:Math.min(a.frames-1,proof+15)])):Array.from({length:a.frames/stride},(_,i)=>i*stride)
   for(const n of frames){
    const file='frame-'+String(process.env.PROOFS?a.offset+n:(a.offset+n)/stride).padStart(5,'0')+'.jpg'
    if(process.env.RESUME&&fs.existsSync(path.join(folder,file))){
     if(n===frames.at(-1))await page.evaluate(n=>renderMove(n,false),n)
     continue
    }
    const jpeg=await page.evaluate(({a,n})=>{renderMove(n,false);return card(a,n)},{a,n})
    if(errors.length)throw Error(errors.join('\n'))
    fs.writeFileSync(path.join(folder,file),Buffer.from(jpeg,'base64'))
   }
   const stats=await page.evaluate(()=>moveStats())
   if(stats.gl||!process.env.PROOFS&&((!a.entry&&!stats.damage)||(a.entry||a.powered)&&stats.phase!==2))throw Error(JSON.stringify(stats))
   console.log(a.index,a.name,stats.phase,stats.damage,stats.count)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
