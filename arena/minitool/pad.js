import {actions, defaults} from '../src/data.js'

const buttons=[
  ['jump','跳跃'],['skill','技能'],['trick','奇招'],['ult','必杀'],
  ['guard','防御'],['light','轻击'],['heavy','重击'],['throw','投技']
]
const keys = new Map()
defaults.forEach((row,i)=>row.forEach((code,j)=>keys.set(code,[i,actions[j]])))
const directions=['left','right','up','down']

export function padHTML(i){
  return `<section class="control p${i}" data-side="${i}" aria-label="${i+1}P 触屏控制">
    <div class="stick" role="group" aria-label="方向摇杆">
      <div class="rim"><i></i><i></i><i></i><i></i><b>${i+1}P</b></div>
    </div>
    <div class="commands">${buttons.map(([action,label])=>`<button type="button" class="cmd ${action}" data-key="${action}" aria-label="${i+1}P ${label}"><span>${label}</span><em></em></button>`).join('')}</div>
  </section>`
}

// Each contact owns one input source. Snapshot edges at fixed simulation ticks
// so a short tap on a 30 Hz phone is still available at the next 60 Hz step.
export class Controls{
  constructor(host,enabled,gesture){
    this.held=new Map()
    this.edge=[{},{}]
    this.hold=[0,0]
    this.sticks=[]
    this.enabled=enabled
    this.gesture=gesture
    this.host=host
    host.addEventListener('pointerdown',e=>this.down(e))
    host.addEventListener('pointermove',e=>this.move(e))
    for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>this.up(e))
    window.addEventListener('keydown',e=>{
      const hit=keys.get(e.code)
      if(!hit||!enabled())return
      e.preventDefault()
      if(e.repeat)return
      gesture()
      const [i,action]=hit
      this.add(e.code,{i,values:[action]})
      this.indicate(i,action)
    })
    window.addEventListener('keyup',e=>this.release(e.code))
  }
  bind(){
    this.clear()
    this.sticks=[0,1].map(i=>this.host.querySelector('.control.p'+i+' .stick'))
  }
  add(key,source){
    this.held.set(key,source)
    for(const value of source.values)this.edge[source.i][value]=true
  }
  indicate(i,action){
    const b=this.host.querySelector(`.p${i} [data-key="${action}"]`)
    if(b)b.classList.toggle('pressed',Array.from(this.held.values()).some(x=>x.i===i&&x.values.includes(action)))
  }
  release(key){
    const source=this.held.get(key)
    if(!source)return
    this.held.delete(key)
    const {i,node,stick,values}=source
    if(stick){
      node.style.removeProperty('--dx')
      node.style.removeProperty('--dy')
      node.removeAttribute('data-dir')
      node.classList.remove('moving')
    }else{
      node?.classList.remove('pressed')
      for(const a of values)this.indicate(i,a)
    }
  }
  clear(){
    for(const key of [...this.held.keys()])this.release(key)
    this.edge=[{},{}]
    this.hold=[0,0]
  }
  down(e){
    if(!this.enabled()||e.button!==0)return
    const node=e.target.closest('[data-key],.stick,[data-answer]')
    if(!node)return
    e.preventDefault()
    this.gesture()
    const i=Number(node.closest('[data-side]').dataset.side)
    const stick=node.classList.contains('stick')
    if(stick&&[...this.held.values()].some(h=>h.i===i&&h.stick))return
    const action=node.dataset.key||node.dataset.answer
    const values=stick?[]:action==='throw'?['light','heavy']:[action]
    const source={node,i,stick,values}
    try{node.setPointerCapture(e.pointerId)}catch{}
    this.add(e.pointerId,source)
    node.classList.add(stick?'moving':'pressed')
    if(stick){
      source.box=node.getBoundingClientRect()
      this.move(e)
    }
  }
  move(e){
    const held=this.held.get(e.pointerId)
    if(!held?.stick)return
    e.preventDefault()
    const {node,box,i}=held,r=box.width*.5
    const x=(e.clientX-box.left-r)/r,y=(e.clientY-box.top-r)/r
    const d=Math.hypot(x,y),scale=r*.49/Math.max(1,d)
    node.style.setProperty('--dx',(x*scale).toFixed(1)+'px')
    node.style.setProperty('--dy',(y*scale).toFixed(1)+'px')
    const values=[]
    if(d>.18){
      if(Math.abs(x)>d*.44)values.push(x<0?'left':'right')
      if(Math.abs(y)>d*.5)values.push(y<0?'up':'down')
    }
    held.values=values
    node.dataset.dir=values.join(' ')
    for(const k of directions)delete this.edge[i][k]
    for(const k of values)this.edge[i][k]=true
  }
  up(e){
    if(e.type==='pointercancel'){
      const s=this.held.get(e.pointerId)
      if(s)for(const k of s.values)delete this.edge[s.i][k]
    }
    this.release(e.pointerId)
  }
  read(){
    const input=this.edge
    this.edge=[{},{}]
    for(const {i,values} of this.held.values())for(const k of values)input[i][k]=true
    for(let i=0;i<2;i++){
      // A held light button keeps sending short taps, preserving the game's
      // real combo windows. A simultaneous heavy press is always a throw.
      if(input[i].light&&!input[i].heavy){
        if(this.hold[i]++%10!==0)input[i].light=false
      }else this.hold[i]=0
    }
    return input
  }
}
