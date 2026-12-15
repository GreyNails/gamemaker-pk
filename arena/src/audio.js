import {Dialogue} from './voice.js'
import {RingAudio} from './ring-audio.js'
import {featureSound} from './scoring.js'
import {bank,warmBank,roomImpulse} from './foley.js'

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const semis=n=>2**(n/12)
// The three motifs run over 8 bars. Drum orchestration changes with the stage,
// and gains a countermelody when hits are landing in quick succession.
const score=[
 {bpm:112,roots:[0,-5,-3,-7,0,-5,-8,-7],tune:[12,15,19,22,19,15,14,10,12,19,22,26,24,22,15,14],voice:'string',drum:'drum',accent:'wood'},
 {bpm:104,roots:[-2,3,5,0,-2,3,1,0],tune:[19,14,12,7,10,17,14,12,24,19,17,12,10,14,12,7],voice:'chime',drum:'kick',accent:'splat'},
 {bpm:132,roots:[-5,-5,-2,0,-5,-2,-7,-1],tune:[0,7,10,15,12,7,3,5,0,7,15,19,12,10,7,3],voice:'bass',drum:'kick',accent:'iron'}
]
const surface=['wood','splat','iron']
const material=['flare','splat','silk','plume','dribble','clack']
const ornament=['crunch','bubble','chime','bamboo','sneaker','login']
const timbre=[.82,.72,1.22,.84,1.12,.94]
const loadWeight={hit:1,cast:.74,ko:1.26,parry:.64,super:.67,block:.46,land:.14,transform:1.14}

