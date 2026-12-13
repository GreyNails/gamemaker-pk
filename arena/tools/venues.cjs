// Render fresh scouting cards from the same 3D stages used in the match.
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const root=process.env.GAME_URL||pathToFileURL(path.resolve('dist/index.html')).href
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PW_BIN||undefined,
   args:['--no-proxy-server','--allow-file-access-from-files','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:888,height:500}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,270))})
  for(let i=0;i<3;i++){
   await page.goto(root+'?stage='+i+'&empty')
   await page.waitForSelector('body[data-ready="1"]',{timeout:30000})
   await page.screenshot({path:path.resolve('dist/media/stage'+i+'.jpg'),quality:90})
  }
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
})()
