import {ramp as step,unit} from './duel.js'
import {clamp} from './data.js'
const {abs,sin,cos,PI,min,max}=Math
const ease=(u,a,b)=>1-(1-unit((u-a)/(b-a)))**3
const arc=(u,a,b)=>{const t=unit((u-a)/(b-a));return 4*t*(1-t)}
import {accents} from './recruit-beats.js'
const beats={
 ...accents,
 sister:[.164,.391,.647],council:[.212,.282,.352,.422,.492,.562,.632,.765],quiz:[.173,.436,.769],
 riff:[.2,.402,.608,.747],strap:[.214,.44,.659],credit:[.185,.37,.564,.746],
 luna:[.26,.527,.694],salon:[.24,.39,.535,.72],mayo:[.24,.48,.685],
 wallet:[.32,.475,.675],brain:[.18,.418,.691],jelly:[.235,.379,.506,.692],
 phone:[.246,.475,.711],pot:[.243,.427,.656],wind:[.268,.512,.685],
 screen:[.218,.556,.706],flood:[.263,.528,.677],ink:[.217,.435,.684]
}
export function contactFrames(s){
 if(!s.hits){
  const frames=s.a.frames
  s.hits=beats[s.a.id].map(q=>Math.round(q*frames))
  if(s.a.id==='riff')s.hits.splice(0,3,35,71,107)
  if(s.powered&&s.a.id==='jelly')s.hits.push(Math.round(.839*frames))
 }
 return s.hits
}
// Coordinates below are in metres, always measured from the caster towards
// their opponent. XY, depth and body roll run on different curves.
export const summit=u=>1.48*(step(u,.106,.413)-step(u,.557,.709))
export function placePair(f,s){
 const {a,d,x0,x1,y0,y1,u,powered}=s,p=f.players[s.i],q=f.players[s.j]
 const range=abs(x1-x0)
 const L=(a,b)=>step(u,a,b),B=(a,b)=>arc(u,a,b),E=(a,b)=>ease(u,a,b)
 const pull=L(0,.224),shock=t=>sin(unit((u-t)/.076)*PI)
 let x=0,z=0,y=0,j=range,h=y1*(1-pull),v=0,roll=0,spin=0,rise=0
 let angle=0,turn=0
 const space=r=>range+(r-range)*pull
 switch(a.id){
  case 'fleet':
   x=-.31*L(0,.28)+.49*E(.53,.81);z=-.18*B(.23,.8)
   j=space(2.93)-.71*L(.27,.59)+1.6*E(.693,.94)
   h+=.4*B(.21,.411)+.63*B(.411,.697)+.88*B(.699,.955)
   roll=-.32*B(.218,.411)+.27*B(.412,.69)-.62*B(.695,.943)
   break
  case 'gate':
   x=(range+.24)*L(.214,.586);z=-1.13*B(.133,.648)
   j=range-.92*L(.298,.567)-1.09*E(.703,.97);v=.48*B(.16,.733)
   turn=-PI*L(.307,.587);spin=PI*L(.447,.709)
   h+=.29*shock(.192)+.73*B(.701,.955);roll=.49*B(.7,.957)
   break
  case 'debate':{
   const [one,two,three,four,seal]=accents.debate
   x=-.26*B(0,.48)+.43*L(.511,.76)
   j=space(2.6)+.11*shock(one)+.16*shock(two)+.19*shock(three)+.23*shock(four)+1.28*E(seal,.949)
   h+=.093*B(one,two)+.274*B(two,.414)+.186*B(three,four)+.33*B(four,seal)+.65*B(seal,.95)
   roll=-.19*B(one,two)+.22*B(two,.414)-.26*B(three,four)+.29*B(four,seal)-.48*B(seal,.95)
   break
  }
  case 'lanterns':
   x=.38*L(.017,.271)-.39*B(.27,.71);y=.225*B(.17,.69)
   j=space(1.86)+.57*E(.699,.972)
   h=y1*(1-L(.05,.41))+1.78*B(.05,.7)+.46*B(.7,.963)
   spin=2*PI*L(.204,.699);roll=.41*B(.195,.66)
   break
  case 'bag':
   // Two closed-door refusals, then the answer and an open-door launch.
   x=-.22*L(0,.096)+.46*L(.609,.739)
   j=space(1.57)-.35*B(.057,.167)+.4*B(.16,.333)-.35*B(.331,.422)+.4*B(.418,.607)-.32*B(.61,.735)+1.44*E(.738,.941)
   h+=.21*B(.16,.296)+.29*B(.417,.575)+.93*B(.739,.946)
   roll=-.34*B(.16,.301)-.42*B(.418,.588)-.78*B(.739,.951)
   break
  case 'tripod':
   x=.28*L(.46,.74);y=y0*(pull-L(.26,.592))+.32*B(.011,.43)
   j=space(2.43)+.11*shock(.232)+.09*shock(.521)+.31*E(.711,.924)
   h+=summit(u)+.27*B(.711,.902)
   roll=.18*B(.232,.41)-.29*B(.522,.703)+.24*B(.709,.878)
   break
  case 'clock':
   x=.21*L(0,.216)+.57*E(.54,.731);z=.32*B(.135,.634)
   turn=4*PI*L(.136,.629);y=.27*B(.169,.393)+.39*B(.394,.683)
   j=space(1.77)+.3*shock(.195)+.23*shock(.396)+.24*shock(.592)+1.43*E(.73,.985)
   h+=.26*B(.192,.397)+.41*B(.399,.59)+.25*B(.595,.732)+.74*B(.735,.977)
   roll=-.5*B(.732,.979)
   break
  case 'crossover':
   x=.44*L(.03,.2)+(range+.66)*L(.25,.626);z=-1.03*B(.183,.65);angle=-.15*B(.2,.585)
   j=range-.15*L(.161,.374)-1.54*E(.69,.935);v=.062*B(.193,.661)
   turn=-PI*L(.421,.676);spin=PI*L(.447,.69)
   h+=.21*B(.458,.685)+.56*B(.693,.942);roll=.47*B(.69,.937)
   break
  case 'encore':
   x=.49*B(.005,.352)-.46*B(.379,.712)
   j=space(3.39)+.83*E(.205,.373)-2.81*L(.412,.726)
   v=.29*B(.43,.71);h+=.62*B(.206,.422)+.62*B(.422,.638)+.19*B(.715,.874)
   roll=-.33*B(.207,.423)+.39*B(.426,.687)
   break
  case 'tipoff':
   x=.39*L(.079,.323)-.29*B(.33,.56);y=.34*B(.294,.611)
   j=space(1.62)+.64*L(.306,.484)+1.07*E(.682,.95)
   h=y1*(1-L(.04,.265))+.26*B(.036,.247)+2.61*B(.27,.681)+.49*B(.685,.936)
   roll=-.47*B(.32,.599)+.41*B(.683,.921)
   break
  case 'solo':
   x=.137*L(.112,.263)+.339*L(.595,.692)
   v=-.267*(L(.133,.267)-L(.719,.898))
   j=space(1.027)+.16*shock(.279)+.21*shock(.431)+.317*L(.462,.582)+1.73*E(.706,.964)
   h+=.104*B(.279,.428)+.19*B(.431,.608)+1.03*B(.707,.978)
   roll=-.21*B(.268,.42)-.26*B(.428,.58)-.73*B(.708,.951)
   break
  case 'buzzer':
   x=-.52*B(.031,.51)+1.31*L(.51,.723)
   y=y0*(pull-L(.33,.711))+.34*B(0,.454)+.18*B(.71,.921)
   j=space(3.13)+.36*B(.489,.711)+1.31*E(.717,.961)
   h+=.57*B(.502,.716)+.73*B(.721,.949);roll=-.63*B(.71,.955)
   break
  case 'coffee':
   x=-.22*L(.01,.214)+.65*L(.32,.68)
   j=space(2.39)+.32*B(.24,.427)-.16*B(.43,.69)+1.1*E(.69,.968)
   h+=.19*B(.235,.41)+.86*B(.418,.69)+.41*B(.69,.91)
   spin=PI*2*L(.263,.678);roll=-.34*B(.686,.95)
   break
  case 'double':
   x=.53*B(.16,.453)+.84*E(.556,.721);y=.33*B(.472,.701)
   j=space(1.87)+.43*E(.245,.461)-.27*B(.46,.69)+(s.bonus?2.03:1.26)*E(.7,.957)
   h+=.25*B(.26,.48)+.51*B(.48,.698)+(s.bonus?1.17:.58)*B(.7,.97)
   roll=-.41*B(.25,.476)-.73*B(.696,.965)
   break
  case 'disconnect':
   x=-.52*L(.09,.412)+.63*L(.474,.646)
   j=space(2.79)-1.49*L(.22,.451)+2.16*E(.563,.796);z=-.2*B(.25,.684)
   h+=.43*B(.22,.44)+.77*B(.496,.77)+.25*B(.77,.935)
   roll=.44*B(.212,.45)-.71*B(.511,.861)
   break
  case 'rocket':
   x=-.13*B(.01,.25)+.34*L(.23,.721);y=.71*B(.328,.822)
   j=space(1.66)+1.06*E(.716,.981)
   h=y1*(1-L(.04,.35))+.7*L(.103,.254)*(1-L(.51,.726))+2.17*B(.199,.728)+.38*B(.733,.935)
   spin=-2*PI*L(.314,.713);roll=.33*B(.192,.7)
   break
  case 'desk':
   x=-.21*B(.017,.242)+.43*L(.471,.699)
   j=space(1.43)+.15*shock(.244)+.3*shock(.45)+1.07*E(.706,.958)
   h+=.12*B(.245,.449)+.35*B(.45,.703)+.83*B(.707,.947)
   roll=-.52*B(.702,.954)
   break
  case 'parachute':
   x=(range-.95)*L(.012,.65)-.31*L(.72,.96)
   y=y0*(pull-L(.195,.718))+.69*B(.031,.579)+.13*B(.72,.866)
   z=.45*B(.158,.723);angle=.118*sin(PI*u*4)*B(.03,.692)
   j=range+.14*B(.42,.71)+2.47*E(.713,.977)
   h+=.87*B(.719,.953);roll=-.88*B(.713,.965)
   break
  case 'sister':
   // A long airborne balance followed by a rapid skirt-first descent.
   x=-.23*L(0,.182)+.74*L(.378,.65)+.11*B(.647,.923)
   y=y0*(pull-L(.39,.647))+.61*B(.073,.596)+.19*B(.653,.847)
   turn=.094*B(.106,.39)-.035*B(.42,.67)
   j=space(1.63)+.18*B(.27,.601)+1.58*E(.65,.963)
   h+=.06*shock(.397)+1.023*B(.648,.963)
   roll=.12*B(.238,.648)-.64*B(.651,.949)
   break
  case 'council':{
   const cross=L(.564,.796)
   const votes=contactFrames(s).slice(0,7).reduce((sum,n,i)=>sum+(i%2?1:-1)*shock(n/a.frames),0)
   x=.09*B(.24,.47)+2.611*cross+.12*B(.811,.97)
   j=space(1.84)+.11*votes-.19*E(.762,.919)
   y=y0*(pull-L(.02,.38))+.46*B(.124,.419)+1.296*B(.548,.812)
   z=-1.26*B(.534,.839);v=.24*B(.552,.862)
   h+=.19*abs(votes)+.418*B(.766,.932)
   roll=-.138*votes+.27*B(.766,.935)
   if(u>.688){p.dir=-d;q.dir=d}
   break
  }
  case 'quiz':{
   x=.278*L(.051,.246)-.17*L(.36,.648)+.21*L(.69,.789)
   y=.27*B(.02,.263)+(powered?.61:.38)*B(.596,.775)
   j=space(2.29)+.26*B(.246,.649)+(s.quiz.pick===s.quiz.key?.33:1.154)*E(.768,.954)
   h+=.119*B(.177,.387)+.12*B(.43,.631)+(s.quiz.pick===s.quiz.key?.16:.64)*B(.77,.946)
   roll=-.22*B(.169,.369)+.093*B(.399,.657)-.48*B(.77,.932)
   break
  }
  case 'riff':{
   const bounce=shock(.2)+shock(.402)+shock(.608)
   x=-.29*L(.08,.372)+.57*L(.62,.761)-.25*L(.82,1)
   j=space(2.21)+.128*bounce+.94*E(.747,.95)
   h+=.14*bounce+.51*B(.747,.96)
   roll=-.14*bounce-.41*B(.747,.94)
   break
  }
  case 'strap':
   x=.36*L(.03,.27)-.43*L(.331,.52)+.19*L(.659,.86)
   y=.41*B(.234,.605)
   turn=L(.185,.598)
   j=space(1.94)-.45*E(.398,.598)+1.02*E(.659,.903)
   h+=.47*B(.43,.66)+.091*B(.663,.765)
   roll=.19*L(.238,.389)-.71*L(.414,.56)+.52*L(.67,.88)
   break
  case 'credit':
   x=-.32*B(.065,.57)+.32*L(.34,.645)
   j=space(2.68)+.29*shock(.185)-.33*shock(.37)+.29*shock(.564)+.89*E(.746,.943)
   h+=.31*B(.185,.37)+.55*B(.37,.564)+.65*B(.564,.746)+.157*B(.749,.89)
   roll=.22*(shock(.37)-shock(.185)-shock(.564))-.27*B(.748,.92)
   break
  case 'luna':
   x=.21*L(.088,.3)+.26*L(.643,.834)
   j=space(1.74)-.57*B(.27,.655)+.59*E(.695,.932)
   h=y1*(1-L(.02,.49))+1.72*L(.107,.495)*(1-L(.509,.694))+.29*B(.694,.861)
   roll=-.93*L(.217,.44)+1.21*L(.465,.68)-.28*L(.733,.93)
   y=.542*B(.339,.701)
   break
  case 'salon':
   x=-.44*L(.07,.196)+.37*B(.204,.639)-.25*B(.649,.957)
   j=space(1.12)+.83*E(.72,.949);h+=.12*L(.16,.27)*(1-L(.646,.735))+.43*B(.722,.93)
   spin=L(.269,.621);roll=-.33*B(.72,.936)
   break
  case 'mayo':
   x=.061*sin(u*PI*6)*B(0,.81)-.13*L(.516,.762)
   j=space(2.64)-.47*B(.228,.644)+1.07*E(.685,.989)
   h+=.16*B(.244,.48)+.31*B(.482,.685)+.15*B(.696,.818)
   roll=.173*B(.239,.47)-.35*B(.497,.85)
   y=.26*B(.492,.691)
   break
  case 'wallet':
   x=-.19*L(.13,.37)+.47*L(.509,.761)
   j=space(1.83)-.34*L(.18,.329)+.99*E(.675,.883)
   h+=.21*B(.32,.475)+.45*B(.475,.675)+.175*B(.678,.819)
   roll=.27*B(.32,.497)-.38*B(.536,.844)
   break
  case 'brain':
   x=.31*B(.281,.593)-.18*B(.625,.945)
   j=space(2.46)+.275*B(.18,.417)-.24*B(.422,.692)+.66*E(.691,.914)
   h+=.28*B(.424,.698)+.14*B(.706,.853)
   spin=-L(.237,.598);roll=.19*sin(PI*u*8)*B(.128,.927)
   break
  case 'jelly':
   x=.37*L(.122,.335)+.24*L(.527,.757)
   j=space(1.94)-.46*B(.185,.682)+.585*E(.69,.906)
   h=y1*(1-L(0,.37))+1.39*L(.02,.286)*(1-L(.482,.692))+.058*sin(154*u)*B(.262,.602)
   h+=(powered?.63:.182)*B(.695,.839)+(powered?.128:0)*B(.84,.936)
   roll=-.64*B(.149,.693)+.194*B(.693,.85)
   y=.49*B(.19,.609)
   break
  case 'phone':
   x=.273*L(.026,.18)-.56*L(.24,.524)+.36*L(.58,.774)
   j=space(min(4.47,max(3.32,range)))*(1-L(.277,.624))+1.22*L(.277,.624)
   h+=.29*B(.235,.407)+(powered?.84:.51)*B(.419,.711)+.14*B(.718,.879)
   roll=.41*B(.214,.503)-.37*B(.49,.772)
   break
  case 'pot':
   x=.31*L(.057,.28)-.48*L(.355,.668)+.35*L(.688,.868)
   j=space(2.34)+.714*E(.65,.98)
   h+=.237*L(.149,.331)*(1-L(.425,.635))+1.19*B(.656,.943)
   roll=-.291*B(.656,.907)
   break
  case 'wind':
   x=.365*L(.09,.305)-.18*B(.4,.788)
   y=.33*B(.333,.711)
   j=space(2.19)+.383*cos(PI*u*5.55)*B(.16,.683)+1.97*E(.685,.987)
   h=y1*(1-pull)+1.15*L(.128,.426)*(1-L(.583,.908))
   v=.49*sin(PI*u*5.55)*B(.19,.716)
   spin=L(.238,.744);roll=.481*B(.227,.739)-.356*B(.692,.914)
   break
  case 'screen':{
   const swap=L(.245,.591)
   const width=space(1.61)
   x=width*swap+.079*B(.642,.929)
   j=width*(1-swap)-1.37*E(.706,.943)
   z=-.71*B(.197,.618);v=.588*B(.231,.621)
   y=.216*B(.289,.625);h+=.377*B(.709,.943)
   roll=.42*B(.708,.923)
   if(u>.417){p.dir=-d;q.dir=d}
   break
  }
  case 'flood':
   x=-.18*L(0,.286)+.57*L(.399,.651)
   j=space(2.46)+.26*B(.236,.642)+2.83*E(.677,.982)
   h=y1*(1-L(.031,.434))+1.153*L(.196,.477)*(1-L(.51,.677))+.32*B(.677,.843)+.088*B(.843,.935)
   roll=-.674*B(.24,.663)-.318*B(.677,.941)
   break
  case 'ink':
   x=.205*L(.053,.235)-.28*L(.276,.429)+.45*L(.506,.703)
   j=space(2.23)+.22*shock(.22)-.159*shock(.437)+.58*E(.684,.963)
   h+=.244*B(.22,.436)+.518*B(.438,.684)+.086*B(.693,.78)
   roll=.223*B(.22,.436)-.231*B(.441,.68)
   break
 }
 const limit=f.stage.floor-.28
 // Translate the whole composition when they reach a wall instead of
 // clamping the two roots independently and collapsing the grip distance.
 const shift=clamp(x0,-limit-min(d*x,d*j),limit-max(d*x,d*j))
 p.x=shift+d*x;q.x=shift+d*j
 p.y=y+y0*(1-pull);q.y=max(0,h)
 p.ground=p.y>.008?-1:0
 // The rising terrace is a moving surface for the victim's leg solver.
 q.ground=q.y>.008&&!(a.id==='tripod'&&u>=.213&&u<.71)?-1:0
 Object.assign(p.cue,{z,spin:turn*d,roll:angle})
 Object.assign(q.cue,{z:v,spin:spin*d,roll:roll*d})
 p.t=q.t=s.t
}
