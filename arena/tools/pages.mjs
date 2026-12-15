// Export a self-contained site to a fresh directory. No GitHub credentials
// or publish step are involved. Only assets used by the WebGL client and
// the 720p chapter player belong in this directory.
import {readFileSync,writeFileSync,lstatSync,readdirSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

if(!process.argv[2])throw Error('Usage: node tools/pages.mjs <empty output directory>')
const arena=fileURLToPath(new URL('../',import.meta.url))
const out=resolve(process.argv[2])
mkdirSync(out,{recursive:true})
assert(!lstatSync(out).isSymbolicLink()&&!readdirSync(out).length,'Use a new empty directory')
const read=name=>{
 const file=join(arena,name)
 assert(lstatSync(file).isFile(),'Expected a regular file: '+name)
 return readFileSync(file)
}
let bytes=0,count=0
function put(file,data){
 const length=Buffer.byteLength(data)
 assert(length<100*1024**2,file+' is too large for a Git blob')
 writeFileSync(join(out,file),data,{flag:'wx'})
 bytes+=length;count++
}
const stamp=b=>createHash('sha256').update(b).digest('hex').slice(0,12)
const js=read('dist/arena.js'),css=read('dist/style.css')
put('.nojekyll','')
put('arena.js',js)
put('style.css',css)
put('three-LICENSE.txt',read('dist/three-LICENSE.txt'))
for(const file of ['cinzel-OFL.txt','mashanzheng-OFL.txt'])put(file,read('fonts/'+file))
const media=[
 'cinzel.woff2','title.woff2','court.jpg','eclipse.webp','overtime.webp','reef.webp',
 ...['lin','iori','star','zhuge','cai','lu'].flatMap(id=>[id+'.webp',id+'.glb']),
 'star2.glb',...[0,1,2].map(n=>'stage'+n+'.jpg'),
 ...[3,5,6,8,11].map(n=>'guest'+n+'.webp')
]
mkdirSync(join(out,'media'))
for(const name of media)put('media/'+name,read('dist/media/'+name))

const mark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
 <rect width="96" height="96" rx="18" fill="#101114"/>
 <circle cx="48" cy="48" r="38" fill="none" stroke="#f2c979" stroke-width="2"/>
 <path fill="#f3dba7" d="M45 18a30 30 0 1 0 33 31A27 27 0 1 1 45 18"/>
 <path fill="#f7bd62" d="m58 8-6 24-22 25 18-7-10 33 29-44-18 6 8-13Z"/></svg>`
put('seal.svg',mark)
const head=`<meta name="theme-color" content="#101114">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="seal.svg" type="image/svg+xml">`
const boot=`<section id="rrBoot" role="status" aria-live="polite">
<div class="ring"></div>
<h1>次元擂台</h1>
<span id="rrWait">正在载入游戏</span>
<div id="rrRetry" hidden>连接中断　<button onclick="location.reload()">重新加载</button>　<a href="Theatre.html">观看招式</a></div>
<noscript>请启用 JavaScript 进入游戏</noscript>
</section>`
const bootStyle=`<style>
html{background:#090d11}
#rrBoot{position:fixed;inset:0;z-index:10000;background:radial-gradient(ellipse at 50% 43%,#29221b,#0a0e13 62%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#ead7b3;font:15px/1.6 serif;letter-spacing:.17em}
#rrBoot .ring{width:65px;height:65px;border:1px solid #b2844b;border-radius:50%;box-shadow:0 0 31px #f4a54630;position:relative}
#rrBoot .ring:before{content:"";position:absolute;inset:-4px;border:2px solid transparent;border-top-color:#f9db92;border-radius:50%;animation:arc 1.4s linear infinite}
#rrBoot h1{margin:.65em 0 .5em;font:normal clamp(30px,6vw,48px) serif;letter-spacing:.25em;padding-left:.25em}
#rrBoot span{color:#ac9e86;font-size:13px}
#rrBoot a,#rrBoot button{background:none;font:inherit;color:#ffe4ad;border:none;padding:8px;text-decoration:underline;cursor:pointer}
@keyframes arc{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#rrBoot .ring:before{animation:none}}
</style>`
const loader=`<script>
function rrFailed(){
 const node=document.getElementById('rrBoot')
 if(!node)return
 document.getElementById('rrWait').hidden=true
 document.getElementById('rrRetry').hidden=false
}
function rrLoaded(){document.getElementById('rrBoot')?.remove()}
setTimeout(rrFailed,35000)
</script>`
// Outside #app so the game's first-screen and no-WebGL logic see a clean mount.
const home=read('dist/index.html').toString()
 .replace('<link rel="stylesheet" href="style.css">',head+bootStyle+
  '<link rel="preload" href="media/eclipse.webp" as="image">'+
  '<link rel="stylesheet" href="style.css?v='+stamp(css)+'">')
 .replace('<script defer src="arena.js"></script>',loader+
  '<script defer src="arena.js?v='+stamp(js)+'" onload="rrLoaded()" onerror="rrFailed()"></script>')
 .replace('<body>','<body>'+boot)
assert(home.includes('id="rrBoot"')&&home.includes(stamp(js))&&home.includes(stamp(css)))
put('index.html',home)

// The LAN edition also offers source archives and high-resolution masters.
// Keep the web export usable without them, including when JS is disabled.
const film=read('Theatre.html').toString()
 .replace('</head>',head+'</head>')
 .replace(/<a class="offline"[^>]*>[^<]*<\/a>/,'')
 .replace(/<footer>.*?<\/footer>/,'<footer><span>实机录制　·　720p　·　60 帧　·　原声剪辑与合成配音</span><a href="All-Moves.mp4">首发 53 招</a><a href="Roster-Moves.mp4">新增 39 招</a></footer>')
 .replace('href="New-Moves.mp4">新招视频','href="All-Moves.mp4">首发合集')
 .replace('<button id="quality" title="切换视频清晰度">','<button id="quality" disabled title="网页版清晰度">')
 .replace("film.src=base+(hd?'-HD':'')+'.mp4'","film.src=base+'.mp4'")
assert(!/\.zip|(?:New-Moves|All-Moves-HD)\.mp4/.test(film),'Unexpected local-only links in the chapter player')
assert(film.includes('id="quality" disabled')&&film.includes("film.src=base+'.mp4'"))
put('Theatre.html',film)
put('All-Moves.mp4',read('All-Moves.mp4'))
put('Roster-Moves.mp4',read('Roster-Moves.mp4'))
put('robots.txt','User-agent: *\nDisallow: /\n')
console.log('Game site:',count,'files,',bytes,'bytes in',out)