// Each cast has its own motion in space and its own release rhythm. Contact
// and its low end are always played separately by the actual hit event.
function gesture(e,c,k,muscle,emit,pan,side){
 const jab=clamp(e.combo||1,1,3),v=side*(jab===2?-1:1),end=jab===3
 const sweep=(name,amp,speed,delay=0,span=2.7)=>emit(name,amp,speed,delay,pan-v*span*.42,v*span)
 if(c>=3){
  const [impact,detail,rate,space]=({
   3:[['plume','bamboo',1.31,.025],['silk','drum',.83,.108],['flipPage','plume',1.08,.033],['wood','hinge',.9,.084],['rush','chime',1.17,.136],['gong','bamboo',1.13,.084],['thunder','reed',.81,.17]],
   4:[['dribble','sneaker',1.18,.071],['grit','kick',.87,.059],['dribble','dribble',1.19,.174],['sneaker','dribble',.99,.131],['rise','spring',1.34,.081],['sneaker','slapBass',.84,.097],['dribble','gong',.73,.192]],
   5:[['clack','clack',1.27,.046],['piston','wood',.91,.043],['login','staticZap',1.29,.073],['staticZap','clack',.91,.071],['rise','login',1.17,.128],['buckle','staticZap',.81,.063],['flipPage','till',1.17,.159]]
  })[c][k]
  sweep(impact,k===6?.213:k===0?.143:.168,rate*(k===0?1.16-.085*jab:1))
  emit(detail,k===6?.156:.099,rate*.97,space,pan+v,-v*1.64)
  if(c===5&&k===6)for(let j=1;j<9;j++)sweep('flipPage',.059,1.13+j*.09,.042*j)
  if(c===3&&k===6){sweep('rush',.214,.69,.092,4);emit('gong',.144,.81,.244)}
  if(c===4&&k===6)for(let j=0;j<4;j++)emit(['kick','hat','slapBass','kick'][j],.162,.89+j*.11,j*.134)
  return
 }
 if(c===0){
  switch(k){
   case 0:
    sweep('arc',end?.19:.14,[1.53,1.31,.98][jab-1],0,end?4:2.4)
    emit('chain',.064,1.03+.12*jab,.033,pan-v)
    if(end)emit('ember',.145,1.3,.073,pan,v*1.8)
    break
   case 1:
    sweep('arc',.247,.83,.014,4.8)
    sweep('ember',.189,.91,.055,3.5)
    emit('chain',.093,.92,.131,pan+v)
    break
   case 2:
    emit('crunch',.123,1.51)
    emit('ember',.238,.94,.011,pan,v*3.7)
    emit('flare',.151,1.34,.119,pan+v*1.9,v*2.1)
    break
   case 3:
    sweep('chain',.129,1.34,0,4.8)
    sweep('arc',.171,1.24,.017,5.4)
    emit('grit',.139,1.41,.056,pan-v,v*2)
    break
   case 4:
    sweep('arc',.171,1.06)
    emit('flare',.18,1.46,.076,pan+v)
    emit('ember',.165,1.77,.137,pan-v,v*2)
    break
   case 5:
    emit('iron',.135,.64)
    emit('arc',.185,.91,.027,pan+v*2,-v*3.4)
    emit('ember',.145,1.24,.067,pan,-v)
    break
   case 6:
    for(const [j,at] of [0,.063,.153,.206,.354].entries()){
     const d=j%2?v:-v
     emit(j%2?'crunch':'arc',.185+j*.012,1.57-j*.19,at,pan-d*2,d*4.3)
    }
    emit('ember',.236,.77,.095,pan-v,3*v)
    emit('flare',.195,.73,.393,pan+v,-3*v)
    break
  }
 }else if(c===1){
  switch(k){
   case 0:
    emit('spring',end?.187:.149,[1.21,1.55,.93][jab-1],0,pan-v,2*v)
    emit('bubble',.098,.86+jab*.26,.036,pan+v)
    if(end)emit('foam',.162,1.64,.051,pan,v*2)
    break
   case 1:
    for(const [j,at] of [0,.089,.21].entries()){
     const d=j%2?v:-v
     emit(j===1?'foam':'swish',.185-j*.021,1.3-j*.13,at,pan-d*2,d*4.2)
    }
    emit('spring',.137,.79,.11)
    break
   case 2:
    emit('bell',.086,muscle?.72:1.13)
    emit('foam',.153,1.08,.058,pan,v*3)
    for(const [j,at] of [.015,.097,.148].entries())emit('bubble',.118,.83+j*.26,at,pan+j*v)
    break
   case 3:
    emit('stone',.129,1.22)
    sweep('grit',.216,.94,0,3.8)
    sweep('foam',.193,.93,.037,4.2)
    break
   case 4:
    emit('spring',.186,1.03)
    emit('foam',.134,1.21,.02)
    for(const [j,at] of [.049,.116,.201].entries())emit('bubble',.126,1+j*.33,at,pan+(j-1)*v)
    break
   case 5:
    emit('stone',.239,.75,.017)
    emit('sub',.152,1.09,.026)
    emit('foam',.174,.87,.071,pan,v*3)
    emit('spring',.131,.72,.09,pan,-v*2)
    break
   case 6:
    // This attack falls for a quarter second before its contact transient.
    emit('stone',.215,.71,.014)
    emit('grit',.208,.82,.086,pan,v*2)
    emit('bough',.26,.78,.136,pan,v*2)
    emit('foam',.172,.76,.314,pan+v,-v*3)
    break
  }
  if(muscle){
   // Keep the wet attack identifiable. Accentuate a different beat in every
   // move, from the delayed rebound on jab two to the second rock fracture.
   const at=[jab===2?.074:.016,.125,.041,.068,.024,.014,.256][k]
   emit('piston',[.201,.229,.152,.181,.206,.251,.222][k],[1.16-jab*.09,.79,1.26,.97,1.1,.74,.8][k],at,pan*.71)
   emit(['flex','shell','spring','earth','shell','earth','shell'][k],k===0?.095:.156,
    [1.51,.92,.66,1.39,1.52,1.05,.78][k],at+.014,pan+v,-v*2)
   if(k===1||k===6)emit('splinter',.18,.74,at+.093,pan-v*2,v*3.4)
  }
 }else{
  switch(k){
   case 0:
    sweep(jab===2?'ribbon':'ribs',end?.159:.131,[1.35,1.69,1.02][jab-1])
    emit('leaf',.126,1.39,.022,pan,v*1.5)
    if(end)emit('glint',.084,1.121,.063,pan+v)
    break
   case 1:
    sweep('ribbon',.194,.91,.012,4.4)
    emit('leaf',.128,.85,.046,pan+v*2,-v*3.8)
    emit('qin',.122,.892,.053,pan-v)
    emit('ribs',.106,1.13,.142,pan+v)
    break
   case 2:
    emit('ribs',.128,1.62)
    emit('glint',.092,1.12,.012,pan)
    emit('leaf',.159,1.1,.035,pan,v*3.1)
    emit('glint',.057,1.495,.147,pan+v*2)
    break
   case 3:
    sweep('ribbon',.195,1.37,0,5.1)
    emit('reed',.099,1.44,.018,pan,v*2.6)
    emit('silk',.127,1.14,.094,pan+v*1.5,v)
    break
   case 4:
    emit('leaf',.174,.84,0,pan-v*2,v*3)
    emit('reed',.092,.91,.016,pan+v)
    emit('glint',.076,1.335,.098,pan-v)
    emit('glint',.039,1.497,.174,pan+v)
    break
   case 5:
    emit('ribs',.142,.91)
    emit('leaf',.139,.85,.032,pan-v*2,v*4.2)
    emit('qin',.113,1.12,.047,pan-v)
    emit('leaf',.104,.99,.19,pan+v*2,-v*4.2)
    emit('glint',.073,.749,.273,pan+v)
    break
   case 6:
    // Standalone cast previews. Live gameplay sends the film cues instead.
    emit('wood',.23,.61,.014);emit('splinter',.199,.88,.077)
    sweep('bough',.188,.94,.106,4.2)
    emit('leaf',.138,.91,.148,pan+v,-v*3)
    break
  }
 }
}

