import {recording} from './voice.js'
import {calls,entrances} from './calls.js'
import {roster} from './data.js'
// Layered gestures. Rows are [sample, level, rate, seconds, pan offset, pan travel].
// Partials and impulses are rendered locally in foley.js.
export const gestures={
 ground:[['ground',.113,1],['grit',.073,1.62,.011]],
 tick:[['wood',.071,2.1],['coin',.045,1.72,.013,.16]],
 in:[['earth',.152,.82],['rush',.186,.77,.012,-.51,1.04],['gong',.121,1.26,.072],['chain',.087,1.23,.14]],
 out:[['silk',.13,.84,0,.34,-.84],['wood',.14,1.17,.035],['wood',.068,.88,.079]],
 seal:[['drum',.24,.82],['buckle',.131,1.17,.043],['bell',.058,1.71,.068],['sub',.159,1.1]],
 block:[['wood',.135,.62],['wood',.108,.71,.072],['hinge',.063,1.27,.044]],
 draw:[['chime',.111,1.16],['glint',.071,1.24,.054],['flipPage',.158,1.27,0,-.65,1.2]],
 lin:[['qin',.193,1.31],['leaf',.169,.91,.02,.51,-1.16],['silk',.14,.74,.084],['chime',.091,1.69,.18]],
 star:[['splat',.154,.85],['bubble',.137,.73,.058],['bubble',.13,1.33,.15],['spring',.081,1.3,.173]],
 zhuge:[['plume',.183,1.12],['bamboo',.109,.95,.056],['qin',.13,.87,.146]],
 cai:[['dribble',.168,1.17],['sneaker',.109,1.27,.104],['dribble',.14,.93,.207]],
 lu:[['clack',.144,1.01],['clack',.128,1.26,.048],['login',.153,.94,.127]],
 iori:[['chain',.12,.91],['slapBass',.193,.81,.032],['ember',.142,.96,.061,-.33,.61],['flare',.098,1.31,.13]],
 court:[['reed',.136,.98],['leaf',.15,.93,.023,-.5,1],['qin',.161,1.18,.14],['chime',.071,.93,.35]],
 reef:[['tide',.185,.87,0,.52,-1.1],['bubble',.12,1.68,.15],['bubble',.1,.86,.22],['foam',.066,.69,.23]],
 neon:[['staticZap',.088,.91],['bass',.102,.87],['slapBass',.18,1.32,.148],['hat',.071,1.5,.26],['kick',.151,.96,.41]],
 vs:[['rise',.178,.91],['arc',.125,.76,.118,-.83,1.6],['chain',.102,1.41,.233,.7,-1.28],['thunder',.214,1,.374],['gong',.17,.84,.381],['ribs',.123,.86,.4],['sub',.221,.75,.4],['ember',.126,.86,.523]],
 round:[['drum',.211,.78],['gong',.123,.91,.046],['kick',.1,.6,.175],['rise',.122,.67,.455]],
 fight:[['thunder',.18,1.51],['iron',.166,.91,.016],['lash',.17,1.11,.061,-.75,1.52],['sub',.194,.94,.034]],
 ko:[['ribs',.17,.86],['sub',.27,.68],['gong',.196,.73,.107],['breakGlass',.15,.68,.158,-.62,1.25],['thunder',.19,.9,.204]],
 victory:[['gong',.144,1.03],['crowd',.17,.85,.04],['string',.113,1.498,.061],['drum',.121,.81,.181],['string',.098,2,.264],['chime',.114,1.16,.415]],
 dash:[['rush',.134,1.25,0,-.33,.92],['ground',.101,1.52,.016],['silk',.096,1.19,.043]],
 cutin:[['lash',.1,1.46,0,-.42,1.12],['glint',.09,1.41,.016],['drum',.12,1.56,.045]],
 counter:[['buckle',.12,.69],['sub',.105,1.41],['iron',.102,1.57,.044]],
 punish:[['iron',.068,.86],['ribs',.097,1.2,.05],['breath',.078,1.68,.083]],
 shatter:[['breakGlass',.234,.96],['earth',.17,1.49],['ring',.115,1.33,.04],['grit',.15,.72,.107]],
 split:[['flare',.183,.71],['breakGlass',.15,1.23],['sub',.201,.84],['rush',.128,.85,.11,.7,-1.44],['glint',.11,1.12,.157]],
 catch:[['silk',.13,1.62],['buckle',.148,1.32,.06],['strain',.069,1.23,.078]],
 slam:[['earth',.168,.9],['ground',.233,.93],['sub',.25,.79,.011],['grit',.18,1.41,.037],['chain',.074,.8,.051]],
 tech:[['chain',.115,1.46],['lash',.159,1.34,0,.56,-1.12],['iron',.109,1.53,.058]],
 getup:[['silk',.081,1.22],['ground',.079,1.78,.106],['breath',.052,1.07,.074]],
 beat:[['kick',.095,.81],['handBell',.036,1.18,.05]],
 bell:[['watchBell',.186,1],['grit',.049,1.48,.021]],
 recover:[['glint',.087,1.29],['silk',.115,1.31,.036],['chime',.065,1.59,.122]],
}
const ui=('tick in out seal block draw lin star iori zhuge cai lu court reef neon vs round').split(' ')
export class RingAudio{
 constructor(s){this.s=s;this.cache=new Map();this.reset()}
 reset(){
  this.current=null;this.rank=0;this.last=-20;this.hover=-10;this.scoreNext=0;this.chord=0
  this.first=false;this.lastHit=-10;this.chain=false;this.guard=-8;this.remark=null
 }
 cue(name,pan=0,when=this.s.ctx?.currentTime){
  const s=this.s
  if(!s.ctx||!s.on)return
  const time=Math.max(when,s.ctx.currentTime)
  if(name==='tick'){if(time-this.hover<.052)return;this.hover=time}
  s.cursor=time
  for(const [sample,vol,rate,dt=0,x=0,travel=0] of gestures[name]??[]){
   s.play(sample,time+dt,vol,rate*(.977+.046*s.random()),x+pan,travel,ui.includes(name)?1:2,'arena')
  }
 }
 announce(id,rank=1,when=this.s.ctx?.currentTime){
  const s=this.s
  if(!s.on||!s.ctx||!s.judgeLevel||!calls[id])return false
  const time=Math.max(when,s.ctx.currentTime)
  if(rank===1&&(time<this.last+2.5||time<s.dialogue.until+.055))return false
  if(rank===2&&time<s.dialogue.until+.05)return false
  if(this.current?.end>time){
   if(rank<this.rank)return false
   s.release(this.current,time)
  }
  if(rank>=3&&s.dialogue.current&&s.dialogue.until>time){
   s.release(s.dialogue.current,time);s.dialogue.reset()
  }
  const buf=recording(s.ctx,'ref-'+id,this.cache)
  s.cursor=time
  this.current=s.play(buf,time,.86,1,0,0,3,'judge')
  if(!this.current)return false
  this.last=time;this.rank=rank;this.remark=null
  s.clearSpeech(time,this.current.end,s.judgeLevel)
  s.duck(time,.16,Math.max(.42,buf.duration-.1))
  this.onCall?.(id,calls[id],buf.duration)
  return true
 }
 // Let the end of a nearby spoken line land before a reversal or combo call.
 // Never replay stale commentary over the next exchange or a round ending.
 comment(id){
  const t=this.s.ctx?.currentTime
  if(t==null||!this.s.on||!this.s.judgeLevel)return false
  if(this.announce(id))return true
  if(Math.max(this.last+2.5,this.s.dialogue.until+.055)>t+.58)return false
  this.remark={id,until:t+.58}
  return true
 }
 update(){
  if(!this.remark)return
  if(!this.s.on||this.s.ctx.currentTime>this.remark.until)this.remark=null
  else this.announce(this.remark.id)
 }
 yieldToFighter(t){
  if(this.current?.end>t&&this.rank<=2){
   this.s.release(this.current,t);this.current=null;this.onCall?.(null,'',0)
  }
 }
 fighter(c,key,time=this.s.ctx?.currentTime){
  const s=this.s,id=roster[c]?.id
  if(!s.on||!s.ctx||!s.dialogue.on||!s.speechLevel||!entrances[id]?.[key])return false
  const d=s.dialogue
  if((d.until>time||this.current?.end>time)&&key!=='select'&&key!=='win')return false
  this.yieldToFighter(time)
  if(d.current&&d.until>time)s.release(d.current,time)
  const buf=recording(s.ctx,id+'-'+key,this.cache)
  d.current=s.play(buf,time,.78,1,0,0,3,'line');d.until=time+buf.duration;d.last=time
  if(d.current)s.clearSpeech(time,d.until,s.speechLevel)
  s.duck(time,.23,buf.duration)
  return true
 }
 // Four bars of a pentatonic phrase, with separate themes at the gate,
 // challenger line and stage vista. The music stops when the match loads.
 menu(page,time=this.s.ctx?.currentTime){
  const s=this.s
  if(!s.on||!s.ctx||s.ctx.state==='suspended'||s.scoreLevel<=0)return
  if(time+.065<this.scoreNext)return
  this.scoreNext=Math.max(this.scoreNext,time)
  const n=this.chord++%32,t=this.scoreNext,beat=page==='home'?.416:page==='pick'?.333:.37
  this.scoreNext+=beat;s.cursor=t
  const root=2**(([0,-5,-3,-7][n>>3]+(page==='pick'?3:0))/12)
  const play=(tone,v,r,x=0,offset=0)=>s.play(tone,t+offset,v,r,x,0,0,'menu')
  if(n%4===0){play('pad',.118,root*.825,-.21);play('bass',.07,root);play('drum',.11,.72)}
  if(n%8===4)play('pad',.079,root*1.237,.38)
  if(n%8===0)play('string',.075,root*.75,.23)
  if(n%8===7){play('drum',.077,.78,-.33);play('wood',.051,.96,.24,beat*.48)}
  if(n%4===2&&page!=='home')play('kick',.11,.8)
  const melody=[12,null,null,15,19,null,17,null,15,null,12,null,7,null,null,null,
   17,null,19,24,22,null,19,null,17,null,12,10,7,null,5,null][n]
  if(melody!=null)play(page==='map'?'string':'qin',n%4?.052:.093,.62*2**(melody/12),.4*Math.sin(n*.7),.013)
 }
 leaveMenu(){
  if(this.s.ctx)for(const v of this.s.voices)if(v.owner==='menu')this.s.release(v,this.s.ctx.currentTime)
  this.scoreNext=0;this.chord=0
 }
 event(e){
  const t=this.s.ctx?.currentTime
  if(t==null||!this.s.on)return
  const pan=Math.max(-.49,Math.min(.49,(e.x||0)*.076))
  if(gestures[e.type]&&e.type!=='block')this.cue(e.type,pan,t)
  if(e.type==='ko')return
  if(e.type==='hit'||e.type==='impactCut'||e.type==='willow'&&e.key==='crash'){
   const v=this.first;this.first=true
   const reset=t-this.lastHit>1.52;this.lastHit=t
   if(reset)this.chain=false
   if(e.counter)this.cue('counter',pan)
   if(e.punish)this.cue('punish',pan)
   if(!v)this.comment('first')
   else if(e.streak>=4&&!this.chain){
    this.chain=true;this.cue('bell',pan);this.comment(e.streak>=6?'streak':'rush')
   }else if(e.counter)this.comment('counter')
  }
  if(e.type==='shatter'&&!this.announce('break',2))this.comment('break')
  if(e.type==='fullcharge'&&e.k!==6)this.comment('power')
  if(e.type==='split'&&!this.announce('release',2))this.fighter(e.c,'break')
  if(e.type==='catch')this.fighter(e.c,'throw')
  if(e.type==='parry'){
   this.cue('bell',pan)
   if(!this.comment('parry')&&t-this.guard>4)this.fighter(e.c,'parry')
   this.guard=t
  }
  if(e.type==='block'&&e.tier==='low')this.cue('ground',pan)
 }
}
