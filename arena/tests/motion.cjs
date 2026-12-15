// Run from arena after npm run build. Optionally set GAME_URL, PW_BIN or
// MOTION_SHOTS for LAN playback, a local Chromium, or viewport captures.
const {chromium}=require('playwright'),{buildSync}=require('esbuild')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=process.env.MOTION_SHOTS
if(out)fs.mkdirSync(out,{recursive:true})
const code=buildSync({entryPoints:[path.join(__dirname,'motion-page.js')],write:false,bundle:true,format:'iife',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)}).outputFiles[0].text
const roll=[
 ['forward',[2,0,0],[0,5,11,18,24,28,33,38,41,46,55,68,82,87]],
 ['back',[0,2,0],[4,11,19,25,30,34,38,42,46,55,69,77,86,90]],
 ['sweep',[0,2,1],[5,11,15,21,26,32,36,42,49,53,60,65,72,85]],
 ['ko',[2,0,2],[5,11,14,21,27,33,37,40,45,51,59,72,96,112]],
 ['throwko',[1,0,0,1.12,2],[2,5,11,19,24,27,31,36,41,42,58,71,86,99]],
 ['charge',[0,1,1,1.37],[0,32,42,48,53,60,67,75,83,93,99,108,116,140]],
 ['forward',[0,1,2],[2,4,13,19,23,27,30,35,40,45,54,59,67,81]],
 ['back',[2,1,0,1,2],[2,4,13,19,23,27,30,35,40,45,54,59,67,81]],
 ['chain',[2,0,1,1.33],[0,4,8,11,16,20,24,27,30,34,41,52,60,83]],
 ['run',[0,1,2,3.5],[0,3,6,12,17,25,30,36,43,51,58,67,79,85]],
 ['guard',[1,2,0],[4,8,14,18,25,32,44,54,60,66,70,77,80,91]],
 ['idle',[2,1,2,2.85],[40,80]],
 ['boost',[0,1,1,2.75],[1,3,5,7,9,11,13,15]],
 ['sweep',[2,1,0,1.1,2],[11,18,22,28,31,34,40,46,49,54,59,64,69,76]],
 ['back',[2,0,0,1.03,1,-1],[10,22,29,35,41,52,76,89]],
 ['parry',[0,2,0,1.13],[3,5,9,12,17,25]],
 ['tech',[0,2,0,1.07],[4,8,10,15,19,21]],
 ['break',[1,2,0,1.07],[4,7,9,12,14,17,24,30]],
 ['run',[1,0,0,4],[0,4,7,12,19,26,32,40,47,53,61,69,74,80]],
 ['run',[2,0,0,4],[0,4,7,12,19,26,32,40,47,53,61,69,74,80]],
 ['run',[1,0,0,4,2],[0,4,7,12,19,26,32,40,47,53,61,69,74,80]],
 ...[0,1,2,3,4,5].map(c=>['willow',[2,c,0,3,c===1?2:1],[244,272,304,322,329,344,392,455,462,485,550]]),
 ...[0,1,2,3,4,5].map(c=>['air',[c,0,0,3],[4,12,16,26,35,42,50,59]]),
 ...[0,1,2,3,4,5].map(c=>['dash',[c,0,0,3],[4,8,12,14,18,21,26,33,42,53]]),
 ...[-1,1].flatMap(d=>[
  ['shoulder',[4,0,0,2.05,1,d],[4,8,15,19,22,30,34,41,45,51,57,61,62,70,82,94,105]],
  ['tap',[4,0,0,1.62,1,d],[2,5,8,11,12,18,25,35,44]]
 ]),
 ...[3,4,5].flatMap(c=>[
  ['run',[c,0,0,4],[0,4,7,12,19,26,32,40,47,53,61,69,74,80]],
  ['ko',[0,c,1,1.08,1,-1],[24,36,44,51,59,75,102]],
  ['throwko',[0,c,2,1.08,1,1],[19,25,32,46,56,73,105]],
  ['forward',[c,2,0,1.08],[0,5,11,18,24,28,33,38,41,46,55,68,82,87]]
 ]),
 ...[1,-1].flatMap(d=>[
  ['sweep',[0,1,1,1.08,1,d],[28,31,38,44,50,58,62,70,82]],
  ['ko',[0,1,1,1.08,2,d],[24,36,44,51,59,75,102]],
  ['throwko',[0,1,2,1.08,2,d],[19,25,32,46,56,73,105]]
 ])
]
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
function skating(all){
 const sliding=[]
 for(const joint of ['LeftFoot','RightFoot']){
  const ankle=Object.keys(all[0].a).find(k=>k.endsWith(joint))
  assert(ankle)
  const samples=all.map(s=>s.a[ankle])
  const ground=Math.min(...samples.map(v=>v[1]))
  for(const [lo,hi] of [[5,28],[45,77]]){
   for(let i=lo;i<hi;i++){
    const a=samples[i],b=samples[i+1]
    if(Math.max(a[1],b[1])-ground<=.009)sliding.push(Math.abs(a[0]-b[0]))
   }
  }
 }
 assert(sliding.length>=20)
 const average=sliding.reduce((n,d)=>n+d,0)/sliding.length
 console.log('Stance samples',sliding.length,'mean horizontal drift',(average*1000).toFixed(2),'mm')
 assert(average<.006,'planted ankle moved too far')
 assert(Math.max(...sliding)<.034,'plant discontinuity')
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.PW_BIN||undefined,args:['--no-proxy-server','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:832,height:468}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,100))})
  // Keep local GLB fetches same-origin without disabling browser file isolation.
  if(!process.env.GAME_URL)await p.route('https://motion.test/**',r=>{
   const file=new URL(r.request().url()).pathname.slice(1)
   return /^(index\.html|style\.css|media\/[\w.-]+)$/.test(file)?
    r.fulfill({path:path.resolve('dist',file)}):r.fulfill({status:204})
  })
  await p.route('**/arena.js',r=>r.fulfill({contentType:'application/javascript',body:code}))
  await p.goto(process.env.GAME_URL||'https://motion.test/index.html')
  let frames=0,fold=0,grip=0,contacts=0
  for(const [i,[kind,init,times]] of roll.entries()){
   const all=[]
   for(const at of times){
    const {stats,ground,img,gl}=await p.evaluate(opts=>window.motionTrial(opts),{kind,at,init:all.length?null:init,shot:!!out})
    assert.equal(gl,0,kind)
    if(ground){
     contacts++
     const last=stats.at(-1)
     assert(ground.min>=.0005&&ground.min<.049,'stage contact '+[i,at,ground.min])
     if(last.def&&last.down>.25){
      assert(ground.back<.025,'floating torso '+[i,at,ground.back])
      assert(ground.foot<.034,'floating heel '+[i,at,ground.foot])
     }
    }
    if(out)fs.writeFileSync(path.join(out,i+'-'+kind+'-'+at+'.jpg'),Buffer.from(img,'base64'))
    all.push(...stats)
   }
   for(const [n,frame] of all.entries()){
    frames++
    for(const key of ['a','b']){
     const r=frame[key],last=all[Math.max(0,n-1)][key]
     for(const point of Object.values(r))assert(point.every(Number.isFinite),'coordinate '+[i,n,key])
     assert(dist(r.head,last.head)<.5,'head jump '+[i,n,key])
     if(r.feather){
      const pin=Object.keys(r).find(k=>k.endsWith('RightHand'))
      assert(dist(r.feather,r[pin])<.17,'loose feather fan '+[i,n,key])
     }
     if(r.prop){
      const hand=Object.keys(r).find(k=>k.endsWith('RightHand'))
      grip=Math.max(grip,dist(r.prop,r[hand]))
      if(r.closure)fold=Math.max(fold,...r.closure)
     }
    }
   }
   const last=all.at(-1)
   if(kind==='shoulder'||kind==='tap'){
    const sign=init[5],charge=kind==='shoulder'
    const contact=all.find(frame=>frame.damage)
    assert(contact&&contact.damage===(charge?24:12))
    assert(Math.abs(contact.x[0]-contact.x[1])<.88,'shoulder out of reach')
    const a=contact.a
    const wrist=Math.max(sign*a.left[0],sign*a.right[0])
    assert(sign*a.shoulder[0]-wrist>.136,'wrist overtook shoulder')
    if(charge){
     const joint=side=>Object.keys(a).find(k=>k.endsWith(side+'Foot'))
     const leg=joint(sign===1?'Right':'Left')
     for(const {a} of all.slice(6,13)){
      assert(dist(a.left,a.right)>.26,'palms crossed during the turn')
      for(const hand of [a.left,a.right])assert(dist(hand,a.head)>.16,'hand too close to face')
     }
     assert(all[15].a[leg][1]-all[22].a[leg][1]>.42,'missing heel flick')
     assert(Math.abs(all[26].a[joint('Left')][0]-all[26].a[joint('Right')][0])>.87,'stance too narrow')
     for(const side of ['Left','Right']){
      const boot=joint(side)
      for(const s of all.slice(22,46))assert(dist(s.a[boot],all[22].a[boot])<.004,'sliding on charge')
     }
     const hips=Object.keys(a).find(k=>k.endsWith('Hips'))
     assert(all[36].a[hips][1]-all[30].a[hips][1]>.12,'missing hip dip')
     assert(all[36].a.head[1]-all[30].a.head[1]>.23,'missing rise on the second beat')
     assert(sign*(all[34].a.shoulder[0]-all[30].a.shoulder[0])>.19,'missing shoulder pop')
    }
   }
   if(kind==='run'){console.log('Run',init[0],init[4]||1);skating(all)}
   if(['throwko','ko','willow'].includes(kind)){
    assert(last.def&&last.states[1]==='down'&&last.down!=null)
    assert(last.b.head[1]<.82)
   }
   if(['parry','tech','guard'].includes(kind))assert.equal(last.damage,0)
   assert.deepEqual(errors,[])
  }
  assert(contacts>25,'missing surface samples')
  console.log(contacts,'skinned surface checks')
  assert(grip>.001&&grip<.175,'grip distance '+grip)
  assert(fold>.9&&fold<=1.01,'pleats '+fold)
  console.log(roll.length,'motions,',frames,'frames. Max wrist-to-pin',grip.toFixed(3),'m, fan closure',fold.toFixed(3))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
