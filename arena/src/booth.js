import {voiceSource} from './voice-sources.js'
// Recording changes are local to the current browser profile and origin.
import {replaceRecording,hasRecording,recording} from './voice.js'
import {lines} from './repertoire.js'
export function booth(panel,sound,view,current,pause){
 const doc=document.createElement('dialog')
 doc.id='booth'
 doc.innerHTML='<form method="dialog"><button aria-label="关闭">×</button></form><small>VOICE　/　LOCAL</small><h3></h3><p id="script"></p><div id="toggleLine"><label><input type="checkbox" id="speech">招式配音</label><label><input type="checkbox" id="caption">字幕</label></div><p id="takeState" aria-live="polite"></p><div class="audioRow"><button id="testTake">试听</button><button id="loadTake">替换录音</button><button id="restoreTake">恢复内置</button></div><input type="file" id="inputTake" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac" hidden><p class="tip">选择这招的录音即可在试演和实战中使用。音频只保存在本机浏览器。换用录音后，原台词字幕自动隐藏。</p>'
 panel.append(doc)
 const el=s=>doc.querySelector(s)
 const key=()=>current().id+'-'+current().k
 const state=(message='')=>{
  const custom=hasRecording(key())
  el('#takeState').textContent=message||(custom?'当前使用本地录音':'当前使用内置'+voiceSource(key()))
  el('#restoreTake').disabled=!custom
  el('#script').textContent=custom?'已替换此招的配音':'「'+lines[current().id][current().k]+'」'
 }
 const openBtn=panel.querySelector('#boothBtn')
 openBtn.onclick=async()=>{
  pause()
  if(!sound.on)sound.toggle()
  sound.unlock()
  panel.querySelector('#voice').textContent='声音开'
  el('h3').textContent=current().name
  el('#speech').checked=sound.dialogue?.on??true
  el('#caption').checked=view.subtitles
  state('正在检查本地录音…')
  doc.showModal()
  await sound.dialogue?.ready
  state(sound.ctx?'':'当前浏览器无法播放声音')
 }
 doc.onclose=()=>{sound.stop();openBtn.focus()}
 el('#speech').onchange=e=>sound.dialogue?.enable(e.target.checked)
 el('#caption').onchange=e=>{
  view.subtitles=e.target.checked
  try{localStorage.setItem('rr-subtitles',view.subtitles?'on':'off')}catch{}
 }
 el('#testTake').onclick=()=>{
  if(!sound.ctx)return
  sound.stop()
  sound.play(recording(sound.ctx,key(),sound.dialogue.cache),sound.ctx.currentTime,.68,1,0,0,3)
 }
 const change=async file=>{
  if(!sound.ctx)return
  sound.stop()
  try{
   const stored=await replaceRecording(sound.ctx,key(),file)
   state(stored?(file?'已保存本地录音':'已恢复内置配音'):'存储受限，仅本次有效')
  }catch{state('无法读取这段音频，请使用 WAV 或 MP3')}
 }
 el('#loadTake').onclick=()=>el('#inputTake').click()
 el('#inputTake').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  if(file)change(file)
 }
 el('#restoreTake').onclick=()=>change(null)
 return doc
}
