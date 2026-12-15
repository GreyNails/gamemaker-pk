import {meterLabel} from '../src/tactics.js'
import {Contest} from '../src/contest.js'
import {Sound} from '../src/audio.js'
import {tick} from '../src/fight.js'
import {stages,roster,clamp} from '../src/data.js'
import {acts,stageAct} from '../src/demonstration.js'
import {trial} from '../src/drill.js'
import {examStart,examEnd,ballotFrame,ballotWindow} from '../src/tricks.js'
import {StageView} from '../src/scene.js'
import {Controls} from './pad.js'
import {battleCard,saveCard} from './report.js'
import * as ui from './ui.js'

const $=sel=>document.querySelector(sel)
const app=$('#app'),sheet=$('#sheet'),viewport=$('#viewport'),shade=$('#shade')
const text=(el,word)=>{if(el&&el.textContent!==String(word))el.textContent=word}
const put=(el,markup)=>{el.innerHTML=markup}
const {b,ib,gold,icon}=ui
const waitFrame=()=>new Promise(ok=>requestAnimationFrame(ok))
const settingsKey='rr-pocket-1'
const dummies=[['still','静止'],['high','站防'],['low','蹲防'],['reply','反打'],['auto','对练']]
const prefs={mode:'solo',chars:[2,1],stage:1,level:0,best:3,items:false,hazards:false,
  sound:true,music:true,voice:true,ref:true,subtitles:true,steady:matchMedia('(prefers-reduced-motion: reduce)').matches,quality:false}
