import {picture} from './salon.js'
import {roster,stages,asset} from './data.js'

export const order=[0,2,1,3,4,5]
export const guests={3:'赵本山',5:'吴亦凡',6:'波澜哥',8:'史蒂夫',11:'孙悟空'}
// Six playable slots share the top row. Five reserved slots and a random pick sit below.
export const tiles=[4,0,2,1,3,5,'g3','g5','g6','any','g8','g11']
export const menus=web=>[
 ['solo','单人对战','ARCADE'],['pair','双人对战','VERSUS'],['lab','训练道场','TRAINING'],
 ['preview','招式试演','MOVES'],...(web?[['theatre','放映厅','CINEMA']]:[]),['options','设置','OPTIONS']
]
const nameList=['短打连击','重装压制','控场反击','羽书布阵','篮球精灵','直播机甲']
const accent=['#87dbfb','#ff8f69']
const bios=['贴身追击　·　紫印引爆','半血觉醒　·　反转方向','落点埋伏　·　扇风反制','飞书积计　·　羽扇封招','篮球精灵　·　节奏强化','直播机甲　·　逆风回血']
const line=`<svg class="filigree" viewBox="0 0 240 11" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6H97L105 2H116L120 6L124 2H135L143 6H240M100 6H111L115 9H125L129 6H140" fill="none" stroke="currentColor"/><path d="M116 5.5L120 1.5L124 5.5L120 9.5Z" fill="currentColor"/></svg>`
export const sigil=`<svg viewBox="0 0 120 120" class="eclipseSeal" aria-hidden="true" fill="none" stroke="currentColor">
 <circle cx="60" cy="60" r="50" opacity=".46"/><circle cx="60" cy="60" r="44" stroke-width=".8"/>
 <circle cx="60" cy="60" r="40" stroke-dasharray=".5 3.69" stroke-width="4"/>
 <path fill="currentColor" stroke="none" d="M57 24A36 36 0 1 0 96 61A32 32 0 1 1 57 24Z"/>
 <path d="M63 0L66 29L40 66L62 56L50 96L81 45L59 54L65 29ZM60 98L63 104L60 120L57 104ZM0 60L14 57L28 60L14 63ZM120 60L106 57L92 60L106 63Z" fill="currentColor" stroke-width=".8"/></svg>`
const key=(a,txt)=>'<span><kbd>'+a+'</kbd>'+txt+'</span>'
const footer=(left,right)=>'<div class="helpRail"><div>'+left+'</div><div>'+right+'</div></div>'
const action=(what,label,cls='')=>'<button class="'+cls+'" data-do="'+what+'">'+label+'</button>'
const btn=(what,label)=>action(what,label+'<span class="arrowEnd"></span>','brass')
const header=(cn,en,tools)=>`<div class="arch">
 <div>${action('prev','<span class="arrowEnd"></span> 返回','rewind')}</div>
 <div class="headTitle"><h1>${cn}</h1><div>${en}</div></div><div>${tools}</div></div>`
