import {T,pi,tau,sin,cos} from './art.js'
import {unit,ramp} from './duel.js'
import {mix,rnd,burst,life,frac} from './feature.js'
import {contactFrames} from './blocking.js'
const violet=0x9b47fc,fuchsia=0xff43bc,red=0xf81a38,cream=0xfff9c9,gold=0xffbb23
const {sqrt,max,min,abs}=Math
const scale=new T.Matrix4(),ux=new T.Vector3(),uy=new T.Vector3(),uz=new T.Vector3(),base=new T.Vector3(),end=new T.Vector3()

function play(v,s,p,q,h){
 const {d,t,u,n}=s,fade=life(u,0,.056,.794,.946),r=h.right,l=h.left
 const size=1.15*fade
 const pegs=v.prop('bass',r.x,r.y,r.z,size)
 // Anchor at the picking fingers; orient the same neck along the two palms.
 // The instrument tilts towards the shoulder instead of piercing the torso.
 ux.subVectors(l,r).normalize()
 uz.set(d*.42,.067,.92)
 uy.crossVectors(uz,ux).normalize()
 if(uy.y<0)uy.negate()
 uz.crossVectors(ux,uy).normalize()
 pegs.quaternion.setFromRotationMatrix(scale.makeBasis(ux,uy,uz))
 pegs.position.addScaledVector(uz,-.043).addScaledVector(uy,-.013)
 const pluck=s.accent<0?0:Math.exp(-(n-s.accent)*.239)
 pegs.updateMatrix()
 base.set(-.206,.014,.066).applyMatrix4(pegs.matrix)
 end.set(.897,.017,.066).applyMatrix4(pegs.matrix)
 for(let i=0;i<4;i++){
  v.line(42,i===0?fuchsia:cream,.005+.007*pluck,fade,k=>[
   mix(base.x,end.x,k),mix(base.y,end.y,k)+i*.025+pluck*sin(k*9.42)*.032*sin(s.t*122),mix(base.z,end.z,k)+.011])
 }
 v.glow(r.x,r.y,r.z,.28+pluck*.44,fuchsia,fade*(.33+.5*pluck))
 const floor=p.x-d*1.01
 v.cord((k,o)=>o.set(mix(base.x,floor,k),max(.047,mix(base.y,.423,k)-.79*sin(k*pi)),mix(base.z,-.721,k)+.18*sin(pi*k*2)),.014*fade,'#20102d')
 for(let j=-1;j<=1;j+=2){
  const x=p.x+j*1.31
  const box=v.prop('speaker',x,.02,-1.17,1.22*fade,0,-j*.24)
  box.scale.z*=1+.36*pluck
  for(let i=0;i<2;i++)v.glow(x,.63+i*.982,-.758,.525,violet,pluck*.92)
 }
 for(let j=0;j<37;j++){
  const x=p.x+(j-18)*.221,h=.143+.79*(1+sin(t*14+.59*j))*rnd(j)+pluck*1.18*rnd(j+40)
  const c=j%3?0xad52ff:0xff2867
  for(let m=0;m<5;m++)v.dot('shard',x,(m+.47)*h/5,-1.691,.083,h*.102,.043,c,fade*.93,0)
 }
 for(const [j,k] of contactFrames(s).entries()){
  const b=unit((n-k+7)/21)
  if(!b||b>=1)continue
  const xx=mix(r.x,q.x+.741*d,1-(1-b)**2),yy=mix(r.y,q.y+1.048,b),rad=.21+1.01*b
  for(let i=0;i<3;i++){
   const col=i===0?cream:j===3?red:fuchsia
   v.line(52,col,.021+.032*i,sin(pi*b),k=>{
    const a=k*tau
    return [xx+d*(.22*cos(a)-i*.12),yy+sin(a)*rad,rad*cos(a)*.84]
   },false)
  }
 }
 for(let i=0;i<18;i++){
  const k=frac(t*.68+i*.139)
  const x=mix(p.x,q.x+.91*d,k),y=.41+1.69*rnd(i)+.319*sin(3.25*t+i),z=.461*cos(i+t)
  const v0=sin(k*pi)*fade,c=i%3?fuchsia:cream
  v.dot('ball',x,y,z,.066,.043,.028,c,v0,.32)
  v.line(4,c,.025,v0,j=>[x+.051+j*.029,y+j*.2,z],false)
  v.line(5,c,.021,v0,j=>[x+.08+.106*j,y+.205-.084*j*j,z],false)
 }
}

