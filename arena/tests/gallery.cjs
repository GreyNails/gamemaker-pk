const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const {acts,stageAct}=await import('../src/demonstration.js')
 assert.equal(acts.length,53)
 for(const entry of acts){
  const events=[]
  const {f,step}=stageAct(entry,e=>events.push(e))
  for(let i=1;i<entry.frames;i++)step(i)
  if(entry.willow){assert.equal(f.movie.n,455);step(456)}
  assert(!f.movie&&!f.intro&&!f.transform&&!f.cut,entry.name)
  assert(entry.entry?f.players[0].phase===2:f.players[0].total>0,entry.name)
  if(entry.k===0)assert.equal(events.filter(e=>e.type==='hit').length,3)
  if(entry.k===1)assert(events.some(e=>e.type==='cast'&&e.charged===1))
  if(entry.powered)assert(events.some(e=>(e.type==='hit'||e.type==='impactCut')&&e.sourcePhase===2))
 }
 const browser=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
 try{
  const page=await browser.newPage({viewport:{width:1160,height:700}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,250))})
  await page.addInitScript(()=>{
   let q=[],time=0
   window.requestAnimationFrame=f=>q.push(f)
   window.advance=n=>{for(let k=0;k<n;k++){const list=q;q=[];time=Math.max(performance.now(),time)+126;for(const fn of list)fn(time)}}
  })
  await page.goto((process.env.GAME_URL||pathToFileURL(path.resolve('Rift-Rumble.html')).href)+'?preview=star&move=7')
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:50000})
  const ready=async i=>{
   await page.waitForFunction(i=>!document.querySelector('#play').disabled&&document.querySelector('#technique').value===String(i),i,{polling:50,timeout:50000})
   assert.equal(await page.locator('.heading h2').textContent(),acts[i].name)
   assert.equal(await page.locator('#seek').getAttribute('max'),String(acts[i].frames-1))
  }
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const seek=n=>page.locator('#seek').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},n)
  const photo=async id=>{if(process.env.W)await page.screenshot({path:process.env.W+'/'+id+'.jpg',quality:92})}
  await ready(21);await seek(62);await photo('buff-review')
  await seek(12);await seek(38)
  await click('series');await page.evaluate(()=>advance(20));await ready(22)
  await click('series');await click('rate');await click('rate')
  await page.selectOption('#technique','28');await ready(28)
  await seek(56);await photo('strength')
  await page.selectOption('#performer','iori');await ready(7);await click('prev');await ready(6)
  await seek(67);await photo('daiyu')
  await page.selectOption('#performer','star');await ready(21)
  await page.setViewportSize({width:390,height:800});await seek(70);await photo('small-review')
  for(const id of ['next','performer','technique','leave','rate','voice','seek','series','boothBtn','flip']){
   const rect=await page.locator('#'+id).boundingBox()
   assert(rect&&rect.x>=0&&rect.x+rect.width<=391&&rect.y+rect.height<=801,id+' controls outside screen '+JSON.stringify(rect))
  }
  assert.deepEqual(errors,[])
  console.log('53 actual inputs, all 4 forms, cinematics, half-health transition, automatic continuation and mobile controls passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