const stamp=(n,bold)=>'<span class="slotMark" style="--accent:'+accent[n]+'">'+(bold?'◆ ':'')+(n+1)+'P</span>'
export function gate({online,menu,tile,sound}){
 return `<main class="portal">
 <div class="cornerTools">${tile(sound.on?'speaker':'mute',sound.on?'静音':'开启声音','sound')}${tile('full','全屏','fullscreen')}</div>
 <div class="mast">
  <div class="emblem" aria-hidden="true">${sigil}</div>
  <h1 aria-label="次元擂台"><span>次元</span><span>擂台</span><b>壹<br>對<br>壹</b></h1>
  <div class="latinTitle"><i></i>RIFT RUMBLE<i></i></div>
 </div>
 <nav class="gates" aria-label="主菜单">${menus(online).map(([act,cn,en],i)=>
   `<button data-do="${act}" data-menu="${i}" class="${act==='theatre'?'theatreLink ':act==='preview'?'previewLink ':''}${menu===i?'current':''}">
     <i class="rose"></i><b>${cn}</b><small>${en}</small><span class="arrowEnd"></span>
    </button>`).join('')}</nav>
 ${footer('<span class="edition"><i></i>本地对战</span>',key('↑ ↓','选择')+key('Enter','确认')+key('F1','招式表'))}</main>`
}
const thumb=(c,extra='')=>`<span class="thumb who${c} ${extra}"><img alt="" draggable="false" src="${picture(roster[c].id)}"></span>`
function castSide(s,i,current,locked,devices){
 const def=roster[s.char]
 return `<div class="castingSide side${i} ${i===current?'selected':''} ${locked?'locked':''}" style="--accent:${accent[i]}">
  <button class="nameplate" data-do="seat ${i}" aria-label="切换到 ${i+1}P · ${def.name}">
    <div>${stamp(i,locked)} <em>${locked?'已锁定':current===i?'选择中':s.cpu?'电脑对手':'等待选择'}</em></div>
    <b>${def.name}</b><small>${def.en}</small>
    <span class="playstyle">${bios[s.char]}</span>
  </button>
  <label class="deviceSlot">${devices(i)}</label>
 </div>`
}
function castTile(k,idx,current,ready,slots,cursor){
 const selectable=typeof k==='number',mystery=k==='any',n=selectable?0:Number(k.slice(1))
 const label=selectable?roster[k].name:mystery?'随机斗士':guests[n]+' · 敬请期待'
 const players=slots.flatMap((s,i)=>s.char===k?[i]:[])
 return `<button class="faceTile ${selectable?'playable':mystery?'mystery':'future'} ${cursor===idx?'aimed':''}" data-index="${idx}" data-do="choose ${idx}" aria-label="${label}" title="${label}" ${selectable||mystery?'':'aria-disabled="true"'}
  style="--accent:${accent[current]};--rim:${players.length?accent[players[0]]:'var(--ore)'}">
  ${selectable?thumb(k):mystery?'<b>?</b>':`<span class="thumb guest${n}"><img src="${picture('guest'+n)}" alt="" draggable="false"></span>
   <svg viewBox="0 0 24 24" class="padlock" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0V11"/><path d="M12 15V17"/></svg>`}
  <span class="designations">${players.map(p=>stamp(p,ready[p])).join('')}</span>
  <small>${mystery?'随机':selectable?roster[k].name:guests[n]}</small>
 </button>`
}
export function selectCast({devices,cfg,slots,current,ready,cursor,kind,icon}){
 const c=slots[current].char,isTraining=kind==='lab'
 return `<main class="casting" style="--accent:${accent[current]}">
 ${header('选择斗士','FIGHTER SELECT',action('guide',icon('book')+'招式表','aux')+action(isTraining?'controls':'rules',icon(isTraining?'pad':'sliders')+(isTraining?'控制器':'规则'),'aux'))}
 <div class="versusMedal">${sigil}<span>VS</span></div>
 <div class="modelHints" aria-hidden="true">${slots.map((s,i)=>`<span class="arrival arrival${i}">${thumb(s.char)}<b>正在入场</b></span>`).join('')}</div>
 <div class="reserveArt" hidden><span>敬请期待</span></div>
 ${slots.map((s,i)=>castSide(s,i,current,ready[i],devices)).join('')}
 <div class="plinth">
 <div class="rosterInfo"><strong id="rosterStatus">${current+1}P　${roster[c].name}　·　${nameList[c]}</strong></div>
 <div class="faceGrid" aria-label="可选六人，五席敬请期待">${tiles.map((k,i)=>castTile(k,i,current,ready,slots,cursor)).join('')}</div>
 <div class="coming"><i></i>锁定席位 · 敬请期待<i></i></div></div>
 <div class="accept">${btn('lock',ready[1-current]?'选择场景':'锁定 '+(current+1)+'P')}</div>
 ${footer(action('controls',icon('pad')+'控制器','aux'),key('Tab','换边')+key('← →','选择')+key('Enter','锁定'))}</main>`
}
export function chooseStage({cfg,slots,kind,icon}){
 const s=stages[cfg.stage],lab=kind==='lab'
 return `<main class="venues">
 ${header('选择场景','ARENA SELECT',action(lab?'controls':'rules',icon(lab?'pad':'sliders')+(lab?'控制器':'对战规则'),'aux'))}
 <div class="stageMarquee"><div class="stageCaption">${s.en}</div><h2>${s.name}</h2>${line}
 <div class="boutInfo">${lab?'自由训练　 ／　 自动恢复':(cfg.best===1?'一局定胜负':cfg.best===3?'三局两胜':'五局三胜')+'　 ／　 '+cfg.time+' 秒'}${cfg.hazards&&!lab?'　 ／　 '+s.event:''}</div></div>
 <div class="venueDeck">${stages.map((st,j)=>`<button data-do="map ${j}" class="venue ${cfg.stage===j?'focused':''}" aria-pressed="${cfg.stage===j}" title="${st.desc}">
 <img alt="" src="${asset('./media/stage'+j+'.jpg')}"><span>${st.name}</span></button>`).join('')}</div>
 <div class="accept">${btn('start',lab?'开始训练':'开始对战')}</div>
 ${footer(action('shuffle','◇　随机场景','aux'),key('← →','选择')+key('Enter','确定'))}</main>`
}
export function duelCard(cfg,slots,lab){
 return `<div class="faceoff">${slots.map((s,i)=>`<div style="--accent:${accent[i]}" class="split fighter${i}">
 ${thumb(s.char)}<div><em>${s.cpu?lab?'陪练':'CPU':(i+1)+'P'}</em><b>${roster[s.char].name}</b><small>${roster[s.char].avatar||roster[s.char].en}</small></div></div>`).join('')}
 <div class="versusMedal">${sigil}<span>VS</span></div>
 <div class="where">${stages[cfg.stage].name}<small>${stages[cfg.stage].en}</small><i></i></div></div>`
}
