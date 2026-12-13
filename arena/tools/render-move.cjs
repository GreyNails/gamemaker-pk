// Capture actual simulation states. Run after building the standalone player.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
 try{
  const width=+(process.env.WIDTH||1280),out=process.argv[2]||'frames'
  const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)}})
  fs.mkdirSync(out,{recursive:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(String(e));console.log('error',String(e).slice(-400))})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text().slice(-730))}})
  await page.goto((process.env.GAME_URL||pathToFileURL(path.resolve('Rift-Rumble.html')).href)+'?preview=lin&record=1'+(process.env.STAR?'&vs=star':''))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const fps=+(process.env.FPS||60),first=+(process.env.FIRST||0),last=+(process.env.LAST||455)
  if(![30,60].includes(fps)||first<0||last>455||last<first)throw Error('Use 30/60 FPS and frames 0..455')
  const picks=process.env.FRAMES?process.env.FRAMES.split(',').map(Number):Array.from({length:Math.floor((last-first)*fps/60)+1},(_,i)=>first+i*(60/fps))
  for(const n of picks){
   const jpg=await page.evaluate(n=>renderMove(n),n)
   if(jpg.length<5000)throw Error('Missing image '+n)
   fs.writeFileSync(path.join(out,'frame-'+String(n).padStart(3,'0')+'.jpg'),Buffer.from(jpg,'base64'))
   if(n%40===0||n===picks.at(-1))console.log(n,await page.evaluate(()=>moveStats()))
   if(errors.length)throw Error(errors.length+' renderer errors')
  }
 }finally{await browser.close()}
})()
