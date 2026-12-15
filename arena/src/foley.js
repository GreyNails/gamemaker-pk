// Procedural, deterministic one-shots. Render each dry layer once, then reuse the
// sample in Web Audio. No audio assets, network requests or worklets required.
const rate=44100, tau=Math.PI*2
function randomSource(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

export function bank(ctx){
 const cache=new Map()
 return name=>{
  if(cache.has(name))return cache.get(name)
  const [duration,draw]=recipes[name]
  const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate)
  const samples=buffer.getChannelData(0)
  const random=randomSource([...name].reduce((s,c)=>(Math.imul(31,s)+c.charCodeAt(0))|0,517))
  // Half-cosine attack and a damped decay. Keep every tail continuous.
  function layer(offset,span,amp,attack,decay,osc){
   const begin=Math.round(offset*rate),len=Math.ceil(span*rate)
   const end=Math.min(len,samples.length-begin)
   const up=Math.max(1,Math.round(rate*attack)),fall=Math.min(rate*.018,len*.22)
   for(let i=0;i<end;i++){
    const env=i<up?.5-.5*Math.cos(Math.PI*i/up):Math.exp(-decay*(i-up)/len)
    samples[begin+i]+=amp*env*Math.min(1,(end-i)/fall)*osc(i/len,i/rate)
   }
  }
  // Exponential pitch fall plus optional inharmonic FM for noisy resonances.
  function pitch(hz,end,span,amp,offset=0,rise=.001,decay=5,rough=0){
   let phi=0
   layer(offset,span,amp,rise,decay,x=>{
    const f=end+(hz-end)*(1-x)**5
    phi+=tau*f/rate
    return Math.sin(phi+rough*Math.sin(phi*1.413)*(1-x))
   })
  }
  // Time-varying state-variable bandpass. Turbulence alternates between
  // irregular jets of air and stops, especially useful for cloth and flame.
  function air(hz,end,span,amp,offset=0,rise=.001,decay=5,q=.85,grain=0){
   let s1=0,s2=0,turb=1,target=1
   const k=1/q
   layer(offset,span,amp,rise,decay,x=>{
    const g=Math.tan(Math.PI*(hz+(end-hz)*x)/rate)
    const v=(s1+g*(random()*2-1-s2))/(1+g*(g+k))
    const lo=s2+g*v
    s1=2*v-s1;s2=2*lo-s2
    if(grain){
     if(random()<grain/rate)target=.08+random()**2*1.8
     turb+=.045*(target-turb)
    }
    return v*turb
   })
  }
  function modes(hz,ratios,span,amp,offset=0,attack=.001){
   ratios.forEach((r,i)=>{
    const f=hz*r
    pitch(f*1.005,f,span/(1+i*.18),amp/(1+i*.7),offset+i*.0004,attack,5+i*.2)
   })
  }
  function grains(count,span,fn){
   for(let i=0;i<count;i++)fn(random()**1.7*span,random(),random())
  }
  // A plucked string circulates an excitation in a fractional delay line.
  // The two pick positions suppress different harmonics. High partials decay
  // on each round trip, and the finger releases a slight bend at the onset.
  function pluck(hz,span,amp,offset,position,loss){
   const length=rate/hz-.5,n=Math.ceil(length)+4
   const loop=new Float32Array(n)
   let index=0,previous=0
   layer(offset,span,amp,.002,1.7,(x,t)=>{
    const lag=length*(1-.013*Math.exp(-t*24)+.0015*Math.sin(t*30))
    const i=index-lag+n,j=Math.floor(i)
    const wave=loop[j%n]*(1-i+j)+loop[(j+1)%n]*(i-j)
    const phase=t*hz
    let drive=0
    if(phase<1){
     const triangle=phase<position?phase/position:(1-phase)/(1-position)
     drive=triangle-.5+.11*(random()-.5)
    }
    loop[index]=(wave+previous)*.5*loss+drive
    index=(index+1)%n;previous=wave
    return wave
   })
  }
  // A moving source passing the listener. The pitch falls fastest at its
  // closest approach, and the same distance curve shapes the filtered air.
  function pass(hz,span,amp,offset,at,width,amount){
   let phi=0,s=0
   layer(offset,span,amp,.014,.32,(x,t)=>{
    const d=(t-at)/width,r=Math.sqrt(1+d*d),f=hz*(1-amount*d/r)
    phi+=tau*f/rate
    s+=(random()*2-1-s)*Math.min(.88,f*8/rate)
    return (.18*Math.sin(phi+.65*Math.sin(phi*2.12))+s)/(r*r)
   })
  }
  draw({pitch,air,modes,grains,pluck,pass})
  let max=0
  for(let i=0;i<samples.length;i++){
   samples[i]=Math.tanh(samples[i]*1.25)
   max=Math.max(max,Math.abs(samples[i]))
  }
  const normal=1/Math.max(.12,max)
  for(let i=0;i<samples.length;i++)samples[i]*=normal
  cache.set(name,buffer)
  return buffer
 }
}

