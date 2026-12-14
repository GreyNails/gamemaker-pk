// Check every recruit with the actual WebGL renderer. Set RR_STILLS for
// optional stills of each cue, and MIRROR=1 to swap the starting side.
const {chromium}=require('playwright'),fs=require('node:fs'),p=require('node:path')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const {acts}=await import('../src/demonstration.js')
 const dir=process.env.RR_STILLS
 if(dir)fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-proxy-server']})
 try{
  const errors=[],viewport={width:Number(process.env.VIEW_W||960),height:Number(process.env.VIEW_H||540)}
  const page=await browser.newPage({viewport})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,180));console.log(errors.at(-1))}})
  const url=process.env.GAME_URL||pathToFileURL(p.resolve('Rift-Rumble.html')).href
  await page.goto(url+'?record=1&preview=zhuge&move=0'+(process.env.MIRROR?'&side=2':''))
  await page.waitForFunction(()=>window.renderMove!==undefined,undefined,{timeout:45000})
  let done=0
  for(const a of acts.filter(a=>a.c>=3&&(!process.env.PICKS||process.env.PICKS.split(',').includes(String(a.index))))){
   const shots=a.extra?[.09,.27,.476,.629,.732,.83].map(f=>Math.floor(a.contact+a.extra.frames*f)):
    [[17,20,27,50,70],[44,62,69,80],[18,27,36,45],[16,24,30,37],[15,20,32,42],[20,28,35,44],[27,55,87,96,103,114,125,137,148]][a.k]
   const data=await page.evaluate(async({i,shots,end,save})=>{
    try{
     await chooseMove(i)
     const frames=[]
     for(const k of shots){
      const result=renderMove(k,save)
      if(save)frames.push(result)
      const stats=moveStats()
      if(stats.gl||!stats.renderer.triangles)throw Error(k+' '+JSON.stringify(stats))
     }
     renderMove(end,false)
     return {frames,ok:moveStats().damage}
    }catch(e){throw Error('Act '+i+' '+e.stack)}
   },{i:a.index,shots,end:a.frames-1,save:!!dir})
   assert(data.ok>0,a.name)
   if(dir)data.frames.forEach((img,j)=>fs.writeFileSync(p.join(dir,a.index+'-'+j+'.jpg'),Buffer.from(img,'base64')))
   console.log(a.index,a.name,data.ok);done++
  }
  assert.deepEqual(errors,[])
  console.log(done,'recruits rendered without script or GPU errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
