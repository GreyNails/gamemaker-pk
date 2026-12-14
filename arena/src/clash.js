// Effects for the new combat rules. Each event owns a short, fixed lifetime.
// All sockets are in the actor's world frame, shared by forward and mirror play.
const {PI,sin,cos,abs}=Math
const shades=[0xbe6aff,0x5ceeff,0xff84af,0x5dffcc,0xff9636,0x67ccff],cores=[0xff557a,0x74ffca,0xffdc96,0xffdd79,0xffdf51,0xc58aff]
const life={tech:.41,split:.56,shatter:.61,catch:.245,slam:.38,cutin:.347,link:.23}
const white=0xfff9cd,amber=0xffbb4f
const pick=i=>Math.abs(Math.sin(57.073*i+1.784)*293.561)%1
export const reactionLife=e=>life[e.type]??0
export function clash(fx,e,p,actor,a){
 const {x,y,z,dir:d,c,type}=e,s=1-(1-a)**3,fade=1-a*a
 const ink=shades[c],edge=cores[c],b=fx.brush
 const wave=(radius,color,width,alpha,f=.18)=>fx.halo(x,y+.04,z,radius,color,alpha,width,f)
 const slash=(v,w,color,opacity,start,end,h)=>fx.ink.line(19,color,w,opacity,u=>{
  const angle=start+u*(end-start)
  return [x+v*cos(angle),y+h+v*sin(angle),z+.32+.087*sin(2*angle)]
 })
 if(type==='cast'){
  // Low fans skim the ankles. Put all force on the same plane as the hit.
  const sweep=e.k===1,length=e.r*(sweep?1:.84)
  const pos=(u,i)=>{
   const t=u*.7+s*.3
   return [x+d*(.12+length*t),y+.15+.27*(1-t)**2+i*.053+.045*sin(t*4.6+s*4),
    z-.54+sin(t*PI)*.94+s*.31]
  }
  for(let i=0;i<(sweep?4:2);i++)fx.ink.line(23,i===1?white:i===2?edge:ink,(i===1?.022:.057)*fade,fade*.87,k=>pos(k,i))
  fx.glow(x+d*(.34+s*length*.81),y+.19,z+.28,.54,ink,.61*fade,.25)
  for(let i=0;i<(sweep?22:7);i++){
   const u=pick(i),[a0,a1,a2]=pos(u,0),r=.034+pick(i+37)*.096
   const mode=c===0?'flame':c===1?'foam':'leaf'
   b.draw(mode,a0+s*d*.39*u,a1+s*r*2.76,a2+s*.43*(i%3-1),r,r*(c===0?1.65:.62),r,i%3===0?white:i%2?edge:ink,fade,-d*(i+s),s*4)
  }
  return
 }
 if(type==='catch'||type==='link'){
  const hand=actor.anchors[type==='catch'?'right':'left']
  fx.glow(hand.x,hand.y,hand.z+.04,.49,edge,.59*fade)
  b.draw('flash',hand.x,hand.y,hand.z+.12,.24+fade*.33,.16,.1,white,fade*.85,d*a*1.12)
  return
 }
 if(type==='cutin'){
  if(!e.word)return
  for(let i=0;i<3;i++){
   const r=.3+s*.6
   fx.ink.line(19,i===1?white:amber,.036*fade,fade,u=>{
    const v=u*3.77+i*2.094+a*4
    return [x+cos(v)*r,y+.06+(u*.83+s*.65)*p.def.h,z+sin(v)*r*.63]
   })
  }
  fx.glow(x,y+p.def.h*.46,z-.25,1.77,amber,fade*.4)
  wave(.26+1.12*s,amber,.071*fade,.83*fade,.039)
  return
 }
 if(type==='slam'){
  wave(.28+s*1.15,white,.038*fade,.74*fade,.04)
  for(let i=0;i<28;i++){
   const angle=2.4*i,r=(.23+pick(i)*.67)*s,h=.019+.29*sin(a*PI)*pick(i+28)
   const size=.071*fade
   b.draw('shard',x+cos(angle)*r,y+h,z+sin(angle)*r,size*.7,size*.48,size,i%4===1?white:0xbfb5b2,fade*.86,i+a*7)
  }
  return
 }
 if(type==='tech'){
  for(let i of [-1,1]){
   slash(.36+s*.71,.052*fade,0x78f5ff,.84*fade,i*1.57-.88+a,i*1.57+1.14+a,.89)
   b.draw('flash',x+d*.43,y+.9,z+.26,.27+s*1.69,.12*fade,.089,white,.95*fade,i*.75+a*.17)
  }
  return
 }
 const split=type==='split',h=p.def.h*.51,core=split?0xffcf78:0x87edff
 if(split){
  fx.glow(x,y+h,z-.4,2.85,0xff7332,.63*fade)
  for(let j=0;j<7;j++){
   const r=s*(1.36+j*.06),ang=j*PI/3.5-2*a
   slash(r,.072*fade,j%2?white:core,fade*.89,ang,ang+1.15,h)
  }
  wave(.46+2.4*s,core,.07*fade,.91*fade,.06)
 }else{
  // Split the rim into rigid splinters which drop under gravity.
  for(let i=0;i<10;i++){
   const ang=i*.628
   slash(.71+.18*s,.046*fade,i%3===0?white:core,fade**2,ang+a*.5,ang+.35+a*.5,h)
  }
 }
 for(let i=0;i<54;i++){
  const angle=2.39997*i,r=(.19+pick(31+i)*1.52)*s+.12
  const dy=h+sin(angle)*r*.76+(split?.35:-1.19)*a*a
  const wide=.03+pick(80+i)*.061
  b.draw('shard',x+cos(angle)*r*(split?1.34:1),y+Math.max(.062,dy),z+.53*(pick(38+i)-.011)*s,wide,.041+r*.089,wide*.45,i%5===2?white:i%3?core:ink,fade,i+a*7.15,i*2.1+a*4)
 }
}
