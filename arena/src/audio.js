// All effects and music are synthesized locally.
export class Sound{
 constructor(){this.on=true;this.next=0;this.step=0}
 unlock(){
  if(!this.on)return
  try{
   if(!this.ctx){const a=this.ctx=new AudioContext()
    this.out=a.createGain();this.out.connect(a.destination);this.out.gain.value=.43
    const buf=this.noise=a.createBuffer(1,a.sampleRate*.4,a.sampleRate)
    for(let i=0,v=buf.getChannelData(0);i<v.length;i++)v[i]=Math.random()*2-1
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{}
 }
 toggle(){this.on=!this.on;this.unlock();if(this.out)this.out.gain.value=this.on?.43:0}
 note(start,end,d=.16,v=.12,type='sine',delay=0){
  const a=this.ctx
  if(!a||!this.on)return
  const t=a.currentTime+delay,g=a.createGain()
  let o
  if(type==='noise'){
   o=a.createBufferSource();o.buffer=this.noise
   const fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=start;fl.frequency.exponentialRampToValueAtTime(end,t+d);o.connect(fl);fl.connect(g)
  }else{
   o=a.createOscillator();o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+d);o.connect(g)
  }
  g.connect(this.out);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.start(t);o.stop(t+d+.01)
 }
 music(stage){
  if(!this.ctx||!this.on)return
  const now=this.ctx.currentTime
  if(this.next<now-.24)this.next=now
  while(this.next<now+.08){
   const j=this.step++%32,beat=30/[112,104,132][stage],k=[110,130.813,82.407][stage]*[1,1.1892,1.4983,1.3348][j>>3],off=Math.max(0,this.next-now)
   if(!(j%2))this.note(115,39,.18,.149,'sine',off)
   if(j%4===2)this.note(2900,290,.129,.073,'noise',off)
   if(j%2)this.note(9100,4800,.074,.059,'noise',off)
   if([0,3,4,6].includes(j%8))this.note(k,k*.992,.24,.096,'triangle',off)
   if(j%4!==2){const n=k*[4,6,4,8,5.99,4.76,4,3][(j+(j>>3)*3)%8];this.note(n,n,.34,.029,stage===2?'triangle':'sine',off);this.note(n,n,.22,.01,'sine',off+beat*1.43)}
   this.next+=beat
  }
 }
 fx({type,c=0,k=0,by,dmg}){
  const n=(...a)=>this.note(...a),tone=[154,372,740,130,392,525][by??c],a=['sawtooth','sine','sine','triangle','triangle','sine'][by??c]
  if(type==='cast'){
   const f=tone*[1.5,.81,1,1.27,1.85,.66,.52][k]
   n(f,f*(c===1||k===4?2.35:.59),k===6?.56:.21,c===0?.067:.149,a)
   if(c===5){n(f*2,f*2,.16,.08,'triangle',.061);n(f*3,f*3,.12,.05,'sine',.085)}
   if(c===2||c===4)n(f*1.5,f*1.5,.39,.095,'sine',.06)
   if(c===3||c===1)n(185,58,.123,.21,'sine',.109)
   n(3200,k===4?5700:560,.235,.13,'noise')
  }
  if(type==='hit'){n(213,36,.18,.42);n(3556,292,.119,.38,'noise');n(tone*1.24,tone*.54,.19,.099,a);if(dmg>11)n(111,30,.26,.32,'triangle',.045)}
  if(type==='jump')n(tone*.69,tone*1.39,.14,.081,'triangle')
  if(type==='land'||type==='dash')n(1170,125,.125,.132,'noise')
  if(type==='guard'||type==='block')n(439,197,.16,.127,'triangle')
  if(type==='click')n(579,979,.102,.132,'triangle')
  if(type==='count')n(555,551,.206,.213,'square')
  if(type==='parry'||type==='pickup'||type==='go'||type==='super'||type==='end'){
   const chord=type==='end'?[1,1.26,1.5,1.887,2,3]:type==='super'?[.5,1,1.5,2,3]:[1,1.5,2]
   chord.forEach((m,i)=>n(416*m,416*m,.39,.143,'triangle',i*(type==='end'?.129:.047)))
  }
  if(type==='warn')for(let i=0;i<3;i++)n(321,399,.12,.074,'square',i*.18)
  if(type==='ko'){n(680,52,.57,.26,'triangle');n(1946,77,.4,.41,'noise')}
 }
}
