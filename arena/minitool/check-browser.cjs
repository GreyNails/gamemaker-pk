// End-to-end tests for the release files, with no internet access or game debug hooks.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const root=path.resolve(process.argv[2]||'package'),out=path.resolve(process.argv[3]||'screens')
const suite=process.argv[4]||'gallery', [width,height]=(process.argv[5]||'390x844').split('x').map(Number)
const csp=["default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "connect-src 'none'", "font-src 'self'", "media-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "worker-src 'none'"].join('; ')
const origin='https://minitool.test/'
async function main(){
 const {acts}=await import('../src/demonstration.js')
 const renderer=process.env.ARENA_GPU==='vulkan'&&!process.env.CPU_ONLY?
   ['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--disable-features=UseSkiaRenderer','--disable-software-rasterizer','--enable-gpu','--ignore-gpu-blocklist']:
   ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
 const browser=await chromium.launch({executablePath:process.env.PW_BIN,args:['--use-gl=angle','--no-proxy-server',...renderer]})
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const issues=[],files=new Set()
 const log=(...a)=>console.log(...a)
 fs.mkdirSync(out,{recursive:true})
 page.on('pageerror',e=>{console.error(e.stack?.slice(0,580));issues.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){issues.push(m.text().slice(0,190));console.log('Error',issues.at(-1))}})
 page.on('requestfailed',req=>issues.push('request failed '+req.url().slice(0,100)))
 const shot=async (name,selector)=>{await page.waitForTimeout(110);await (selector?page.locator(selector):page).screenshot({path:path.join(out,name+'.png'),timeout:5500})}
 const tap=async name=>{await page.locator(`[data-cmd="${name}"]`).last().tap({timeout:6900})}
 const ready=async()=>{await page.waitForSelector('#shade',{state:'hidden',timeout:40000});await page.waitForTimeout(80);assert.equal(await page.locator('.panel').count(),0)}
 const seek=async pos=>{await page.locator('#seek').evaluate((el,p)=>{el.value=p>1?p:Math.round(Number(el.max)*p);el.dispatchEvent(new Event('input'))},pos)}
 try{
 await page.route('**/*',async route=>{
   const url=route.request().url()
   if(process.env.FILE&&url.startsWith('file:'))return route.continue()
   if(url.startsWith(origin)){
     const name=decodeURIComponent(new URL(url).pathname.slice(1))
     if(name==='favicon.ico')return route.fulfill({status:204})
     const local=path.join(root,name)
     if(local.startsWith(root+path.sep)&&fs.existsSync(local)&&fs.statSync(local).isFile()){
       files.add(name)
       return route.fulfill({path:local,headers:{'Content-Security-Policy':csp}})
     }
   }
   issues.push('unexpected request '+url.slice(0,160))
   return route.abort()
 })
 await page.addInitScript(()=>{
   window.denied=[]
   document.addEventListener('securitypolicyviolation',e=>window.denied.push(e.effectiveDirective+' '+e.blockedURI.slice(0,150)))
 })
 if(process.env.NATIVE)await page.addInitScript(deny=>{
   window.calls=[]
   window.xhs={miniTool:{
     writeTempFile:async({data})=>{
       window.calls.push(['write',data.slice(0,24),data.length])
       return {filePath:'xhsfile://test/report.jpg'}
     },
     saveImageToPhotosAlbum:async({filePath})=>{
       window.calls.push(['save',filePath])
       if(deny)throw Error('permission denied')
       return {}
     }
   }}
 },process.env.NATIVE==='deny')
 if(process.env.CPU_ONLY)await page.addInitScript(()=>{
   const base=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){
     return type.startsWith('webgl')?null:base.call(this,type,...args)
   }
 })
 if(process.env.FAST)await page.addInitScript(()=>{
   let t=performance.now()
   const frame=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=cb=>frame(()=>cb(t+=80))
 })
 // Slow software rendering can deliver a jump and a shot twelve ticks
 // apart even on consecutive touch events. Control the clock just for
 // the two touches and let the game run normally during the vote.
 if(['drills','ballot'].includes(suite))await page.addInitScript(()=>{
   const frame=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=cb=>frame(t=>cb(window.testFrame??t))
 })
 await page.goto(process.env.FILE?pathToFileURL(path.join(root,'index.html')).href:origin+'index.html')
 await page.waitForSelector('body[data-ready]',{state:'attached',timeout:6500})
 await page.waitForTimeout(420)
 if(suite==='gallery'){
   await tap('library')
   await tap('movie 0')
   const rows=[]
   for(let i=0;i<acts.length;i++){
     if(i)await tap('next')
     await ready()
     assert.equal(await page.locator('.film').count(),1)
     const title=await page.locator('.film header').innerText()
     assert.ok(title.includes((i+1)+' / '+acts.length),title)
     rows.push(title)
     await seek(i===6?204:.47)
     await shot(String(i).padStart(2,'0'),'#viewport')
     if(i===6)await shot('willow')
     await seek(.91)
     if(i%7===6||i===acts.length-1)log('playback & seek',i+1,'/ '+acts.length,title.split('\n').at(-1))
     if(issues.length)break
   }
   assert.equal(new Set(rows).size,acts.length)
   fs.writeFileSync(path.join(out,'moves.txt'),rows.map(t=>t.replace(/\n/g,' ')).join('\n')+'\n')
   await tap('next');await ready()
   await tap('mirror');await tap('speed');await seek(.53);await shot('mirrored')
   await tap('prev');await ready()
   await tap('try');await ready();await shot('exercise')
 }else if(suite==='drills'||suite==='ballot'){
   const ballot=suite==='ballot'
   await tap('library')
   if(ballot)await tap('tab cai')
   await tap(ballot?'movie 78':'movie 29');await ready()
   const session=await page.context().newCDPSession(page)
   const touch=async(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
   const point=async (id,sel,[dx,dy]=[0,0])=>{
     const {x,y,width:w,height:h}=await page.locator(sel).boundingBox()
     return {id,x:Math.round(x+w*(.5+dx*.33)),y:Math.round(y+h*(.5+dy*.33)),radiusX:4,radiusY:4,force:1}
   }
   const dirs=[[0,0],[1,0],[-1,0],[0,-1],[0,1]]
   let selected=ballot?78:29
   for(const {index:idx,k,extra} of acts.filter(a=>a.extra&&(!ballot||a.index===78))){
     while(selected<idx){await tap('next');await ready();selected++}
     const mirror=idx>=34&&idx<39
     if(idx===34||idx===39)await tap('mirror')
     if(idx===51)await page.setViewportSize({width:Math.max(width,height),height:Math.min(width,height)})
     if(idx===52)await page.setViewportSize({width:Math.min(width,height),height:Math.max(width,height)})
     await tap('try');await ready()
     const button=await point(2,'.p0 .trick'),points=[button]
     if(k!==13){
       const [dx,dy]=dirs[k-8]
       if(dx||dy)points.unshift(await point(1,'.p0 .stick',[mirror?-dx:dx,dy]))
     }else{
       if(extra.id==='buzzer')await page.evaluate(()=>new Promise(done=>requestAnimationFrame(t=>{window.testFrame=t;done()})))
       await touch('touchStart',[await point(1,'.p0 .jump')])
       await touch('touchEnd',[])
       if(extra.id==='buzzer')await page.evaluate(()=>new Promise(done=>{
         window.testFrame+=83
         requestAnimationFrame(()=>{window.testFrame+=67;requestAnimationFrame(()=>done())})
       }))
       else await page.waitForTimeout(process.env.FAST?57:270)
     }
     await touch('touchStart',points);await touch('touchEnd',[])
     if(extra.id==='buzzer'){
       // Stop at the first gold frame. CDP can spend the whole input
       // window waiting for a software-rendered frame to reach the host.
       await page.evaluate(()=>new Promise((done,fail)=>{
         delete window.testFrame
         const timeout=setTimeout(()=>fail(Error('No ballot window')),9000)
         const wait=t=>{
           if(!document.querySelector('.p0 .trick.vote')){requestAnimationFrame(wait);return}
           window.testFrame=t;clearTimeout(timeout);done()
         }
         requestAnimationFrame(wait)
       }))
       await touch('touchStart',[button]);await touch('touchEnd',[])
       await page.evaluate(()=>{delete window.testFrame})
       await page.waitForFunction(()=>document.querySelector('.hintRight')?.textContent==='补票成功',undefined,{timeout:5000})
     }
     if(extra.id==='quiz'){
       await page.waitForSelector('[data-answer="right"]',{timeout:9000})
       if(!process.env.FAST)await shot('quiz-'+idx)
       const targets=await page.locator('[data-answer]').evaluateAll(nodes=>nodes.map(b=>{
           const r=b.getBoundingClientRect()
           const x=r.x+r.width*.5,y=r.y+r.height*.5
           return document.elementFromPoint(x,y)===b?{x,y,id:3}:null
         }))
       assert.ok(targets.length===2&&targets.every(Boolean),'answer panel obscured')
       // Use a single physical touch, just like the attack keys. The quiz
       // removes both buttons immediately after it receives pointerdown.
       await touch('touchStart',[targets[1]]);await touch('touchEnd',[])
     }
     await page.waitForSelector('.panel h2',{timeout:13000})
     const name=await page.locator('.panel .stack h3').innerText()
     assert.equal(await page.locator('.panel h2').innerText(),'命中！',idx+' '+name+' '+await page.locator('.stack').innerText())
     if(extra.id==='buzzer')assert.match(await page.locator('.stack').innerText(),/补票成功 · 得票 \+5/)
     if(extra.id==='quiz')assert.doesNotMatch(await page.locator('.stack').innerText(),/交白卷/)
     log(idx+1,name,(await page.locator('.panel p').first().innerText()).trim())
     await tap('returnFilm');await ready()
   }
 }else if(suite==='recruits'){
   const {roster}=await import('../src/data.js')
   const checkBounds=async selector=>{
    const problems=await page.locator(selector).evaluateAll(btns=>btns.flatMap(b=>{
     const {x,y,width,height}=b.getBoundingClientRect()
     return x<-.5||y<-.5||x+width>innerWidth+.7||y+height>innerHeight+.7||height<26||width<32?
      [[b.dataset.cmd,x,y,width,height]]:[]
    }))
    assert.deepEqual(problems,[],selector)
   }
   await tap('enter pair')
   assert.equal(await page.locator('.tiles .tile').count(),6)
   for(const c of [3,4,5]){
    await tap('choose '+c)
    assert.equal(await page.locator('.hero.armed b').innerText(),roster[c].name)
    await page.waitForFunction(()=>[...document.querySelectorAll('.pick img')].every(i=>i.naturalWidth))
    if(roster[c].avatar)assert.ok((await page.locator('.hero.armed .name p').innerText()).includes(roster[c].avatar))
   }
   await tap('choose 3');await tap('confirm');await tap('choose 5')
   for(const [w,h] of [[320,568],[375,667],[390,844],[568,320],[844,390],[width,height]]){
    await page.setViewportSize({width:w,height:h})
    await page.waitForTimeout(271)
    await checkBounds('.tile,.shuffle,[data-cmd="confirm"],.hero')
    await shot('pick-'+w)
   }
   await tap('manual')
   for(const id of ['zhuge','cai','lu']){
    await tap('tab '+id)
    assert.equal(await page.locator('.rowAct').count(),13)
   }
   await tap('close');await tap('confirm')
   await tap('stage 2');await tap('best 0');await tap('start');await ready()
   await page.waitForFunction(()=>Number(document.querySelector('#time').textContent)<90,{},{timeout:19000})
   assert.deepEqual(await page.locator('.fighter .who b').allTextContents(),[roster[3].name,roster[5].name])
   await shot('pair')
   await page.locator('.p0 .trick').tap()
   await page.waitForTimeout(790);await shot('fleet')
   await tap('pause');await tap('manual');await tap('tab cai')
   await shot('commands')
   await tap('close');await tap('home');await tap('library')
   for(const [id,n] of [['zhuge',60],['cai',78],['lu',91]]){
    await tap('tab '+id)
    await checkBounds('.tabs button')
    assert.equal(await page.locator('.rowAct').count(),13)
    await shot('library-'+id)
    await tap('movie '+n);await ready();await seek(.551);await shot('clip-'+id)
    await tap('back')
   }
   await tap('back');await page.reload();await page.waitForSelector('.baseline')
   await tap('enter pair')
   assert.deepEqual(await page.locator('.hero b').allTextContents(),[roster[3].name,roster[5].name])
 }else if(suite==='round'){
   await tap('enter solo')
   if(process.env.RECRUITS)await tap('choose 4')
   await tap('confirm')
   if(process.env.RECRUITS)await tap('choose 5')
   await tap('confirm')
   await tap('stage 1');await tap('level 2')
   if(!process.env.FULL)await tap('best 0')
   else assert.ok(await page.locator('[data-cmd="best 1"]').evaluate(el=>el.classList.contains('chosen')))
   await tap('toggle hazards');await tap('toggle items')
   await tap('start');await ready()
   await page.waitForSelector('#time:not(:text-is("90"))',{timeout:20000})
   await page.locator('.p0 .trick').tap()
   await page.waitForTimeout(210)
   await shot('action')
   await page.waitForSelector('.result',{timeout:140000})
   await shot('result')
   log('result',await page.locator('.result').innerText())
   const score=(await page.locator('.result .matchTag em').innerText()).split('/').map(Number)
   assert.equal(Math.max(...score),process.env.FULL?2:1)
   await tap('report')
   await page.waitForFunction(()=>document.getElementById('poster')?.naturalHeight===1200,{},{timeout:7100})
   const uri=await page.locator('#poster').getAttribute('src')
   assert.ok(uri.startsWith('data:image/jpeg;base64,/9j/'))
   fs.writeFileSync(path.join(out,'report.jpg'),Buffer.from(uri.split(',')[1],'base64'))
   await shot('poster')
   if(process.env.NATIVE){
     assert.deepEqual(await page.evaluate(()=>window.calls),[])
     await tap('saveCard')
     const calls=await page.evaluate(()=>window.calls)
     log('mock album',calls)
     assert.deepEqual(calls,[['write',uri.slice(0,24),uri.length],['save','xhsfile://test/report.jpg']])
     const message=await page.locator('#toast').innerText()
     assert.match(message,process.env.NATIVE==='deny'?/未能保存/:/已保存/)
     assert.ok(await page.locator('.saveButton').isEnabled())
   }else{
     assert.equal(await page.locator('.saveButton').count(),0)
     assert.ok((await page.locator('.report p').innerText()).includes('截图'))
   }
   await tap('close');await tap('rematch');await ready()
   await tap('pause');await tap('reselect')
   await tap('back')
   await page.reload()
   await page.waitForSelector('.baseline')
   assert.match(await page.locator('.baseline').innerText(),/单人战绩/)
 }else if(suite==='touch'){
   await tap('sound')
   await tap('enter pair');await tap('confirm');await tap('confirm')
   await tap('stage 0');await tap('best 0');await tap('start');await ready()
   await page.waitForFunction(()=>Number(document.querySelector('#time').textContent)<90,{},{timeout:18000})
   const client=await page.context().newCDPSession(page)
   const touch=async(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   const position=async (id,sel,direction=0)=>{
     const {x,y,width:w,height:h}=await page.locator(sel).boundingBox()
     return {id,x:Math.round(x+w*(.5+direction*.34)),y:Math.round(y+h*.5),radiusX:4,radiusY:4,force:1}
   }
   const left=await position(1,'.p0 .stick',1), right=await position(2,'.p1 .stick',-1)
   const inputs=[left,right,await position(3,'.p0 .light'),await position(4,'.p1 .guard')]
   await touch('touchStart',inputs)
   await page.waitForTimeout(430)
   await shot('four')
   assert.equal(await page.locator('.stick.moving').count(),2)
   assert.equal(await page.locator('.cmd.pressed').count(),2)
   assert.equal(await page.locator('.p0 .stick').getAttribute('data-dir'),'right')
   assert.equal(await page.locator('.p1 .stick').getAttribute('data-dir'),'left')
   await touch('touchEnd',[])
   assert.equal(await page.locator('.stick.moving,.cmd.pressed').count(),0)
   await page.setViewportSize({width:height,height:width})
   await page.waitForTimeout(240)
   await touch('touchStart',[await position(1,'.p0 .trick'),await position(2,'.p1 .trick')])
   await page.waitForTimeout(135)
   await shot('twin')
   assert.equal(await page.locator('.cmd.trick.pressed').count(),2)
   await touch('touchCancel',[])
   assert.equal(await page.locator('.cmd.pressed').count(),0)
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await page.waitForSelector('.panel')
   const atPause=await page.locator('#time').innerText()
   await page.waitForTimeout(1100)
   assert.equal(await page.locator('#time').innerText(),atPause)
   await tap('settings')
   if(process.env.CPU_ONLY)assert.ok(await page.locator('[data-cmd="toggle quality"]').isDisabled())
   else await tap('toggle quality')
   await tap('toggle steady')
   await tap('close');await tap('resume')
   await page.waitForTimeout(300);await shot('high')
   await tap('pause');await tap('home')
   await page.setViewportSize({width,height})
   await tap('enter lab');await tap('choose 0');await tap('confirm');await tap('choose 2');await tap('confirm');await tap('stage 2')
   await tap('start');await ready()
   for(let k=0;k<5;k++)await tap('dummy')
   await tap('reset')
   await page.locator('.p0 .ult').tap()
   await page.waitForTimeout(1600)
   await shot('training')
   await tap('pause');await tap('home')
   await tap('library');await tap('tab lin');await tap('movie 29');await ready()
   await tap('try');await ready()
   await page.locator('.p0 .trick').tap()
   await page.waitForSelector('.panel h2',{timeout:18000})
   await shot('lesson')
   assert.equal(await page.locator('.panel h2').innerText(),'命中！')
   await tap('retry');await ready()
   await tap('back');await ready()
   await tap('back');await tap('back')
   await page.reload()
   await page.waitForSelector('.home')
   assert.equal(await page.locator('.soundToggle').getAttribute('aria-label'),'开启声音')
   await tap('settings')
   assert.equal(await page.locator('[data-cmd="toggle quality"]').getAttribute('aria-checked'),process.env.CPU_ONLY?'false':'true')
   await tap('toggle sound');await tap('close')
   log('touch, pause, rotate, muted play, quality, training, move drill & preferences ok')

 }else throw new Error('Unsupported test suite')
 issues.push(...await page.evaluate(()=>window.denied))
 log('checked:',suite,width,height,'files:',files.size,'issues:',issues.slice(0,3))
 assert.equal(issues.length,0)
 }catch(e){console.error(e.stack.slice(0,880));await shot('failure');process.exitCode=1}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
