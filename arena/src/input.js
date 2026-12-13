import {defaults,actions} from './data.js'
export function read(key,backup){try{return JSON.parse(localStorage.getItem('rr3-'+key))??backup}catch{return backup}}
export function save(key,val){try{localStorage.setItem('rr3-'+key,JSON.stringify(val))}catch{}}
export const freshKeys=()=>defaults.map(row=>row.slice())
export class Input{
 constructor(){
  const old=read('keys',[])
  // Migrate a ten-key layout without stealing either player's custom binding.
  const used=new Set(old.flat().filter(Boolean))
  this.layouts=freshKeys().map((keys,i)=>{
   if(!Array.isArray(old[i]))return keys
   if(old[i].length===keys.length)return old[i]
   if(old[i].length!==keys.length-1)return keys
   const extra=[keys.at(-1),'KeyH','Numpad7','KeyB','Numpad8','KeyP','Slash',...defaults.flat()].find(k=>!used.has(k))
   used.add(extra)
   return old[i].concat(extra)
  })
  this.held=new Set();this.pressed=new Set();this.last={};this.padEdge={}
  this.pads=[];this.usb=[];this.usbEdge=[];this.native=false
  addEventListener('keyup',e=>this.held.delete(e.code))
  addEventListener('blur',()=>this.clear())
 }
 clear(){this.held.clear();this.pressed.clear();this.usbEdge=[];this.padEdge={}}
 physical(i,bits){
  if(i<0||i>=2)return
  this.usbEdge[i]=(this.usbEdge[i]||0)|(bits&~(this.usb[i]||0))
  this.usb[i]=bits
 }
 key(k){if(!this.held.has(k))this.pressed.add(k);this.held.add(k)}
 bind(row,i,k){
  const old=this.layouts[row][i]
  for(const l of this.layouts){let x=l.indexOf(k);if(x>=0)l[x]=old}
  this.layouts[row][i]=k;save('keys',this.layouts)
 }
 refresh(){
  try{this.pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{this.pads=[]}
  return this.pads
 }
 pad(p){
  const b=k=>!!p.buttons[k]?.pressed
  return {left:b(14)||p.axes[0]<-.36,right:b(15)||p.axes[0]>.36,up:b(12)||p.axes[1]<-.48,down:b(13)||p.axes[1]>.48,jump:b(0),light:b(2),heavy:b(3),skill:b(1),guard:b(4)||b(6),ult:b(5),trick:b(7),menu:b(9)}
 }
 poll(callback){
  for(const p of this.refresh()){
   const obj=this.pad(p),prev=this.last[p.index]||{}
   this.last[p.index]=obj
   for(const [k,on] of Object.entries(obj))if(on&&!prev[k]){
    // The render loop can poll a controller twice between simulation ticks.
    // Carry a one-poll press over to the next tick just like a keyboard tap.
    ;(this.padEdge[p.index]??={})[k]=true
    callback('g'+p.index,k)
   }
  }
 }
 get(slots){
  const states=slots.map(slot=>{
   if(slot.cpu)return {}
   let row=+slot.device.slice(1)
   if(slot.device.startsWith('u')){
    const mask=this.usb[row]|this.usbEdge[row]
    return Object.fromEntries(actions.map((k,j)=>[k,!!(mask&(1<<j))]))
   }
   if(slot.device.startsWith('g')){
    const p=this.pads.find(a=>a.index===row);return p?{...this.pad(p),...this.padEdge[row]}:{}
   }
   return Object.fromEntries(this.layouts[row].map((key,i)=>[actions[i],this.held.has(key)||this.pressed.has(key)]))
  })
  this.pressed.clear();this.usbEdge=[];this.padEdge={}
  return states
 }
}