const stats={played:0,wins:0}
try{
  const stored=JSON.parse(localStorage.getItem(settingsKey)||'{}')
  const config=stored.config||{}
  for(const k of Object.keys(prefs))if(typeof prefs[k]==='boolean'&&typeof config[k]==='boolean')prefs[k]=config[k]
  if([0,1,2].includes(config.stage))prefs.stage=config.stage
  if([0,1,2].includes(config.level))prefs.level=config.level
  if([1,3].includes(config.best))prefs.best=config.best
  if(Array.isArray(config.chars)&&config.chars.length===2&&config.chars.every(c=>Number.isInteger(c)&&roster[c]))prefs.chars=config.chars
  for(const k of Object.keys(stats))if(Number.isSafeInteger(stored.stats?.[k]))stats[k]=stored.stats[k]
}catch{}
function save(){
  try{localStorage.setItem(settingsKey,JSON.stringify({config:prefs,stats}))}catch{}
}
const sound=new Sound(), ring=sound.caller
let view, mode, seat=0, book='lin', match, film, lesson, modal='', submitted=false
let loading=false, generation=0, overlayReturn='',oldTime=0, refresh=true, statsBoard, mutedEvents=false
let lastInfo='',toastTimer, impactTimer, demoOffset=0
const controls=new Controls(app,()=>live()&&!blocked()&&(mode==='play'||mode==='try'),()=>unlock())
function live(){return mode==='play'||mode==='movie'||mode==='try'}
function blocked(){return !!modal||loading||document.hidden}
function world(){return mode==='movie'?film.demo.f:mode==='try'?lesson.demo.f:match?.f}
function unlock(){
  if(!prefs.sound)return
  try{
    sound.unlock()
    if(sound.ctx&&!sound.dialogue){prefs.sound=false;applyOptions()}
  }catch{prefs.sound=false;applyOptions()}
}
function cue(key){
  if(!sound.ctx||!sound.on)return
  try{ring.cue(key)}catch{}
}
function notify(word,ttl=1750){
  text($('#toast'),word)
  $('#toast').classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),ttl)
}
function applyOptions(){
  if(!prefs.sound&&sound.on&&sound.dialogue)sound.stop()
  sound.on=prefs.sound
  if(prefs.sound&&sound.ctx?.state==='suspended')unlock()
  if(sound.ctx&&sound.dialogue)sound.mix({master:.82,music:prefs.music?.56:0,effects:.92,dialogue:prefs.voice?1:0,announcer:prefs.ref?.97:0})
  document.body.classList.toggle('steady',prefs.steady)
  document.querySelectorAll('.soundToggle').forEach(el=>{
    put(el,icon(prefs.sound?'speaker':'quiet'))
    el.setAttribute('aria-label',prefs.sound?'静音':'开启声音')
  })
  if(view){
    view.reduced=prefs.steady
    view.low=!!view.web.software||!prefs.quality
    view.subtitles=prefs.subtitles
    const quality=$('[data-cmd="toggle quality"]')
    if(quality&&view.web.software){
      quality.disabled=true
      quality.setAttribute('aria-checked','false')
      text($('.config .note'),'本设备使用兼容画质，场景与光效已简化。原声剪辑与合成配音。')
    }
  }
  refresh=true
}
function setMode(next,html){
  controls.clear()
  modal=''
  sheet.hidden=true
  sheet.replaceChildren()
  if(viewport.isConnected){viewport.hidden=true;document.body.append(viewport)}
  document.body.dataset.view=mode=next
  put(app,html)
  if(live()){
    $('.field').append(viewport)
    viewport.hidden=false
    put($('#choices'),'')
    put($('#broadcast'),'')
    put($('#impact'),'')
    $('#viewport').classList.remove('cinematic')
    controls.bind()
  }
  applyOptions()
  oldTime=0
}
function quiet(){if(sound.ctx&&sound.dialogue)sound.stop()}
function leave(){
  generation++
  loading=false
  shade.hidden=true
  quiet()
  view?.reset()
  overlayReturn=''
  match=film=lesson=statsBoard=null
  controls.clear()
  oldTime=0
}
function home(){
  leave()
  setMode('home',ui.home(prefs,stats))
}
function pick(turn){
  seat=turn
  setMode('pick',ui.pick(prefs,seat))
}
function map(){
  setMode('map',ui.mapHTML(prefs))
}
function library(id='lin',keep=false){
  book=id
  setMode('library',ui.library(book))
  if(keep)$('.moves').scrollTop=demoOffset
}
function dialog(title,content,name,cls=''){
  modal=name
  controls.clear()
  if(live())quiet()
  sheet.hidden=false
  put(sheet,`<section class="panel ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2>${ib('close','close','关闭')}</header>${content}</section>`)
  applyOptions()
}
function close(){
  modal=''
  sheet.hidden=true
  sheet.replaceChildren()
  controls.clear()
  oldTime=0
  if(live())refresh=true
}
function pause(){
  if(!live()||loading)return
  if(mode==='movie'){
    film.playing=false
    filmButtons()
    quiet()
    return
  }
  dialog('暂停',`<div class="stack">${gold('resume','继续对战')}
    ${b('manual','招式表')+b('settings','游戏设置')+b('help','玩法说明')}
    ${mode==='play'?b('start',match.lab?'重新训练':'重新对战')+b('reselect','返回选人'):b('retry','重试一次')+b('returnFilm','回到试演')}
    ${b('home','返回首页')}</div>`,'pause','small')
}
function openOptions(){
  dialog('游戏设置',`<div class="scroll">${ui.settings(prefs)}</div>`,'settings')
}
function openManual(){
  const c=mode==='pick'?prefs.chars[seat]:mode==='try'?lesson.act.c:prefs.chars[0]
  book=(mode==='play'&&match.f.players[0].phase===2)||(mode==='try'&&lesson.act.powered)?'star2':roster[c].id
  dialog('招式表',ui.listHTML(book,true),'manual','manual')
}
function back(){
  if(loading)return
  if(modal){
    const old=modal
    close()
    const parent=overlayReturn
    overlayReturn=''
    if(old==='fault')home()
    else if(parent==='pause'&&live())pause()
    return
  }
  if(mode==='home')return
  if(mode==='movie'){const id=film.act.id;leave();library(id,true);return}
  if(mode==='try'){showFilm(lesson.act,lesson.flip);return}
  if(mode==='play'){pause();return}
  if(mode==='map'){pick(1);return}
  if(mode==='pick'&&seat===1){pick(0);return}
  home()
}
function setLoading(title,detail){
  loading=true
  text($('#intro'),title)
  text($('#hint'),detail)
  shade.hidden=false
}
function fault(e){
  console.error('舞台启动失败',e?.message||e?.type||'')
  generation++
  loading=false
  shade.hidden=true
  quiet()
  dialog('场景暂不可用','<div class="stack"><p>请返回首页重试。如果设备内存不足，可先关闭其他页面。</p>'+b('home','返回首页')+'</div>','fault','small')
}
function initView(){
  if(view)return view
  view=new StageView($('#world'),$('#effects'))
  applyOptions()
  return view
}
async function opening(next,html,title,detail,ready){
  const id=++generation
  setMode(next,html)
  setLoading(title,detail)
  quiet()
  ring.reset()
  if(next==='play')cue('vs')
  try{
    await waitFrame()
    await waitFrame()
    if(id!==generation)return
    const first=!view
    const stage=initView()
    await stage.open(world())
    if(id!==generation)return
    await waitFrame()
    if(id!==generation)return
    stage.resize()
    ready()
    stage.draw(world(),0)
    oldTime=0
    loading=false
    shade.hidden=true
    if(first&&stage.web.software)notify('已使用兼容画质，部分光效简化',1800)
    refresh=false
    if(document.hidden)pause()
  }catch(e){if(id===generation)fault(e)}
}

