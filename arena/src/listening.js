import {voiceSource} from './voice-sources.js'
import {recording,loadRecordings,replaceRecording,hasRecording} from './voice.js'
import {calls,entrances} from './calls.js'
import {lines} from './repertoire.js'
import {acts} from './demonstration.js'
import {asset} from './data.js'
import {save} from './input.js'

const cast={
 lin:['林黛玉','87 版《红楼梦》对白参考','10'],
 star:['派大星','央视普通话版对白参考','12'],
 star2:['肌肉形态','派大星 · 变身后','13'],
 iori:['八神庵','冷声短句 · 中文','select'],
 zhuge:['诸葛亮','阵前对白 · 原声与合成配音','6'],
 cai:['KUN','练习生 · 原声与合成配音','8'],
 lu:['五五开','直播 · 原声与合成配音','8'],
 ref:['英文裁判','擂台报幕 · 英文','fight']
}
const ids=Object.keys(cast)
const labels={select:'登场',throw:'投技',break:'断连',parry:'招架',win:'胜利'}
const referee=['选择斗士','选择场地','准备','第一回合','第二回合','第三回合','第四回合','决胜回合','开战','击倒','时间到','平局','加赛','一方胜','二方胜','完胜','先手','破招','破防','断连','招架','连击','连击升级','最后十秒','满能量','胜利']
function parts(id){
 if(id==='ref')return Object.entries(calls).map(([k,line],i)=>({k,line,name:referee[i]}))
 return [
  ...Object.entries(entrances[id]||{}).map(([k,line])=>({k,line,name:labels[k]})),
  ...acts.filter(a=>a.id===id).map(({name,k})=>({k:String(k),name,line:lines[id][k]}))
 ]
}
export class ListeningRoom{
 constructor(sound,modal,dialog,icon,toast){
  Object.assign(this,{sound,modal,dialog,icon,toast,cache:new Map()})
 }
 open(id='lin',k){
  this.stop()
  this.id=ids.includes(id)?id:'lin'
  this.rows=parts(this.id)
  const [name,note,initial]=cast[this.id]
  this.idx=Math.max(0,this.rows.findIndex(x=>x.k===(k??initial)))
  const photo=this.id==='ref'?'eclipse':this.id==='star2'?'star':this.id
  const src=asset('./media/'+photo+'.webp')
  const tab=(item,i)=>`<button class="${item===this.id?'active':''}" data-do="role ${i}">${cast[item][0]}</button>`
  const row=({name,line},i)=>`<button data-do="listen ${i}" class="recordLine"><em>${String(i+1).padStart(2,'0')}</em><b>${name}</b><span>${line}</span>${this.icon('play')}</button>`
  this.dialog('台词试听','VOICE GALLERY',`<div class="tabs roleTabs">${ids.map(tab).join('')}</div>
    <section class="recordView"><section class="recordPlayer">
      <div class="recordArt ${this.id}"><img alt="" src="${src}"><h3>${name}</h3><p>${note}</p></div>
      <div class="wavePanel"><b id="recordWords"></b><canvas id="wave" width="580" height="92" aria-hidden="true"></canvas>
        <button data-do="hear" class="confirm" id="listenNow">${this.icon('play')} 播放</button>
        <div class="recordActions"><button data-do="recordFile">替换录音</button><button data-do="recordRestore">恢复内置</button></div>
        <input type="file" hidden accept="audio/*" id="recordFile">
        <span id="takeNote" role="status"></span></div>
    </section>
    <div class="takeTable" aria-label="台词列表">${this.rows.map(row).join('')}</div></section>
    <div class="recordCaption"><span>替换的录音仅保存在本机浏览器。</span><button data-do="options">声音设置</button></div>`,'library')
  this.list=[...this.modal.querySelectorAll('.recordLine')]
  this.modal.querySelector('#recordFile').onchange=e=>{
   const file=e.target.files?.[0]
   if(file)this.replace(file)
   e.target.value=''
  }
  this.select(this.idx,false)
  const stamp=this.list
  if(!this.decoder&&typeof OfflineAudioContext==='function'){
   try{this.decoder=new OfflineAudioContext(1,1,24000)}catch{}
  }
  const ctx=this.sound.ctx||this.decoder
  if(ctx)loadRecordings(ctx).then(()=>{
   if(stamp===this.list&&!this.playing&&this.present())this.describe()
  })
 }
 present(){return !!this.modal.querySelector('.recordView')}
 get key(){return this.id+'-'+this.rows[this.idx].k}
 select(i,play=true){
  this.stop()
  this.idx=(i+this.rows.length)%this.rows.length
  this.list.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===this.idx)))
  const b=this.list[this.idx],scroller=b.parentElement
  const delta=b.getBoundingClientRect().top-scroller.getBoundingClientRect().top
  if(delta<0||delta+b.offsetHeight>scroller.clientHeight)scroller.scrollTop+=delta-(scroller.clientHeight-b.offsetHeight)/2
  this.describe()
  if(play)this.play()
 }
 role(n){this.open(ids[(n+ids.length)%ids.length])}
 step(k){
  if(k==='left'||k==='right')this.role(ids.indexOf(this.id)+(k==='right'?1:-1))
  if(k==='down'||k==='up')this.select(this.idx+(k==='down'?1:-1))
  if(k==='jump'||k==='menu')this.play()
 }
 describe(){
  const ctx=this.sound.ctx||this.decoder
  this.modal.querySelector('#recordWords').textContent=this.rows[this.idx].line
  if(!ctx)return
  const buf=this.buf=recording(ctx,this.key,this.cache)
  const own=hasRecording(this.key)
  this.modal.querySelector('#takeNote').textContent=(own?'本地录音':'内置'+voiceSource(this.key))+'　·　'+buf.duration.toFixed(2)+' 秒'
  this.modal.querySelector('[data-do="recordRestore"]').disabled=!own
  const samples=buf.getChannelData(0)
  this.bars=Array.from({length:92},(_,i)=>{
   const a=Math.floor(i*samples.length/92),b=Math.floor((i+1)*samples.length/92)
   let peak=0
   for(let t=a;t<b;t++)peak=Math.max(peak,Math.abs(samples[t]))
   return Math.max(2,Math.sqrt(peak)*86)
  })
  this.paint(0)
 }
 paint(t){
  const c=this.modal.querySelector('#wave')?.getContext('2d')
  if(!c||!this.bars)return
  c.clearRect(0,0,580,92)
  this.bars.forEach((y,j)=>{
   c.fillStyle=j/92<t?'#ffe1a0':'#9f805d'
   c.fillRect(1+j*6.295,46-y*.5,4,y)
  })
 }
 stop(){
  this.ticket=null
  if(this.playing){
   this.sound.release(this.playing,this.sound.ctx.currentTime)
   this.playing=null
  }
  cancelAnimationFrame(this.raf)
  const b=this.modal.querySelector('#listenNow')
  if(b)b.innerHTML=this.icon('play')+' 播放'
 }
 async play(){
  if(this.playing){this.stop();this.paint(0);return}
  const s=this.sound
  if(!s.on){s.toggle();save('sound',true)}
  s.unlock()
  if(!s.ctx)return this.toast('无法启动音频，请先允许浏览器播放声音')
  if(!s.master||!(this.id==='ref'?s.judgeLevel:s.speechLevel))return this.toast('当前声道音量为 0，请在声音设置中调高')
  const key=this.key,ticket=this.ticket={}
  await s.dialogue.ready
  if(this.ticket!==ticket||!this.present()||key!==this.key)return
  this.describe()
  const begin=s.cursor=s.ctx.currentTime
  this.playing=s.play(this.buf,begin,.8,1,0,0,3,this.id==='ref'?'judge':'line')
  if(!this.playing)return
  this.modal.querySelector('#listenNow').textContent='停止'
  const update=()=>{
   if(!this.playing||!this.present())return
   const t=(s.ctx.currentTime-begin)/this.buf.duration
   this.paint(t)
   if(t>=1)this.stop()
   else this.raf=requestAnimationFrame(update)
  }
  update()
 }
 async replace(file){
  const ctx=this.sound.ctx||this.decoder
  if(!ctx)return this.toast('浏览器不支持音频解码')
  const name=this.key
  this.stop()
  try{
   const stored=await replaceRecording(ctx,name,file)
   if(this.present()&&this.key===name)this.describe()
   this.toast(stored?file?'已保存本地录音':'已恢复内置配音':'本次有效，浏览器无法保存')
  }catch(e){this.toast(e instanceof Error&&/^[\u4e00-\u9fa5]/.test(e.message)?e.message:'无法解码，请使用 WAV 或 MP3 短录音')}
 }
}