const recipes={
 // A wooden door and its loose ring have separate transients.
 knocker:[.336,({pitch,modes,air})=>{
  pitch(313,123,.164,.65,0,.001,6)
  modes(179,[1,1.73,2.649,4.4],.219,.55,.002)
  air(3200,479,.082,.674,0,.003,5,1.42)
  modes(1425,[1,1.51,2.39],.198,.176,.055)
 }],
 peep:[.249,({pitch,air})=>{
  for(const [i,t] of [0,.095].entries()){
   pitch(1831-i*328,3110-i*240,.119,.37,t,.014,3,.32)
   pitch(3850,5500-i*400,.094,.121,t,.016,5)
   air(3070,1090,.067,.25,t,.007,5,2.3)
  }
 }],
 elastic:[.493,({pitch,pluck,air})=>{
  pluck(126,.432,.38,.01,.217,.989)
  pitch(558,95,.421,.61,0,.006,5.5,.56)
  air(4830,970,.153,.39,.015,.011,4,2.2,112)
 }],
 shoulder:[.291,({pitch,modes,air})=>{
  air(1320,622,.157,.83,0,.015,4,1.21,69)
  modes(114,[1,1.76,2.74],.143,.689,.026)
  pitch(148,52,.259,.91,.016,.004,5.8)
 }],
 plume:[.51,({air,modes})=>{
  air(670,4500,.27,.44,0,.069,3.9,1.52,82)
  air(3380,980,.35,.31,.066,.029,4,2.33,141)
  modes(544,[1,2.006,3.17],.224,.19,.07)
 }],
 bamboo:[.354,({modes,air})=>{
  for(let j=0;j<4;j++){modes(496+j*54,[1,2.36,3.041],.181,.53-j*.063,.029*j);air(2600,1700,.052,.17,j*.029)}
 }],
 dribble:[.278,({pitch,modes,air})=>{
  pitch(174,80,.215,.874,.001,.0013,6.2)
  modes(163,[1,1.433,2.63,4.912],.179,.314,.009)
  air(1597,390,.114,.53,0,.002,5.28,1.95)
 }],
 sneaker:[.254,({pitch,air})=>{
  pitch(862,2016,.136,.34,.008,.014,3.44,.28)
  pitch(1716,1077,.127,.24,.071,.008,4.21,.31)
  air(3950,2062,.142,.347,.013,.011)
 }],
 clack:[.188,({air,pitch,modes})=>{
  modes(1747,[1,1.43,2.741],.087,.361,.001)
  air(5700,1650,.058,.481,.001,.001,5.38,1.14)
  pitch(481,176,.105,.47,.002,.001,6.5,.17)
  modes(971,[1,3.011,4.72],.105,.22,.067)
 }],
 login:[.435,({pitch,modes})=>{
  for(const [n,hz] of [554.37,830.61,1108.73].entries()){
   pitch(hz*.994,hz,.203,.39,n*.067,.004,3.76,.093)
   modes(hz,[1,2,2.5],.202,.21,.014+n*.067)
  }
 }],
 lash:[.54,({pass,air,pitch})=>{
  pass(432,.386,.98,0,.104,.047,.64)
  air(714,8900,.127,.74,0,.103,1.8,.86,120)
  pitch(534,88,.232,.31,.11,.0014,6,.8)
  air(7600,281,.28,.67,.114,.002,7,.88,725)
 }],
 ground:[.62,({air,pitch,grains})=>{
  pitch(223,42,.26,.83,0,.003,6,.6)
  air(530,173,.266,2,0,.008,6,.9,175)
  grains(31,.31,(t,a,b)=>air(1431+3100*b,436,.04,.23+a*.57,t,.001,7,.94))
 }],
 watchBell:[1.87,({modes,air})=>{
  air(2800,1190,.059,.31)
  modes(581,[1,1.0023,1.49,2.17,2.986,3.5,4.17],1.85,.42)
  modes(292,[1,1.99,2.92],1.26,.27,.006)
 }],
 breakGlass:[1.18,({grains,modes,air,pitch})=>{
  air(3921,550,.293,2.2,0,.005,7,.83,240)
  pitch(550,72,.254,.42,0,.0011,8,1.7)
  grains(58,.68,(t,a,b)=>{
   const f=890+a*3870
   modes(f,[1,1.352,2.167],.036+.121*b,.16*(1-t),.007+t)
   if(b>.35)modes(f*1.143,[1,2.04],.10,.042,.17+t+.08*a)
  })
 }],
 crowd:[2.8,({air,grains,pitch})=>{
  air(423,271,2.58,.96,0,.42,3.5,.66,19)
  air(923,580,2.6,.61,.08,.27,4,2.6,47)
  grains(90,1.4,(t,a,b)=>{
   const f=180+290*b
   pitch(f,f*(.8+a*.48),.57+b*.5,.018*(1-a*.36),t,.22,4,.54)
   air(1240+2568*a,552,.057,.155,t,.002,6)
  })
 }],
 gong:[1.75,({modes,air,pitch})=>{
  modes(199,[1,1.418,2.203,2.809,3.978,4.63,7.602],1.72,.52,.004,.0026)
  pitch(483,402,1.413,.37,.006,.017,3.03,1.66)
  pitch(507,400,1.357,.23,.024,.028,3.3,1.45)
  air(7387,2164,.27,.38,.002,.003,5.7,.95,18)
 }],
 flipPage:[.416,({air,grains})=>{
  air(814,3762,.379,.638,.003,.112,4.73,.62)
  grains(27,.28,(at,t)=>air(1104+t*2701,2420,.087,.28,at,.003,6.4,1.08))
 }],
 rollCall:[.307,({modes,pitch,air})=>{
  modes(309,[1,2.18,3.49,4.78],.146,.76,.002)
  modes(529,[1,1.941,3.438],.113,.46,.039)
  pitch(178,77,.28,.67,.014,.002,4.27,.48)
  air(1238,604,.133,.443)
 }],
 // Instrument, props and set dressing for the second move book.
 slapBass:[.812,({pitch,pluck,modes,air})=>{
  pluck(55,.791,1.38,0,.132,.992)
  pluck(110.28,.481,.69,.003,.36,.995)
  pitch(174,54.99,.513,.56,0,.004,5,.29)
  pitch(676,153,.084,.33,.001,.002,4,1.18)
  modes(109.8,[1,2.013,3.04,4.09],.449,.33,.005)
  air(4266,1155,.074,.29,.001,.002,5,1.56)
 }],
 coin:[.773,({modes,air})=>{
  modes(1772,[1,1.39,2.17,3.814],.632,.64)
  modes(2245,[1,1.89,3.41],.487,.36,.082)
  air(5837,2913,.042,.38,.003)
 }],
 continue:[.697,({pitch})=>{
  for(const [i,f] of [330,494,660,784,988,1319].entries()){
   pitch(f,f,.166,.44,i*.082,.003,4,.13)
   pitch(f*3,f*3,.151,.129,i*.082,.003,5)
  }
 }],
 buckle:[.461,({modes,grains,air})=>{
  air(675,1193,.186,.67,.012,.032,4,1.29)
  grains(9,.214,(t,h)=>modes(943+h*360,[1,2.461,4.17],.157,.176,t))
  modes(413,[1,1.797,4.024],.176,.41,.167)
 }],
 barber:[.482,({modes,grains,air})=>{
  for(let i=0;i<3;i++){
   modes(485+i*174,[1,1.987,4.629],.102,.437,i*.152)
   air(6483,2088,.094,.56,i*.152,.006,4,1.16)
   air(2543,7152,.081,.61,i*.152+.042,.016,5,1.48)
  }
 }],
 blower:[.783,({pitch,air})=>{
  pitch(491,285,.721,.161,0,.035,3,.14)
  air(1652,439,.747,1,0,.067,2.6,.76,48)
  air(5834,1703,.681,.53,.014,.046,3,1.33,134)
 }],
 handBell:[.823,({modes,air})=>{
  for(let i=0;i<7;i++){
   modes(i%2?1161:898,[1,1.44,2.56,3.83,4.72],.368,.426,i*.068)
   air(3721,1407,.045,.327,i*.068,.001)
  }
 }],
 dial:[.354,({pitch})=>{
  for(let i=0;i<2;i++){
   pitch(697+i*72,697+i*72,.123,.54,i*.147,.004,1.59)
   pitch(1209+i*127,1209+i*127,.123,.51,i*.147,.004,1.6)
  }
 }],
 goop:[.545,({pitch,air,grains})=>{
  air(1745,322,.397,.47,.008,.024,4,.821,122)
  grains(17,.327,(dt,j,q)=>pitch(86+j*234,264+q*802,.021+q*.084,.17+.33*j,dt,.005,4,.921))
  pitch(427,73,.275,.28,.032,.004,4,.65)
 }],
 till:[.561,({modes,air})=>{
  air(5753,1362,.116,.59,.007,.023,6,1.381,234)
  modes(351,[1,2.16,5.841],.109,.439,.097)
  modes(1221,[1,1.323,1.931,2.041],.32,.407,.154)
 }],
 staticZap:[.394,({air,grains,pitch})=>{
  pitch(1608,71,.291,.27,0,.008,4,1.11)
  grains(24,.29,(dt,n)=>{
   air(788+5300*n,447,.038,.61,dt,.001,6,2.44)
   pitch(130+1433*n,89,.029,.44,dt,.001,5,.651)
  })
 }],
 porcelain:[.913,({modes,air})=>{
  modes(654,[1,1.784,2.758,3.81,5.172],.862,.58)
  modes(1319,[1,2.49,4.714],.414,.28,.042)
  air(4428,1543,.082,.396)
 }],
 hinge:[.672,({pitch,air,modes})=>{
  pitch(619,237,.462,.11,.012,.041,3,.28)
  air(1783,592,.599,.578,.001,.037,3,2.13,78)
  for(let i=0;i<5;i++)modes(233-i*18,[1,3.61,4.89],.119,.484,.028+i*.088)
 }],
 ink:[.392,({air,grains})=>{
  air(4135,847,.353,.78,.009,.036,4,.84,137)
  grains(32,.257,(dt,j)=>air(1767+5238*j,779,.048,.36,dt,.002,3,1.88,294))
 }],
 tear:[.899,({pitch,modes})=>{
  pitch(446,1483,.261,.529,.019,.011,5)
  pitch(265,853,.118,.341,0,.006,5,.142)
  modes(1661,[1,1.499,2.011],.722,.226,.164,.013)
 }],
 tide:[1.153,({air,grains,pitch})=>{
  air(173,333,1.08,.87,.018,.143,4,1,37)
  air(1387,693,1.11,.63,.006,.081,3,.72,81)
  grains(72,.831,(dt,j,m)=>pitch(141+283*j,433+1214*m,.046+.11*m,.076+.158*j,dt,.003,5))
 }],
 // Willow. Silk strings, leaf flutter and the trunk all have independent
 // resonators so that a cut to slow motion never stretches the whole mix.
 qin:[1.47,({pluck,modes,air})=>{
  pluck(220,1.44,.92,0,.19,.992)
  pluck(440.6,.95,.24,.008,.34,.991)
  modes(151,[1,1.49,2.55],.242,.12,.004,.005)
  air(3120,1355,.049,.38,.001,.001,5,1.33)
 }],
 leaf:[.42,({grains,air})=>{
  air(3280,1690,.318,.23,.009,.117,4,1.62,64)
  grains(13,.303,(t,u,v)=>{
   air(2147+u*5908,2570+v*1700,.028+v*.067,.19+u*.23,t,.008,6,1.54,130)
  })
 }],
 exhale:[.48,({air,pitch})=>{
  air(910,534,.46,.76,0,.068,4.7,3.95,59)
  air(1620,1142,.426,.41,.013,.061,5,3.1,149)
  air(3037,2480,.391,.295,.009,.052,5,2.88,217)
  air(5045,3658,.252,.093,.012,.077,5,2.24,83)
  pitch(232,180,.255,.061,.027,.052,4,.91)
 }],
 strain:[.59,({pitch,air,grains})=>{
  // Flex under load, then progressively quicker separating fibres.
  pitch(83,195,.37,.199,.001,.115,2.4,3.84)
  air(241,653,.389,.72,0,.168,4.1,2.73,144)
  grains(31,.452,(t,u,v)=>{
   const time=.452-t,base=186+u*414
   pitch(base*1.45,base,.028+.081*v,.086+.18*v,time,.001,6,2.83)
   air(1418+u*2013,824,.023+.016*v,.4,time,.0005,6)
  })
 }],
 splinter:[.352,({air,modes,grains})=>{
  modes(183,[1,1.55,2.39,4.07,6.33],.249,.61,.003)
  air(3462,612,.076,.91,.001,.0005,6)
  grains(21,.281,(t,u,v)=>{
   const f=189+u*1012
   modes(f,[1,2.48],.037+.034*v,.226*(1-2.7*t),t)
   air(901+u*1380,380,.042,.34,t,.001,6,1.68)
  })
 }],
 earth:[.744,({air,pitch,grains})=>{
  pitch(82,43,.663,.38,.006,.048,3.9,1.03)
  air(115,66,.722,2.6,.004,.044,3.1,.96,47)
  air(581,164,.639,.88,0,.009,4.8,1.64,96)
  grains(19,.523,(t,u,v)=>{
   pitch(228+u*366,112+u*146,.049+.067*v,.19*(1-1.6*t),t,.002,5,3.8)
   air(822+u*1699,615,.039+.087*v,.58*(1-t),t,.004,6,1.65)
  })
 }],
 bough:[.451,({pitch,air})=>{
  air(698,117,.421,2.4,0,.084,5,1.46)
  air(2768,404,.375,.97,.004,.076,5,1.23,197)
  air(5967,3244,.227,.35,.051,.044,4,1.67,128)
  pitch(247,89,.325,.285,.008,.081,5.7,.4)
 }],
 // Rapid fire, a short metallic rattle and individual embers for Iori.
 arc:[.252,({air,pass,pitch,grains})=>{
  pass(755,.228,.85,0,.041,.027,.54)
  pass(1860,.198,.47,.001,.046,.018,.43)
  pitch(224,94,.165,.13,.007,.029,5,2.94)
  air(6720,2830,.116,.54,.002,.032,4,2.2,226)
  grains(13,.127,(t,u,v)=>air(3300+3000*u,1500+2800*v,.018,.17,t+.04,.0005,5))
 }],
 chain:[.285,({air,modes,grains})=>{
  for(const [t,m] of [[0,1],[.012,.85],[.047,.53],[.113,.33],[.176,.14]]){
   modes(1070*(1+m*.32),[1,1.07,1.832,3.021,4.104],.114,.14*m,t,.0006)
   air(6540,2900,.036,.51*m,t,.0003,4,1.31)
  }
  grains(8,.09,(t,u,v)=>air(7880-2740*u,3100,.029,.14*v,t,.0004,5))
 }],
 ember:[.624,({air,pitch,grains})=>{
  air(1290,135,.578,1.76,.001,.083,3.47,1.22,84)
  air(3240,571,.47,.62,.011,.01,4.8,1.53,157)
  grains(61,.555,(t,u,v)=>{
   const w=(1-t*1.6)*(.13+.62*v)
   air(1910+6900*u,1036+1507*u,.009+.012*v,w,t,.00022,5,1.06)
   pitch(630+3210*u,185+970*u,.016+.021*v,w*.31,t,.00046,6,2.4)
  })
 }],
 // Wet recoil. Many small resonant cavities collapse after the main splash.
 spring:[.34,({air,pitch})=>{
  pitch(127,372,.285,.24,0,.013,4.8,.29)
  pitch(368,126,.202,.26,.042,.011,4.4,1.48)
  pitch(164,83,.154,.29,.009,.01,5,2.12)
  air(1037,382,.305,.71,.01,.028,4,1.42,116)
 }],
 foam:[.571,({air,pitch,grains})=>{
  air(1267,443,.529,.79,0,.052,3.74,.82,43)
  air(4820,1730,.453,.46,.012,.041,4.2,1.73,73)
  grains(69,.483,(t,u,v)=>{
   const f=390+u*u*3380
   pitch(f*.72,f,.023+.055*v,.119*(1-1.72*t),.042+t,.0016,4.8,.09)
  })
 }],
 // Two close detuned resonances suggest a small ringing telephone bell.
 bell:[.317,({modes,air})=>{
  for(const t of [0,.038,.074,.129]){
   modes(t===0||t===.074?777:914,[1,1.009,2.27,3.36,5.95],.18,.19,t)
   air(2930,1610,.041,.34,t)
  }
 }],
 // Separate pressure, strain and resonating chest layers for the large form.
 flex:[.362,({pitch,air,grains})=>{
  pitch(74,145,.301,.247,0,.113,3.2,1.99)
  air(210,784,.24,1.57,.001,.084,4,1.31,161)
  grains(17,.161,(t,u,v)=>{
   const at=.173-t
   pitch(120+u*231,79,.032+v*.042,.19,at,.0015,6,2.1)
   air(532+u*1118,290,.041,.39,at,.0017,4,1.75)
  })
  air(2294,730,.094,.62,.166,.001,5)
 }],
 piston:[.441,({pitch,air,modes})=>{
  pitch(146,48,.413,.58,.002,.005,4.74,.62)
  pitch(288,98,.167,.37,0,.001,6,2.5)
  modes(93,[1,1.51,2.22,3.14,4.93],.32,.3,.012)
  air(458,87,.23,1.65,.003,.011,5.1,1.12,136)
  air(3184,429,.095,.7,.002,.002,6)
 }],
 shell:[.914,({pitch,air})=>{
  // A pair of low shell horns. Breath noise rises before the bore resonates.
  for(const [partial,level] of [[1,.25],[2,.24],[3,.115],[4,.07],[6,.042],[8,.021]]){
   for(const hz of [73.42,74.03]){
    pitch(hz*partial*.78,hz*partial,.865,level,partial*.004,.129,3.33+partial*.31,.103)
   }
  }
  air(472,214,.774,.62,.001,.084,3.7,1.79,118)
  air(1834,811,.538,.21,.008,.089,3.1,2.2,203)
 }],
 // A folded fan opening in a run of bamboo ribs and an airy plucked overtone.
 ribs:[.254,({modes,air})=>{
  for(let i=0;i<11;i++){
   const t=.0093*i-.00033*i*i,amp=.076+.013*i
   modes(779-i*31,[1,2.16,4.04],.062,amp,t,.00039)
   air(2630+118*i,1370,.038,.32,t,.00039,5,1.2)
  }
  modes(282,[1,1.68,2.39],.157,.28,.061)
 }],
 glint:[.755,({pluck,air,modes})=>{
  pluck(659.26,.714,.54,0,.22,.988)
  pluck(988.9,.567,.22,.014,.14,.99)
  modes(1318.5,[1,1.006,2.39],.641,.054,.003,.021)
  air(7540,3097,.126,.144,.009,.019,5,1.28)
 }],
 ribbon:[.442,({pass,air})=>{
  pass(1037,.251,.42,0,.067,.028,.34)
  pass(492,.41,.89,.014,.084,.069,.62)
  air(5270,1760,.351,.46,.013,.03,4.36,1.43,147)
 }],
 // Short, very different temporal scales keep close contact legible even
 // when a long release, stage music and both fighters overlap.
 slap:[.086,({air,pitch})=>{
  air(5600,2300,.028,.69,0,.0004,6)
  air(1960,620,.074,.74,.002,.0004,7,1.2)
  pitch(1040,238,.045,.33,.001,.0004,6,2.3)
 }],
 thud:[.208,({air,pitch})=>{
  pitch(251,74,.168,.87,0,.002,6,1.2)
  pitch(321,135,.089,.35,.003,.002,5,1.76)
  air(488,144,.184,1.44,.003,.005,6,.86,207)
 }],
 sub:[.51,({pitch})=>{
  pitch(101,37,.5,.89,.002,.014,4.4,.16)
  pitch(233,74,.198,.32,.004,.004,5,.92)
 }],
 crunch:[.29,({air,grains})=>{
  air(3550,420,.165,.91,0,.0006,5,.76,196)
  grains(27,.182,(t,u,v)=>air(510+4660*u,330+1900*u,.011+v*.037,.61*(1-t*4.3),t,.00035,6,1.2))
 }],
 grit:[.51,({grains,air,pitch})=>{
  air(810,160,.41,1.2,0,.016,5,.84,48)
  grains(30,.39,(t,u,v)=>{
   const a=Math.max(.014,(.29-.69*t)*v)
   pitch(652+2500*u,398+1380*u,.022+v*.038,a,t,.0005,7,2)
   air(730+6400*u,620+2400*u,.027,a,t,.0006,7)
  })
 }],
 swish:[.254,({air})=>{
  air(7100,650,.171,.5,0,.044,5,.7,115)
  air(1590,225,.203,.92,.011,.043,5,1.05)
  air(450,120,.23,1.51,.013,.059,4,.96)
 }],
 rush:[.48,({air,pitch})=>{
  air(1830,106,.415,1.07,.01,.098,5,.76,64)
  air(4240,640,.259,.39,0,.077,3)
  pitch(154,42,.375,.16,.024,.08,5,.27)
 }],
 silk:[.247,({air,grains})=>{
  air(1380,4330,.159,.46,0,.049,5,.81,117)
  grains(6,.11,(t,u,v)=>air(1081+5900*u,1264,.032+.07*v,.4,t,.006,5,.82,180))
 }],
 rise:[.364,({air,pitch})=>{
  air(211,2510,.314,1,.001,.277,3,.91,110)
  air(700,7200,.34,.43,.009,.284,7,1.21)
  pitch(47,135,.32,.23,0,.245,4,2.01)
 }],
 // The transient resonators here are intentionally inharmonic.
 wood:[.265,({modes,air})=>{
  modes(212,[1,1.43,2.09,3.77,5.27],.221,.49)
  air(2220,655,.095,.98)
 }],
 iron:[.51,({modes,air})=>{
  modes(477,[1,1.526,2.378,4.18,5.7,8.17],.47,.43)
  modes(702,[1,1.349,3.18],.32,.24,.005)
  air(5270,1930,.114,1.2)
 }],
 ring:[.838,({modes,air})=>{
  modes(1160,[1,1.011,1.497,2.106,2.74,4.108],.83,.32)
  air(6650,4110,.092,.49)
 }],
 flare:[.54,({air,grains,pitch})=>{
  air(848,136,.523,2.3,0,.032,4.8,1.02,71)
  air(2823,830,.483,.85,0,.008,4,.78,62)
  pitch(112,53,.434,.18,.009,.02,4,3.4)
  grains(39,.462,(t,u,v)=>air(3150+6510*u,1874,.003+v*.018,.84*(1-t*1.8),t,.00023,6))
 }],
 splat:[.305,({pitch,grains,air})=>{
  pitch(194,87,.143,.48,.002,.007,6,1.56)
  grains(19,.19,(t,u,v)=>pitch(244+1640*u,358+2520*u,.014+v*.052,.24,t,.001,5,.16))
  air(1968,556,.292,.82,.001,.013,4,.94,196)
 }],
 bubble:[.185,({pitch,air})=>{
  pitch(310,681,.103,.68,.004,.014,4)
  pitch(138,381,.083,.27,.013,.006,4,.51)
  air(5820,1344,.103,.27)
 }],
 stone:[.373,({pitch,air,modes,grains})=>{
  pitch(153,64,.31,.6,0,.002,6,.98)
  air(963,149,.294,.79,0,.014,6,1.1,106)
  modes(172,[1,1.54,2.9,5.56],.207,.22,.009)
  grains(11,.14,(t,u,v)=>air(271+1036*u,211,.049+.129*v,1.36,t,.003,6,1.24))
 }],
 reed:[.53,({pitch,air})=>{
  pitch(716,650,.491,.233,.01,.059,4,.071)
  pitch(1440,1300,.397,.092,.012,.063,5)
  air(1490,684,.525,.41,.003,.048,4,2.18,119)
 }],
 fan:[.232,({air,modes,grains})=>{
  grains(10,.071,(t,u,v)=>air(640+3056*u,1051,.018+.039*v,.65,t,.0005,4,1.51))
  modes(370,[1,1.323,2.774],.168,.18,.069)
  air(1121,487,.179,.77,.033,.04,5)
 }],
 chime:[.731,({modes,air})=>{
  modes(660,[1,1.5,2.01,2.068,4.128,4.96],.702,.43,.003,.004)
  air(4612,3243,.071,.31)
 }],
 // A short non-verbal breath. Filtered turbulence and a fluttering resonator,
 // no sampled speech or imitation of a performer's voice.
 breath:[.256,({pitch,air})=>{
  pitch(175,98,.212,.18,.003,.013,5,1.2)
  air(706,424,.249,.86,0,.015,4,2.8,168)
  air(1462,1078,.202,.36,.002,.012,5,2.04,115)
  air(3188,1944,.152,.29,.004,.008,4,2.4,145)
 }],
 thunder:[1.11,({pitch,air,grains})=>{
  pitch(85,36,1.08,.34,.01,.077,4,.85)
  air(181,46,.983,2.73,0,.06,4,.82,40)
  air(1189,245,.803,.43,.024,.037,5,.68,39)
  grains(9,.52,(t,u,v)=>air(214+230*u,110,.143+.316*v,1.61,t,.023,4,1.2))
 }],
 // Drum and string bank, tuned to A and transposed at playback.
 kick:[.281,({pitch,air})=>{
  pitch(134,45,.248,.93,0,.006,6,.17)
  pitch(802,87,.039,.17,.001)
  air(3035,927,.05,.37)
 }],
 hat:[.167,({air})=>{
  air(8463,4940,.126,.58,0,.0007,6,1.44)
  air(10282,6140,.161,.34,.006,.002,5,1.4)
 }],
 drum:[.512,({pitch,modes,air})=>{
  pitch(137,83,.46,.57,0,.004,5,.49)
  modes(123,[1,1.49,1.91,2.45],.336,.36,.002)
  air(2733,273,.152,1.05)
 }],
 bass:[.625,({pitch})=>{
  for(let j=1;j<7;j++)pitch(j*57,j*55,.6,.61/j,0,.009,3.5+.81*j,.08)
 }],
 string:[.842,({modes,pitch,air})=>{
  modes(220,[1,2.002,3.011,4.01,6.1,7.14],.817,.53,0,.01)
  pitch(448,437,.396,.27,.005,.014,6,.68)
  air(1463,620,.133,.58,.004)
 }],
 pad:[1.91,({pitch,air})=>{
  for(const f of [1,1.014,1.497,2,2.987,4.03])pitch(110*f,110*f,1.87,.24/f,.003,.223,3.8,.11)
  air(810,263,1.82,.16,.013,.172,3,1.94,117)
 }]
}

