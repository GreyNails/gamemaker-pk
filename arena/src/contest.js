import {Fight,tick} from './fight.js'

// The round clock belongs to Fight. The referee has an independent real-time
// clock, which also keeps breathing and cloth moving before and after a round.
export class Contest{
 constructor(config,lab=false,emit=()=>{}){
  this.cfg={...config,lives:1,versus:true,lab}
  if(lab)Object.assign(this.cfg,{items:false,hazards:false,dummy:'still'})
  this.emit=emit
  this.wins=[0,0]
  this.totals=[0,0]
  this.high=[0,0]
  this.need=(this.cfg.best+1)/2
  this.number=0;this.extra=false;this.over=false
  this.lab=lab
  this.next()
 }
 next(){
  if(!this.extra)this.number++
  const f=this.f=new Fight({...this.cfg,time:this.extra?15:this.cfg.time},this.emit)
  f.poseTime=this.poseTime||0
  if(this.extra){
   for(const p of f.players){
    p.damage=99;p.energy=0
    if(p.c===1)f.setPhase(p,2)
   }
   f.cfg.items=false;f.cfg.sudden=true
  }
  this.mark=this.extra?'extra':this.number===this.cfg.best&&this.number>1?'final':'round'+this.number
  this.phase=this.lab?'fight':'count'
  this.age=0;this.endAge=0;this.acc=0;this.tally=false
  this.history=[];this.oldInput='';this.notified=100
  return f
 }
 setDummy(behavior){
  this.cfg.dummy=behavior;this.f.cfg.dummy=behavior
 }
 rewind(){
  this.number=0
  this.poseTime=this.f.poseTime
  return this.next()
 }
 remember(a){
  if(!a)return
  const x=+!!a.right-+!!a.left,y=+!!a.up-+!!a.down
  const keys=[['↙','↓','↘'],['←','','→'],['↖','↑','↗']][y+1][x+1]+
   ['light','heavy','guard','jump','skill','trick','ult'].map((key,i)=>a[key]?['轻','重','防','跳','技','奇','必'][i]:'').join('')
  if(keys&&keys!==this.oldInput)this.history=[...this.history.slice(-6),keys]
  this.oldInput=keys
 }
 record(){
  if(this.tally)return
  const f=this.f
  this.tally=true;this.poseTime=f.poseTime
  this.extra=f.winner===-1
  this.ko=f.players.some(p=>p.lives===0)
  this.perfect=!this.extra&&f.players[f.winner].damage===0&&f.players[f.winner].received===0
  if(!this.extra){
   this.wins[f.winner]++
   this.over=this.wins[f.winner]===this.need
  }
  for(const p of f.players)this.totals[p.i]+=p.total
 }
 advance(dt,read,signal){
  const f=this.f,old=this.age
  this.age+=dt
  const at=t=>old<t&&this.age>=t
  if(this.phase==='count'){
   f.poseTime+=dt
   if(at(.075))signal('round',this.mark)
   if(at(1.59))signal('fight','fight')
   if(this.age>=1.74){this.phase='fight';this.age=0;signal('live')}
  }else if(this.phase==='fight'){
   if(!this.lab&&at(.5))signal('clear')
   this.acc+=dt
   while(this.acc+1e-9>=tick&&!f.done){
    const commands=read()
    if(this.lab)this.remember(commands[0])
    f.update(commands)
    this.acc-=tick
    for(const p of f.players){
     if(p.streakOwner!=null)this.high[p.streakOwner]=Math.max(this.high[p.streakOwner],p.streak)
    }
   }
   const seconds=Math.ceil(f.left)
   if(!this.lab&&seconds!==this.notified&&seconds>0&&seconds<=10&&!f.done){
    signal('tick',seconds);this.notified=seconds
   }
   if(f.done){
    this.record()
    this.phase='round';this.age=0
    signal('stop',this.ko?'ko':'time')
   }
  }else if(this.phase==='round'){
   this.acc+=dt
   while(this.acc+1e-9>=tick){
    f.afterRound(tick);this.acc-=tick
   }
   if(at(1.32))signal('score',this.extra?'draw':this.perfect?'perfect':f.winner?'two':'one')
   if(this.over&&at(3.01))signal('cheer',f.winner)
   if(this.age>=3.22){
    if(this.over){this.phase='end';signal('results')}
    else{this.poseTime=f.poseTime;this.next();signal('next')}
   }
  }
 }
}
