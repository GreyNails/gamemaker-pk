import {booth} from './booth.js'
import {practice} from './practice.js'
import {muscleTips} from './repertoire.js'
import {tick} from './fight.js'
import {acts,getAct,stageAct} from './demonstration.js'
import {roster} from './data.js'
import {Sound} from './audio.js'
const style=`
#showcase{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;font-family:var(--serif);pointer-events:none}
#showcase button,#showcase input{pointer-events:auto}
#showcase header,#showcase footer{display:flex;width:100%;height:auto;gap:1.2em;padding:1.35rem 3.3vw;border:0;align-items:center;background:linear-gradient(#040d17eb,transparent);justify-content:space-between;transition:opacity .4s}
#showcase header h2{font-size:1.58rem;letter-spacing:.19em;color:#ffefd8;font-weight:700}
#showcase header p{font:700 .72rem Arial;letter-spacing:.34em;color:var(--gold);margin-bottom:.42em}
#showcase header button,#showcase footer button{font-size:1rem;font-weight:600;background:#04141790;color:#f6e7c7;border:1px solid #dfc89275;padding:.53em 1.1em;min-width:5.8em;white-space:nowrap}
#showcase button:hover,#showcase footer button:first-of-type{background:#edcf90;color:#07171a}
#showcase footer{padding-top:5.5rem;background:linear-gradient(transparent,#030d13ec)}
#showcase input{accent-color:#ffd5a1;width:100%;min-width:40px;cursor:pointer}
#showcase output{font:500 .98rem monospace;color:#ffdfb2;white-space:nowrap}
#showcase.quiet header,#showcase.quiet footer{opacity:0}
#showcase #still{align-self:center;position:absolute;bottom:16%;letter-spacing:.12em;background:linear-gradient(100deg,#f0cc88,#ffefd7,#d4aa70);box-shadow:0 1rem 4rem #170d00c9;padding:.81em 2em;color:#161617;font-size:1.32rem;border:1px solid #ffebbe;border-radius:.15em}
@media(max-width:700px){#showcase footer{gap:.4em}#showcase footer button{padding:.45em;min-width:3.6em}#showcase output{font-size:.86em}}
`
const picker=`
#showcase .pick{display:flex;gap:.58em;align-items:center}
#showcase select{max-width:18em;color:#fff1d6;border:1px solid #cda76173;background:#091520e6;border-radius:.18rem;font:600 1rem var(--serif);padding:.59em .8em;pointer-events:auto}
#showcase .pick button{min-width:2.35em;padding:.44em .67em}
#showcase .pick #series{min-width:4.45em;font-size:.95rem;letter-spacing:.08em}
#showcase .pick #series[aria-pressed=true]{background:#ffdfa4;color:#161623}
#showcase footer,#showcase header{gap:.95em}
#showcase output{font-size:.84rem;letter-spacing:.03em}
#showcase .heading{min-width:12.8em}
#showcase.quiet:focus-within header:has(select:focus-visible){opacity:1}
#showcase .pick select:focus{outline:1px solid #f4d592}
@media(max-width:900px){
 #showcase .heading{display:none}
 #showcase select{padding:.44em .4em;font-size:.91rem}
 #showcase header,#showcase footer{gap:.4em;padding-inline:2vw}
 #showcase .pick{gap:.3em;min-width:0}
 #showcase .pick select{min-width:0;text-overflow:ellipsis}
 #showcase header button,#showcase footer button{min-width:3em;padding:.43em}
 #showcase button#leave{font-size:.92rem}
}
@media(max-width:575px){
 #showcase header{flex-wrap:wrap}
 #showcase .pick{width:100%;display:grid;grid-template-columns:2.1em minmax(0,.84fr) minmax(0,1.27fr) 2.1em 3.7em 4.45em}
 #showcase select{max-width:100%;width:100%;font-size:12px}
 #showcase #leave{margin-left:auto}
 #showcase output{display:none}
 #showcase .pick button{min-width:1.75em;padding:.38em}
}
`
const settings=`#booth{pointer-events:auto;position:fixed;inset:0;margin:auto;width:min(92vw,27rem);max-height:90vh;overflow:auto;padding:1.8em;color:#f9ebd9;background:linear-gradient(130deg,#14352e,#101821);border:1px solid #dfbc7d;font-size:1.05rem;font-family:var(--serif)}
#booth::backdrop{background:#02050ba8;backdrop-filter:blur(4px)}
#booth form{float:right}
#booth form button{border:0;background:none;color:var(--gold);font-size:1.7em;min-width:1em}
#booth h3{font-size:1.61em;margin:.46em 0;letter-spacing:.07em}
#booth small{font:600 .75em Arial;color:var(--gold);letter-spacing:.21em}
#booth #script{font-size:1.12em;color:#f8d7ac;margin:.72em 0 1.16em}
#booth #toggleLine{display:flex;align-items:center;gap:2em;border-block:1px solid #ead6a72e;padding:.73em 0}
#booth label{display:flex;align-items:center;gap:.5em;cursor:pointer}
#booth label input{width:1.1em;height:1.1em;min-width:0}
#booth #takeState{font-size:.93em;margin:1.05em 0 .65em}
#booth .audioRow{display:flex;gap:.56em}
#booth .audioRow button{color:#ffeccc;background:#071814;border:1px solid #ba9059;flex:1;padding:.52em .29em;white-space:nowrap;font-size:.92em}
#booth .audioRow button:hover{background:#6c4630}
#booth .tip{font:.81em/1.64 sans-serif;color:#bebfbe;margin-top:1.2em}
#showcase footer #boothBtn{min-width:4.6em}
#showcase #flip[aria-pressed=true]{color:#161623;background:#ffe0ab}
#showcase #moveInfo{position:absolute;bottom:15.4%;align-self:center;text-align:center;color:#fae4be;font-size:1em;line-height:1.65;max-width:min(35em,91vw);padding:.49em 1.25em;background:linear-gradient(90deg,transparent,#051016da 12%,#051016da 88%,transparent);text-shadow:0 1px 3px #000}
#showcase #moveInfo b{display:block;font-size:1.14em}
#showcase #moveInfo i{color:#91f5e1;font-style:normal;padding-right:.85em}
#showcase #still:has(+ #moveInfo:not([hidden])){bottom:30%}
#showcase #still[hidden]+#moveInfo{display:none}
@media(max-width:780px){#showcase header{flex-wrap:wrap}#showcase header #leave{margin-left:auto}#showcase #flip{padding-inline:.31em}#showcase footer #boothBtn{min-width:3.2em}#showcase #moveInfo{font-size:.94em}}
@media(max-height:525px){#showcase #moveInfo{display:none}#showcase #still:has(+ #moveInfo:not([hidden])){bottom:23%}}
`
export async function preview(view,params){
 const $=s=>document.querySelector(s),capture=params.has('record'),alternate=params.get('vs')==='star'
 const sound=new Sound(null,11)
 let mirror=params.get('side')==='2'
 let demo,act=getAct(params),playing=false,speed=1,stamped=0,last=0,frame=0,quiet=0,busy=true,all=false
 document.body.className='previewing'
 $('#app').innerHTML='<style>'+style+picker+settings+'</style><div id="showcase"><header><div class="heading"><p></p><h2></h2></div><div class="pick"><button id="prev" aria-label="上一招">‹</button><select id="performer" aria-label="角色形态"><option value="lin">林黛玉</option><option value="iori">八神庵</option><option value="star">派大星</option><option value="star2">派大星 · 肌肉</option><option value="zhuge">诸葛亮</option><option value="cai">蔡徐坤 · 篮球精灵</option><option value="lu">卢本伟 · 直播机甲</option></select><select id="technique" aria-label="选择招式"></select><button id="next" aria-label="下一招">›</button><button id="flip" aria-pressed="false" title="左右换边">换边</button><button id="series" aria-pressed="false">连播</button></div><button id="leave">返回对战</button></header><button id="still" disabled>布景中…</button><div id="moveInfo" hidden></div><footer><button id="play" disabled>播放</button><button id="again" disabled>重播</button><input id="seek" type="range" value="0" min="0" step="1" aria-label="动作时间轴"><output></output><button id="rate">1 ×</button><button id="boothBtn">配音</button><button id="voice">声音开</button></footer></div>'
 const panel=$('#showcase'),still=$('#still'),slider=$('#seek'),play=$('#play')
 if(capture)panel.style.display='none'
 const box=capture?null:booth(panel,sound,view,()=>act,pause)
 const route=()=>act.query+(alternate?'&vs=star':'')+(mirror?'&side=2':'')
 const toggleSide=()=>{
  mirror=!mirror
  $('#flip').setAttribute('aria-pressed',String(mirror))
  try{history.replaceState(null,'',route())}catch{}
 }
 const trainButton=document.createElement('button')
 trainButton.id='train';trainButton.hidden=true;trainButton.textContent='练这招'
 $('#boothBtn').before(trainButton)
 const drill=capture?null:practice(panel,view,sound,()=>act,alternate,()=>mirror,toggleSide,
  ()=>choose(act.index).catch(fail),index=>choose(index).then(()=>drill.start()).catch(fail))
 trainButton.onclick=()=>{
  if(busy||!act.extra)return
  pause();all=false;$('#series').setAttribute('aria-pressed','false');$('#series').textContent='连播'
  drill.start()
 }
 $('#flip').setAttribute('aria-pressed',String(mirror))
 const emit=e=>{view.emit(e);if(playing&&!capture)sound.fx(e)}
 function reset(){
  view.reset();frame=0;demo=stageAct(act,emit,alternate,mirror)
 }
 function draw(n,save=false){
  n=Math.max(0,Math.min(act.frames-1,Math.round(n)))
  if(n<frame){reset();if(n)view.draw(demo.f,tick,false,true)}
  const f=demo.f
  while(frame<n){
   demo.step(++frame)
   if(frame<n)view.draw(f,tick,false,true)
  }
  view.draw(f,tick)
  slider.value=frame
  $('output').textContent=(frame/60).toFixed(2)+' / '+(act.frames/60).toFixed(2)
  if(save)return view.canvas.toDataURL('image/jpeg',.966).split(',')[1]
 }
 function wake(){
  clearTimeout(quiet);panel.classList.remove('quiet')
  if(playing)quiet=setTimeout(()=>panel.classList.add('quiet'),1160)
 }
 function start(again=false){
  if(busy)return
  sound.unlock();playing=true
  if(again||frame===0||frame>=act.frames-1){sound.stop();reset();draw(0)}
  still.hidden=true;play.textContent='暂停'
  last=performance.now();stamped=frame;wake()
 }
 function pause(){
  playing=false;sound.stop();wake();play.textContent='播放'
 }
 async function choose(index,autoplay=false){
  if(playing)pause()
  busy=true
  const prev=demo&&act
  act=acts[(index+acts.length)%acts.length]
  if(!capture){
   slider.max=act.frames-1
   $('.heading p').textContent=roster[act.c].en+'  /  '+String(act.index+1).padStart(2,'0')+' · '+acts.length
   $('.heading h2').textContent=act.name
   $('#performer').value=act.id
   $('#technique').innerHTML=acts.filter(x=>x.id===act.id).map(x=>'<option value="'+x.index+'">'+(x.entry?'★':x.extra?'✦':String(x.k+1).padStart(2,'0'))+'　'+x.name+'</option>').join('')
   $('#technique').value=act.index
   const info=$('#moveInfo'),extra=act.extra,j=act.k-8
   info.hidden=!extra
   trainButton.hidden=!extra
   if(extra)info.innerHTML='<b><i>'+extra.type+'</i>'+['O','前 ＋ O','后 ＋ O','↑ ＋ O','↓ ＋ O','起跳后 O'][j]+'</b>'+(act.powered?muscleTips[j]:extra.tip)
   if(prev)try{history.replaceState(null,'',route())}catch{}
   for(const el of panel.querySelectorAll('button,select,input'))el.disabled=el.id!=='leave'
  }
  if(!prev||prev.c!==act.c)await view.open(stageAct(act,()=>{},alternate,mirror).f)
  reset();draw(0);busy=false
  if(capture)return
  for(const el of panel.querySelectorAll('button,select,input'))el.disabled=false
  still.textContent='▶　播放招式';still.hidden=autoplay
  if(autoplay)start(true)
 }
 function loop(ms){
  requestAnimationFrame(loop)
  if(drill?.frame(ms))return
  if(!playing||busy)return
  stamped+=Math.max(0,Math.min(180,ms-last))*.06*speed;last=ms
  const next=Math.min(act.frames-1,Math.floor(stamped+1e-5))
  if(next!==frame)draw(next)
  if(frame===act.frames-1){
   if(all&&act.index+1<acts.length){choose(act.index+1,true).catch(fail);return}
   pause();still.textContent='↻　再看一遍';still.hidden=false
  }
 }
 function fail(e){busy=true;console.error(e);still.hidden=false;still.textContent='无法载入场景，请检查 WebGL 2'}
 $('#leave').onclick=()=>{location.search=''}
 try{
  await choose(act.index)
  document.body.dataset.ready=1
  if(capture){
   window.renderMove=(n,save=true)=>draw(n,save)
   window.chooseMove=index=>choose(index)
   window.moveStats=()=>({renderer:view.web.info.render,gl:view.web.getContext().getError(),count:view.web.info.memory,shot:view.cine?.shot,phase:demo.f.players[0].phase,damage:demo.f.players[0].total})
   return
  }
  function change(i){if(!busy){sound.unlock();choose(i,true).catch(fail)}}
  $('#prev').onclick=()=>change(act.index-1)
  $('#next').onclick=()=>change(act.index+1)
  $('#performer').onchange=e=>change(acts.find(x=>x.id===e.target.value&&x.k===(act.extra?act.k:e.target.value==='star'?7:0)).index)
  $('#technique').onchange=e=>change(+e.target.value)
  $('#flip').onclick=()=>{
   if(busy)return
   toggleSide()
   change(act.index)
  }
  $('#series').onclick=()=>{
   all=!all;$('#series').setAttribute('aria-pressed',String(all));$('#series').textContent=all?'连播中':'连播'
   if(all&&!playing){if(act.index===acts.length-1)change(0);else start(true)}
  }
  still.onclick=()=>start(true);play.onclick=()=>playing?pause():start()
  $('#again').onclick=()=>start(true)
  $('#rate').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;$('#rate').textContent=speed+' ×';wake()}
  slider.oninput=e=>{pause();still.hidden=true;draw(+e.target.value)}
  $('#voice').onclick=()=>{sound.toggle();$('#voice').textContent=sound.on?'声音开':'静音'}
  addEventListener('pointermove',wake);addEventListener('pointerdown',wake)
  addEventListener('keydown',e=>{
   if(box?.open||drill?.keydown(e))return
   if(e.code==='Escape')location.search=''
   if(busy||e.target.tagName==='SELECT')return
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)playing?pause():start()}
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();pause();still.hidden=true;draw(frame+(e.code==='ArrowLeft'?-1:1))
   }
  })
  addEventListener('resize',()=>{if(!busy){view.resize();if(drill?.active)drill.redraw();else draw(frame)}})
  if(params.has('practice')&&act.extra)trainButton.click()
  addEventListener('blur',pause)
  requestAnimationFrame(loop)
 }catch(e){fail(e)}
}
