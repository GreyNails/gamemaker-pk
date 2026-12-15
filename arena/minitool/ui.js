import {roster, stages, details, labels} from '../src/data.js'
import {acts} from '../src/demonstration.js'
import {muscleTips} from '../src/repertoire.js'
import {padHTML} from './pad.js'

const icons={
  back:'M14 5l-7 7 7 7M7 12h13', next:'M5 12h14m-7-7 7 7-7 7',carat:'M9 5l7 7-7 7',
  close:'M5 5l14 14M5 19L19 5',pause:'M8 5v14m8-14v14',play:'M7 4l12 8-12 8Z',
  speaker:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m2-9q6 6 0 12',
  quiet:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
  settings:'M3 7h3m5 0h10M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3 17h10m5 0h3m-8 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9q2-1 4 0m6 0q2-1 4 0',
  solo:'M7.9 8a4.1 4.1 0 1 0 8.2 0 4.1 4.1 0 1 0-8.2 0M4 21a8 7 0 0 1 16 0',
  pair:'M3 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M1 20a5.5 6 0 0 1 11 0M14 5a3.5 3.5 0 1 1 1 6.6M15 14a7 6 0 0 1 7 6',
  lab:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 1v6m0 10v6M1 12h6m10 0h6',
  random:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  switch:'M3 8h17l-4-4M21 16H4l4 4',
  loop:'M4 10a8 8 0 1 1 .5 6M4 4v6h6',
  help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 5 2.2c-2 1.2-2 1-2 3m0 3v.1',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  map:'M6 11a6.5 6.5 0 1 1 12 0q-1 3-6 10-5-7-6-10M10 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  tick:'M4 12l5 5L20 6',home:'M2 12 12 3l10 9m-17-2v11h5v-7h4v7h5V10'
}
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const media=name=>'./media/'+name+'.webp'
const card=name=>window.rrMedia[media(name+'-card')]
const posterId=c=>roster[c].id
export const avatar=(id,extra='')=>`<img class="avatar ${extra}" alt="" draggable="false" src="${card(id)}">`
const badge=(i,cfg)=>i===0?'1P':cfg.mode==='pair'?'2P':cfg.mode==='lab'?'陪练':'CPU'
const tabs=[['lin','林黛玉'],['iori','八神庵'],['star','派大星'],['star2','肌肉形态'],...roster.slice(3).map(o=>[o.id,o.name])]
const modes={solo:'单人对战',pair:'双人同屏',lab:'训练道场'}
export const label=id=>tabs.find(t=>t[0]===id)?.[1]||''
export const commands=['轻击 × 3','长按重击','技能','左 / 右 ＋ 技能','上 ＋ 技能','下 ＋ 技能','满能量 · 必杀','半血自动触发','奇招','前 ＋ 奇招','后 ＋ 奇招','上 ＋ 奇招','下 ＋ 奇招','跳起 ＋ 奇招']
const modeLabel=(cfg,i)=>i===0?'选择斗士':cfg.mode==='pair'?'选择 2P 斗士':cfg.mode==='lab'?'选择陪练':'选择对手'
export const actTip=a=>a.extra?a.extra.tip+(a.powered?' '+muscleTips[a.k-8]+'。':''):a.entry?'生命降至一半，站稳后自动变身，奇招得到强化。':details[a.c][a.k]
export const b=(cmd,text,cls='minor')=>`<button type="button" class="${cls}" data-cmd="${cmd}">${text}</button>`
export const ib=(cmd,glyph,name,cls='')=>`<button type="button" class="icon ${cls}" aria-label="${name}" data-cmd="${cmd}">${icon(glyph)}</button>`
export const gold=(cmd,text)=>b(cmd,`<span>${text}</span>${icon('next')}`,'gold')
const header=(title,sub,action=ib('sound','speaker','声音','soundToggle'))=>`<header class="bar">${ib('back','back','返回')}<div><h1>${title}</h1><small>${sub}</small></div>${action}</header>`
const group=(name,values,at,cmd)=>`<div class="line"><strong>${name}</strong><div class="group">${values.map((v,i)=>b(cmd+' '+i,v,i===at?'chosen':'dim')).join('')}</div></div>`
const toggle=(title,key,enabled)=>`<button class="setting" role="switch" aria-checked="${enabled}" data-cmd="toggle ${key}"><strong>${title}</strong><i></i></button>`
export function home(cfg,stats){
  return `<div class="homeArt"></div><div class="homeMist"></div><div class="dust" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i style="--x:${(47*i+1)%99}%;--t:${4+i%6}s;--d:-${(i*3.71)%11}s"></i>`).join('')}</div>
  <div class="page home">
    <div class="homeBar"><div class="emblem"><img src="./media/emblem.webp" alt=""><span>1 V 1</span></div>
      <aside>${ib('help','help','玩法说明')}${ib('sound','speaker','声音','soundToggle')}${ib('settings','settings','对战设置')}</aside>
    </div>
    <section class="wordmark"><h1>次元擂台<sup>壹<br>對<br>壹</sup></h1><div class="roman"><i></i>RIFT RUMBLE<i></i></div></section>
    <nav aria-label="主菜单">
      ${gold('enter solo','单人对战')}
      <div class="gateRow">${[['pair','双人同屏','enter pair'],['lab','训练道场','enter lab'],['book','招式试演','library']].map(([g,t,a])=>b(a,icon(g)+`<span>${t}</span>`,'gate')).join('')}</div>
      <div class="baseline"><i></i>${stats.played?`单人战绩　${stats.wins} 胜　${stats.played-stats.wins} 负`:'六位斗士　·　三座擂台'}<i></i></div>
    </nav>
  </div>`
}
export function pick(cfg,seat){
  const who=cfg.chars[seat],r=roster[who]
  const side=(c,i)=>{
    const fighter=roster[c]
    return `<button class="hero f${i} ${i===seat?'armed':''}" data-cmd="seat ${i}" aria-label="${badge(i,cfg)} ${fighter.name}" aria-pressed="${i===seat}">
      <i class="aura"></i>${avatar(fighter.id)}<div class="name"><small>${badge(i,cfg)}</small><b>${fighter.name}</b><p>${fighter.avatar?'搭档 · '+fighter.avatar:fighter.en}</p></div>
      <i class="edge"></i></button>`
  }
  return `<div class="wall"></div><div class="page pick">
    ${header(modeLabel(cfg,seat),modes[cfg.mode]+'　/　'+(seat+1)+' · 2',ib('manual','book','查看招式'))}
    <div class="pairing">${cfg.chars.map(side).join('')}<div class="versus">VS</div></div>
    <div class="choices f${seat}">
      <div class="tiles">${[2,0,1,3,4,5].map(c=>b('choose '+c,avatar(posterId(c))+`<span>${roster[c].name}</span><i></i>`,'tile'+(who===c?' selected':''))).join('')}</div>
      <div class="bio">${b('random',icon('random')+'随机','shuffle')}<h2><span>${r.role}</span>${r.passive}</h2><p>${r.tip}</p></div>
      ${gold('confirm',seat===0?(cfg.mode==='lab'?'选择陪练':cfg.mode==='pair'?'选择 2P 斗士':'选择对手'):'选择场景')}
    </div>
  </div>`
}
export function mapHTML(cfg){
  const s=stages[cfg.stage],training=cfg.mode==='lab'
  return `<div class="wall"></div><div class="page map">
   ${header('选择场景',modes[cfg.mode])}
   <div class="scenePick">
    <div class="stageArt"><img src="${media('stage'+cfg.stage)}" alt="${s.name}"><div><h2>${s.name}</h2><p>${s.en}</p></div></div>
    <div class="stages">${stages.map((a,i)=>b('stage '+i,`<img src="${media('stage'+i)}" alt=""><span>${a.name}</span>`,'stage'+(i===cfg.stage?' chosen':''))).join('')}</div>
   </div>
   <div class="rules">
    <div class="matchTag"><b>${roster[cfg.chars[0]].name}</b><em>VS</em><b>${roster[cfg.chars[1]].name}</b></div>
    ${training?`<p class="trainAbout">能量自动补满，可随时重置站位、切换陪练动作。<br>点「招式」查看当前斗士的出招表。</p>`:`
    ${cfg.mode==='solo'?group('难度',['入门','进阶','高手'],cfg.level,'level'):''}
    ${group('赛制',['一局定胜负','三局两胜'],cfg.best===1?0:1,'best')}
    <div class="twoToggles">${toggle('场地机关','hazards',cfg.hazards)}${toggle('掉落道具','items',cfg.items)}</div>
    <p class="mapTip">${cfg.hazards?'<b>'+s.event+'</b>　'+s.desc:cfg.mode==='pair'?'双方各用一套按键，横屏时分居左右两侧。':'每回合 90 秒，先耗尽对方生命即可获胜。'}</p>`}
    ${gold('start',training?'进入道场':'开战')}
   </div>
  </div>`
}
export function listHTML(id,staticBook=false){
  const list=acts.filter(a=>a.id===id)
  const items=part=>list.filter(part).map(a=>b(staticBook?'showtip '+a.index:'movie '+a.index,
    `<span><strong>${a.name}</strong><small>${a.extra?.type||a.label}</small></span><kbd>${commands[a.k]}</kbd>${icon(staticBook?'carat':'play')}`,'rowAct')).join('')
  return `<div class="tabs">${tabs.map(([key,title])=>b('tab '+key,title,id===key?'chosen':'dim')).join('')}</div><div class="moves scroll">
  ${roster[list[0].c].avatar?'<p class="note partner">搭档出战　·　'+roster[list[0].c].avatar+'</p>':''}<h3>基础与必杀</h3>${items(a=>a.k<=7)}
  <h3>六式奇招</h3>${items(a=>a.k>=8)}
  <p class="note">前后以对手的位置为准。先跳起再按奇招，可发动空中奇招。</p></div>`
}
export function library(id){
  return `<div class="wall"></div><div class="page library">${header('招式试演','共 '+acts.length+' 段　·　点击播放')}<div class="catalog">${listHTML(id)}</div></div>`
}
export function help(){
  return `<section class="how">
    <h3>移动与出招</h3>
    <p>左侧摇杆控制方向，向下拉可蹲下。右侧点「跳跃」起跳。连续两次拨向同一侧可以冲刺或后撤。</p>
    <p>长按「轻击」连打，按住「重击」蓄力，松开出手。靠近时点「投技」抓住对手。</p>
    <h3>每个人都有六式奇招</h3>
    <p>直接点「奇招」，或同时将摇杆拨向前、后、上、下。跳起后再点可发动第六招。奇招共用冷却。</p>
    <p>生命条下方是防御条，金色条是能量。能量满后点「必杀」。派大星半血时会自动变身。</p>
    <h3>防御与反击</h3>
    <p>按住「防御」格挡，在命中前一刻按下可以招架。防御配合技能消耗 25 点能量强化攻击。被连击时防御配合重击可消耗 50 点能量断连。</p>
    <h3>两个人也能一起玩</h3>
    <p>选「双人同屏」，竖屏时 1P 用下方按键，2P 用上方按键。横屏时 1P 在左，2P 在右。</p>
    <h3>电脑键盘</h3>
    <p>1P 用 WASD 移动，空格跳跃，J / K 轻重击，L 技能，I 防御，O 奇招，U 必杀。2P 用方向键移动，小键盘 0 跳跃，1 / 2 轻重击，3 技能，5 防御，6 奇招，4 必杀。按 Esc 暂停或返回。</p>
  </section>`
}
export function settings(cfg){
  return `<div class="config">${toggle('游戏声音','sound',cfg.sound)}${toggle('背景音乐','music',cfg.music)}
  ${toggle('角色配音','voice',cfg.voice)}${toggle('英文裁判','ref',cfg.ref)}${toggle('台词字幕','subtitles',cfg.subtitles)}
  ${toggle('减少镜头晃动','steady',cfg.steady)}${toggle('高清画质','quality',cfg.quality)}
  <p class="note">高清画质开启动态阴影和镜头光效。卡顿或发热时建议关闭。原声剪辑与合成配音。</p></div>`
}
function health(c,i,cfg){
  return `<div class="fighter f${i}" data-fighter="${i}"><div class="who"><span>${badge(i,cfg)}</span> <b>${roster[c].name}</b><strong>100</strong></div>
    <div class="health"><i></i><b></b></div><div class="armor"><i></i></div>
    <div class="meters"><div class="energy"><i></i></div><span>0</span><small></small></div></div>`
}
export function gameHTML(cfg,exercise=null){
  const pair=cfg.mode==='pair'&&!exercise,training=cfg.mode==='lab'&&!exercise
  return `<div class="game ${pair?'two':''} ${training?'dojo':''} ${exercise?'lesson':''}">
   <div class="systemRow">${ib(exercise?'back':'pause',exercise?'back':'pause',exercise?'返回试演':'暂停游戏')}<p id="info">${exercise?'实战练习':training?'训练道场':stages[cfg.stage].name}</p>
    <div>${training?b('dummy','静止','slim')+ib('reset','loop','重置训练'):''}
    ${exercise?ib('retry','loop','重新练习'):ib('manual','book','招式表')}</div>
   </div>
   ${pair?padHTML(1):''}
   <div class="board">${health(cfg.chars[0],0,cfg)}
     <div class="clock"><strong id="time">${training||exercise?'∞':'90'}</strong><small id="round">1</small></div>
    ${health(cfg.chars[1],1,cfg)}
   </div>
   <div class="field"></div>
   <div class="readout"><span class="hintLeft"></span><span class="hintRight"></span></div>
   ${padHTML(0)}
  </div>`
}
export function filmHTML(a){
  return `<div class="film">
    ${header(a.name,a.fighter+' · '+(a.index+1)+' / '+acts.length)}
    <div class="field"></div>
    <footer class="transport">
      <div class="techTitle"><b>${a.extra?.type||a.label}</b><kbd>${commands[a.k]}</kbd></div>
      <p>${actTip(a)}</p>
      <div class="seekrow"><input id="seek" aria-label="试演进度" type="range" max="${a.frames-1}" value="0"><span id="duration"></span></div>
      <div class="playRow">${ib('prev','back','上一招')}${ib('play','pause','暂停试演')}${ib('next','next','下一招')}${b('speed','1×','rate')}${b('mirror',icon('switch')+'换边','rate')}
      ${a.extra?b('try','练这招','train'):b('again','重播','rate')}</div>
    </footer>
  </div>`
}
export function resultHTML(cfg,m){
  const i=m.f.winner, p=m.f.players[i], key=p.phase===2?'star2':p.def.id
  const score=m.wins.join('　/　')
  return `<div class="wall resultWall"></div><div class="page result">
    <div class="champion f${i}">
      <div class="award"><div class="roman"><i></i>${m.perfect?'PERFECT':'VICTORY'}<i></i></div>
      <h1>${p.def.name}<small>胜</small></h1>${p.def.avatar?'<div class="roleWin">出战搭档　'+p.def.avatar+'</div>':''}</div>
      ${avatar(key)}
    </div>
    <div class="summary">
      <div class="matchTag"><b>${badge(0,cfg)} · ${roster[cfg.chars[0]].name}</b><em>${score}</em><b>${roster[cfg.chars[1]].name} · ${badge(1,cfg)}</b></div>
      <div class="numbers">${[0,1].map(j=>`<div><strong>${Math.round(m.totals[j])}</strong><small>伤害</small><strong>${m.high[j]}</strong><small>连击</small></div>`).join('')}</div>
      ${gold('rematch','再战一场')}
      <div class="resultRow">${b('home',icon('home')+'首页')}${b('reselect',icon('pair')+'换人')}${b('report',icon('camera')+'战报')}</div>
    </div>
  </div>`
}
