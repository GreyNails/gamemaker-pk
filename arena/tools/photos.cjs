const PW=require('playwright'),path=require('path')
;(async()=>{
 const browser=await PW.chromium.launch({executablePath:process.env.PW_BIN,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e));page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,620))})
 async function shot(q,width,height,name){
  await page.setViewportSize({width,height});await page.goto((process.env.PHOTOS_URL||'http://127.0.0.1:17531/')+'?'+q)
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  await page.screenshot({path:name,omitBackground:true,...(name.endsWith('jpg')?{quality:91}:{})});console.log(name)
 }
 if(process.env.W)await shot('stage=0',1280,720,process.env.W+'/test.jpg')
 if(!process.env.TEST_ONLY){
 for(let i=0;i<3;i++)await shot('stage='+i+'&empty',768,432,'dist/media/stage'+i+'.jpg')
 for(let i=3;i<6;i++)await shot('face='+i,570,670,'dist/media/'+(i===3?'beat':i===4?'sage':'monkey')+'.png')
 }
 }finally{await browser.close()}
})()
