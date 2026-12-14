// Usage from arena/   node minitool/build.cjs WORK --prepare
// WORK is a build cache. Only the content of WORK/package is shipped.
const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const zlib = require('node:zlib')
const assert = require('node:assert/strict')
const arena = path.dirname(__dirname)
const options = process.argv.slice(3)
if (!process.argv[2]) throw Error('Specify a build workspace')
const work = path.resolve(process.argv[2]), cache = path.join(work,'offline')
const dest = path.join(work,'package')
const read = file => fs.readFileSync(file,'utf8')
const write = (file, value) => fs.writeFileSync(path.join(dest,file),value)
const raw = file => fs.readFileSync(path.join(cache,file))
const logo = path.join(arena,'../小红书小工具/次元擂台-Logo.png')
const nodes = (process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)
const {packVoice,expandVoice}=require('./voice-pack.cjs')

function replace(code, search, variant) {
  const next = code.replace(search, variant)
  assert.notEqual(next,code,'Port needs review. Could not locate ' + search)
  return next
}

const offline = {
  name:'rift-minitool',
  setup(build) {
    // Keep the original desktop code and installed dependencies untouched.
    // art.js shares a namespace. Limit it to the symbols actually used so
    // network loaders, video and XR are not pulled into the offline build.
    build.onResolve({filter:/^three$/},args=>{
      if (path.basename(args.importer) === 'art.js') return {path:'game-objects',namespace:'local-three'}
    })
    build.onLoad({filter:/.*/,namespace:'local-three'},()=>{
      const names = new Set()
      for(const dir of [path.join(arena,'src'),__dirname]) {
        for (const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js'))) {
          for (const m of read(path.join(dir,f)).matchAll(/\bT\.([\w$]+)/g)) names.add(m[1])
        }
      }
      const lib = path.join(path.dirname(require.resolve('three')), 'three.module.js')
      return {contents:'export {'+[...names].join(',')+'} from '+JSON.stringify(lib), loader:'js', resolveDir:__dirname}
    })
    build.onLoad({filter:/[/\\]src[/\\](voice-takes|calls)\.json$/},args=>{
      const clips=JSON.parse(read(args.path))
      for(const name of Object.keys(clips))clips[name]=packVoice(clips[name])
      return {contents:JSON.stringify(clips),loader:'json'}
    })
    build.onLoad({filter:/[/\\]src[/\\](actors|scene|court|voice|titles|audio|cinema|flourish|director|feature|presence|perform)\.js$/}, args=>{
      let s = read(args.path)
      // Older Android WebViews support WebGL 2 but not Array.prototype.at.
      s=s.replace(/(\w+)\.at\(-1\)/g,'$1[$1.length-1]').replace('s.hits?.at(-1)','s.hits?.[s.hits.length-1]')
      switch (path.basename(args.path)) {
        case 'actors.js':
          s = replace(s, "import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'", "import {loadRig} from '../minitool/rig.js'")
          s = replace(s, 'const loader=new GLTFLoader,models={}', 'const models={}')
          s = replace(s, "loader.loadAsync(asset('./media/'+id+'.glb'))", 'loadRig(id)')
          break
        case 'court.js':
          s = replace(s, './media/court.jpg', './media/court.webp')
          break
        case 'cinema.js':
          // A portrait dolly around the eye line would put a low-angle
          // camera under the floor. Preserve the original elevation instead.
          s = replace(s,'scale=Math.max(1,1.58/cam.aspect)',
            'scale=Math.max(1,Math.min(2.3,([1.46,1.04,1.08,1.05,1.29,1.27,1.13,1.46,1.27,1.07,1.39][shot]||1.4)/cam.aspect))')
          s = replace(s, 'cam.position.sub(target).multiplyScalar(scale).add(target)',
            'cam.position.sub(target).multiplyScalar(scale).add(target);cam.position.y=Math.max(.195,y+shake+.25*(scale-1))')
          break
        case 'flourish.js':
          s = replace(s, 'ratio=Math.max(1,1.58/cam.aspect)', 'ratio=Math.max(1,(change?1.32:1.08)/cam.aspect)')
          break
        case 'director.js':
          s = replace(s, 'if(!wide)span*=Math.max(1,1.38/aspect)', 'if(!wide)span*=Math.max(1,1.14/aspect)')
          break
        case 'scene.js':
          s = "import {makeRenderer} from '../minitool/software.js'\n"+s
          s = replace(s, "this.web=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})",
            'this.web=makeRenderer(canvas,T.WebGLRenderer)')
          s = replace(s, 'this.lens=new Lens(this.web)', 'this.lens=this.web.software?this.web:new Lens(this.web)')
          s = replace(s, 'const environment=k===0?', 'const environment=this.web.software?await this.web.environment(k):k===0?')
          s = replace(s, 'this.lens.render(s,cam,rig,!this.low)', 'this.lens.render(s,cam,rig,!this.low,f,this)')
          s = replace(s, 'const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio,1.67,(this.low?1180:1950)/w)',
            'const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight),p=Math.min(devicePixelRatio||1,this.low?1.48:2.25,Math.sqrt((this.low?470000:1050000)/(w*h)))')
          s = replace(s, 'sh.mapSize.set(1536,1536)', 'sh.mapSize.set(768,768)')
          s = replace(s, 'this.web.setPixelRatio(p)', 'this.web.shadowMap.enabled=!this.low;this.web.setPixelRatio(p)')
          s = replace(s, 'this.lens.resize()', 'if(!this.low)this.lens.resize()')
          break
        case 'voice.js':
          s = replace(s,'this.ready=loadRecordings(sound.ctx)','this.ready=Promise.resolve()')
          s = replace(s,'for(let i=0;i<a.length;i++)a[i]=table[raw.charCodeAt(i)]',
            ';('+expandVoice.toString()+')(raw,a,table)')
          break
        case 'audio.js':
          s = replace(s,'new AudioContext(', 'new (window.AudioContext||window.webkitAudioContext)(')
          break
        case 'titles.js':
          // The player answers in one touchable HTML panel. Preserve the
          // drawn panel during demonstrations, CPU turns and answer review.
          s = replace(s,'const card=s.quiz,n=s.n','const card=s.quiz,n=s.n\n if(!show&&!card.pick&&n<=examEnd&&(f.cfg.practice||!f.players[s.j].slot.cpu))return')
          s = replace(s,'Math.min(W/638,H/660)','Math.min(W/638,H/460)')
          s = replace(s,'Math.min(H/720,W/780)','Math.min(H/511,W/585)')
          break
      }
      return {contents:s,loader:'js'}
    })
    build.onLoad({filter:/[/\\]three[/\\]build[/\\]three\.(core|module)\.js$/}, args=>{
      let s=read(args.path)
      if (args.path.endsWith('three.core.js')) {
        s=replace(s,"document.createElementNS( 'http://www.w3.org/1999/xhtml', name )","document.createElement( name )")
      } else {
        // The WebView owns the display. There is no XR session or auxiliary canvas thread.
        s=replace(s,'new WebXRManager( _this, _gl )','{enabled:false,isPresenting:false,getEnvironmentBlendMode(){return null},addEventListener(){},removeEventListener(){},dispose(){},setAnimationLoop(){}}')
        s=replace(s,/let useOffscreenCanvas = false;[\s\S]*?\n\s*function resizeImage\(/,
          "function createCanvas(width,height){const c=createElementNS('canvas');c.width=width;c.height=height;return c}\nfunction resizeImage(")
      }
      return {contents:s,loader:'js'}
    })
  }
}

async function bundle(file, outfile) {
  await esbuild.build({
    entryPoints:[path.join(__dirname,file)], outfile, bundle:true, format:'iife', platform:'browser',
    nodePaths:nodes, target:'es2020', legalComments:'none', minify:true,
    charset:'utf8', plugins:[offline], treeShaking:true,logLevel:'warning'
  })
  const js=read(outfile)
  console.log(path.basename(outfile),Buffer.byteLength(js),'bytes, deflate',zlib.deflateRawSync(js,{level:9}).length)
}
async function build() {
  fs.mkdirSync(path.join(dest,'media'), {recursive:true})
  if(options.includes('--prepare') || !fs.existsSync(path.join(cache,'fighters.js'))) await require('./prepare.cjs')(cache,logo)
  if (!options.includes('--code')) {
    const art={}
    for (const name of fs.readdirSync(path.join(cache,'media')).sort()) {
      const local='media/'+name
      const buffer=raw(local)
      // WebGL images must also work in a WebView with opaque local file origins.
      if (/^(?:iori|lin|star|zhuge|cai|lu)\.webp$/.test(name)) continue
      if (/-(?:color|surface|normal|card)\.webp$|^(?:court|reef|overtime)\.webp$/.test(name)) {
        art['./'+local]='data:image/webp;base64,'+buffer.toString('base64')
      } else write(local, buffer)
    }
    write('maps.js', 'window.rrMedia='+JSON.stringify(art)+';\n')
    write('fighters.js',raw('fighters.js'))
    const credits={}
    for(const f of ['dist/three-LICENSE.txt','fonts/cinzel-OFL.txt','fonts/mashanzheng-OFL.txt']) {
      credits[path.basename(f,'.txt')] = read(path.join(arena,f))
    }
    write('licenses.json',JSON.stringify(credits,null,2))
  }
  if(options.includes('--portraits')) {
    await bundle('portraits.js',path.join(work,'portraits.js'))
    return
  }
  for (const id of require('./lod.cjs').ids) {
    if(!fs.existsSync(path.join(cache,'media',id+'-card.webp')))
      throw Error('Missing portrait for '+id+'. Build from scratch using node minitool/release.cjs.')
  }
  for (const file of ['index.html','style.css']) write(file, read(path.join(__dirname,file)))
  await bundle('app.js',path.join(dest,'game.js'))
}
build().catch(e=>{console.error(e);process.exitCode=1})