function broadcast(words,small=''){
  put($('#broadcast'),words?`<div class="shout"><b>${words}</b><small>${small}</small></div>`:'')
}
function hitFeedback(e){
  const hit=$('#impact')
  if(!hit)return
  let word=''
  if(e.type==='parry')word='精准招架'
  else if(e.type==='hit'&&e.streak>1)word=e.streak+' 连击'
  else if(e.type==='hit'&&e.counter)word='破招'
  else if(e.type==='shatter')word='破防'
  else if(e.type==='hit'&&e.punish)word='确反'
  else if(e.type==='split')word='断连'
  else if(e.type==='tech')word='拆投'
  else if(e.type==='hit'&&e.kind==='throw')word='投技'
  if(!word)return
  const i=e.source??e.i
  put(hit,`<b class="f${i}">${word}</b>`)
  clearTimeout(impactTimer)
  impactTimer=setTimeout(()=>hit.replaceChildren(),700)
}
function event(e){
  if(!view)return
  view.emit(e)
  if(mutedEvents)return
  if(e.type!=='end'){
    if(e.type!=='ko')sound.fx(e)
    if(mode==='play')ring.event(e)
  }
  if(mode==='play')hitFeedback(e)
}
function signal(phase,id){
  switch(phase){
    case 'round':
      broadcast(id==='extra'?'加时赛':id==='final'?'决胜局':'第 '+match.number+' 回合',id==='extra'?'SUDDEN DEATH':id==='final'?'FINAL ROUND':'ROUND '+match.number)
      cue('round');ring.announce(id,3);break
    case 'fight':broadcast('开战','FIGHT');cue('fight');ring.announce('fight',3);break
    case 'live':controls.clear();break
    case 'clear':broadcast();break
    case 'tick':cue('beat');if(id===10)ring.announce('danger',2);break
    case 'stop':
      controls.clear()
      broadcast(id==='time'?'时间到':'击倒',id==='time'?'TIME UP':'K.O.')
      cue(id==='time'?'bell':'ko')
      ring.announce(id,3)
      break
    case 'score':
      broadcast(id==='draw'?'平局':id==='perfect'?'完胜':match.f.players[match.f.winner].def.name+' 获胜',match.wins.join('  /  '))
      cue(match.over?'victory':'seal')
      ring.announce(match.mark==='extra'&&id!=='draw'?'victory':id,3)
      break
    case 'cheer':ring.fighter(match.f.players[id].c,'win');break
    case 'results':finish();break
    case 'next':ring.reset();view.reset();controls.clear();broadcast();break
  }
}
function start(){
  if(loading)return
  const cfg={stage:prefs.stage,time:90,best:prefs.best,level:prefs.level,items:prefs.items,hazards:prefs.hazards,
    slots:prefs.chars.map((char,i)=>({char,cpu:i===1&&prefs.mode!=='pair',hotkey:'奇招',arrows:['←','→']}))}
  save()
  const lab=prefs.mode==='lab'
  match=new Contest(cfg,lab,event)
  lesson=film=null
  submitted=false
  const vs=prefs.chars.map(c=>roster[c].name).join('  VS  ')
  opening('play',ui.gameHTML(prefs),vs,stages[cfg.stage].name,()=>{bindHUD();hud()})
}
function finish(){
  if(mode!=='play'||submitted)return
  submitted=true
  if(prefs.mode==='solo'){
    stats.played++
    if(match.f.winner===0)stats.wins++
    save()
  }
  setMode('result',ui.resultHTML(prefs,match))
}
function report(){
  dialog('对战战报','<div class="scroll report"><p>正在绘制战报…</p></div>','report')
  battleCard(prefs,match).then(data=>{
    if(modal!=='report')return
    const native=!!window.xhs?.miniTool?.saveImageToPhotosAlbum
    put($('.report'),`<img id="poster" alt="本场比赛的图文战报" src="${data}">${native?b('saveCard',icon('save')+'保存到相册','saveButton'):'<p>可用系统截图保存本场战报。</p>'}`)
  }).catch(()=>{if(modal==='report')put($('.report'),'<p>战报绘制失败，请返回结算页重试。</p>')})
}
function bindHUD(){
  const nodes=[...document.querySelectorAll('.fighter')].map((el,i)=>{
    const inside=q=>el.querySelector(q),control=$('.control.p'+i)
    return {el,life:inside('.health b'),prev:inside('.health i'),guard:inside('.armor i'),value:inside('.who strong'),
      energy:inside('.energy i'),bar:inside('.meters span'),wins:inside('.meters small'),name:inside('.who b'),
      ult:control?.querySelector('.ult'),cd:control?.querySelector('.trick em')}
  })
  statsBoard={nodes,clock:$('#time'),info:$('#info'),round:$('#round'),l:$('.hintLeft'),r:$('.hintRight')}
  lastInfo=''
}
function bar(node,percent){
  const amount=clamp(percent*.01,0,1).toFixed(3)
  if(node.dataset.ratio!==amount){
    node.style.transform='scaleX('+amount+')'
    node.dataset.ratio=amount
  }
}
function playerStatus(p){
  const timed=[[p.posture,'破防'],[p.mute,'封招'],[p.tie,'缠足'],[p.mark,'紫印'],[p.muddle,'反向'],[p.slow,'迟滞'],[p.buff,'护符']].find(pair=>pair[0]>.01)
  if(timed)return timed[1]+' '+timed[0].toFixed(1)+'s'
  if(p.trickCD>.01)return '奇招 '+p.trickCD.toFixed(1)+'s'
  if(p.energy>=100)return '必杀就绪'
  return p.phase===2?'肌肉形态':meterLabel(p)||'奇招就绪'
}
function hud(){
  const f=world(),{clock,round,l,r,info,nodes}=statsBoard
  const training=mode==='try'||match?.lab
  for(const [i,p] of f.players.entries()){
    const ui=nodes[i],life=Math.max(0,100-p.damage)
    text(ui.name,p.phase===2?'肌肉派大星':p.def.name)
    text(ui.value,Math.ceil(life))
    text(ui.bar,Math.floor(p.energy))
    text(ui.wins,training?'':('◆'.repeat(match.wins[i])+'◇'.repeat(Math.max(0,match.need-match.wins[i]))))
    bar(ui.life,life);bar(ui.prev,life);bar(ui.guard,p.shield??100);bar(ui.energy,p.energy)
    ui.el.classList.toggle('danger',life<24)
    ui.el.classList.toggle('charged',p.energy>=100)
    if(ui.ult)ui.ult.classList.toggle('charged',p.energy>=100)
    if(ui.cd){
      const s=f.cut,box=s?.a.id==='buzzer'&&s.i===i
      const open=box&&!s.voted&&s.bonus<5&&Math.abs(s.n-ballotFrame)<=ballotWindow
      ui.cd.parentElement.classList.toggle('vote',!!open)
      text(ui.cd,box?'':p.trickCD>.03?p.trickCD.toFixed(1):'')
    }
  }
  if(mode==='try'){
    text(info,lesson.act.name)
    text(round,'练习')
    text(l,ui.commands[lesson.act.k])
    const s=f.cut
    const vote=s?.a.id==='buzzer'?(s.voted?'补票成功':s.bonus===5?'已满五票':s.n<ballotFrame-ballotWindow?'松开奇招':s.n<=ballotFrame+ballotWindow?'再按奇招补票':'投票结束'):''
    text(r,vote||(lesson.demo.started?'判定中':'按提示出招'))
  }else if(match.lab){
    const rep=f.report
    text(round,'训练')
    text(l,rep?rep.hits+' 连击 · '+Math.round(rep.total)+' 伤害':'按住轻击可连打')
    text(r,match.history.slice(-3).join('  '))
  }else{
    text(round,match.extra?'加时':'R '+match.number)
    text(clock,Math.max(0,Math.ceil(f.left)))
    clock.classList.toggle('urgent',f.left<10)
    text(l,playerStatus(f.players[0]));text(r,playerStatus(f.players[1]))
  }
  const s=f.cut,quiz=s?.quiz
  const available=quiz&&!quiz.pick&&s.n>=examStart&&s.n<=examEnd&&(mode==='try'||!f.players[s.j].slot.cpu)
  const question=available?quiz.problem+'-'+s.j:''
  if(lastInfo!==question){
    lastInfo=question
    const target=mode==='try'?0:s?.j
    $('.game').classList.toggle('playQuiz',!!available)
    put($('#choices'),available?`<div data-side="${target}"><span><small>${mode==='try'?'代答减伤':(target+1)+'P 答对减伤'}</small>${quiz.problem} = ?</span><button data-answer="left">← ${quiz.options[0]}</button><button data-answer="right">${quiz.options[1]} →</button><i></i></div>`:'')
  }
  if(available)bar($('#choices i'),100*(examEnd-s.n)/(examEnd-examStart))
}

