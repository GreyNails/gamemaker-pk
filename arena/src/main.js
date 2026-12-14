import {Salon,installStyle} from './salon.js'
import {gate,selectCast,chooseStage,duelCard,order,tiles,guests,menus} from './marquee.js'
import {Contest} from './contest.js'
import {Scoreboard,dummies} from './scoreboard.js'
import {ListeningRoom} from './listening.js'
import {frameData} from './versus.js'
import {actions} from './data.js'


import {cuts,cutName,muscleTips} from './repertoire.js'
import {StageView} from './scene.js'
import {Fight} from './fight.js'
import {details,asset,roster,colors,stages,actionNames,btns,short,labels} from './data.js'
import {Sound} from './audio.js'
import {Input,read,save,freshKeys} from './input.js'
import {preview} from './preview.js'

const params=new URLSearchParams(location.search)
const online=!globalThis.rrMedia&&/^https?:$/.test(location.protocol)
let view
try{
 view=new StageView(document.querySelector('#world'),document.querySelector('#fx'))
}catch(error){
 console.warn('WebGL 2 unavailable',error)
 document.body.className='lobby'
 const id=params.get('preview'),k=params.get('move')??(id==='star'?'7':'6')
 const chapter=id?'#'+encodeURIComponent(id+'-'+k):''
 const app=document.querySelector('#app')
 app.innerHTML='<section class="noRenderer"><h1>次元擂台</h1><p>浏览器未能启动 3D 画面。请开启硬件加速，或换用支持 WebGL 2 的浏览器。</p></section>'
 if(online){
  const link=document.createElement('a')
  link.href='Theatre.html'+chapter
  link.textContent='直接看招式视频　→'
  app.firstChild.append(link)
 }
 boot()
}
async function capture(){
 const face=+params.get('face'),stage=+params.get('stage')
 if(params.has('face'))await view.portrait(roster[face]?face:2)
 else{
  const f=new Fight({stage:stages[stage]?stage:0,slots:params.has('empty')?[]:[2,0].map(char=>({char})),lives:3})
  await view.open(f);view.draw(f,.03,params.has('empty'))
 }
 document.body.dataset.ready=1
}