export class Sound{
 constructor(context=null,seed=Math.random()*0xffffffff){
  this.on=true;this.seed=seed>>>0
  this.pressure=0;this.lastLoad=0;this.cursor=0;this.stage=0;this.next=0;this.step=0;this.tension=0;this.lastHit=-10
  this.voices=new Set();this.cooldown=new Map();this.master=.86;this.scoreLevel=.74;this.fxLevel=1
  this.speechLevel=1;this.judgeLevel=.94;this.caller=new RingAudio(this)
  if(context)this.init(context)
 }
 random(){return (this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0)/4294967296}
 unlock(){
  if(!this.on)return
  try{
   if(!this.ctx){
    this.init(new AudioContext({latencyHint:'interactive'}))
    warmBank(this.ctx,this.sample)
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{/* A browser can disable audio entirely. Keep the game playable. */}
 }
 init(a){
  this.ctx=a;this.sample=bank(a);this.dialogue=new Dialogue(this)
  const gain=(amount,to)=>{const g=a.createGain();g.gain.value=amount;g.connect(to);return g}
  this.out=gain(this.master,a.destination)
  // Static soft-knee limiter. Linear at normal levels, no compressor latency.
  const limiter=a.createWaveShaper(),curve=new Float32Array(4097)
  for(let i=0;i<curve.length;i++){
   const x=i/2048-1
   curve[i]=Math.sign(x)*Math.min(.969,Math.abs(x)<.53?Math.abs(x):.53+.44*Math.tanh((Math.abs(x)-.53)/.44))
  }
  limiter.curve=curve;limiter.connect(this.out)
  const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=28;hp.Q.value=.64;hp.connect(limiter)
  const sum=this.bus=gain(1.46,hp)
  // Leave the impact bass and the top of a hit intact. Temporarily make
  // space around the vowels and consonants in the effects bus only.
  const presence=this.presence=a.createBiquadFilter()
  presence.type='peaking';presence.frequency.value=1670;presence.Q.value=.495
  presence.gain.value=0;presence.connect(sum)
  this.fxBus=gain(this.fxLevel,presence)
  this.musicBus=gain(this.scoreLevel,sum)
  this.speechBus=gain(this.speechLevel,sum)
  this.judgeBus=gain(this.judgeLevel,sum)
  this.sidechain=gain(1,this.musicBus)
  // Stereo reflections share one impulse. Remove bass from the room path.
  const pre=a.createBiquadFilter();pre.type='highpass';pre.frequency.value=215
  this.room=a.createConvolver();this.room.normalize=false;this.room.buffer=roomImpulse(a)
  pre.connect(this.room)
  this.wet=gain(.024,sum);this.room.connect(this.wet)
  this.roomSend=gain(.9,pre)
  presence.connect(this.roomSend);this.musicBus.connect(this.roomSend)
  this.speechBus.connect(this.roomSend);this.judgeBus.connect(this.roomSend)
 }
 mix({master=this.master,music=this.scoreLevel,effects=this.fxLevel,dialogue=this.speechLevel,announcer=this.judgeLevel}={}){
  this.speechLevel=clamp(dialogue,0,1);this.judgeLevel=clamp(announcer,0,1)
  this.master=clamp(master,0,1);this.scoreLevel=clamp(music,0,1);this.fxLevel=clamp(effects,0,1)
  if(!this.ctx)return
  const t=this.ctx.currentTime
  this.out.gain.setTargetAtTime(this.on?this.master:0,t,.012)
  this.musicBus.gain.setTargetAtTime(this.scoreLevel,t,.014)
  this.fxBus.gain.setTargetAtTime(this.fxLevel,t,.014)
  this.speechBus.gain.setTargetAtTime(this.speechLevel,t,.014)
  this.judgeBus.gain.setTargetAtTime(this.judgeLevel,t,.014)
 }
 toggle(){
  this.on=!this.on
  if(!this.on)this.stop()
  else this.unlock()
  this.mix()
 }
 stop(){
  if(!this.ctx)return
  const t=this.ctx.currentTime
  for(const v of this.voices)this.release(v,t)
  this.cooldown.clear();this.dialogue.reset()
  this.caller.reset()
  this.next=this.step=this.tension=0;this.lastHit=-10;this.hold=0
  this.pressure=0;this.lastLoad=t;this.bus.gain.cancelScheduledValues(t)
  this.bus.gain.setTargetAtTime(1.46,t,.012)
  this.sidechain.gain.cancelScheduledValues(t)
  this.sidechain.gain.setTargetAtTime(1,t,.02)
  this.presence.gain.cancelScheduledValues(t)
  this.presence.gain.setTargetAtTime(0,t,.017)
  this.wet.gain.cancelScheduledValues(t);this.wet.gain.setTargetAtTime(0,t,.004)
  this.wet.gain.setTargetAtTime(.024,t+.18,.09)
 }
 release(v,t){
  this.voices.delete(v)
  v.gain.gain.cancelScheduledValues(t)
  v.gain.gain.setTargetAtTime(0,t,.003)
  v.src.stop(t+.019)
 }
 reserve(t,weight){
  // Headroom scales with overlapping events. A single heavy keeps its full
  // dynamic range. A cluster of supers should not pin the output limiter.
  this.pressure=this.pressure*Math.exp(-Math.max(0,t-this.lastLoad)*6)+weight
  this.lastLoad=t
  const g=this.bus.gain
  g.cancelScheduledValues(t)
  g.setTargetAtTime(1.46/Math.sqrt(1+Math.max(0,this.pressure-1.82)*1.15),t,.004)
  g.setTargetAtTime(1.46,t+.105,.154)
 }
 duck(t,level,hold){
  // A nearby second impact should extend the gap, never pull the score
  // back up through a longer, stronger hit.
  const param=this.sidechain.gain
  if(this.hold>t)level=Math.min(level,this.depth)
  this.depth=level;this.hold=Math.max(this.hold||0,t+hold)
  param.cancelScheduledValues(t)
  param.setTargetAtTime(level,t,.007)
  param.setTargetAtTime(1,this.hold,.155)
 }
 clearSpeech(start,end,level){
  const band=this.presence.gain
  band.cancelScheduledValues(start)
  band.setTargetAtTime(-6*Math.min(1,level*1.2),start,.009)
  band.setTargetAtTime(0,Math.max(start+.05,end-.065),.081)
 }
 play(name,time,amp,rate,pan=0,sweep=0,priority=1,owner=null){
  const a=this.ctx
  if(!a||!this.on||amp<=0)return
  // Music and incidental movement yield before character cues. Clear stale
  // bookkeeping on frame catch-up even if onended is still in the event queue.
  if(this.voices.size>=30){
   let victim
   for(const v of this.voices){
    if(v.end<=this.cursor-.018)this.voices.delete(v)
    else if(v.priority<priority&&(!victim||victim.priority>v.priority))victim=v
   }
   if(this.voices.size>=[30,42,54,62][priority]){
    if(!victim)return
    this.release(victim,Math.max(a.currentTime,this.cursor))
   }
  }
  const buffer=typeof name==='string'?this.sample(name):name
  const src=a.createBufferSource(),gain=a.createGain(),panner=a.createStereoPanner()
  time=Math.max(time,a.currentTime)
  src.buffer=buffer;src.playbackRate.value=rate=clamp(rate,.42,2.65)
  const end=time+buffer.duration/rate
  gain.gain.value=amp
  panner.pan.setValueAtTime(clamp(pan,-.88,.88),time)
  if(sweep)panner.pan.linearRampToValueAtTime(clamp(pan+sweep,-.9,.9),Math.min(end,time+.163))
  src.connect(gain);gain.connect(panner)
  panner.connect(owner==='judge'?this.judgeBus:owner==='line'?this.speechBus:priority?this.fxBus:this.sidechain)
  const v={src,gain,end,priority,owner}
  this.voices.add(v)
  src.onended=()=>{this.voices.delete(v);src.disconnect();gain.disconnect();panner.disconnect()}
  src.start(time)
  return v
 }
 // General pitch contour retained for menu and accessibility cues.
 note(start,end,d=.16,v=.12,type='sine',delay=0){
  if(!this.on||!this.ctx||d<=0||start<=0||end<=0)return
  const a=this.ctx,rate=24000,len=Math.max(1,Math.round(rate*Math.min(d,4)))
  const buffer=a.createBuffer(1,len,rate),data=buffer.getChannelData(0)
  let cycle=0,previous=0
  for(let j=0;j<len;j++){
   const t=j/len,f=start*(end/start)**t
   cycle=(cycle+f/rate)%1
   let val=Math.sin(cycle*Math.PI*2)
   if(type==='noise'){
    previous+=(this.random()*2-1-previous)*Math.min(1,f/4100)
    val=previous
   }else if(type==='square')val=Math.sign(val)*.55
   else if(type==='sawtooth')val=2*cycle-1
   else if(type==='triangle')val=1-4*Math.abs(cycle-.5)
   data[j]=val*Math.min(1,j/120)*Math.exp(-8*t)
  }
  this.play(buffer,a.currentTime+delay,v,1,0,0,1)
 }
 music(stage,now=this.ctx?.currentTime){
  if(!this.ctx||!this.on)return
  this.cursor=now
  if(this.stage!==stage){this.stage=stage;this.next=now;this.step=0}
  const s=score[stage],beat=30/s.bpm
  if(this.next<now-.15)this.next=now
  while(this.next<now+.099){
   const j=this.step++%64,u=j%8,bar=j>>3,t=this.next
   const strong=this.tension*Math.exp(-Math.max(0,t-this.lastHit)*.58)>.48
   const root=semis(s.roots[bar]),pan=bar%2?.28:-.28
   const hit=(name,amp,rate,dt=0,p=0)=>this.play(name,t+dt,amp,rate,p,0,0)
   if(!u){
    hit('pad',.050,root,0,pan)
    hit('pad',.026,root*1.5,.033,-pan)
   }
   if(u===0||u===4||(strong&&u===7)||(stage===2&&u===3))
    hit(s.drum,u===0?.16:.119,u===0?.94:1.06)
   if(u===2||u===6)hit(s.accent,.076,1.24,0,-pan)
   if(u%2){
    hit('hat',u===3?.048:.036,1.18,.008,pan)
    if(strong&&u===7)hit('hat',.046,.93,beat*.5,-pan)
   }
   if(u===0||u===3||u===6){
    hit('bass',.093,root*(u===6?1.5:1),.013)
    if(strong)hit('string',.047,root*(u===3?2:1),.025,-pan)
   }
   if(u===1||u===4||u===7||(bar%2&&u===3)){
    const f=semis(s.tune[(j+bar*3)%16])*[.75,.32,4][stage]
    hit(s.voice,.047,f,.008,-pan)
    hit(s.voice,.016,f*.998,beat*.84,pan)
   }
   this.next+=beat
  }
 }
 // Film cues are fired by the animation timeline. Their small internal offsets
 // are relative to each marker, so no wall-clock timer can drift out of sync.
 willow(e,t){
  const side=e.dir<0?-1:1,pan=clamp((e.x||0)*.082,-.68,.68)
  const play=(name,level,pitch=1,offset=0,from=pan,arc=0)=>
   this.play(name,t+offset,level,pitch,from,arc,3)
  switch(e.key){
   case 'bed':
    // Quiet modal floor for the full cut. Kept on the effects bus so only
    // the normal gameplay score moves out of the way of the choreography.
    this.duck(t,.068,7.26)
    play('pad',.058,.75,0,-.23)
    play('pad',.032,1.124,.061,.4)
    play('leaf',.019,.62,.102,-.52,.41)
    play('pad',.052,.667,.94,.16)
    play('pad',.042,.504,1.41,-.29)
    play('pad',.038,.749,2.82,.28)
    play('pad',.043,.667,3.18,-.12)
    play('pad',.042,.50,3.61,.17)
    play('pad',.048,.832,4.71,-.38)
    play('pad',.034,1.124,5.23,.28)
    play('pad',.035,1.36,5.93,-.29)
    break
   case 'petal':
    this.duck(t,.18,.71)
    play('qin',.219,1)
    play('leaf',.092,1.02,.009,pan-.19*side,.37*side)
    play('qin',.104,1.4983,.123,pan+.31*side)
    play('leaf',.059,1.24,.238,.47*side,-.82*side)
    play('qin',.063,1.335,.414,.19*side)
    break
   case 'breath':
    this.duck(t,.08,.49)
    play('exhale',.211,.92,0,pan*.69)
    play('silk',.058,.83,.035,pan,.21*side)
    play('strain',.051,.82,.31,pan*.76)
    play('silk',.072,.91,.475,pan,-.33*side)
    break
   case 'root':
    // The roots load for 540 ms. Rock and wood fracture together at 2.70 s,
    // then separate in staggered bursts until the trunk clears the ground.
    this.reserve(t,1.04);this.duck(t,.115,1.37)
    play('earth',.158,.72,0,pan*.46)
    play('strain',.139,.81,.016,pan,.22*side)
    play('wood',.081,.82,.174,pan-.13*side)
    play('wood',.114,.71,.267,pan+.16*side)
    play('splinter',.106,1.21,.341,pan-.18*side)
    play('rise',.135,.69,.097,pan*.48)
    play('stone',.103,.77,.387,pan+.28*side)
    play('earth',.374,1,.532,pan*.39)
    play('sub',.295,.86,.533,0)
    play('splinter',.274,.91,.538,pan-.21*side,.33*side)
    play('stone',.258,1.18,.541,pan+.19*side)
    play('crunch',.164,.97,.547,pan)
    play('strain',.184,1.07,.576,pan,-.18*side)
    play('grit',.191,.86,.639,pan,.49*side)
    play('splinter',.178,1.22,.794,pan-.4*side)
    play('earth',.137,1.26,.921,pan*.41)
    play('wood',.147,.76,1.039,pan+.29*side)
    play('leaf',.129,.82,1.173,-.46*side,.41*side)
    play('bough',.161,.86,1.258,.41*side,-.86*side)
    play('silk',.072,1.08,1.491,pan,.37*side)
    break
   case 'sweep':
    this.reserve(t,.61);this.duck(t,.10,.43)
    play('bough',.353,1.03,0,-.51*side,1.11*side)
    play('silk',.128,.85,.023,pan,.38*side)
    play('swish',.175,1.23,.062,-.38*side,1.12*side)
    play('leaf',.152,.89,.096,.18*side,.69*side)
    play('leaf',.092,1.21,.167,-.23*side,.71*side)
    play('rise',.13,1.29,.198,-.21*side,.76*side)
    play('rush',.294,1.03,.235,-.31*side,1.14*side)
    play('swish',.152,1.39,.326,.13*side,.63*side)
    break
   case 'crash':
    this.reserve(t,1.18);this.duck(t,.067,.62)
    // Dry, sample-aligned crack, then wood, bass and distant reflections.
    play('slap',.346,.89)
    play('splinter',.341,.84,.001)
    play('thud',.463,.77,.004)
    play('sub',.397,.98,.007,pan*.4)
    play('stone',.248,.71,.014)
    play('crunch',.193,1.19,.024,pan,.24*side)
    play('thunder',.253,.94,.042,pan*.21)
    play('breath',.116,timbre[e.targetC]||.9,.059,pan,.27*side)
    play('grit',.174,.71,.122,pan,.38*side)
    play('wood',.077,.69,.163,-.57*side)
    play('bough',.146,.87,.226,pan,.68*side)
    play('leaf',.098,.82,.377,.33*side,-.88*side)
    play('rush',.101,.87,.664,.47*side,.27*side)
    break
   case 'fall':
    this.reserve(t,.78);this.duck(t,.17,.51)
    play('thud',.337,.84,0,pan)
    play('wood',.248,.71,.002,pan)
    play('sub',.202,1.09,.014,pan*.44)
    play('grit',.165,1.17,.021,pan,-.42*side)
    play('stone',.134,.97,.074,pan)
    play('thud',.117,.94,.156,pan+.17*side)
    play('silk',.084,.83,.207,pan,.36*side)
    play('leaf',.086,.87,.322,-.46*side,.3*side)
    break
   case 'tail':
    this.duck(t,.39,.34)
    play('qin',.148,1,0,pan*.36)
    play('chime',.041,1.333,.049,.43*side)
    play('leaf',.089,.96,.121,-.47*side,.83*side)
    play('qin',.064,2,.213,-.31*side)
    play('leaf',.071,1.14,.353,.5*side,-.3*side)
    play('leaf',.058,.79,.638,pan*.42,.51*side)
    play('chime',.026,1.51,.794,.28*side)
    play('leaf',.03,1.12,.91,-.54*side,.18*side)
    break
  }
 }
 fx(e,when=this.ctx?.currentTime){
  if(!this.ctx||!this.on)return
  const {type,k=0,i=0,x=0,dir=1,combo=1}=e
  const impact=type==='hit',contact=impact||type==='parry'||type==='block'
  const c=clamp(contact?(e.by??e.c??0):e.c??0,0,material.length-1)
  const muscle=c===1&&(contact?e.sourcePhase??e.phase:e.phase)===2
  const t=this.cursor=Math.max(this.ctx.currentTime,when)
  this.dialogue.say(e,t)
  if(type==='willow'){this.willow(e,t);return}
  if(featureSound(this,e,t))return
  if(loadWeight[type])this.reserve(t,loadWeight[type]*(k===0?.65:1)*(muscle?1.22:1))
  const pan=clamp(x*.075,-.77,.77),side=dir*.17
  const charge=clamp(Number(e.charged)||0,0,1)
  const pace=1+(this.random()-.5)*.108
  const heavy=k===1||k===6
  const priority=impact||type==='super'||type==='parry'||type==='ko'||type==='transform'?3:type==='step'||type==='start'||type==='jump'?1:2
  const locked=(key,dt)=>{
   if(this.cooldown.get(key)>t)return true
   this.cooldown.set(key,t+dt);return false
  }
  const emit=(name,amp,rate=1,delay=0,position=pan,sweep=0,tag=null)=>
   this.play(name,t+delay,amp,pace*rate,position,sweep,priority,tag)
  const stopCharge=()=>{
   for(const v of this.voices)if(v.owner===i)this.release(v,t)
  }
  const hiss=(a,rate=1)=>emit('swish',a,rate,0,pan-side,side*1.72)
  const phrase=(names,gain,spacing,rate=1,dt=0)=>{
   names.forEach((name,j)=>emit(name,gain*(1-j*.09),rate*(1+j*.145),dt+spacing*j,pan+(j%2?side:-side)))
  }
  if(type==='click'){emit('wood',.095,2.34);emit('hat',.048,1.81,.01);return}
  if(type==='count'){
   emit('drum',.23,1.47);emit('iron',.075,1.12)
   this.note(454,440,.315,.07,'sine',t-this.ctx.currentTime)
   return
  }
  if(type==='go'){
   this.step=0;this.next=0;this.tension=0
   emit('rush',.22,1);emit('drum',.33,.78,.016)
   emit('chime',.12,1.33,.034);emit('sub',.2,1.24,.025,0)
   return
  }
  if(type==='transform'){
   if(locked('transform'+i,.51))return
   stopCharge();this.duck(t,.112,1.18)
   // Compression and inhalation give way to a brief gap before the model
   // changes at 600 ms. The strike is clocked, independent of pitch scatter.
   emit('bubble',.141,.91)
   emit('spring',.146,.75,.018)
   emit('foam',.15,1.13,.036,pan-side,2*side)
   emit('flex',.211,1.18,.059)
   emit('flex',.186,.93,.176,pan+side,-2*side)
   emit('rise',.178,1.08,.216)
   emit('breath',.123,.77,.26)
   emit('slap',.242,.81,.6)
   emit('piston',.43,.96,.6,pan*.73)
   emit('sub',.253,.89,.608,0)
   emit('splinter',.206,.88,.611,pan-side)
   emit('splat',.182,.76,.617,pan+side)
   emit('shell',.254,1.01,.621,pan*.5)
   emit('rush',.18,1.04,.62,pan*.5,-.72)
   emit('foam',.198,.82,.646,pan*.5,.72)
   emit('stone',.138,.83,.733,pan+side)
   emit('grit',.156,.87,.751,pan-side,-side)
   emit('flex',.143,1.19,.91)
   emit('breath',.147,.69,1.012)
   emit('bubble',.083,.83,1.182,pan+side)
   return
  }
  if(type==='step'||type==='land'||type==='jump'){
   const step=type==='step',land=type==='land'
   if(locked(type+i,step?.095:.057))return
   const load=muscle?1.6:[1,1.3,.7,.94,.85,1.15][c],landing=clamp((e.force||13)/13,.66,1.37)
   const a=(step?.061:land?.182*landing:.104)*load
   emit(surface[e.stage??this.stage],a*.78,(step?1.43+(e.foot?.1:0):.91)/load,0,pan+(step?(e.foot?.047:-.047):0))
   emit('thud',a,step?1.45:1.09,.008)
   if(muscle)emit('piston',a*.58,step?1.43:.94,.012)
   if(land){
    emit('grit',a*.66,1.52,.012)
    if(landing>1.17)emit('sub',.11,1.33,.017)
   }
   if(!step){
    emit('silk',.086,land?1.62:1.11,.02)
    if(!land){hiss(.104,1.62);emit(ornament[c],.041,1.31,.017)}
   }
   return
  }
  if(type==='dash'){hiss(.18,1.15);emit('silk',.123,.97,.019,pan,side*2);return}
  if(type==='charge'){
   if(locked('charge'+i,.15))return
   emit('silk',.081,1.34)
   emit('rise',.17,.45,0,pan,0,i)
   emit(material[c],.082,.58,.127,pan,0,i)
   emit(muscle?'flex':['chain','spring','ribs','plume','dribble','clack'][c],.105,.82,.019,pan,-side,i)
   return
  }
  if(type==='fullcharge'){
   emit('ring',.087,.98);emit('thud',.188,.88)
   emit(ornament[c],.115,1.18,.037)
   emit(muscle?'shell':['ember','foam','glint','chime','sneaker','login'][c],.116,1.18,.011,pan,side)
   return
  }
  if(type==='start'){
   stopCharge()
   if(k===6)return
   const speed=[1.48,.76,1.2,1.57,1.91,.97][k]*(muscle?.82:1)
   const lead=clamp((e.wind||.085)*.49,.006,.084)
   const accent=[
    ['chain','ember','flare','grit','arc','iron'],
    ['spring','foam','bubble','stone','spring','splat'],
    ['fan','ribs','qin','silk','leaf','ribs'],
    ['plume','silk','bamboo','hinge','reed','wood'],
    ['dribble','grit','sneaker','sneaker','dribble','kick'],
    ['clack','piston','clack','login','rise','staticZap']
   ][c][k]
   emit('silk',heavy?.114:.072,speed,0,pan,-side*.36)
   emit(accent,k===0?.069:.094,speed,0,pan+side,-side)
   if(c===4&&k===1&&!e.air){
    emit('sneaker',.124,.878,lead,pan-side,side)
    emit('buckle',.076,1.13,lead*1.16,pan)
   }
   if(muscle)emit('flex',.124,clamp(.151/(e.wind||.12),.82,2.04),0)
   if(k===1||k===5)emit(c===2?'exhale':'breath',.103,muscle?.69:timbre[c]*1.12,lead)
   if(k===0||k===3||k===4)hiss(.079,speed)
   if(e.air)emit('swish',.083,1.41,lead,pan-side,side*1.91)
   return
  }
  if(type==='super'){
   if(locked('super'+i,.32))return
   this.duck(t,.12,.74)
   emit('sub',.263,.86,0,0)
   emit('rise',.34,.98,0,pan*.55,side)
   emit('breath',.16,timbre[c]*.88,.011)
   emit(material[c],.21,.77,.019)
   emit(ornament[c],.13,1.36,.117,-.37)
   emit(ornament[c],.105,1.54,.172,.37)
   if(c===0){emit('chain',.134,.86);emit('ember',.178,1.24,.074,pan,-side)}
   if(c===1)emit(muscle?'shell':'spring',.154,muscle?1.28:.94,.025)
   return
  }
  if(type==='cast'){
   const amp=[.113,.201,.153,.165,.151,.146,.224][k]*(1+charge*.23)
   const speed=[1.34-.092*(combo-1),.82-.14*charge,1.08,1.22,1.44,.94,.74][k]*(muscle?.82:1)
   const motion=side*(k===3?3:1.4)
   if(k===0){hiss(amp,speed);if(combo===3)emit('breath',.109,timbre[c])}
   if(k===1){emit('rush',amp,speed,0,pan-side,motion);emit('breath',.135,timbre[c],.038)}
   if(k===2)emit('silk',amp*.8,1.31,.01,pan,motion)
   if(k===3)emit('rush',amp,1.62,0,pan-side,motion)
   if(k===4){hiss(amp,1.14);emit('rise',amp*.74,1.26,.002)}
   if(k===5)emit('thud',amp*.69,.96,.009)
   if(k===6){
    this.duck(t,.087,.47)
    emit('thunder',c===1?.213:.312,.9,0,0);emit('drum',.243,.91,.013)
    emit('rush',.184,.76,.032,-.59,1.1)
    emit('rush',.151,.81,.066,.61,-1.2)
   }
   emit(material[c],amp,speed,0,pan,motion)
   gesture(e,c,k,muscle,emit,pan,side)
   return
  }
  if(type==='bounce'){
   if(locked('bounce'+i,.059))return
   emit('thud',.158,.91)
   emit(surface[this.stage],.076,1.35,.007)
   return
  }
  if(impact){
   stopCharge()
   const energy=clamp((e.dmg||4)*.023+(e.force||4)*.018+(combo===3?.085:0),.145,1)
   const finish=k===6||energy>.73,smack=.63+.53*energy
   const rate=(1.22-.44*energy+(e.high?.045:-.015))*(muscle?.86:1)
   const release=clamp((e.hold||3)/60,.025,.14)
   this.tension=clamp(this.tension*Math.exp(-(t-this.lastHit)*.64)+energy*.84,0,1.3)
   this.lastHit=t
   this.duck(t,.68-.51*energy,.079+.153*energy)
   // Fast attack, short chest resonance, separated bass body, debris, then
   // a moving release. Heavy impacts leave more air around the low end.
   emit('slap',.38*smack,rate,0)
   emit('thud',.416*smack,rate,.004)
   emit('crunch',(.11+.176*energy)*smack,1.31*rate,.008)
   emit('sub',.12+.31*energy,1.21-.33*energy,.008,pan*.39)
   const contactLayer=[
    ['chain','arc','ember','grit','flare','iron','ember'],
    ['splat','spring','foam','stone','spring','foam','splinter'],
    ['ribs','fan','glint','leaf','ribbon','glint','wood'],
    ['bamboo','plume','flipPage','wood','chime','gong','thunder'],
    ['dribble','kick','dribble','sneaker','spring','kick','iron'],
    ['clack','wood','staticZap','clack','login','buckle','flipPage']
   ][c][k]||material[c]
   emit(contactLayer,.094+.079*energy,rate*1.14,.014,pan,side)
   if(c===4&&k===1&&!e.air&&e.high&&!e.kind)emit('shoulder',.279,rate,.009,pan,side*.87)
   if(muscle){
    emit('piston',.112+.108*energy,1.02-.29*energy,.019,pan*.72)
    emit('foam',.144,1.12,release+.027,pan-side,side*2)
   }
   const targetPitch=e.c===1&&e.phase===2?.62:timbre[e.c]??1
   if(!locked('breath'+i,.231))emit('breath',.166*smack,targetPitch*.91,.028,pan,side*.74)
   if(energy>.36){
    emit('rush',.158*smack,1.22,release,pan,side*2.19)
    emit('grit',.136*smack,1.07,.047,pan,side)
   }
   if(finish){
    emit('stone',.205,.91,release*.56)
    emit('thunder',.217,.98,release*.63,pan*.4)
   }
   if(k===4)emit('swish',.122,1.39,release,pan,side)
   if(k===5&&!e.kind)emit(surface[this.stage],.166,.75,.012)
   if(e.streak>=3)emit(ornament[c],.107,1.1+.05*Math.min(e.streak,8),release,pan,side)
   if(e.kind==='bubble')phrase(['bubble','splat'],.14,.031,1.34)
   if(e.kind==='rock'){emit('grit',.29,.71);emit('stone',.268,.72)}
   if(e.kind==='petals'||e.kind==='flower')emit('leaf',.161,1.1,release,pan,-side*2.6)
   if(e.word==='紫印'){
    emit('flare',.186,.87,.024,pan,side*1.81)
    emit('ember',.163,1.05,release,pan,-side)
   }else if(e.word)emit(ornament[c],.135,1.37,.047)
   return
  }
  if(type==='guard'){emit('fan',.098,1.42);emit('iron',.061,1.02);return}
  if(type==='block'){
   this.duck(t,.54,.092)
   if(muscle)emit('piston',.162,.79,.013,pan*.61)
   emit(material[c],.083,1.26,.024,pan,-side)
   emit('iron',.182,.67);emit('thud',.255,.82);emit('grit',.108,1.39,.019);return
  }
  if(type==='parry'){
   this.duck(t,.24,.187)
   if(muscle)emit('flex',.133,1.09,.014)
   emit(ornament[c],.098,1.23,.047,pan,-side)
   emit('slap',.241,1.2);emit('iron',.311,1.38,.004)
   emit('sub',.225,.95,.012,pan*.44);emit('ring',.163,1.11,.021,pan,side*2.23);return
  }
  if(type==='ko'){
   stopCharge();this.duck(t,.17,.54)
   emit('rush',.274,.76,0,pan*.62,pan*.71)
   emit('thunder',.373,.74,.042,pan*.36)
   emit('grit',.263,.76,.111);emit('drum',.287,.7,.129,0)
   return
  }
  if(type==='spawn'){emit('swish',.162,.88);emit('chime',.094,1.32,.04);return}
  if(type==='tag'){
   if(e.word==='破防'){emit('iron',.223,.74);emit('crunch',.226,.65,.031)}
   else emit('chime',.086,1.58)
   return
  }
  if(type==='pickup'){phrase(['chime','chime','ring'],.104,.071,1.33);return}
  if(type==='drop'){emit('chime',.054,1.44);return}
  if(type==='warn'){
   if(locked('warn',.69))return
   for(let j=0;j<3;j++){emit('drum',.16,.93+.13*j,j*.45,0);emit('iron',.09,1.13+.16*j,j*.45,0)}
   return
  }
  if(type==='end'){
   this.duck(t,.12,1.42)
   emit('drum',.233,.78);emit('rush',.22,.85);emit('sub',.21,.79)
   ;[0,7,12,15,19].forEach((v,j)=>emit('string',.16,semis(v-3),.19+j*.103,(j-2)*.2))
   emit('chime',.095,1.334,.651)
  }
 }
}