function startDemo(act,flip){
  const demo=stageAct(act,event,false,flip)
  for(const p of demo.f.players){p.slot.arrows=['←','→'];p.slot.hotkey='奇招'}
  return demo
}
function showFilm(act,flip=false,speed=1){
  if(!act||loading)return
  match=lesson=null
  book=act.id
  film={act,flip,speed,frame:0,acc:0,playing:true,demo:startDemo(act,flip)}
  opening('movie',ui.filmHTML(act),act.name,act.fighter,()=>{
    const slider=$('#seek')
    slider.addEventListener('input',()=>seekTo(Number(slider.value)))
    film.slider=slider
    film.counter=$('#duration')
    filmButtons()
    filmProgress()
  })
}
function filmButtons(){
  const toggle=$('[data-cmd="play"]')
  if(!toggle||!film)return
  const end=film.frame>=film.act.frames-1
  put(toggle,icon(film.playing?'pause':end?'loop':'play'))
  toggle.setAttribute('aria-label',film.playing?'暂停试演':end?'重播':'播放试演')
  text($('[data-cmd="speed"]'),film.speed+'×')
  $('[data-cmd="mirror"]').classList.toggle('selected',film.flip)
}
function filmProgress(){
  if(!film?.slider)return
  film.slider.value=film.frame
  text(film.counter,(film.frame/60).toFixed(1)+' / '+(film.act.frames/60).toFixed(1)+'s')
}
function seekTo(position,playing=false,reset=false){
  if(!film||loading)return
  quiet()
  film.playing=playing
  film.acc=0
  if(reset||film.frame>position){
    view.reset()
    film.frame=0
    film.demo=startDemo(film.act,film.flip)
  }
  try{
    mutedEvents=true
    while(film.frame<position){
      film.demo.step(++film.frame)
      if(film.frame%3===0)view.draw(film.demo.f,tick*3,false,true)
    }
  }finally{mutedEvents=false}
  view.draw(film.demo.f,0)
  filmButtons()
  filmProgress()
  oldTime=0
}
function filmTick(dt){
  film.acc+=dt*film.speed
  while(film.acc+1e-7>=tick&&film.frame<film.act.frames-1){
    film.acc-=tick
    film.demo.step(++film.frame)
  }
  if(film.frame>=film.act.frames-1){
    film.playing=false
    filmButtons()
  }
  filmProgress()
}
function exercise(act,flip){
  match=film=null
  const demo=trial(act,event,false,flip)
  for(const p of demo.f.players){p.slot.arrows=['←','→'];p.slot.hotkey='奇招'}
  lesson={act,flip,demo,acc:0}
  const role={mode:'lab',stage:demo.f.cfg.stage,chars:demo.f.players.map(p=>p.c)}
  opening('try',ui.gameHTML(role,act),act.name,ui.commands[act.k],()=>{bindHUD();hud()})
}
function practiceTick(dt){
  const demo=lesson.demo
  lesson.acc+=dt
  while(lesson.acc+1e-8>=tick&&!demo.result){
    lesson.acc-=tick
    demo.command(controls.read()[0])
  }
  if(demo.result){
    const r=demo.result
    dialog(r.success?'命中！':'再试一次',`<div class="stack"><h3>${lesson.act.name}</h3>
    <p>${r.success?'造成 '+Math.round(r.damage)+' 点伤害　':''}${r.effect||''}</p><p>${ui.commands[lesson.act.k]}</p>
    ${gold('retry','再练一次')}${b('returnFilm','返回试演')}</div>`,'trial','small')
    cue(r.success?'seal':'block')
  }
}
function changeTab(id){
  book=id
  if(modal==='manual'){
    dialog('招式表',ui.listHTML(id,true),'manual','manual')
  }else library(id)
}
function toggle(k){
  if(typeof prefs[k]!=='boolean')return
  prefs[k]=!prefs[k]
  if(k==='sound'&&prefs.sound){sound.on=true;unlock()}
  save()
  applyOptions()
  const button=$('[data-cmd="toggle '+k+'"]')
  if(button)button.setAttribute('aria-checked',String(prefs[k]))
  if(mode==='map'&&!modal)map()
}
function command(action){
  if(loading)return
  const [cmd,key]=action.split(' '), n=Number(key)
  if(!['start','rematch','movie','play','pause','seat','choose','stage','enter'].includes(cmd))cue(['home','close','back','resume'].includes(cmd)?'out':'tick')
  switch(cmd){
    case 'enter':
      prefs.mode=key;pick(0);cue('in');ring.announce('choose',3);break
    case 'back':case 'close':back();break
    case 'sound':toggle('sound');break
    case 'toggle':toggle(key);break
    case 'settings':overlayReturn=modal;openOptions();break
    case 'manual':overlayReturn=modal;openManual();break
    case 'help':overlayReturn=modal;dialog('玩法说明',`<div class="scroll">${ui.help()}</div>`,'help');break
    case 'home':home();break
    case 'seat':pick(n);cue('tick');break
    case 'choose':case 'random':{
      const last=prefs.chars[seat]
      const target=cmd==='random'?(last+1+Math.floor(Math.random()*(roster.length-1)))%roster.length:n
      prefs.chars[seat]=target
      pick(seat)
      cue(roster[target].id)
      break
    }
    case 'confirm':
      ring.fighter(prefs.chars[seat],'select')
      if(seat===0)pick(1)
      else {map();cue(['court','reef','neon'][prefs.stage])}
      break
    case 'stage':prefs.stage=n;map();cue(['court','reef','neon'][n]);break
    case 'best':prefs.best=n?3:1;map();break
    case 'level':prefs.level=n;map();break
    case 'start':case 'rematch':start();break
    case 'pause':pause();break
    case 'resume':close();break
    case 'reset':match.rewind();view.reset();quiet();controls.clear();hud();cue('recover');break
    case 'dummy':{
      const k=(dummies.findIndex(d=>d[0]===match.cfg.dummy)+1)%dummies.length
      match.setDummy(dummies[k][0])
      text($('[data-cmd="dummy"]'),dummies[k][1])
      break
    }
    case 'reselect':leave();pick(0);break
    case 'library':library(roster[prefs.chars[0]].id);break
    case 'tab':changeTab(key);break
    case 'showtip':{
      const row=$('[data-cmd="showtip '+n+'"]')
      const old=$('.expandedTip')
      const same=old&&old.previousElementSibling===row
      old?.remove()
      if(!same)row.insertAdjacentHTML('afterend',`<p class="expandedTip">${ui.actTip(acts[n])}</p>`)
      break
    }
    case 'movie':demoOffset=$('.moves').scrollTop;showFilm(acts[n]);break
    case 'play':
      if(film.frame===film.act.frames-1)seekTo(0,true,true)
      else {film.playing=!film.playing;if(!film.playing)quiet();filmButtons()}
      break
    case 'speed':film.speed=film.speed===1?.5:film.speed===.5?.25:1;filmButtons();break
    case 'again':seekTo(0,true,true);break
    case 'prev':case 'next':{
      const id=(film.act.index+(cmd==='next'?1:-1)+acts.length)%acts.length
      demoOffset=0;showFilm(acts[id],film.flip,film.speed);break
    }
    case 'mirror':film.flip=!film.flip;seekTo(0,true,true);break
    case 'try':exercise(film.act,film.flip);break
    case 'retry':exercise(lesson.act,lesson.flip);break
    case 'returnFilm':showFilm(lesson.act,lesson.flip);break
    case 'report':report();break
    case 'saveCard':{
      const btn=$('.saveButton')
      if(btn.disabled)return
      btn.disabled=true
      saveCard($('#poster').src).then(()=>{notify('战报已保存到相册')})
        .catch(()=>notify('未能保存，请检查相册权限或用系统截图保存'))
        .finally(()=>{btn.disabled=false})
      break
    }
  }
}
function frame(now){
  requestAnimationFrame(frame)
  const dt=oldTime?clamp((now-oldTime)/1000,0,.085):0
  oldTime=now
  if(!live()||blocked()||!view)return
  try{
    const redraw=refresh
    if(redraw){view.resize();refresh=false}
    if(mode==='movie'&&!film.playing&&!redraw)return
    if(mode==='play')match.advance(dt,()=>controls.read(),signal)
    else if(mode==='movie'&&film.playing)filmTick(dt)
    else if(mode==='try')practiceTick(dt)
    if(!live())return
    const f=world()
    view.draw(f,mode==='movie'?dt*film.speed:dt)
    viewport.classList.toggle('cinematic',!!view.cinematic)
    if(mode!=='movie')hud()
    if(mode==='play'&&match.phase==='fight'&&!view.cinematic){
      ring.update()
      sound.music(f.cfg.stage)
    }
  }catch(error){fault(error)}
}
function suspend(){
  controls.clear()
  if(live()&&!modal&&!loading)pause()
  quiet()
  if(sound.ctx?.state==='running')sound.ctx.suspend().catch(()=>{})
}
function reflow(){
  refresh=true
  controls.clear()
  oldTime=0
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else reflow()})
window.addEventListener('pagehide',suspend)
window.addEventListener('blur',()=>{controls.clear();if(!loading&&live()&&!modal)pause()})
window.addEventListener('resize',reflow)
window.visualViewport?.addEventListener('resize',reflow)
window.addEventListener('pageshow',reflow)
document.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('pointerdown',()=>{if(prefs.sound&&(!sound.ctx||sound.ctx.state!=='running'))unlock()},{passive:true})
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-cmd]')
  if(!button||button.disabled||loading||modal&&!sheet.contains(button))return
  e.preventDefault()
  unlock()
  command(button.dataset.cmd)
})
document.addEventListener('keydown',e=>{
  if(e.repeat||loading)return
  unlock()
  if(e.code==='Escape'){e.preventDefault();back()}
  else if(e.code==='F1'&&!modal&&['play','pick'].includes(mode)){e.preventDefault();command('manual')}
  else if(e.code==='Space'&&mode==='movie'&&!modal){e.preventDefault();command('play')}
  else if(e.code==='Enter'&&!modal&&e.target===document.body){
    const action={home:'enter solo',pick:'confirm',map:'start',result:'rematch'}[mode]
    if(action){e.preventDefault();command(action)}
  }
})
document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('.ult')
  if(button&&live()&&!blocked()){
    const player=world()?.players?.[Number(button.closest('[data-side]').dataset.side)]
    if(player&&player.energy<100)notify('能量满 100 后可释放必杀',1050)
  }
})
$('#world').addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  suspend()
  notify('画面恢复后请继续对战')
})
$('#world').addEventListener('webglcontextrestored',()=>{reflow();notify('画面已恢复')})
home()
document.body.dataset.ready='1'
requestAnimationFrame(frame)
