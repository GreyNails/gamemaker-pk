const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
 const page=await b.newPage({viewport:{width:1366,height:768}})
 page.setDefaultTimeout(12000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,100))})
 const url=process.env.GAME_URL||pathToFileURL(path.resolve('Rift-Rumble.html')).href
 const click=a=>page.locator('[data-do="'+a+'"]').first().evaluate(el=>el.click())
 const photo=async tag=>{if(process.env.W)await page.screenshot({path:path.join(process.env.W,'voice-'+tag+'.jpg'),quality:90,animations:'disabled'})}
 const ready=()=>page.waitForFunction(()=>document.querySelector('#takeNote')?.innerText.includes('秒'))
 try{
  await page.goto(url+'?voices=lin')
  await ready()
  assert.match(await page.locator('#recordWords').textContent(),/早知你来/)
  await click('hear')
  await page.waitForFunction(()=>document.querySelector('#listenNow').textContent==='停止')
  await photo('lin')
  let total=0,originals=0
  for(let j=0;j<8;j++){
   await click('role '+j)
   const count=await page.locator('.recordLine').count()
   assert.equal(count,[18,19,13,18,18,18,18,26][j])
   total+=count
   if(j>=4&&j<=6){
    assert.equal(await page.locator('.recordArt h3').textContent(),['诸葛亮','KUN','五五开'][j-4])
    const sources=await page.evaluate(()=>[...document.querySelectorAll('.recordLine')].map(button=>{
     button.click()
     return document.querySelector('#takeNote').textContent.split('　')[0]
    }))
    assert.equal(sources.filter(v=>v==='内置原声剪辑').length,3)
    assert.equal(sources.filter(v=>v==='内置合成配音').length,15)
    originals+=3
   }
   if(j===1)await photo('star')
   if(j===7)await photo('ref')
   assert(await page.evaluate(()=>[...document.querySelectorAll('.recordLine')].every(button=>{
    button.click()
    return document.querySelector('#recordWords').innerText===button.querySelector('span').innerText
   })))
  }
  assert.equal(originals,9)
  assert.equal(total,148)
  await click('role 7')
  const buf=Buffer.alloc(44+4800*2)
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8)
  buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22)
  buf.writeUInt32LE(24000,24);buf.writeUInt32LE(48000,28);buf.writeUInt16LE(2,32)
  buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(buf.length-44,40)
  for(let n=0;n<4800;n++)buf.writeInt16LE(Math.round(1200*Math.sin(n*.08)),44+2*n)
  await page.setInputFiles('#recordFile',{name:'check.wav',mimeType:'audio/wav',buffer:buf})
  const replaced=()=>page.waitForFunction(()=>document.querySelector('#takeNote').innerText.includes('本地录音'))
  await replaced()
  await page.goto(url+'?voices=ref')
  await ready();await replaced()
  assert.match(await page.locator('#takeNote').innerText(),/0.20/)
  await click('recordRestore')
  await page.waitForFunction(()=>document.querySelector('#takeNote').innerText.includes('内置'))
  await page.setViewportSize({width:375,height:780})
  await click('role 1')
  await photo('phone')
  assert(await page.evaluate(()=>{const e=document.querySelector('.library');return e.scrollWidth<=e.clientWidth+1}))
  await page.keyboard.press('Escape')
  assert(!await page.locator('.library').count())
  await click('options');await click('voices');await click('close')
  assert(await page.locator('.settingsGrid').count())
  assert.deepEqual(errors,[])
  console.log('148 lines, custom referee import, reload, restore, role switching, touch layout and return to settings passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