if(view){
 if(params.has('preview'))preview(view,params)
 else if(params.has('face')||params.has('stage')){document.body.className='photo';capture()}
 else boot()
}
function boot(){
 const $=sel=>document.querySelector(sel),app=$('#app'),modal=$('#modal'),sound=new Sound,input=new Input()
 const icons={
  pad:'M8 8H16Q20 8 21 13L22 18Q22 23 18 20L15 17H9L6 20Q2 23 2 18L3 13Q4 8 8 8Z M6 12.5H10M8 10.5V14.5M15 13H15.2 M18 11H18.2',
  speaker:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M18.5 5.5Q25 12 18.5 18.5',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M22 9L16 15',
  full:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
  book:'M3 5Q8 3 12 6Q16 3 21 5V19Q16 17 12 20Q8 17 3 19Z M12 6V20',
  sliders:'M3 7H10M14 7H21M3 17H6M10 17H21 M14 7A2 2 0 1 1 10 7A2 2 0 1 1 14 7 M10 17A2 2 0 1 1 6 17A2 2 0 1 1 10 17',
  arrow:'M3 12H21 M14 5L21 12L14 19',close:'M5 5L19 19M5 19L19 5',pause:'M8 5V19 M16 5V19',chev:'M9 5L16 12L9 19',
  play:'M6 4L19 12L6 20Z'
 }
 function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'}
 const tile=(name,txt,act)=>'<button class="tool" title="'+txt+'" aria-label="'+txt+'" data-do="'+act+'">'+icon(name)+'</button>'
 const photo=c=>`<div class="pic p${c}"><img alt="" src="${asset('./media/'+roster[c].id+'.webp')}"></div>`
 const badge=i=>`<strong class="badge" style="--pc:${colors[i]}">${i+1}P</strong>`
 const opts=(entries,now)=>entries.map(([val,word])=>'<option value="'+val+'"'+(String(now)===String(val)?' selected':'')+'>'+word+'</option>').join('')
 const defaults={stage:0,slots:[{char:2,device:'k0',cpu:false},{char:0,device:'k1',cpu:true}],lives:1,best:3,time:90,level:1,items:false,hazards:false}
 const saved=read('versus',null)
 const validSlots=Array.isArray(saved?.slots)&&saved.slots.length===2&&saved.slots.every(s=>roster[s?.char]&&/^(?:[ku][01]|g[0-9]+)$/.test(s.device))
 const cfg=validSlots&&stages[saved.stage]&&[1,3,5].includes(saved.best)&&[60,90,99].includes(saved.time)?saved:defaults
 let book=0,current=0,mode='lobby',popup='',info=0,edit=null,row=0,now=performance.now(),toastId,oldmode
 let page='home',menu=0,kind='solo',ready=[false,false],cursor=0,match=null,board=null,priorPopup=''
 const slots=cfg.slots,salon=view?new Salon(view):null,call=sound.caller
 const listening=new ListeningRoom(sound,modal,dialog,icon,toast)
 let fromSettings=false
 installStyle()
 // Listening needs Canvas 2D and Web Audio, independent of the 3D renderer.
 if(!view){
  document.body.classList.add('audioOnly')
  const button=document.createElement('button')
  button.className='brass';button.textContent='台词试听与替换'
  $('.noRenderer').append(button)
  const open=()=>{
   popup='listening'
   listening.open(params.get('voices'),params.get('line'))
  }
  const leave=()=>{dismiss();button.focus()}
  button.onclick=open
  modal.addEventListener('click',e=>{
   const choice=e.target.closest('button[data-do]')?.dataset.do
   if(choice==='close'||e.target===modal)leave()
   else if(choice&&choice!=='options')action(choice)
  })
  addEventListener('keydown',e=>{
   if(!popup)return
   if(e.key==='Escape'){leave();return}
   const step={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key]
   if(step){e.preventDefault();listening.step(step)}
   if((e.code==='Space'||e.code==='Enter')&&!e.target.closest('button')){e.preventDefault();listening.play()}
  })
  if(params.has('voices'))open()
  return
 }
 const mix=Object.assign({master:.88,music:.61,effects:.89,dialogue:1,announcer:.93},read('mix',{}))
 sound.mix(mix)
 view.reduced=read('steady',view.reduced)
 view.low=read('lite',view.low)
 view.subtitles=read('captions',view.subtitles)
 document.documentElement.classList.toggle('steady',view.reduced)
 call.onCall=(id,words,duration)=>{if(mode!=='lobby'&&view.subtitles)board?.call(id,words,duration)}


 for(const [i,s] of slots.entries())if(s.device.startsWith('u'))s.device='k'+i
 const cycle=(c,d)=>order[(order.indexOf(c)+order.length+d)%order.length]
 const deviceName=id=>id==='cpu'?'电脑 CPU':(id[0]==='k'?'键盘 ':id[0]==='u'?'独立键盘 ':'手柄 ')+(Number(id.slice(1))+1)
 const padReady=id=>id[0]==='u'?input.usb[+id.slice(1)]!=null:id[0]!=='g'||input.pads.some(p=>p.index===+id.slice(1))
 sound.on=read('sound',true)
 function toast(text){const el=$('#toast');el.textContent=text;el.className='on';clearTimeout(toastId);toastId=setTimeout(()=>el.className='',2800)}
 function devices(i){
  const slot=slots[i]
  const all=['cpu',...(input.native?Array.from(input.usb,(_,j)=>'u'+j):['k0','k1']),...input.pads.map(p=>'g'+p.index)]
  if(!all.includes(slot.device)&&!slot.cpu)all.push(slot.device)
  return '<select data-slot="'+i+'" aria-label="'+(i+1)+'P 控制器">'+opts(all.map(d=>[d,deviceName(d)+(padReady(d)?'':' · 断开')]),slot.cpu?'cpu':slot.device)+'</select>'
 }
 function assign(i,device){
  const s=slots[i]
  if(device==='cpu')s.cpu=true
  else {
   const other=slots[1-i]
   if(!other.cpu&&other.device===device){other.device=s.device;other.cpu=s.cpu}
   s.device=device;s.cpu=false
  }
 }
 function lobby(dest=page){
  const entering=dest!==page||mode!=='lobby'||!app.firstElementChild
  page=dest;mode='lobby'
  input.refresh()
  if(entering){input.clear();document.body.className='lobby '+page}
  const stage=cfg.stage
  document.documentElement.style.setProperty('--site','url("'+asset('./media/stage'+stage+'.jpg')+'")')
  app.innerHTML=page==='home'?gate({online,menu,tile,sound}):page==='pick'?
    selectCast({devices,cfg,slots,current,ready,cursor,kind,icon}):chooseStage({cfg,slots,kind,icon})
  if(!entering)app.firstElementChild.classList.add('stable')
  salon.show(page,slots,ready,stage)
  if(page==='pick'){
   const label=$('#rosterStatus')
   label.dataset.bio=label.textContent
   showReserve(cursor)
  }
 }
 function enter(kindId,id){
  kind=kindId
  const live=s=>padReady(s.device)&&(!input.native||s.device[0]!=='k')
  const available=[...(input.native?input.usb.map((_,j)=>'u'+j):['k0','k1']),...input.pads.map(p=>'g'+p.index)]
  if(id)assign(0,id)
  if(!live(slots[0])&&available.length)slots[0].device=available[0]
  if(!live(slots[1])||slots[0].device===slots[1].device){
   slots[1].device=available.find(d=>d!==slots[0].device)??(input.native?'u1':slots[0].device==='k0'?'k1':'k0')
  }
  slots[0].cpu=false;slots[1].cpu=kindId!=='pair'
  if(id&&kind==='pair'&&id[0]==='g'){
   const next=input.pads.find(p=>p.index!==+id.slice(1))
   if(next)slots[1].device='g'+next.index
  }
  call.cue('in');call.announce('choose',2)
  rewindCast()
 }
 function rewindCast(){
  ready=[false,false];current=0;cursor=tiles.indexOf(slots[0].char)
  lobby('pick')
 }
 function seat(i){
  current=i;ready[i]=false;cursor=tiles.indexOf(slots[i].char)
  lobby('pick')
 }
 function setMenu(n){
  const count=menus(online).length
  menu=(n+count)%count
  document.querySelectorAll('[data-menu]').forEach(b=>b.classList.toggle('current',+b.dataset.menu===menu))
  call.cue('tick')
 }
 function showReserve(n){
  const card=$('.reserveArt'),item=tiles[n]
  if(!card)return
  const label=$('#rosterStatus'),isGuest=typeof item==='string'&&item.startsWith('g')
  card.hidden=!isGuest
  card.parentElement.classList.toggle('inspecting',isGuest)
  if(!isGuest){
   label.textContent=item==='any'?'随机斗士　·　确定后揭晓':label.dataset.bio
   return
  }
  const num=Number(item.slice(1)),name=guests[num],img=card.querySelector('img')||new Image()
  if(img.alt!==name){
   img.alt=name;img.draggable=false
   img.src=asset('./media/guest'+num+'.webp')
   if(!img.parentNode)card.prepend(img)
  }
  label.textContent=name+'　·　敬请期待'
 }
 function point(n){
  if(tiles[n]==null)return
  cursor=n
  const item=tiles[n],pan=current?.3:-.3
  if(typeof item==='number'){
   if(slots[current].char!==item)call.cue(roster[item].id,pan)
   else call.cue('tick')
   ready[current]=false;slots[current].char=item
   lobby()
  }else{
   call.cue('tick')
   document.querySelectorAll('.faceTile').forEach(el=>el.classList.toggle('aimed',+el.dataset.index===n))
   showReserve(n)
  }
 }
 function choose(n){
  const k=tiles[n]
  if(k==='any'){point(n);lock()}
  else if(typeof k!=='number'){point(n);call.cue('block')}
  else if(n===cursor)lock()
  else point(n)
 }
 function lock(){
  const selected=tiles[cursor]
  if(selected==='any'){
   const k=order[Math.floor(Math.random()*order.length)]
   slots[current].char=k
   call.cue('draw')
  }else if(typeof selected!=='number'){call.cue('block');toast('这位斗士尚未登场');return}
  ready[current]=true
  const c=slots[current].char
  call.cue('seal',current?.28:-.28)
  call.fighter(c,'select')
  if(ready.every(Boolean)){
   save('versus',cfg)
   lobby('map')
   call.cue(['court','reef','neon'][cfg.stage])
   // Announce only once the last fighter has finished speaking.
   pendingArena=(sound.dialogue?.until||0)+.065
  }else seat(1-current)
 }
 let pendingArena=null
 function setMap(i){
  cfg.stage=i
  document.body.classList.remove('scouted')
  call.cue(['court','reef','neon'][i])
  lobby()
 }
 function previous(){
  call.cue('out')
  if(page==='map'){pendingArena=null;seat(current);return}
  if(page==='pick'&&ready.some(Boolean)){seat(ready.indexOf(true));return}
  if(page!=='home')lobby('home')
 }
 function dismiss(){
  if(popup==='listening')listening.stop()
  popup='';edit=null;modal.className='';modal.innerHTML='';input.clear()
 }


 function dialog(title,sub,content,extra=''){
  modal.innerHTML='<article class="dialog '+extra+'" role="dialog" aria-modal="true"><div class="dialogtitle"><h2>'+title+'</h2><i>'+sub+'</i>'+tile('close','关闭','close')+'</div>'+content+'</article>'
  modal.className='open'
 }
 function close(){
  dismiss()
  if(mode==='paused')pauseMenu()
  else if(mode==='lobby')lobby()
 }
 function guide(){
  popup='guide'
  const o=roster[info],device=slots[current].device
  const keys=(input.native?freshKeys()[0]:input.layouts[device[0]==='k'?Number(device[1]):0]).map(short)
  const hints=[keys[5],keys[6],keys[7],keys[0]+'/'+keys[1]+' '+keys[7],keys[2]+' '+keys[7],keys[3]+' '+keys[7],keys[9]]
  const arrows=['','前 ','后 ','↑ ','↓ ','空中 ']
  const pick=(a,b)=>'<button class="'+(book===a?'active':'')+'" data-do="book '+a+'">'+b+'</button>'
  const tabs='<div class="tabs castTabs">'+order.map(i=>'<button class="'+(i===info?'active':'')+'" data-do="info '+i+'">'+roster[i].name+'</button>').join('')+'</div>'
  const sections='<div class="tabs bookTabs">'+pick(0,'基础七招')+pick(1,'奇招六式')+(info===1?pick(2,'肌肉强化'):'')+pick(3,'格斗技巧')+'</div>'
  if(book===3){dialog('招式表','MOVE LIST',tabs+sections+tactics(keys),'guide');return}
  const rows=book?cuts[info].map((a,j)=>{
   const label=cutName(info,a.k,book===2),attack=Math.round(a.damage*(book===2?1.2:1))
   const text=book===2?muscleTips[j]+'。'+a.tip.split('。')[0]+'。':a.tip
   const preview=mode==='lobby'?'<button class="take" data-do="watch '+a.k+'" aria-label="试演'+label+'">'+icon('play')+'</button>':''
   return '<div><b>'+preview+label+'</b><kbd>'+arrows[j]+keys[10]+' · '+arrows[j]+'RT</kbd><small><em>'+a.type+'　'+attack+' 伤害</em>　'+text+'</small></div>'
  }).join(''):o.moves.map((m,k)=>'<div><span>'+labels[k]+'</span><b>'+m+'</b><kbd>'+hints[k]+' · '+['X','Y','B','←/→ B','↑ B','↓ B','RB'][k]+'</kbd><small>'+details[info][k]+'</small></div>').join('')
  const tip=book?'在地面单按或配合方向，前后以对手位置为准。先跳起再按可发动空中奇招。六招共用 3.25 秒冷却。':'按键顺序为键盘 · 手柄。数值为基础伤害，精准招架、连段取消和强化技详见格斗技巧。'
  dialog('招式表','MOVE LIST',tabs+sections+'<div class="manual" style="--ink:'+o.color+'"><aside>'+photo(info)+'<div><h3>'+o.name+'</h3><strong>被动 · '+o.passive+'</strong><p>'+o.tip+(info===2?' 对战时保持至少约 1.2 米用扇缘命中可加伤，打中减速对手可消耗减速追加 4 点。':'')+'</p></div></aside><div class="moves'+(book?' features':'')+'">'+rows+'</div></div><p>'+tip+'</p>','guide')
 }
 function controls(){
  popup='controls'
  if(input.native){dialog('独立键盘','LOCAL KEYBOARDS','<p>在选人画面依次按每把键盘的 J 加入。所有独立键盘使用相同的固定键位。支持两把独立键盘。</p><div class="bindings">'+actionNames.map((a,i)=>'<button><b>'+a+'</b><kbd>'+short(freshKeys()[0][i])+'</kbd><span>'+btns[i]+'</span></button>').join('')+'</div><p>右栏为手柄按键。Esc 或手柄 Start 暂停。切换到普通浏览器模式可自定义键位。</p>');return}
  dialog('控制器','INPUT','<div class="tabs">'+[0,1].map(i=>'<button class="'+(i===row?'active':'')+'" data-do="layout '+i+'">键盘 '+(i+1)+'</button>').join('')+'<button data-do="reset">恢复默认</button></div>'+
  '<div class="bindings">'+actionNames.map((a,i)=>'<button data-do="bind '+i+'" class="'+(edit===i?'listening':'')+'"><b>'+a+'</b><kbd>'+(edit===i?'请按键':short(input.layouts[row][i]))+'</kbd><span>'+btns[i]+'</span></button>').join('')+'</div>'+
  '<p>点击键位后按新键，遇到重复会交换。N0～N9 代表小键盘。浏览器会合并外接键盘，请让各玩家使用不同键位组。按 Esc 取消。</p>'+
  '<p class="connected">'+icon('pad')+' 已连接 '+input.pads.length+' 个手柄　'+(!isSecureContext?'建议用本机 localhost 启用手柄':'按手柄 A 激活，在席位中选择手柄')+'</p><p>右栏为标准手柄按键。左摇杆或方向键移动，LT 也可防御，RT 发奇招，RB 必杀，Start 键暂停。'+(mode==='lobby'?'':'换设备可在暂停菜单中操作。')+'</p>')
 }
 const choice=(title,k,values,names,from=cfg,act='set')=>`<div class="option"><b>${title}</b><div class="tabs">${values.map((v,i)=>`<button class="${from[k]===v?'active':''}" data-do="${act} ${k} ${v}">${names[i]}</button>`).join('')}</div></div>`
 function settings(){
  popup='rules'
  dialog('对战规则','MATCH RULES',choice('赛制','best',[1,3,5],['一局定胜负','三局两胜','五局三胜'])+choice('回合时限','time',[60,90,99],['60 秒','90 秒','99 秒'])+choice('电脑强度','level',[0,1,2],['入门','标准','挑战'])+choice('随机道具','items',[true,false],['开启','关闭'])+choice('场地机关','hazards',[true,false],['开启','关闭'])+
   '<p>每局双方的生命值为 100，初始能量为 25。超时比较生命，同血量进入一击决胜。'+(cfg.hazards?' '+stages[cfg.stage].desc:'')+'</p><button class="confirm" data-do="close">确定</button>')
 }
 function options(){
  if(popup==='listening')listening.stop()
  popup='options'
  const slider=(key,name)=>`<label class="mixer"><b>${name}</b><input type="range" aria-label="${name}" min="0" max="100" value="${Math.round(mix[key]*100)}" data-mix="${key}"><output>${Math.round(mix[key]*100)}</output></label>`
  const chips=(key,name)=>`<button data-do="test ${key}">${icon('play')}${name}</button>`
  dialog('设置','OPTIONS',`<div class="settingsGrid"><section><h3>声音</h3>
    ${slider('master','总音量')}${slider('music','配乐')}${slider('effects','音效')}${slider('dialogue','人物台词')}${slider('announcer','英文裁判')}
    <div class="tabs playback">${chips('2','林黛玉')}${chips('1','派大星')}${chips('0','八神庵')}${chips('3','诸葛亮')}${chips('4','篮球精灵')}${chips('5','直播机甲')}${chips('ref','裁判')}</div>
   </section><section><h3>画面与操作</h3>
   ${choice('画质','low',[false,true],['精细','流畅'],view,'screen')}
   ${choice('镜头','reduced',[false,true],['动感','平稳'],view,'screen')}
   ${choice('字幕','subtitles',[true,false],['开启','关闭'],view,'screen')}
   <div class="menu"><button data-do="controls">控制器</button><button data-do="sound">${sound.on?'静音':'开启声音'}</button><button data-do="fullscreen">全屏</button></div>
   </section></div>
   <div class="voiceLink"><span>本机保存设置　·　内置语音为合成演绎</span><button data-do="voices">台词试听与替换　→</button></div>
   <button class="confirm" data-do="close">完成</button>`,'settings')
 }
 function tactics(keys){
  const [left,right,,low,,light,heavy,skill,block]=keys
  const notes=[
   ['前冲 / 后撤',left+' '+left+' 或 '+right+' '+right,'快速连点两次方向。向后撤步的前 5 帧可以避开攻击。'],
   ['高低防御',block+' / '+low+' + '+block,'站防挡跳击和蓄力重击，蹲防挡低扫。向后走也能防，手动防御起手 4 帧内可精准招架。'],
   ['下段 / 扫倒',low+' + '+light+' / '+heavy,'蹲轻击起手快，蹲重击能扫倒。跳跃可躲开地面的低扫。'],
   ['投技 / 拆投',light+' + '+heavy,'贴身同时按轻重击可破防投掷，按后方向可换边。被抓住后 '+frameData.tech+' 帧内同按可拆投。'],
   ['连段取消',light+' → '+light+' → '+skill,'近身轻击命中就能接轻击、重击或技能。重击接技能，技能接满气必杀。连段越长单次伤害越低。'],
   ['强化技能',block+' + '+skill,'消耗 25 能量加快出手并提高威力，可加方向。命中高伤害招式会累积能量。'],
   ['断连',block+' + '+heavy,'受击时按住防御点重击，消耗 50 能量弹开近敌。破防硬直、倒地和演出期间无法发动。'],
   ['破防 / 确反','GUARD','持续防御会减少防御槽。打空或被挡后的收招容易被反击。挡住技能仍有少量伤害，至少保留 1 点生命。']
  ]
  return `<div class="rulesList">${notes.map(([title,k,ex])=>`<div><strong>${title}</strong><kbd>${k}</kbd><span>${ex}</span></div>`).join('')}</div><p>手柄轻、重为 X、Y，防御为 LB 或 LT，技能为 B。动作以每秒 60 帧判定。</p>`
 }
 function pauseMenu(){
  popup='pause'
  const lab=match.lab
  const test=lab?`<button data-do="dummy">陪练 · ${dummies.find(a=>a[0]===match.cfg.dummy)[1]}</button>`:''
  dialog(lab?'训练暂停':'对战暂停','PAUSED','<div class="options">'+slots.map((p,i)=>'<div>'+badge(i)+devices(i)+'</div>').join('')+'</div><div class="menu"><button class="confirm" data-do="resume">继续'+(lab?'训练':'对战')+'</button>'+test+'<button data-do="guide">招式表</button><button data-do="controls">控制器</button><button data-do="options">设置</button><button data-do="'+(lab?'rewind':'start')+'">'+(lab?'重置训练':'重新开局')+'</button><button data-do="back">返回选人</button><button data-do="home">主菜单</button></div>','small')
 }
 function pause(){
  if(mode!=='fight'&&mode!=='count')return
  oldmode=mode;mode='paused'
  const first=call.first
  sound.stop();call.first=first
  input.clear();pauseMenu()
 }
 function resume(){
  if(slots.some(s=>!s.cpu&&!padReady(s.device))){toast('手柄已断开，请更换设备');return}
  mode=oldmode;now=performance.now();dismiss()
 }
 function finish(){
  mode='end';popup='end'
  const f=match.f,i=f.winner
  dialog(f.players[i].def.name+' 获胜',match.perfect?'PERFECT VICTORY':'VICTORY',
   `<div class="finalScore">${match.wins[0]} <span> ／ </span> ${match.wins[1]}</div>
    <table><thead><tr><th>斗士</th><th>获胜回合</th><th>总伤害</th><th>最高连击</th></tr></thead><tbody>${f.players.map((p,j)=>
     `<tr class="${j===i?'win':''}"><td>${badge(j)} ${p.def.name}</td><td>${match.wins[j]}</td><td>${Math.round(match.totals[j])}</td><td>${match.high[j]}</td></tr>`).join('')}</tbody></table>
    <div class="menu"><button class="confirm" data-do="start">再战一场</button><button data-do="remap">更换场景</button><button data-do="back">返回选人</button><button data-do="home">主菜单</button></div>`,'results')
 }


 function event(e){
  view.emit(e)
  if(e.type!=='end'){
   if(e.type!=='ko')sound.fx(e)
   call.event(e)
  }
  board?.react(e)
 }
 function prepare(){
  const f=match.f
  view.reset()
  document.body.className='playing'+(match.lab?' trainingHall':'')
  mode=match.phase;match.once=false
  call.reset();input.clear()
  board=new Scoreboard(match,app,tile,input)
  view.draw(f,.016)
  now=performance.now()
 }
 async function start(){
  if(mode==='loading')return
  if(slots.some(s=>!s.cpu&&!padReady(s.device))){toast('控制器尚未连接，请按 A 激活或更换设备');return}
  save('versus',cfg);dismiss();mode='loading';sound.unlock()
  pendingArena=null
  sound.stop();call.cue('vs')
  if(!view.reduced)call.announce('ready',2)
  document.body.className='loading'
  app.innerHTML=duelCard(cfg,slots,kind==='lab')
  board=null
  const minimum=new Promise(resolve=>setTimeout(resolve,view.reduced?460:1360))
  try{
   await salon.exit()
   match=new Contest(cfg,kind==='lab',event)
   await view.open(match.f)
   await minimum
   prepare()
  }catch(e){console.error(e);rewindCast();toast('场景加载失败，请检查模型文件和 WebGL 2')}
 }
 function signal(phase,id){
  switch(phase){
   case 'round':board.banner(id==='final'||id==='extra'?id:'next');call.cue('round');call.announce(id,3);break
   case 'fight':board.banner('fight');call.cue('fight');call.announce('fight',3);break
   case 'live':mode='fight';input.clear();break
   case 'clear':board.banner();break
   case 'tick':call.cue('beat');if(id===10)call.announce('danger',2);break
   case 'stop':
    mode='round';input.clear()
    if(id==='time')call.cue('bell')
    $('#burst').className='';board.banner(id);call.announce(id,3);break
   case 'score':
    board.banner(id==='draw'?id:'score')
    call.cue(match.over?'victory':'seal');call.announce(match.mark==='extra'&&id!=='draw'?'victory':id,3);break
   case 'cheer':call.fighter(match.f.players[id].c,'win');break
   case 'results':finish();break
   case 'next':prepare();break
  }
 }
 function changeDummy(){
  const v=dummies.findIndex(a=>a[0]===match.cfg.dummy)
  match.setDummy(dummies[(v+1)%dummies.length][0]);slots[1].cpu=true
  if(mode==='paused')pauseMenu()
 }
 function leave(dest){
  dismiss();sound.stop();board=match=null
  view.reset()
  if(dest==='pick')rewindCast()
  else lobby(dest)
 }
 function action(command,id){
  sound.unlock()
  const [name,arg,val]=command.split(' '),n=+arg
  if(['close','back','home'].includes(name))call.cue('out')
  else if(!['solo','pair','lab','choose','map','shuffle','lock','prev','start','test'].includes(name))call.cue('tick')
  switch(name){
   case 'solo':case 'pair':case 'lab':enter(name,id);break
   case 'prev':previous();break
   case 'choose':choose(n);break
   case 'seat':seat(n);break
   case 'lock':lock();break
   case 'preview':location.search='?preview=lin&move=8';break
   case 'theatre':if(online)location.href='Theatre.html';break
   case 'map':setMap(n);break
   case 'shuffle':setMap((cfg.stage+1+Math.floor(Math.random()*(stages.length-1)))%stages.length);break
   case 'start':start();break
   case 'rewind':if(match?.lab){
    if(mode==='paused')dismiss()
    match.rewind();sound.stop();prepare();call.cue('recover')
   }break
   case 'dummy':changeDummy();break
   case 'guide':info=slots[current].char;book=0;guide();break
   case 'book':book=n;guide();break
   case 'watch':location.search='?preview='+(book===2?'star2':roster[info].id)+'&move='+n;break
   case 'info':info=n;if(book===2&&info!==1)book=1;guide();break
   case 'rules':settings();break
   case 'set':cfg[arg]=JSON.parse(val);save('versus',cfg);settings();break
   case 'options':options();break
   case 'voices':
    fromSettings=popup==='options'
    popup='listening';sound.stop()
    listening.open(arg,val);break
   case 'role':listening.role(n);break
   case 'listen':listening.select(n);break
   case 'hear':listening.play();break
   case 'recordFile':$('#recordFile').click();break
   case 'recordRestore':listening.replace(null);break
   case 'test':
    if(!sound.on){sound.toggle();save('sound',true);options()}
    if(!sound.ctx)return
    if(arg==='ref')call.announce('one',3)
    else{
     if(!sound.dialogue.on)sound.dialogue.enable(true)
     if(call.current){sound.release(call.current,sound.ctx.currentTime);call.current=null}
     call.fighter(n,'select')
    }
    break
   case 'screen':
    view[arg]=val==='true';save(({low:'lite',reduced:'steady',subtitles:'captions'})[arg],view[arg])
    document.documentElement.classList.toggle('steady',view.reduced)
    if(arg==='low'&&mode==='paused')view.resize()
    try{localStorage.setItem('rr-subtitles',view.subtitles?'on':'off');localStorage.setItem('rr-lite',view.low?'1':'0')}catch{}
    options();break
   case 'controls':priorPopup=popup;edit=null;controls();break
   case 'layout':row=n;edit=null;controls();break
   case 'bind':edit=n;controls();break
   case 'reset':edit=null;input.layouts=freshKeys();save('keys',input.layouts);controls();break
   case 'close':
    if(popup==='listening'&&fromSettings)options()
    else if(popup==='pause')resume()
    else if(popup==='end')leave('pick')
    else if(popup==='controls'&&priorPopup==='options'){edit=null;options()}
    else close()
    break
   case 'pause':pause();break
   case 'resume':resume();break
   case 'back':leave('pick');break
   case 'remap':leave('map');break
   case 'home':leave('home');break
   case 'sound':
    sound.toggle();save('sound',sound.on)
    if(popup==='options')options();else if(popup==='pause')pauseMenu();else lobby()
    break
   case 'fullscreen':
    try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>toast('浏览器拒绝全屏，请尝试 F11'))}catch{toast('当前浏览器不支持全屏')}
    break
  }
 }
 document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
 document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch'||popup||mode!=='lobby')return
  const button=e.target.closest('[data-menu],[data-index],.venue')
  if(!button||button.contains(e.relatedTarget))return
  if(button.classList.contains('future'))showReserve(+button.dataset.index)
  if(button.dataset.menu!=null&&menu!==+button.dataset.menu)setMenu(+button.dataset.menu)
  else if(button.dataset.index!=null||button.classList.contains('venue'))call.cue('tick')
 })
 document.addEventListener('pointerout',e=>{
  if(e.pointerType==='touch'||mode!=='lobby'||page!=='pick')return
  const button=e.target.closest('.faceTile.future')
  if(button&&!button.contains(e.relatedTarget))showReserve(cursor)
 })
 document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]')
  if(button)action(button.dataset.do)
  else if(e.target===modal&&popup!=='end')action('close')
 })
 document.addEventListener('input',e=>{
  if(!e.target.dataset.mix)return
  const key=e.target.dataset.mix,n=Number(e.target.value)
  mix[key]=n/100;sound.mix(mix);save('mix',mix)
  e.target.nextElementSibling.textContent=n
  if(key==='dialogue'&&n&&sound.dialogue&&!sound.dialogue.on)sound.dialogue.enable(true)
 })
 document.addEventListener('change',e=>{
  if(e.target.dataset.slot==null)return
  const i=+e.target.dataset.slot
  assign(i,e.target.value)
  if(mode==='paused')pauseMenu()
  else{if(kind!=='lab')kind=slots[1].cpu?'solo':'pair';lobby()}
 })


 function guideStep(step){
  const all=info===1?[0,1,2,3]:[0,1,3]
  action('book '+all[(all.indexOf(book)+step+all.length)%all.length])
 }
 function popupPad(k){
  if(k==='skill'){action('close');return}
  if(popup==='listening'){listening.step(k);return}
  if(k==='menu'&&(popup==='pause'||popup==='end')){action(popup==='pause'?'resume':'start');return}
  if(popup==='guide'){
   if(k==='up'||k==='down'||k==='trick')guideStep(k==='up'?-1:1)
   else if(k==='left'||k==='right')action('info '+cycle(info,k==='left'?-1:1))
   return
  }
  const choices=[...modal.querySelectorAll('button[data-do]:not(.tool),input[type="range"]')]
  const index=choices.indexOf(document.activeElement)
  let dest=index
  if(k==='jump'||k==='menu'){
   if(index>=0)choices[index].click()
   else (modal.querySelector('.confirm')||choices[0])?.click()
   return
  }
  if(['left','right','up','down'].includes(k)){
   if(index>=0&&choices[index].tagName==='INPUT'&&(k==='right'||k==='left')){
    const slider=choices[index];slider.value=+slider.value+(k==='right'?5:-5)
    slider.dispatchEvent(new Event('input',{bubbles:true}));return
   }
   dest=index<0?0:(index+choices.length+(k==='down'||k==='right'?1:-1))%choices.length
   choices[dest]?.focus()
   call.cue('tick')
  }
 }
 function navigate(k,id){
  sound.unlock()
  if(popup){popupPad(k);return}
  if(mode!=='lobby'){
   if(k==='menu')pause()
   if(mode==='fight'&&match?.lab&&k==='reset')action('rewind')
   return
  }
  const left=k==='left',up=k==='up',direction=left||up?-1:1
  const move=left||up||k==='right'||k==='down'
  const accept=k==='jump'||k==='menu'
  if(k==='skill'){previous();return}
  if(k==='light'){action('guide');return}
  if(page==='home'){
   if(move)setMenu(menu+direction)
   if(accept)action(menus(online)[menu][0],id)
   return
  }
  if(k==='heavy'){action(kind==='lab'?'controls':'rules');return}
  if(page==='pick'){
   if(id&&kind==='pair'){
    const seatId=slots.findIndex(s=>!s.cpu&&s.device===id)
    if(seatId===-1&&accept){
     const next=slots.findIndex((s,i)=>!ready[i]&&(s.cpu||s.device[0]==='k'||!padReady(s.device)))
     if(next>=0){assign(next,id);seat(next);toast(deviceName(id)+' 已加入 '+(next+1)+'P');return}
    }
    if(seatId>=0&&seatId!==current){
     if(ready[seatId])return
     seat(seatId)
    }
   }
   if(k==='switch'||k==='guard'){action('seat '+(1-current));return}
   if(move)point((cursor+tiles.length+direction*(k==='down'||up?6:1))%tiles.length)
   if(accept)action('lock')
   return
  }
  if(move)action('map '+((cfg.stage+direction+stages.length)%stages.length))
  if(k==='trick')action('shuffle')
  if(accept)action('start')
 }
 const navKeys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Enter:'jump',Space:'jump',KeyJ:'jump',Numpad1:'jump',KeyK:'skill',F1:'light',Tab:'switch',Backspace:'skill'}
 document.addEventListener('keydown',e=>{
  const k=e.code
  if(e.ctrlKey||e.metaKey||e.altKey||k==='F11'||k==='F12')return
  if(e.target.tagName==='SELECT'&&!['Escape','Tab'].includes(k))return
  if(edit!==null){
   e.preventDefault()
   if(!['Escape','Tab','Enter','Backspace','F1'].includes(k))input.bind(row,edit,k)
   edit=null;controls();return
  }
  if(k==='Escape'){if(!e.repeat)popup?action('close'):mode==='lobby'?previous():pause();return}
  if(mode==='fight'||mode==='count'){
   e.preventDefault()
   if(!e.repeat&&k==='F1'){pause();action('guide');return}
   if(k==='Backspace'&&match.lab){if(!e.repeat)action('rewind');return}
   if(!input.native)input.key(k)
   return
  }
  if(e.repeat)return
  if(popup){
   if(e.target.tagName==='INPUT')return
   if(popup==='listening'&&['Enter','Space'].includes(k)&&e.target.tagName!=='BUTTON'){
    e.preventDefault();listening.play();return
   }
   if(k==='Enter'&&document.activeElement.tagName!=='BUTTON'&&['end','pause'].includes(popup)){e.preventDefault();action(popup==='end'?'start':'resume')}
   else if(k.startsWith('Arrow')){e.preventDefault();popupPad(navKeys[k])}
   return
  }
  if(mode!=='lobby'||!navKeys[k]||k==='Tab'&&page!=='pick')return
  if(['Enter','Space'].includes(k)&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
  e.preventDefault()
  navigate(navKeys[k])
 })
 window.rrKeyboard=(i,bits,joined)=>{
  if(i===-1){
   input.native=true
   for(const [j,s] of slots.entries())if(s.device[0]==='k'){s.cpu=true;s.device='u'+j}
   if(mode==='lobby')lobby()
   toast('独立键盘模式 · 每把键盘依次按 J 加入');return
  }
  if(i<0||i>=2)return
  const before=input.usb[i]||0,id='u'+i
  input.physical(i,bits)
  if(joined&&mode==='lobby'){
   let slot=slots.findIndex(s=>s.device===id)
   if(slot<0)slot=slots.findIndex(s=>s.cpu)
   if(slot<0)return
   assign(slot,id)
   if(page==='pick'&&slot===current)seat(slot)
   else lobby()
   toast(deviceName(id)+' → '+(slot+1)+'P');return
  }
  if(mode==='lobby'||popup){
   const edge=bits&~before
   for(let j=0;j<actions.length;j++)if(edge&1<<j){
    navigate(({light:'jump',heavy:'skill',trick:'light'})[actions[j]]||actions[j],id)
    break
   }
  }
 }
 addEventListener('blur',pause)
 addEventListener('resize',()=>{
  if(mode!=='lobby'){
   view.resize()
   if(match&&mode!=='loading')view.draw(match.f,0)
  }else if(page==='map')view.resize()
  else if(page==='pick')salon.size=''
 })
 function refreshDevices(e){
  input.refresh()
  if(e.type==='gamepaddisconnected'&&slots.some(s=>!s.cpu&&s.device==='g'+e.gamepad.index)){pause();toast('手柄已断开')}
  if(mode==='lobby')lobby()
  if(popup==='controls')controls()
  if(popup==='pause')pauseMenu()
 }
 addEventListener('gamepadconnected',refreshDevices)
 addEventListener('gamepaddisconnected',e=>{delete input.last[e.gamepad.index];refreshDevices(e)})
 function frame(ms){
  requestAnimationFrame(frame)
  const dt=Math.min(.166,Math.max(0,(ms-now)*.001));now=ms
  input.poll((id,k)=>navigate(k,id))
  if(mode==='lobby'){
   salon.frame(dt);if(popup!=='listening')call.menu(page)
   if(pendingArena!=null&&page==='map'&&sound.ctx?.currentTime>=pendingArena){
    pendingArena=null;call.announce('arena',2)
   }
   return
  }
  if(!match||!['fight','count','round'].includes(mode))return
  match.advance(dt,()=>input.get(slots),signal)
  const f=match.f
  view.draw(f,dt)
  document.body.classList.toggle('cinematic',!!view.cinematic)
  if(mode==='fight'&&!view.cinematic){call.update();sound.music(cfg.stage)}
  board.tick()
 }
 lobby()
 if(params.has('voices')){
  popup='listening'
  listening.open(params.get('voices'),params.get('line'))
 }
 requestAnimationFrame(frame)
}
