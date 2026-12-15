import {ramp,unit} from './duel.js'
import {beats,examStart,examEnd,ballotFrame,ballotWindow} from './tricks.js'
import {cutName} from './repertoire.js'
import {speechCue,speechOffset,takeLength,hasRecording} from './voice.js'
const palette=[['#e9b3ff','#9323bb'],['#9efff1','#08777d'],['#fbd6bf','#aa243c'],['#9cffe5','#11675d'],['#ffe89f','#aa461b'],['#b2f6ff','#563594']]
const jokes={
 fleet:'一借不还',gate:'请君入城',debate:'无言以对',lanterns:'脚下留灯',bag:'卧龙出山',tripod:'痛失街亭',
 clock:'练习达标',crossover:'露出鸡脚',encore:'再来一遍',tipoff:'弹射上篮',solo:'只因你太美',buzzer:'投票成功',
 coffee:'奶泡拉满',double:'超级加倍',disconnect:'正在重连',rocket:'感谢礼物',desk:'键帽起飞',parachute:'安全着陆',
 sister:'妹妹驾到',council:'全票通过',quiz:'交卷时间',
 riff:'低音主角',strap:'禁止迈腿',credit:'续关成功',luna:'月球退货',salon:'同款刘海',
 mayo:'调味成功',wallet:'转账成功',brain:'左右颠倒',jelly:'今天加餐',phone:'来电自取',
 pot:'连盆端走',wind:'弱不禁风',screen:'告辞',flood:'两清了',ink:'有理禁言'
}
const font='"Noto Serif CJK SC","Songti SC",STSong,serif'
const sans='"Noto Sans CJK SC","Microsoft YaHei",sans-serif'
function plate(c,x,y,w,h,a,color){
 c.beginPath();c.moveTo(x+a,y);c.lineTo(x+w,y);c.lineTo(x+w-a,y+h);c.lineTo(x,y+h)
 c.closePath();c.fillStyle=color;c.fill()
}
function stroke(c,s,x,y,size,fill='white',family=font){
 c.font='900 '+size+'px '+family
 c.lineJoin='round';c.lineWidth=Math.max(2,size*.175);c.strokeStyle='#060810d9'
 c.strokeText(s,x,y);c.fillStyle=fill;c.fillText(s,x,y)
}
function exam(c,f,s,W,H,show){
 const card=s.quiz,n=s.n
 if(n<examStart-12||n>examEnd+21)return
 const keys=f.players[s.j].slot.arrows||['←','→']
 const size=Math.min(W/638,H/660)
 const locked=card.pick||n>=examEnd
 const label=locked?(card.pick===card.key?'答对了！减伤 '+card.points:card.pick?'答错啦！':'交了白卷！'):
  show?'随堂测验':f.cfg.practice?'代答减伤':(s.j+1)+'P 答对减伤'
 c.save()
 c.globalAlpha=ramp(n,examStart-12,examStart)*(1-ramp(n,examEnd+13,examEnd+21))
 c.translate(W*.5,H*(show?.748:.781))
 c.scale(size,size)
 plate(c,-298,-39,596,78,19,'#041722ec')
 c.textAlign='center'
 stroke(c,label,-202,-6,18,locked&&card.pick===card.key?'#7ffcd9':'#ffdd90',sans)
 stroke(c,card.problem+' = ?',-202,23,23,'#fff3dc',sans)
 for(const [i,d] of [-1,1].entries()){
  const picked=card.pick===d,x=i*187-85
  const color=locked&&d===card.key?'#53d9a0':picked?'#e24665':'#113943'
  plate(c,x,-27,159,54,12,color)
  stroke(c,(show?['←','→'][i]:keys[i])+'    '+card.options[i],x+79,10,24,'#fffbdb',sans)
 }
 const remaining=1-ramp(n,examStart,examEnd)
 if(!locked){
  c.fillStyle=remaining<.24?'#ff737f':'#80f9cc'
  c.fillRect(-288,36,564*remaining,3)
 }
 c.restore()
}
function ballot(c,s,W,H,slot,show){
 if(s.n<32||s.n>115)return
 const delta=s.n-ballotFrame,open=Math.abs(delta)<=ballotWindow
 const size=Math.max(.56,Math.min(H/720,W/760)),key=slot.cpu?'CPU':slot.hotkey||'O'
 const prompt=s.voted?'补票成功！':s.bonus===5?'满票！':delta>ballotWindow?'投票结束':show?'入箱补票':open?'现在按 '+key:'松开再按 '+key
 const ink=s.voted||s.bonus===5?'#93ffee':open?'#ffe486':'#ffb670'
 c.save();c.translate(W*.5,H*(show?.77:.84));c.scale(size,size)
 plate(c,-194,-29,388,58,16,'#090c20e8')
 c.textAlign='right';stroke(c,prompt,-31,7,19,ink,sans)
 for(let i=0;i<5;i++){
  const x=i*32-1
  plate(c,x,-12,24,22,3,i<s.bonus?ink:'#54455c')
  if(i<s.bonus){c.fillStyle='#472b38';c.fillRect(x+4,-4,16,3)}
 }
 c.fillStyle=ink;c.fillRect(-163,18,326*unit((s.n-32)/(ballotFrame-32)),2)
 c.restore()
}
function rhythm(c,s,W,H,slot,showcase){
 const factor=Math.min(H/720,W/780)
 const y=H*(showcase?.769:.86),x=W*.5
 const key=slot.cpu?'CPU':slot.hotkey||'O'
 const col='#fecc62'

 c.save()
 c.translate(x,y);c.scale(factor,factor)
 plate(c,-236,-33,472,66,17,'#0d0b22de')
 c.textAlign='right';stroke(c,showcase?'跟拍演示':key+'  踩拍',-112,8,20,col,sans)
 c.textAlign='left';stroke(c,'+'+s.bonus,131,9,27,col,sans)
 for(let i=0;i<3;i++){
  const age=s.n-beats[i],done=s.beats&(1<<i),on=Math.abs(age)<=7
  const fade=unit(1-Math.abs(age)/30)
  const x=65*(i-1)
  c.lineWidth=2.14;c.strokeStyle=done?col:on?'#fff8d4':'#c78be8'
  c.beginPath();c.arc(x,0,16,0,Math.PI*2)
  c.fillStyle=done?col:on?'#bb78f7':'#392549';c.fill();c.stroke()
  c.textAlign='center';c.font='800 17px Arial';c.fillStyle=done?'#1c1532':'#ffefbd';c.fillText(done?'✓':String(i+1),x,6)
  if(fade>0&&!done&&age<8){
   c.globalAlpha=fade;c.beginPath();c.arc(x,0,17+Math.max(0,-age)*.74,0,Math.PI*2);c.stroke();c.globalAlpha=1
  }
 }
 c.restore()
}
export class Titles{
 reset(){this.line=null}
 emit(e){
  const cue=speechCue(e)
  if(cue&&(cue.k>=6||!this.line||this.line.age>this.line.life)){
   const wait=speechOffset(e)
   this.line={...cue,c:e.c??2,i:e.i,age:-wait,life:Math.max(.66,takeLength(cue.name)+.18)}
  }
 }
 tick(dt){if(this.line&&(this.line.age+=dt)>this.line.life)this.line=null}
 draw(ctx,f,w,h,reduced,subtitles){
  const s=f.cut,l=this.line
  const u=s?.u??0,show=f.cfg.showcase
  if(!s&&(!l||!subtitles))return
  const scale=Math.min(w/1080,h/650),fs=Math.max(12,22*scale)
  const c=ctx
  c.save()
  if(s){
   const {a}=s
   const [accent,deep]=s.powered?['#ffe988','#a94519']:palette[a.c]
   const v=ramp(u,0,.078)*(1-ramp(u,.908,1))
   c.globalAlpha=v
   const k=h*.04*v
   c.fillStyle='#040610';c.fillRect(0,0,w,k);c.fillRect(0,h-k,w,k)
   if(!show){
    const move=cutName(a.c,a.k,s.powered)
    c.font='900 '+fs+'px '+font
    const len=c.measureText(move).width
    const box=Math.min(w*.54,len+fs*3.74)
    c.save();c.translate(w*.034+(reduced?0:(v-1)*box*.24),h*.075)
    plate(c,0,0,box,fs*1.86,fs*.48,'#040915db')
    plate(c,-fs*.054,0,fs*.64,fs*1.86,fs*.48,deep)
    plate(c,0,fs*1.86,box*.72,2,3,accent)
    c.textAlign='left';c.fillStyle=accent;c.font='900 '+fs*.71+'px Arial'
    c.fillText((s.i+1)+'P',fs*.82,fs*1.19)
    c.fillStyle='#fff6de';c.font='900 '+fs+'px '+font
    c.fillText(move,fs*2.51,fs*1.25,box-fs*2.94)
    c.restore()
   }
   const time=(s.n-(s.hits?.at(-1)??Infinity))/60
   if(time>=0){
    const pop=ramp(time,0,.06)*(1-ramp(u,.873,.993))
    c.save()
    c.globalAlpha*=pop
    c.translate(w*.82,h*(show?.255:.189))
    const zoom=(reduced?1:1+.17*Math.exp(-time*13)*Math.sin(time*39))*fs
    c.scale(zoom,zoom);c.rotate(-.116)
    const words=a.id==='lanterns'&&!s.air?'魏延踩灯':a.id==='buzzer'?'得票 × '+s.bonus:s.quiz?(s.quiz.pick===s.quiz.key?'答对减伤':s.quiz.pick?'再读一年':'空白试卷'):jokes[a.id]
    const color=s.powered?'#b33b0f':a.c===2?'#ad1c26':deep
    c.fillStyle=color;c.fillRect(-2.78,-.83,5.56,1.57)
    c.lineWidth=.043;c.strokeStyle='#fff0cb';c.strokeRect(-2.69,-.735,5.38,1.389)
    c.textAlign='center';c.font='900 1.07px '+font;c.fillStyle='#fff1cb';c.fillText(words,0,.31,4.94)
    c.restore()
   }
   c.globalAlpha=1
   if(a.id==='riff'&&s.n<135)rhythm(c,s,w,h,f.players[s.i].slot,show)
   if(a.id==='buzzer')ballot(c,s,w,h,f.players[s.i].slot,show)
   if(s.quiz)exam(c,f,s,w,h,show)
  }
  if(l&&l.age>0&&l.age<l.life&&subtitles&&!hasRecording(l.name)){
   c.globalAlpha=ramp(l.age,0,.049)*(1-ramp(l.age,l.life-.139,l.life))
   const main=l.k>=6
   const py=h*(s?.quiz?.646:['riff','buzzer'].includes(s?.a.id)?.67:show?.793:s||f.movie?.881:.868)
   const n=main?fs:fs*.887
   c.textAlign='center';c.font='900 '+n+'px '+font
   const w1=c.measureText(l.line).width+n*2.67
   const px=(w-w1)*.5
   const bg=c.createLinearGradient(px,0,w-px,0)
   for(const [a,b] of [[0,'00'],[.17,'a4'],[.5,'c2'],[.83,'a4'],[1,'00']])bg.addColorStop(a,'#090a12'+b)
   c.fillStyle=bg;c.fillRect(px,py-n*1.16,w1,n*1.57)
   stroke(c,l.line,w*.5,py,n,palette[l.c][0])
  }
  c.restore()
 }
}
