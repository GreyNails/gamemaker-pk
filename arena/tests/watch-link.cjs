const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
 try{
  const url=process.env.GAME_URL
  if(!url)throw Error('Set GAME_URL to the address printed by serve.py')
  const page=await browser.newPage()
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('.theatreLink')
  for(const [width,height] of [[1440,900],[1024,760],[850,410],[766,500],[390,844],[320,600]]){
   await page.setViewportSize({width,height})
   for(const target of ['.theatreLink','.previewLink','.mast h1']){
    const r=await page.locator(target).boundingBox()
    assert(r.x>=0&&r.x+r.width<=width+1&&r.y>=0&&r.height>0&&r.y+r.height<=height+1,width+' / '+target+' '+JSON.stringify(r))
   }
   const rect=await page.locator('.mast h1').boundingBox()
   assert(rect.width>rect.height*2,width+' / header wraps')
   if(process.env.W)await page.screenshot({path:process.env.W+'/select-'+width+'.jpg',quality:89})
  }
  await page.click('.theatreLink')
  await page.waitForSelector('#card29')
  await page.click('#try')
  await page.waitForSelector('#drill')
  await page.goto(pathToFileURL(path.resolve('Rift-Rumble.html')).href)
  await page.waitForSelector('.previewLink')
  assert.equal(await page.locator('.theatreLink').count(),0)
  const fallback=await browser.newPage()
  await fallback.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:get.call(this,kind,...args)}
  })
  await fallback.goto(url+'?preview=iori&move=13')
  const link=await fallback.locator('.noRenderer a').getAttribute('href')
  assert.equal(link,'Theatre.html#iori-13')
  await fallback.click('.noRenderer button')
  await fallback.click('[data-do="role 1"]')
  assert.match(await fallback.locator('#recordWords').textContent(),/派大星/)
  await fallback.click('#listenNow')
  await fallback.waitForFunction(()=>document.getElementById('listenNow').textContent.includes('停止'))
  await fallback.keyboard.press('Escape')
  await fallback.goto(url+'?voices=ref')
  await fallback.waitForSelector('#recordWords')
  assert.equal(await fallback.locator('#recordWords').textContent(),'Fight!')
  await fallback.keyboard.press('Escape')
  await fallback.goto(url+'?preview=iori&move=13')
  await fallback.click('.noRenderer a')
  await fallback.waitForSelector('#card50[aria-current=true]')
  assert.deepEqual(errors,[])
  console.log('Game to watch page, practice, offline, screen widths and WebGL fallback passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,700),e.stack.split('\n').slice(-3));process.exitCode=1})
