const {chromium}=require('playwright')
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const dir=path.resolve(process.argv[2])
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage()
    page.on('pageerror',e=>console.error(e))
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
    fs.writeFileSync(path.join(dir,'studio.html'),'<meta charset=UTF-8><script src="./package/fighters.js"></script><script src="./package/maps.js"></script><script src="./portraits.js"></script>')
    await page.goto(pathToFileURL(path.join(dir,'studio.html')).href)
    for (const [i,id] of ['iori','star','lin','star2','zhuge'].entries()){
      const blob=Buffer.from(await page.evaluate(async n=>{try{return await window.shoot(n)}catch(e){throw Error([e.message,e.type,e.target?.src?.slice(0,70),e.stack].join(' '))}},i),'base64')
      const file=path.join(dir,'offline/media/'+id+'-card.webp')
      execFileSync('ffmpeg',['-v','error','-y','-i','pipe:0','-vf','scale=552:672:flags=lanczos','-frames:v','1','-c:v','libwebp','-quality','89',file],{input:blob})
      console.log(id,fs.statSync(file).size)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