// Build one layer at a time while the menu is idle. Normal playback can still
// request an uncached sound immediately on older or heavily loaded browsers.
export function warmBank(ctx,sample){
 const idle=globalThis.requestIdleCallback?.bind(globalThis)
 const names=['qin','leaf','exhale','silk','strain','earth','splinter','bough','sub','thud','thunder',...Object.keys(recipes)]
 const queue=[...new Set(names)]
 function schedule(){
  if(!queue.length||ctx.state==='closed')return
  if(idle)idle(render,{timeout:120})
  else setTimeout(render,18)
 }
 function render(){
  if(ctx.state==='closed')return
  sample(queue.shift())
  schedule()
 }
 schedule()
}

// Decaying, decorrelated stereo room impulse with discrete early reflections.
export function roomImpulse(ctx){
 const rate=ctx.sampleRate,ir=ctx.createBuffer(2,Math.ceil(.46*rate),rate)
 const random=randomSource(331)
 for(let channel=0;channel<2;channel++){
  const out=ir.getChannelData(channel)
  let noise=0
  for(let i=Math.floor(.012*rate);i<out.length;i++){
   const t=i/rate
   noise=.69*noise+.31*(random()*2-1)
   out[i]=noise*Math.exp(-t*13.8)*Math.min(1,45*(t-.012))
  }
  for(const x of [.017,.029,.054,.081,.119])out[Math.floor((x+random()*.006)*rate)]+=(channel?1:-1)*2.1*Math.exp(-x*12)
  let energy=0
  for(let i=0;i<out.length;i++)energy+=out[i]*out[i]
  const scale=9/Math.sqrt(energy)
  for(let i=0;i<out.length;i++)out[i]*=scale
 }
 return ir
}
