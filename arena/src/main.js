import {StageView} from './scene.js'
import {Fight} from './fight.js'
const view=new StageView(document.querySelector('#world'),document.querySelector('#fx')),params=new URLSearchParams(location.search)
async function capture(){
 if(params.has('face'))await view.portrait(+params.get('face'))
 else{
 const f=new Fight({stage:+params.get('stage'),slots:params.has('empty')?[]:[0,1,2,3].map(char=>({char})),lives:3})
 await view.open(f);view.draw(f,.03,params.has('empty'))
 }
 document.body.dataset.ready=1
}
import {details,asset,roster,colors,stages,actionNames,btns,short,labels,rules} from './data.js'
import {tick} from './fight.js'
import {Sound} from './audio.js'
import {Input,read,save,freshKeys} from './input.js'
if(params.has('face')||params.has('stage')){document.body.className='photo';capture()}else boot()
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
  play:'M6 4L19 12L6 20Z',user:'M4 20Q4 14 12 14Q20 14 20 20 M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7',plus:'M4 12H20 M12 4V20'
 }
 function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'}
 const tile=(name,txt,act)=>'<button class="tool" title="'+txt+'" aria-label="'+txt+'" data-do="'+act+'">'+icon(name)+'</button>'
 const media=c=>asset('./media/'+roster[c].id+(c<3?'.webp':'.png'))
 const photo=c=>'<div class="pic p'+c+'"><img alt="" src="'+media(c)+'"></div>'
 const badge=i=>'<strong class="badge" style="--pc:'+colors[i]+'">'+(i+1)+'P</strong>'
 const opts=(entries,now)=>entries.map(([val,word])=>'<option value="'+val+'"'+(String(now)===String(val)?' selected':'')+'>'+word+'</option>').join('')
 const cfg=read('lobby',{count:2,stage:0,slots:[0,1,2,3].map((char,i)=>({char,device:'k'+i,cpu:i>0})),teams:false,lives:3,time:180,level:1,items:true,hazards:true})
 let current=0,mode='lobby',popup='',info=0,edit=null,row=0,now=performance.now(),f,acc=0,count=0,toastId,burstId,oldmode,elapsed=0,combo=0
 for(const s of cfg.slots)if(s.device[0]==='u')s.device='k'+cfg.slots.indexOf(s)
 const slots=()=>cfg.slots.slice(0,cfg.count)
 const deviceName=id=>id==='cpu'?'电脑 CPU':(id[0]==='k'?'键盘 ':id[0]==='u'?'独立键盘 ':'手柄 ')+(Number(id.slice(1))+1)
 const padReady=id=>id[0]==='u'?input.usb[+id.slice(1)]!=null:id[0]!=='g'||input.pads.some(p=>p.index===+id.slice(1))
 sound.on=read('sound',true)
 function toast(text){const el=$('#toast');el.textContent=text;el.className='on';clearTimeout(toastId);toastId=setTimeout(()=>el.className='',2800)}
 function devices(i){
  const slot=cfg.slots[i]
  const all=['cpu',...(input.native?Array.from(input.usb,(_,j)=>'u'+j):['k0','k1','k2','k3']),...input.pads.map(p=>'g'+p.index)]
  if(!all.includes(slot.device)&&!slot.cpu)all.push(slot.device)
  return '<select data-slot="'+i+'" aria-label="'+(i+1)+'P 控制器">'+opts(all.map(d=>[d,deviceName(d)+(padReady(d)?'':' · 断开')]),slot.cpu?'cpu':slot.device)+'</select>'
 }
 function assign(i,device){
  const s=cfg.slots[i]
  if(device==='cpu')s.cpu=true
  else {
   const taken=cfg.slots.find(o=>o!==s&&o.device===device&&!o.cpu)
   if(taken){taken.device=s.device;taken.cpu=s.cpu}
   s.device=device;s.cpu=false
  }
 }
 function lobby(){
  mode='lobby';current=Math.min(current,cfg.count-1);input.clear()
  document.body.className='lobby';input.refresh();save('lobby',cfg)
  const r=cfg.slots[current],level=stages[cfg.stage]
  app.innerHTML='<main class="wrap"><header><div class="logo"><svg viewBox="0 0 65 57"><path fill="#ffdf27" d="M12 4H48L30 24H48L13 55L22 34H0L19 14H6Z"/><path fill="#fff" d="M54 4H65L47 19H41ZM49 28H61L28 54Z"/></svg><div>次元擂台<small>RIFT RUMBLE</small></div></div>'+
  '<nav><button data-do="guide">'+icon('book')+'招式表</button><button data-do="controls">'+icon('pad')+'控制器</button>'+tile(sound.on?'speaker':'mute','声音','sound')+tile('full','全屏','fullscreen')+'</nav></header>'+
  '<section class="title"><div class="titleName"><h1>选择斗士</h1><i>FIGHTER SELECT</i></div><div class="seg"><span>参战人数</span>'+[2,3,4].map(x=>'<button data-do="count '+x+'" class="'+(cfg.count===x?'yes':'')+'">'+x+'P</button>').join('')+'</div></section>'+
  '<div class="roster" style="--sel:'+colors[current]+'">'+roster.map((o,c)=>{
    const players=slots().map((s,i)=>s.char===c?badge(i):'').join('')
    return '<button class="card c'+c+(r.char===c?' chosen':'')+'" data-do="pick '+c+'" style="--ink:'+o.color+'"><div class="paper">'+photo(c)+'<div class="slash"></div></div><div class="marks">'+players+'</div><div class="cardtext"><span>'+o.en+'</span><b>'+o.name+'</b><small>'+o.role+'</small></div></button>'
  }).join('')+'</div>'+
  '<div class="seats">'+cfg.slots.map((s,i)=>i>=cfg.count?'<button class="vacant" data-do="add '+i+'">'+icon('plus')+'加入 '+(i+1)+'P</button>':'<div style="--pc:'+colors[i]+'" class="seat'+(i===current?' edit':'')+'"><button data-do="seat '+i+'">'+badge(i)+'<b>'+roster[s.char].name+'</b></button>'+devices(i)+'</div>').join('')+'</div>'+
  '<section class="under"><div class="stages"><div class="subtitle"><h2>选择场地</h2><i>STAGE</i><span class="notice">'+(cfg.hazards?'机关 · '+level.event:'机关已关闭')+'</span></div><div class="levels">'+stages.map((s,i)=>'<button class="level '+(i===cfg.stage?'chosen':'')+'" data-do="map '+i+'" title="'+s.desc+'"><img src="'+asset('./media/stage'+i+'.jpg')+'" alt=""><span>'+s.name+'</span></button>').join('')+'</div></div>'+
  '<div class="launch"><button class="rule" data-do="rules">'+icon('sliders')+'<b>'+rules[+cfg.teams]+'</b><span>'+cfg.lives+' 命 · '+cfg.time/60+' 分钟</span>'+icon('chev')+'</button><button class="start" data-do="start"><div>开始对战<small>BATTLE START</small></div>'+icon('arrow')+'</button></div></section>'+
  '<footer><span><em></em> 本地对战　/　'+slots().filter(v=>!v.cpu).length+' 位玩家　'+slots().filter(v=>v.cpu).length+' 位电脑</span><div><kbd>Tab</kbd> 切换席位　<kbd>←</kbd> <kbd>→</kbd> 选人　<kbd>Enter</kbd> 开战</div></footer></main>'
 }
 function dialog(title,sub,content,extra=''){
  modal.innerHTML='<article class="dialog '+extra+'"><div class="dialogtitle"><h2>'+title+'</h2><i>'+sub+'</i>'+tile('close','关闭','close')+'</div>'+content+'</article>'
  modal.className='open'
 }
 function close(){
  popup='';edit=null;modal.className='';modal.innerHTML='';input.clear()
  if(mode==='paused')pauseMenu()
  else if(mode==='lobby')lobby()
 }
 function guide(){
  popup='guide'
  const o=roster[info],device=cfg.slots[current].device,keys=(input.native?freshKeys()[0]:input.layouts[device[0]==='k'?Number(device[1]):0]).map(short)
  const hints=[keys[5],keys[6],keys[7],'↔ '+keys[7],'↑ '+keys[7],'↓ '+keys[7],keys[9]]
  dialog('招式表','MOVE LIST','<div class="tabs">'+roster.map((a,i)=>'<button class="'+(i===info?'active':'')+'" data-do="info '+i+'">'+a.name+'</button>').join('')+'</div><div class="manual" style="--ink:'+o.color+'"><aside>'+photo(info)+'<div><h3>'+o.name+'</h3><strong>被动 · '+o.passive+'</strong><p>'+o.tip+'</p></div></aside><div class="moves">'+o.moves.map((m,k)=>'<div><span>'+labels[k]+'</span><b>'+m+'</b><kbd>'+hints[k]+' · '+['X','Y','B','←/→ B','↑ B','↓ B','RB'][k]+'</kbd><small>'+details[info][k]+'</small></div>').join('')+'</div></div><p>键位为键盘 · 手柄。伤害越高越易被击飞。二段跳后接上方技能回场，开盾瞬间招架，方向加防御可闪避。能量满格后施放必杀。</p>')
 }
 function controls(){
  popup='controls'
  if(input.native){dialog('独立键盘','LOCAL KEYBOARDS','<p>在选人画面依次按每把键盘的 J 加入。所有独立键盘使用相同的固定键位。最多四人。</p><div class="bindings">'+actionNames.map((a,i)=>'<button><b>'+a+'</b><kbd>'+short(freshKeys()[0][i])+'</kbd><span>'+btns[i]+'</span></button>').join('')+'</div><p>右栏为手柄按键。Esc 或手柄 Start 暂停。切换到普通浏览器模式可自定义键位。</p>');return}
  dialog('控制器','INPUT','<div class="tabs">'+[0,1,2,3].map(i=>'<button class="'+(i===row?'active':'')+'" data-do="layout '+i+'">键盘 '+(i+1)+'</button>').join('')+'<button data-do="reset">恢复默认</button></div>'+
  '<div class="bindings">'+actionNames.map((a,i)=>'<button data-do="bind '+i+'" class="'+(edit===i?'listening':'')+'"><b>'+a+'</b><kbd>'+(edit===i?'请按键':short(input.layouts[row][i]))+'</kbd><span>'+btns[i]+'</span></button>').join('')+'</div>'+
  '<p>点击键位后按新键，遇到重复会交换。N0～N9 代表小键盘。浏览器会合并外接键盘，请让各玩家使用不同键位组。按 Esc 取消。</p>'+
  '<p class="connected">'+icon('pad')+' 已连接 '+input.pads.length+' 个手柄　'+(!isSecureContext?'建议用本机 localhost 启用手柄':'按手柄 A 激活，在席位中选择手柄')+'</p><p>右栏为标准手柄按键。左摇杆或方向键移动，扳机也可防御和必杀，Start 键暂停。'+(mode==='lobby'?'':'换设备可在暂停菜单中操作。')+'</p>')
 }
 function settings(){
  popup='rules'
  const optsRow=(title,k,values,names)=>'<div class="option"><b>'+title+'</b><div class="tabs">'+values.map((v,i)=>'<button class="'+(cfg[k]===v?'active':'')+'" data-do="set '+k+' '+v+'">'+names[i]+'</button>').join('')+'</div></div>'
  dialog('对战规则','MATCH RULES',optsRow('对战模式','teams',[false,true],rules)+optsRow('每人生命','lives',[1,3,5],['1 命','3 命','5 命'])+optsRow('比赛时限','time',[60,180,300],['1 分钟','3 分钟','5 分钟'])+optsRow('电脑强度','level',[0,1,2],['入门','标准','挑战'])+optsRow('随机道具','items',[true,false],['开启','关闭'])+optsRow('场地机关','hazards',[true,false],['开启','关闭'])+
   '<p>'+(cfg.teams?'组队固定为 1P + 3P 对战 2P + 4P，队友无伤。':'混战中只剩一方即获胜，超时优先比较剩余生命。')+' '+stages[cfg.stage].desc+'</p><button class="confirm" data-do="close">确定</button>')
 }
 function hud(){
  app.innerHTML='<div class="clock"><span>'+f.stage.name+'</span><b id="clock"></b>'+tile('pause','暂停','pause')+'</div><div id="count"></div><div id="burst"></div><div class="hud">'+f.players.map((p,i)=>'<div id="p'+i+'" class="panel" style="--pc:'+colors[i]+'">'+photo(p.c)+'<div class="readout"><div>'+badge(i)+'<b>'+p.def.name+'</b><small>'+(cfg.teams?(i%2?'蓝队':'红队'):p.slot.cpu?'CPU':'')+'</small></div><strong>0%</strong><span class="stock"></span><div class="meter"><div></div></div></div></div>').join('')+'</div>'
  updateHUD()
 }
 function updateHUD(){
  const time=Math.ceil(f.left),txt=Math.floor(time/60)+':'+String(time%60).padStart(2,'0')
  if($('#clock').textContent!==txt)$('#clock').textContent=txt
  for(const p of f.players){
   const el=$('#p'+p.i),part=el.querySelector('.readout>strong'),damage=Math.floor(p.damage)
   if(part.textContent!==damage+'%'){part.textContent=damage+'%';part.style.color=damage>=100?'#ff685d':damage>55?'#ffdc5c':'#fff'}
   const st=el.querySelector('.stock')
   if(st.dataset.n!=p.lives){st.dataset.n=p.lives;st.innerHTML='<b></b>'.repeat(p.lives)}
   el.classList.toggle('dead',!p.lives);el.classList.toggle('full',p.energy>=100)
   el.querySelector('.meter div').style.width=p.energy+'%'
  }
 }
 function event(e){
  view.emit(e);sound.fx(e)
  if(e.type==='super'){
   const el=$('#burst');el.innerHTML=badge(e.i)+e.word;el.className='active'
   clearTimeout(burstId);burstId=setTimeout(()=>el.className='',910)
  }
 }
 async function start(){
  if(mode==='loading')return
  if(slots().some(s=>!s.cpu&&!padReady(s.device))){toast('手柄尚未连接，请按 A 激活或更换席位设备');return}
  save('lobby',cfg);input.clear();popup='';modal.innerHTML='';modal.className='';mode='loading';sound.unlock()
  document.body.className='loading';app.innerHTML='<div class="loader"><b>准备入场</b><span>'+stages[cfg.stage].name+'　 /　 LOADING</span></div>'
  try{
   f=new Fight({...cfg,slots:slots()},event)
   await view.open(f)
   hud();count=3.0;combo=0;acc=0;elapsed=0;now=performance.now();document.body.className='playing';mode='count'
  }catch(e){console.error(e);lobby();toast('场景加载失败，请检查模型文件和 WebGL 2')}
 }
 function pauseMenu(){
  popup='pause'
  dialog('暂停','PAUSED','<div class="options">'+slots().map((p,i)=>'<div>'+badge(i)+devices(i)+'</div>').join('')+'</div><div class="menu"><button class="confirm" data-do="resume">继续对战</button><button data-do="controls">控制器</button><button data-do="guide">招式表</button><button data-do="sound">'+(sound.on?'关闭':'开启')+'声音</button><button data-do="start">重新开局</button><button data-do="back">返回选人</button></div>','small')
 }
 function pause(){
  if(mode!=='fight'&&mode!=='count')return
  oldmode=mode;mode='paused';input.clear();pauseMenu()
 }
 function resume(){
  if(slots().some(s=>!s.cpu&&!padReady(s.device))){toast('手柄断开，请更换席位设备');return}
  mode=oldmode;now=performance.now();close()
 }
 function finish(){
  mode='end';popup='end'
  const winner=f.winner,txt=winner<0?'平局':(cfg.teams?winner===0?'红队':'蓝队':f.players[winner].def.name)+' 获胜'
  dialog(txt,'RESULTS','<table><thead><tr><th>斗士</th><th>击飞</th><th>跌出</th><th>输出</th><th>余命</th></tr></thead><tbody>'+
   f.players.map(p=>'<tr class="'+(p.team===winner?'win':'')+'"><td>'+badge(p.i)+' '+p.def.name+'</td><td>'+p.ko+'</td><td>'+p.falls+'</td><td>'+Math.round(p.total)+'%</td><td>'+p.lives+'</td></tr>').join('')+
   '</tbody></table><div class="menu"><button data-do="back">返回选人</button><button class="confirm" data-do="start">再战一局</button></div>','results')
 }
 function action(command){
  sound.unlock();sound.fx({type:'click'})
  const [name,arg,val]=command.split(' '),n=+arg
  switch(name){
   case 'pick':cfg.slots[current].char=n;lobby();break
   case 'seat':current=n;lobby();break
   case 'add':cfg.count=n+1;current=n;if(!input.native)assign(n,'k'+n);lobby();break
   case 'count':cfg.count=n;if(n<4)cfg.teams=false;lobby();break
   case 'map':cfg.stage=n;lobby();break
   case 'start':start();break
   case 'guide':info=cfg.slots[current].char;guide();break
   case 'info':info=n;guide();break
   case 'rules':settings();break
   case 'set':cfg[arg]=JSON.parse(val);if(cfg.teams)cfg.count=4;settings();break
   case 'controls':edit=null;controls();break
   case 'layout':row=n;edit=null;controls();break
   case 'bind':edit=n;controls();break
   case 'reset':edit=null;input.layouts=freshKeys();save('keys',input.layouts);controls();break
   case 'close':popup==='pause'?resume():popup==='end'?action('back'):close();break
   case 'pause':pause();break
   case 'resume':resume();break
   case 'back':mode='lobby';close();break
   case 'sound':sound.toggle();save('sound',sound.on);if(popup==='pause')pauseMenu();else lobby();break
   case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>toast('浏览器拒绝全屏，请尝试 F11'));break
  }
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]')
  if(button)action(button.dataset.do)
  else if(e.target===modal&&popup!=='end')action('close')
 })
 document.addEventListener('change',e=>{
  if(e.target.dataset.slot!=null){
   assign(+e.target.dataset.slot,e.target.value)
   if(mode==='paused')pauseMenu();else lobby()
  }
 })
 document.addEventListener('keydown',e=>{
  const k=e.code
  if(e.ctrlKey||e.metaKey||e.altKey||k==='F11'||k==='F12')return
  if(e.target.tagName==='SELECT'&&!['Escape','Tab'].includes(k))return
  if(edit!==null){
   e.preventDefault()
   if(k!=='Escape'&&k!=='Tab'&&k!=='Enter')input.bind(row,edit,k)
   edit=null;controls();return
  }
  if(k==='Escape'){if(!e.repeat)popup?action('close'):pause();return}
  if(mode==='fight'||mode==='count'){e.preventDefault();if(!input.native)input.key(k);return}
  if(e.repeat)return
  if(popup){
   if(k==='Enter'&&['end','pause'].includes(popup))action(popup==='end'?'start':'resume')
   else if(popup==='guide'&&['ArrowLeft','ArrowRight'].includes(k))action('info '+((info+(k==='ArrowLeft'?roster.length-1:1))%roster.length))
   return
  }
  if(mode!=='lobby')return
  if(k==='Tab'){e.preventDefault();action('seat '+(current+1)%cfg.count)}
  if(k==='Enter'){e.preventDefault();action('start')}
  if(k==='ArrowLeft'||k==='ArrowRight')action('pick '+(cfg.slots[current].char+(k==='ArrowLeft'?roster.length-1:1))%roster.length)
  if(k==='ArrowUp'||k==='ArrowDown')action('map '+(cfg.stage+(k==='ArrowUp'?2:1))%3)
 })
 window.rrKeyboard=(i,bits,joined)=>{
  if(i===-1){
   input.native=true
   for(const s of cfg.slots)if(s.device[0]==='k')s.cpu=true
   lobby();toast('独立键盘模式 · 每把键盘依次按 J 加入')
   return
  }
  input.physical(i,bits)
  if(joined&&mode==='lobby'){
   const id='u'+i
   let slot=slots().findIndex(s=>s.cpu)
   if(slot<0&&cfg.count<4)slot=cfg.count++
   if(slot<0)slot=current
   assign(slot,id);current=slot;lobby();toast(deviceName(id)+' → '+(slot+1)+'P')
  }
 }
 function gamepad(id,k){
  if(popup){
   if(popup==='pause'&&(k==='menu'||k==='jump'))resume()
   else if(popup==='end'&&(k==='menu'||k==='jump'))start()
   else if(k==='skill')action('close')
   return
  }
  if(mode!=='lobby'){if(k==='menu')pause();return}
  let i=slots().findIndex(s=>!s.cpu&&s.device===id)
  if(i<0&&k==='jump'){
   i=slots().findIndex(s=>s.cpu)
   if(i<0)i=current
   assign(i,id);current=i;lobby();toast((i+1)+'P 已加入 · '+deviceName(id));return
  }
  if(k==='menu'){start();return}
  if(i<0)return
  current=i
  if(k==='left'||k==='right')action('pick '+(cfg.slots[i].char+(k==='left'?roster.length-1:1))%roster.length)
  if(k==='down'||k==='up')action('map '+(cfg.stage+(k==='up'?2:1))%3)
  if(k==='light')action('guide')
 }
 addEventListener('blur',pause)
 addEventListener('resize',()=>{if(mode!=='lobby'){view.resize();if(f&&mode!=='loading')view.draw(f,0)}})
 function refreshDevices(e){
  input.refresh()
  if(e.type==='gamepaddisconnected'&&slots().some(s=>!s.cpu&&s.device==='g'+e.gamepad.index)){pause();toast('手柄断开，已暂停')}
  if(mode==='lobby')lobby()
  if(popup==='controls')controls()
  if(popup==='pause')pauseMenu()
 }
 addEventListener('gamepadconnected',refreshDevices);addEventListener('gamepaddisconnected',e=>{delete input.last[e.gamepad.index];refreshDevices(e)})
 function frame(ms){
  requestAnimationFrame(frame)
  const dt=Math.min(.166,Math.max(0,(ms-now)*.001));now=ms
  input.poll(gamepad)
  if(mode!=='fight'&&mode!=='count')return
  if(mode==='count'){
   count-=dt*1.31
   const mark=Math.ceil(count)
   if(mark!==combo){$('#count').classList.toggle('go',mark===0);combo=mark;$('#count').textContent=mark>0?Math.min(3,mark):'开战！';sound.fx({type:mark>0?'count':'go'})}
   if(count<=0){mode='fight';input.clear()}
  }else{
   elapsed+=dt
   if(elapsed>.28&&$('#count').textContent)$('#count').textContent=''
   acc+=dt
   while(acc>=tick&&!f.done){f.update(input.get(f.cfg.slots));acc-=tick}
   sound.music(cfg.stage)
  }
  view.draw(f,dt);updateHUD()
  if(f.done)finish()
 }
 lobby()
 requestAnimationFrame(frame)
}
