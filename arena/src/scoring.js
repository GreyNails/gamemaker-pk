// Four cue points per cut. Pitch follows the action, pan follows the
// performer, and every hit is driven by its own simulation frame.
const themes={
 fleet:['plume','tide','wood','gong'],gate:['hinge','qin','bamboo','hinge'],
 debate:['bamboo','flipPage','ink','gong'],lanterns:['chime','rise','glint','reed'],
 bag:['hinge','buckle','knocker','gong'],tripod:['plume','rush','earth','earth'],
 clock:['hat','slapBass','dribble','kick'],crossover:['dribble','sneaker','peep','slapBass'],
 encore:['dial','staticZap','spring','continue'],tipoff:['buckle','rise','elastic','iron'],
 solo:['hat','kick','shoulder','kick'],buzzer:['dribble','rush','flipPage','till'],
 coffee:['porcelain','goop','foam','porcelain'],double:['clack','till','coin','continue'],
 disconnect:['login','staticZap','buckle','dial'],rocket:['handBell','rise','rush','thunder'],
 desk:['clack','piston','wood','splinter'],parachute:['login','silk','buckle','earth'],
 sister:['silk','qin','chime','gong'],
 council:['buckle','flare','rollCall','thunder'],
 quiz:['flipPage','rush','flipPage','wood'],
 riff:['slapBass','grit','slapBass','slapBass'],
 strap:['buckle','swish','chain','buckle'],
 credit:['coin','spring','coin','continue'],
 luna:['ring','rise','flare','thunder'],
 salon:['barber','fan','barber','blower'],
 mayo:['shell','goop','splat','goop'],
 wallet:['silk','wood','till','coin'],
 brain:['spring','bubble','spring','staticZap'],
 jelly:['rush','foam','staticZap','tide'],
 phone:['dial','spring','handBell','handBell'],
 pot:['qin','porcelain','porcelain','splinter'],
 wind:['silk','fan','rush','leaf'],
 screen:['hinge','silk','hinge','fan'],
 flood:['tear','foam','tide','tide'],
 ink:['qin','ink','ink','wood']
}
const clamp=(x,a,b)=>Math.min(Math.max(x,a),b)
const semis=n=>2**(n/12)
export function featureSound(s,e,t){
 const {type,id,x=0,dir=1,phase,which=0}=e
 if(!['trick','launch','feature','rhythm','propBeat','impactCut','answer'].includes(type))return false
 const tone=themes[id]
 if(!tone)return true
 const pan=clamp(x*.089,-.66,.66),d=dir*.24
 const sound=(n,amp,rate=1,delay=0,x=pan,sweep=0)=>s.play(n,t+delay,amp,rate,x,sweep,3)
 const big=phase===2,mod=big?.864:1
 if(type==='answer'){
  sound(e.correct?'chime':'spring',.171,e.correct?1.32:.64)
  sound('rollCall',.119,e.correct?1.527:.82,.081)
 }else if(type==='trick'){
  s.duck(t,.28,.615)
  sound(tone[0],id==='riff'?.176:.116,mod*(id==='ink'?.808:1))
  sound(['arc','spring','silk','plume','sneaker','clack'][e.c],.063,mod*1.12,.033,pan-d,d)
  if(big)sound('flex',.085,.826,.061)
 }else if(type==='launch'){
  sound(tone[1],.12,mod*1.14,0,pan,d*1.84)
  if(id==='credit'||id==='phone')sound('coin',.068,id==='phone'?.714:1.308,.056)
 }else if(type==='feature'){
  s.duck(t,.113,2.16)
  sound('sub',.124,.908)
  if(id==='riff'){
   sound('hat',.081)
   sound('hat',.114,1.18,.2917)
   sound('kick',.117,.93)
  }else{
   sound(['bass','bell','qin','reed','kick','login'][e.c],.064,(big?.713:1.09)*semis(e.k-10))
   sound('pad',.033,mod*.791,.031)
  }
  if(id==='gate'||id==='lanterns')for(const [j,n] of [0,7,14,12,9,7,4].entries())sound(id==='gate'?'qin':'chime',.103,semis(n)*(id==='gate'?.83:1.19),.118+j*.188,pan+d*(j%2))
  if(id==='solo'){
   // The original dance excerpt carries its own beat.
   sound('dribble',.105,.921,.307,pan,-d*1.4)
   sound('sneaker',.116,.877,.658,pan,d*.44)
  }
  if(id==='bag'){
   sound('hinge',.1,.82,.113)
   sound('hinge',.162,1.22,3.179,pan,d)
   sound('buckle',.092,.914,3.508,pan+d)
  }
  if(id==='tipoff')sound('spring',.108,.77,.232,pan,d*2)
  if(id==='tripod')sound('tide',.095,1.113,.272,pan,d*2)
  if(id==='buzzer')sound('glint',.096,1.391,1.289,pan,d)
  if(id==='clock')for(let j=0;j<8;j++)sound(j%2?'hat':'kick',.096,1.09+(j%3)*.15,.08+j*.194,pan-d,d*1.43)
  if(id==='crossover')for(let j=0;j<4;j++)sound('dribble',.127,1.1-j*.058,.077+j*.287,pan+d*(j%2?1:-1))
  if(id==='encore')sound('dial',.107,.68,.641,pan+d,-d*3)
  if(id==='coffee')sound('goop',.127,.79,.282,pan,d)
  if(id==='disconnect')sound('staticZap',.13,.74,.637,pan,-d*2)
  if(id==='rocket')sound('rush',.174,.66,.381,pan,d)
  if(id==='screen')sound('hinge',.193,1.132,.19,pan,d*3)
  if(id==='salon')sound('blower',.142,.978,.891,pan,d)
  if(id==='pot')sound('porcelain',.173,.811,.044)
  if(id==='flood')sound('tear',.143,.811,.064)
  if(id==='luna')sound('rise',.153,.731,.41,pan,d*2.43)
  if(id==='mayo')sound('goop',.133,mod,.033)
  if(id==='jelly')sound('foam',.104,.796,.035)
  if(id==='brain')sound('spring',.132,1.342,.06,pan+d,-d*1.73)
  if(id==='phone')sound('handBell',.134,mod)
  if(id==='wallet')sound('silk',.15,1.123,.16,pan+d,-d*1.39)
  if(id==='wind')sound('rush',.135,.832,.092)
  if(id==='sister')for(const [j,key] of [0,7,12,16,14,12,9,7].entries())sound('qin',.116,semis(key),.113+j*.183,pan,d*1.2)
  if(id==='council')sound('chain',.17,.724,.42)
  if(id==='quiz'){sound('handBell',.134,1.406,.426);sound('flipPage',.178,.94,.537,pan,d*1.93)}
 }else if(type==='rhythm'){
  if(id==='buzzer')sound('coin',.132,1.38,.025,pan+d)
  sound('chime',.077,semis(4+which*2))
  sound('hat',.134,1.27,.011,pan+d)
 }else if(type==='propBeat'){
  const n=[0,3,7,10][which%4]
  if(id==='riff'){
   sound('slapBass',.325,semis(n))
   sound('kick',.227,.964,0,pan*.3)
   sound('hat',.109,1.037,.285,pan*.23+d)
   sound('slapBass',.12,semis(n+7),.2917,pan+d,-d)
   if(which===1)sound('drum',.118,1.33,.146)
  }else{
   if(id==='bag')sound('knocker',.126,which?.817:1.188,.094,pan+d)
   if(id==='lanterns'&&which===1){
    sound('thud',.187,.713)
    sound(e.saved?'glint':'goop',.118,e.saved?1.34:.788,.051)
   }
   if(id==='tripod'&&which===1)sound('splinter',.152,1.14,.046)
   sound(tone[2],id==='debate'?.091:.154,mod*semis(n-2),0,pan-d,d)
   sound(['iron','bubble','leaf','bamboo','hat','clack'][e.c],.068,1.14+.13*which,.036,pan,d*.82)
   if(big)sound('piston',.128,.88,.016)
   if(id==='jelly')sound('staticZap',.133,mod*.713,.081)
   if(id==='credit')sound('coin',.081,1.48,.063)
   if(id==='wallet')sound('slap',.224,1.08,.023)
   if(id==='strap')sound('buckle',.144,.91,.022,pan+d,-2*d)
   if(id==='mayo')sound('goop',.171,mod*1.212,.079)
   if(id==='screen')sound('glint',.082,1.38,.036,pan+d,-2*d)
   if(id==='council')sound('arc',.145,.81+.107*which,.021,pan+(which%2?d:-d)*1.52,(which%2?-d:d)*1.85)
   if(id==='sister')sound('leaf',.13,1.122,.041,pan,d*1.89)
  }
 }else{
  s.reserve(t,1.19)
  s.duck(t,.123,.41)
  // The seal lands on 人. Keep the bass impact in sync and leave the
  // final syllable some room above it. With no dialogue use the full hit.
  const voicedSeal=(id==='debate'||id==='bag')&&s.speechLevel>0&&s.dialogue?.until>t
  sound(tone[3],voicedSeal?.135:.27,mod)
  sound('sub',big?.336:.262,big?.857:1.003,.006,pan*.38)
  sound('thud',voicedSeal?.156:.223,mod*.966,.026)
  sound('arc',voicedSeal?.066:.12,1.053,.014,pan+d,-d*1.929)
  if(big)sound('piston',.189,.763,.073)
  if(id==='riff'){sound('slapBass',.245,.749,.009);sound('drum',.186,.921,.066)}
  if(id==='strap')sound('chain',.163,.769,.056)
  if(id==='credit'||id==='wallet')sound('till',.202,1.171,.092)
  if(id==='luna')sound('stone',.169,.828,.053)
  if(id==='salon')sound('glint',.163,1.117,.139)
  if(id==='pot'){sound('porcelain',.176,1.315,.028);sound('leaf',.183,.88,.092)}
  if(id==='screen'||id==='ink')sound('qin',.163,id==='ink'?.669:1.121,.075,pan+d,-d*1.5)
  if(id==='wind')sound('fan',.182,.785,.076,pan,d*1.76)
  if(id==='flood')sound('foam',.156,.773,.041,pan-d,d*2.72)
  if(id==='brain')sound('bubble',.164,.826,.164)
  if(id==='phone')sound('dial',.107,mod*.871,.223)
  if(id==='quiz'){sound('flipPage',.194,.701,.036);sound('gong',.097,1.69,.06)}
  if(id==='council'){sound('rollCall',.25,.72,.116);sound('slapBass',.187,.926,.038)}
  if(id==='sister')sound('porcelain',.133,.931,.094)
 }
 return true
}
