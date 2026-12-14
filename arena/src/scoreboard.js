import {meterLabel} from './tactics.js'
import {asset,roster,short} from './data.js'
import {freshKeys} from './input.js'
import {sigil} from './marquee.js'

const meter=(name,value=1)=>'<div class="'+name+'" style="--amount:'+value+'"><i></i></div>'
export const dummies=[['still','静止'],['high','站防'],['low','蹲防'],['reply','轻击反打'],['auto','电脑对练']]
const tierName={mid:'中段',over:'上方',low:'下段',throw:'投技',trick:'奇招',super:'必杀'}
const $=id=>document.getElementById(id)
const put=(el,txt)=>{if(el&&el.textContent!==String(txt))el.textContent=txt}
const health=p=>Math.max(0,100-p.damage)
const val=(el,n)=>{if(el.dataset.v!==String(n)){el.dataset.v=n;el.style.setProperty('--amount',n/100)}}
const diamonds=(match,i)=>match.lab?'':'<span class="gems" aria-label="已胜 '+match.wins[i]+' 局">'+Array.from({length:match.need},(_,j)=>'<b class="'+(j<match.wins[i]?'lit':'')+'"></b>').join('')+'</span>'
function rail(match,p){
 const side=p.i
 return `<div id="p${side}" class="fighterPanel" style="--ac:${side?'#ff775c':'#81d8fc'}">
 <div class="crestFace ${p.def.id}"><img alt="" src="${asset('./media/'+p.def.id+'.webp')}"></div>
 <div class="identity"><b>${p.def.name}</b><em></em>${diamonds(match,side)}<span></span></div>
 <div class="life" role="meter" aria-label="${side+1}P 生命" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100">
 <div class="tail"></div><div class="live"></div></div>
 <div class="armor">${meter('guardMeter')}<strong>100</strong></div><div class="status"></div>
 </div>`
}
function gauges(p){
 return `<div class="supply" id="reserve${p.i}" style="--ac:${p.i?'#ff775c':'#81d8fc'}">
 <div class="resCaption"><b></b><span class="quick"></span><small></small></div>
 <div class="gauge"><i></i><b></b><b></b><b></b><b></b></div>
 </div>`
}
const inlineKey=(name,value)=>'<span>'+name+' <kbd>'+value+'</kbd></span>'
export class Scoreboard{
 constructor(match,app,tile,input){
  this.input=input;this.match=match
  const f=match.f
  app.innerHTML=`<div class="hud fightHUD">
   <div class="rails">${rail(match,f.players[0])}
    <div class="chronos">${sigil}<b id="clock"></b><small>${match.lab?'训练':match.extra?'决胜':'R '+match.number}</small></div>
    ${rail(match,f.players[1])}</div>
   <div id="speaks" aria-live="polite"></div>${f.players.map(gauges).join('')}
   <div class="timeout">${tile('pause','暂停','pause')}</div>
   <div class="remark" id="msg0"></div><div class="remark" id="msg1"></div>
   <div class="chainText" id="chain0"></div><div class="chainText" id="chain1"></div>
   ${match.lab?`<section class="labBoard"><div>
    <button data-do="dummy" id="dummy"></button>
    <button data-do="rewind">${inlineKey('重置','⌫')}</button></div>
    <div id="readout"></div><div id="record"></div></section>`:''}
  </div>
  <div id="count" aria-live="assertive"></div><div id="burst"></div>`
  this.panels=f.players.map(p=>{
   const el=$('p'+p.i),g=$('reserve'+p.i)
   const inBar=key=>el.querySelector(key),inG=key=>g.querySelector(key)
   return {el,g,life:inBar('.life'),guard:inBar('.guardMeter'),name:inBar('.identity b'),health:inBar('.armor strong'),
    tag:inBar('.identity em'),img:inBar('img'),status:inBar('.status'),state:inBar('.identity span'),
    ex:inG('.resCaption b'),quick:inG('.quick'),gauge:inG('.gauge'),caption:inG('.resCaption small')}
  })
  this.tick()
 }
 banner(id){
  const match=this.match,w=match.f.winner,el=$('count')
  el.className=''
  if(!id){el.replaceChildren();return}
  const [big,small,cn]=({
   next:['Round '+match.number,'第 '+match.number+' 回合'],
   final:['FINAL ROUND','最终回合'],extra:['SUDDEN DEATH','一击决胜'],fight:['FIGHT',''],
   ko:['K.O.',''],time:['TIME UP','时间到'],draw:['DRAW','平局'],
   score:[match.f.players[w]?.def.name||'',match.wins.join('　·　 ')+'　　 '+(match.perfect?'完胜':'胜出'),true]
  })[id]||[]
  const node=document.createElement('div')
  node.className='refMark '+id+(cn?' names':'')
  node.innerHTML=`<b>${big}</b>${small?'<span><i></i>'+small+'<i></i></span>':''}`
  el.replaceChildren(node)
  el.dataset.cue=id
 }
 call(id,words,duration){
  this.until=performance.now()+duration*1000
  put($('speaks'),['fight','round1','round2','round3','round4','final','extra','ko','time'].includes(id)?'':words)
 }
 react(e){
  const m=this.match
  if(e.type==='super'){
   const el=$('burst');put(el,e.word)
   el.className='active';this.burst=performance.now()+820
  }
  const from=e.type==='hit'?e.source:e.i
  const terms=e.type==='hit'?
    e.counter?['COUNTER','破招']:e.punish?['PUNISH','确反']:e.kind==='throw'?['THROW',e.word]:
    !m.once?['FIRST STRIKE','先手']:null:
    ({parry:['REVERSAL','精准招架'],shatter:['GUARD BREAK','破防'],tech:['ESCAPE','拆投'],split:['BREAKOUT','断连'],cutin:e.word?['BOOST','强化']:null})[e.type]
  if(['impactCut','hit'].includes(e.type))m.once=true
  if(terms&&from!=null){
   const node=document.createElement('span')
   node.innerHTML=`<small>${terms[0]}</small><b>${terms[1]}</b>`
   $('msg'+from).replaceChildren(node)
  }
  if(e.type==='hit'&&from!=null&&e.streak>=2){
   const node=document.createElement('div')
   node.innerHTML=`<b>${e.streak}</b><span>连击<br><i>${Math.round(e.sum)} DMG</i></span>`
   $('chain'+from).replaceChildren(node)
  }
 }
 tick(){
  const match=this.match,f=match.f,clock=$('clock')
  const remaining=Math.max(0,Math.ceil(f.left))
  put(clock,match.lab?'∞':String(remaining).padStart(2,'0'))
  clock.classList.toggle('urgent',remaining<=10)
  if(this.until<=performance.now())put($('speaks'),'')
  if(this.burst<=performance.now())$('burst').className=''
  for(const p of f.players){
   const one=this.panels[p.i],s=p.slot,hp=health(p)
   const id=s.cpu?'cpu':s.device
   if(one.el.dataset.device!==id){
    const pad=s.device.startsWith('g')
    const keys=(s.device[0]==='k'?this.input.layouts[+s.device[1]]:freshKeys()[0]).map(short)
    s.hotkey=s.cpu?'CPU':pad?'RT':keys[10]
    s.arrows=s.cpu||pad?['←','→']:keys.slice(0,2)
    one.ult=s.cpu?'':pad?'RB':keys[9]
    one.el.dataset.device=id
    put(one.tag,s.cpu?match.lab?'陪练':'CPU':(p.i+1)+'P')
   }
   if(one.el.dataset.phase!==String(p.phase)){
    one.el.dataset.phase=p.phase
    one.img.src=asset('./media/'+p.def.id+'.webp')
    put(one.state,p.phase===2?'觉醒':'')
   }
   if(p.c>=3)put(one.state,meterLabel(p))
   if(one.life.dataset.hp!==String(hp)){
    one.life.dataset.hp=hp;one.life.setAttribute('aria-valuenow',Math.ceil(hp))
    one.life.style.setProperty('--hp',hp/100)
    one.el.classList.toggle('critical',hp<=25)
    put(one.health,Math.ceil(hp))
   }
   val(one.guard,p.shield)
   one.guard.classList.toggle('brittle',p.shield<25)
   val(one.gauge,p.energy)
   const full=p.energy>=100
   one.el.classList.toggle('full',full);one.g.classList.toggle('primed',full)
   put(one.ex,full?'必杀 '+one.ult:Math.floor(p.energy)+' / 100')
   const wait=Math.max(p.mute,p.trickCD)
   one.quick.classList.toggle('wait',wait>0)
   put(one.quick,wait>0?'奇招 '+(Math.ceil(wait*10)/10).toFixed(1)+'s':'奇招 '+(s.cpu?'就绪':s.hotkey))
   put(one.caption,p.energy>=50&&!p.posture&&p.stun?'可断连':p.energy>=25&&!full?'强化':'')
   const effects=[[p.posture,'破防'],[p.mute,'封招'],[p.tie,'缠足'],[p.mark,'紫印'],[p.buff,'护符'],[p.muddle,'反向'],[p.slow,'减速']]
   put(one.status,match.f.done?'':effects.filter(a=>a[0]>.001).map(([s,v])=>v+' '+s.toFixed(1)).join('　'))
  }
  if(match.lab){
   const rep=f.report,q=f.players[1]
   put($('dummy'),'陪练 · '+(q.slot.cpu?dummies.find(d=>d[0]===f.cfg.dummy)?.[1]:'玩家'))
   put($('record'),match.history.join('　'))
   let txt='轻击 → 轻击 → 方向 + 技能'
   if(rep){
    const adv=rep.plus==null?'':(rep.plus>=0?'　+':'　')+rep.plus+'F'
    txt=`${tierName[rep.tier]||'奇招'}　${rep.hits} 连击　${rep.total} 伤害`+(rep.startup?'　起手 '+rep.startup+'F':'')+adv
   }
   put($('readout'),txt)
  }
 }
}