export function nightClub(v,s,p,q,h,g){
 const {a,d,t,u}=s,r=h.right,l=h.left
 const grow=(a,b)=>ramp(u,a,b),wave=(a,b)=>burst(u,a,b)
 const fade=life(u,0,.1,.833,.987)
 const x=p.x,y=p.y,X=q.x,Y=q.y
 if(a.id==='riff'){
  play(v,s,p,q,h)
 }else if(a.id==='strap'){
  const slip=life(u,.029,.236,.472,.652),snag=grow(.138,.439),loose=grow(.72,.937)
  const f=h.rightFoot,w=h.leftFoot
  for(const [j,foot] of [f,w].entries()){
   const toe=j?g.leftFoot:g.rightFoot
   const tipX=mix(foot.x+d*.18,toe.x,snag),tipY=mix(foot.y+.23,toe.y+.067,snag)
   v.cord((k,o)=>{
    const arc=sin(pi*k),r=.32*arc,spin=k*6.52+t*16
    o.set(mix(foot.x,tipX,k)+r*cos(spin)*slip,
     max(.045,mix(foot.y+.142,tipY,k)+arc*(.731*slip+.27*sin(spin)*slip-.107)),
     mix(foot.z,toe.z,k)+r*sin(spin))
   },.014*life(u,0,.069,.646,.802),'#a91131',4.21)
  }
  for(let j=0;j<4;j++){
   const x=mix(p.x,X,snag)
   v.ring(x,Y+.105+j*.062,.01,.379+.53*wave(.17,.519),j%2?red:cream,fade*snag,.037,slip*.34,t*14+j,5.4)
  }
  for(let j=0;j<4;j++){
   const a=t*8+j
   v.dot('silk',x,y+.59,.04,1.24,.83,.831,j%2?red:0xff2f62,slip*.84,a,.05,j*.34)
  }
  v.sparks(X,Y+.18,0,0xff5168,(u-.422)*4.1,58,.81)
  v.light(X,.35,.26,red,1.6*snag*(1-loose))
 }else if(a.id==='credit'){
  const pay=life(u,0,.138,.721,.884)
  v.prop('cabinet',p.x-d*1.04,.01,-.874,1.09*fade,0,.258*d)
  v.glow(x-d*1.04,1.56,-.12,1.021,fuchsia,.64*fade)
  // The loser ricochets through three coins. The last coin flies back
  // across the lane and turns into the little green life marker.
  const hit=[.185,.37,.564,.746]
  for(const [i,at] of hit.entries()){
   const k=unit((u-at+.158)/.158),delay=life(u,at-.167,at-.109,at+.003,at+.086)
   if(delay<=0)continue
   const a=pi*k+pi*i*.71
   const sx=i?X+(i%2?1:-1)*1.33*d:s.x0
   const xx=mix(sx,X-d*.122,k),yy=mix(i?2.94:.781,Y+.91,k)+sin(k*pi)*.32
   v.prop('credit',xx,yy,.387,.83*delay,t*5,a*3)
   v.glow(xx,yy,.22,.75,gold,.62*delay)
   v.line(26,gold,.056,delay,j=>[mix(sx,xx,j),mix(i?2.94:.89,yy,j)+sin(j*pi)*.173,.286])
  }
  const back=grow(.561,.773),money=life(u,.524,.62,.787,.913)
  for(let i=0;i<7;i++){
   const k=unit((back-.065*i)*1.643)
   const xx=mix(X,x,k),yy=mix(Y+.874,1.23,k)+.73*sin(pi*k)+.271*cos(i)
   v.prop('credit',xx,yy,.37,.261*money,t*4+i,k*5)
  }
  v.dot('healing',x,1.879+.387*grow(.714,.941),.01,.315,.315,.315,0x66ff95,wave(.675,.998),.18)
  v.light(x,1.44,.44,0x25fe89,2.7*money)
  for(let j=0;j<6;j++){
   const a=j*pi/3+t*.811
   v.dot('star',x+.69*cos(a),1.114+.79*sin(a),.34,.071,.071,.071,gold,pay*.8,a)
  }
 }else if(a.id==='luna'){
  const eclipse=life(u,.022,.229,.637,.923)
  const center=X-.13*d,Cy=1.81+.61*wave(.138,.528)
  v.dot('eclipse',center,Cy,-1.21,1.73*eclipse,1.73*eclipse,1,violet,fade,t*.453)
  v.dot('crescent',center+.29*d,Cy,-.61,1.275*eclipse,1.271*eclipse,.24,0xff99fb,fade*.94,-.743+d*t*1.61)
  v.glow(center,Cy,-1.371,2.79,violet,.76*fade)
  for(let j=0;j<6;j++){
   v.ring(center,.086+j*.019,.124,(.62+j*.29)*eclipse,j%2?0xbc68ff:0xe36fd6,fade,.044,.098,t*7.4+j,4.569)
  }
  for(let i=0;i<76;i++){
   const k=frac(.592*t+rnd(i)),a=2.399*i+t*3.19
   const r=.377+(1-k*.81)*(.36+rnd(i)*1.574),l=(.023+.094*rnd(i+73))*sin(k*pi)
   const y=Y*k+.059+1.46*k*(1-grow(.471,.694))
   v.dot('basalt',center+cos(a)*r,y,r*sin(a),l,l*1.19,l*.76,i%6?0x854fff:cream,fade,t*4+a,t*8,a*.27)
  }
  const lift=life(u,.126,.364,.493,.668)
  for(let j=0;j<7;j++){
   v.line(29,j%2?0xcd78ff:cream,.021+.011*lift,lift,k=>{
    const a=t*5+k*5+j*.897,r=.37*sin(k*pi)
    return [mix(h.right.x,X,k)+r*cos(a),mix(h.right.y,Y+1.09,k)+r*sin(a),r*sin(a+1.2)]
   })
  }
  v.light(center,1.634,.521,0xc42eff,eclipse*2.114)
  v.sparks(center,.261,-.04,0xee7dff,(u-.689)*3.3,99,1.58,'shard')
 }else{
  const clippers=life(u,.041,.184,.549,.681),style=life(u,.205,.508,.532,.667)
  const chair=life(u,0,.119,.648,.774)
  v.prop('chair',X,.015,q.c===2?-.628:-.45,chair,.018*sin(t*23),-.135*d)
  for(const sign of [-1,1]){
   const xx=(x+X)*.5+sign*1.71
   v.prop('pole',xx,0,-.541,1.1*fade,0,sign*t*7.451)
  }
  const comb=v.prop('comb',r.x+.184*d,r.y+.058,r.z+.083,.93*clippers,.45*d*cos(42*u))
  const dry=life(u,.414,.594,.719,.899)
  v.prop('dryer',l.x+.025*d,l.y+.129,l.z+.026,.929*dry,.284*cos(u*32)*d,d>0?0:pi)
  const split=g.head,hot=life(u,.528,.691,.785,.878)
  v.prop('fringe',split.x,split.y+.071,split.z+.112,(q.c===1?1.62:1.035)*grow(.435,.618),.093*cos(t*23)*style,-.21*d).scale.y*=.66
  for(let i=0;i<7;i++){
   const a=i*.869+t*18
   v.line(28,i%2?cream:red,.019,hot,k=>[
    mix(l.x+.141*d,split.x+d*.374,k),mix(l.y+.143,split.y,k)+.204*sin(a+k*3)*k,l.z+.147*cos(a+k*3)])
   const b=i*tau/7
   v.dot('star',split.x+.481*cos(b+t),split.y+.146+.484*sin(b+t),split.z+.061,.059,.059,.057,cream,fade*grow(.535,.668),b+t)
  }
  for(let i=0;i<69;i++){
   const a=2.399*i,k=frac(rnd(i)+t*1.276)
   const radius=.143+k*(.49+.51*rnd(i+33))
   v.dot('leaf',split.x+radius*cos(a),max(.018,split.y+.48*sin(pi*k)-1.21*k*k),split.z+.51*sin(a),.031,.096,.032,i%3?red:0xff9658,style*sin(k*pi),a+t*4,a+k*7,.47)
  }
  v.light(split.x,split.y+.44,.537,0xffb267,style*1.55)
 }
}
