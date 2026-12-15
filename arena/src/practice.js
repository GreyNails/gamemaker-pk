import {trial} from './drill.js'
import {Input,read,save} from './input.js'
import {short} from './data.js'
import {acts} from './demonstration.js'
import {tick} from './fight.js'

const list=acts.filter(a=>a.extra)
const pad=['←','↑','O','↓','→']
const commands=['left','up',null,'down','right']
const options=['原地','朝对手','背向对手','向上','向下']
export function practice(panel,view,sound,current,alternate,mirrored,changeSide,leave,next){
 const input=new Input()
 window.rrKeyboard=(i,bits)=>{if(i>=0)input.physical(i,bits)}
 const el=document.createElement('section')
 el.id='drill'
 el.innerHTML='<div class="trainingTop"><div><small></small><h2></h2></div><nav><button id="turn">换边</button><button id="stopTraining">返回试演</button></nav></div>'+
  '<div class="trainingBottom"><div class="instruction"><strong></strong><span aria-live="polite"></span></div>'+
  '<div class="trainingActions"><button id="retry">重试</button><div class="pad">'+
  commands.map((k,j)=>'<button data-key="'+j+'">'+(k?pad[j]+' + ':'')+'O</button>').join('')+
  '</div><button id="nextTrial">下一招 ›</button></div></div>'
 panel.append(el)
 const $=s=>el.querySelector(s)
 const completed=read('completed',[])
 const cleared=new Set(list.map(a=>a.query).filter(k=>Array.isArray(completed)&&completed.includes(k)))
 let attempt,last=0,acc=0,tap=null,mode='',frozen=false
 const progress=()=>{
  $('small').textContent=current().fighter+'　 /　 奇招练习　'+cleared.size+' / '+list.length
 }
 function instruction(primary,secondary){
  $('strong').textContent=primary
  $('.instruction span').textContent=secondary
 }
 function start(){
  const act=current()
  if(!act.extra)return
  panel.classList.add('training')
  el.className=''
  sound.stop();sound.unlock()
  input.clear();tap=null;mode='ready';last=performance.now();acc=0;frozen=false
  attempt=trial(act,e=>{view.emit(e);sound.fx(e)},alternate,mirrored())
  const aerial=act.k===13
  const index=[2,mirrored()?0:4,mirrored()?4:0,1,3,2][act.k-8]
  const keys=input.layouts[0].map(short),arrow=index===2?'':pad[index]+' + '
  const key=keys[10],way=[0,2,-1,3,1][index]
  attempt.f.players[0].slot.hotkey=key
  attempt.f.players[1].slot.arrows=keys.slice(0,2)
  el.dataset.air=String(aerial)
  progress();$('h2').textContent=act.name
  for(const b of el.querySelectorAll('[data-key]')){
   const j=+b.dataset.key
   b.classList.toggle('goal',j===index)
   b.textContent=aerial?['←','起跳',key,'','→'][j]:(j===2?'':pad[j]+' + ')+key
  }
  const prompt=(way<0?'':keys[way]+' + ')+key+'　 /　 '+arrow+'RT'
  const tip={bag:'陪练会举盾，第三次敲门得一计',solo:'贴身破防，起跳能避开',lanterns:'趁陪练起跳，收回主灯续命',riff:'命中后跟着三个圆环，松开再按奇招',screen:'对手会出拳，抓住机会绕到背后',
   salon:'对手会举盾，试试直接给他剪刘海',luna:'对手会跳起，对空命中再加 5 点'}[act.extra.id]
  if(aerial){
   instruction(keys[4]+' → '+key+'　 /　 A → RT',act.extra.id==='buzzer'?'离地按奇招，松开后等球入箱再按一次补票':act.extra.id==='quiz'?'先跳起再按奇招，出题后用左右方向代答':'先起跳，到空中再按奇招。也可以点下方按钮')
  }else instruction(prompt,options[act.k-8]+'出招　·　'+(tip||'用键盘、手柄，或点下方组合键'))
  view.reset();view.draw(attempt.f,tick)
 }
 function stop(){
  input.clear();tap=null;sound.stop();attempt=null
  panel.classList.remove('training')
 }
 function readControls(){
  if(tap){const cmd=tap;tap=null;attempt.f.players[0].slot.hotkey=short(input.layouts[0][10]);return cmd}
  const devices=['k0','k1','u0','u1',...input.pads.map(p=>'g'+p.index)]
  const states=input.get(devices.map(device=>({device})))
  const i=states.findIndex(s=>s.trick||current().k===13&&(s.jump||attempt.f.cut?.quiz&&(s.left||s.right)))
  if(i<0)return {}
  attempt.f.players[0].slot.hotkey=i<2?short(input.layouts[i][10]):i<4?'O':'RT'
  if(current().k===13)attempt.f.players[1].slot.arrows=i<2?input.layouts[i].slice(0,2).map(short):i<4?['A','D']:['←','→']
  const {left,right,up,down,jump,trick}=states[i]
  return {left,right,up,down,jump,trick}
 }
 function frame(t){
  if(!attempt)return false
  if(frozen)return true
  input.refresh()
  const clip=attempt.f
  if(mode==='result')return true
  acc+=Math.max(0,Math.min(.15,(t-last)/1000));last=t
  while(acc>=tick&&!attempt.result){
   attempt.command(readControls())
   acc-=tick
   view.draw(clip,tick,false,acc>=tick&&!attempt.result)
  }
  if(attempt.started&&mode==='ready'){
   mode='active';el.className='active'
  }
  el.classList.toggle('rhythm',['riff','buzzer'].includes(clip.cut?.a.id))
  el.classList.toggle('answer',!!clip.cut?.quiz)
  if(!attempt.started&&current().k===13){
   const air=clip.players[0].ground<0
   $('.pad [data-key="1"]').classList.toggle('goal',!air)
   $('.pad [data-key="2"]').classList.toggle('goal',air)
  }
  if(attempt.result){
   mode='result'
   const {success,damage,effect}=attempt.result
   if(success){cleared.add(current().query);save('completed',[...cleared]);progress()}
   el.className=success?'hit':'retry'
   instruction(success?'命中 · '+damage+' 伤害':'再来一次',effect)
  }
  return true
 }
 el.querySelectorAll('[data-key]').forEach(b=>{
  b.onclick=()=>{
   if(!attempt||mode==='result')return
   sound.unlock()
   if(current().k===13){
    tap=[{left:true},{jump:true},{trick:true},{},{right:true}][+b.dataset.key]
    return
   }
   tap={trick:true}
   if(commands[+b.dataset.key])tap[commands[+b.dataset.key]]=true
  }
 })
 $('#retry').onclick=start
 $('#turn').onclick=()=>{changeSide();start()}
 $('#stopTraining').onclick=()=>{stop();leave()}
 $('#nextTrial').onclick=()=>{
  const index=list[(list.indexOf(current())+1)%list.length].index
  stop();next(index)
 }
 addEventListener('blur',()=>{if(attempt){frozen=true;input.clear();sound.stop()}})
 addEventListener('focus',()=>{frozen=false;last=performance.now()})
 function keydown(e){
  if(!attempt)return false
  if(e.ctrlKey||e.metaKey||e.altKey)return true
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)$('#stopTraining').click();return true}
  if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)start();return true}
  if(input.layouts.some(row=>row.includes(e.code))){
   e.preventDefault()
   if(!e.repeat){sound.unlock();input.key(e.code)}
  }
  return true
 }
 return {start,keydown,frame,get active(){return !!attempt},redraw(){view.draw(attempt.f,0)}}
}
