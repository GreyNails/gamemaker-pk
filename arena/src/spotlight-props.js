// The same little stage sets are batched by Shelf for WebGL and mobile.
// Keep independently animated parts (door, lamp, chick, feet) separate.
import {T,pi,sin,cos,box,cyl,rod,ring,oval,arc,add,seedRandom} from './art.js'
const ink='#171726',plum='#451b21',red='#ac241c',paper='#ffe8ab',brass='#d68a3a',gold='!#ffd66e'
const pine='#23664c',jade='#369c83',wood='#5a291b',cream='#ffefd0',coal='#232638'
function cottage(g){
 const rng=seedRandom(213)
 // Dark inset, paired lattice windows and hand-laid bundles of thatch.
 box(g,'#282024',0,1.04,-.27,2.47,2.08,.21)
 for(const d of [-1,1]){
  const x=d*.94
  box(g,'!#bc7941',x,1.23,-.143,.481,.81,.035)
  for(let i=-2;i<=2;i++)box(g,wood,x+.101*i,1.23,-.097,.027,.839,.052)
  for(let i=-1;i<=1;i++)box(g,wood,x,1.23+.203*i,-.09,.52,.035,.057)
  for(const h of [.78,1.69])box(g,wood,x,h,-.07,.56,.086,.092)
  for(const offset of [.66,1.243]){
   cyl(g,'#763a22',d*offset,1.064,.03,.064,.078,2.104,9)
   for(const h of [.152,1.884])cyl(g,brass,d*offset,h,.03,.087,.087,.074,8)
  }
  for(let j=0;j<3;j++)box(g,'#9d5e2f',x,.19+.203*j,-.095,.48,.187,.064)
 }
 box(g,wood,0,.065,0,2.69,.13,.9)
 box(g,wood,0,1.992,0,2.92,.17,.34)
 box(g,'#a85a27',0,2.36,-.08,2.86,.26,1.39).rotation.x=.473
 for(let i=-29;i<=29;i++){
  const x=i*.051
  const end=1.967+.116*(x/1.5)**2+rng()*.069
  rod(g,['#d08a38','#ffcd70','#bc7c34','#f5b945'][(i+32)%4],[x,2.764,-.561],[x*1.068,end,.715],.048,.061,6)
  if(i%2===0)rod(g,'#c6893b',[x,2.749,-.57],[x*.99,2.327,.223],.041,.068,6)
 }
 for(const y of [2.143,2.379,2.655]){
  const z=.751-(y-2.143)*1.755
  arc(g,'#633924',[[-1.57,y+.085,z],[0,y,z],[1.57,y+.085,z]],.018)
 }
 rod(g,wood,[-1.68,2.79,-.56],[1.68,2.79,-.56],.082)
 for(const x of [-1.4,-.93,-.45,0,.45,.93,1.4])cyl(g,brass,x,2.79,-.56,.092,.092,.045,10).rotation.z=pi/2
 for(const side of [-1,1]){
  for(let j=0;j<2;j++){
   const x=side*(1.38+.2*j),y=1.75-.57*j
   rod(g,pine,[x,0,0],[x+side*.16,y,-.1],.024)
   for(let i=0;i<6;i++){
    const leaf=oval(g,i%2?jade:pine,x+side*(.124+i*.032),y-.126*i,0,.157,.042,.037)
    leaf.rotation.z=side*(.55+i*.42)
   }
  }
 }
}
function door(g){
 for(let i=-3;i<=3;i++)box(g,i%2?'#9c5726':'#b66a32',i*.095,0,0,.092,1.65,.077)
 for(const d of [-1,1]){
  box(g,wood,.341*d,0,.025,.063,1.733,.104)
  box(g,wood,0,.66*d,.046,.703,.106,.095)
  for(const x of [-.269,.269])oval(g,brass,x,d*.66,.11,.023)
 }
 box(g,red,0,.218,.083,.266,.266,.046).rotation.z=pi/4
 ring(g,brass,0,-.091,.173,.087,.019)
 oval(g,gold,0,-.002,.141,.037)
}
function hill(g){
 const r=seedRandom(29)
 cyl(g,'#204d50',0,-.79,0,.534,1.086,1.58,11)
 for(let i=0;i<14;i++){
  const a=i*pi/7,h=.55+.83*r(),x=.82*cos(a),z=.66*sin(a)
  const b=cyl(g,['#316268','#567469','#394d59','#1e4a50'][i%4],x,-1.535+h/2,z,.138,.37,h,6)
  b.rotation.z=.27*cos(a);b.rotation.x=-.267*sin(a)
  cyl(g,i%2?pine:'#59985e',x-.14*h*cos(a),-1.54+h,z-.127*h*sin(a),.131,.162,.047,6)
 }
 cyl(g,'#8f602e',0,-.12,0,.608,.547,.21,9)
 cyl(g,'#74a04e',0,-.04,0,.565,.619,.08,9)
 for(const d of [-1,1]){
  rod(g,wood,[d*.91,-1.09,.02],[d*1.22,-.201,.071],.055,.033)
  for(let i=0;i<3;i++)oval(g,i%2?jade:pine,d*(1.1+i*.1),-.254-.153*i,.04,.29,.122,.161)
 }
}
function boot(g){
 // An oversize stage boot with a red cuff, gilt piping and curled up toe.
 oval(g,'#352136',-.121,.218,0,.494,.191,.236)
 box(g,'#160f24',-.103,.074,0,.96,.101,.443,.031)
 box(g,brass,-.118,.142,0,.948,.041,.453,.014)
 cyl(g,ink,.128,.559,0,.265,.204,.822,14)
 cyl(g,red,.128,.893,0,.302,.289,.234,14)
 for(const y of [.336,.402,.8,1.01])cyl(g,brass,.128,y,0,y>.6?.306:.255,y>.6?.306:.255,.028,14)
 arc(g,brass,[[-.4,.16,.168],[-.595,.228,.126],[-.64,.362,.069]],.039)
}
function lamp(g){
 cyl(g,plum,0,.042,0,.13,.158,.063)
 cyl(g,brass,0,.164,0,.04,.052,.24)
 cyl(g,brass,0,.292,0,.193,.086,.117)
 ring(g,gold,0,.344,0,.186,.012,true)
 for(let i=0;i<5;i++){
  const a=i*pi*.4
  oval(g,red,.143*cos(a),.343,.143*sin(a),.086,.053,.093)
 }
}
function fire(g){
 oval(g,'!#ff7b24',0,.129,0,.103,.151,.099)
 cyl(g,'!#ffac3c',0,.281,0,.003,.097,.274,9).rotation.z=-.23
 oval(g,'!#ffffb6',0,.101,.061,.061,.114,.06)
}
function chick(g){
 // A basketball-sized double takes over the dribble, fringe and all.
 const down='#ffba22',hair='#433630'
 oval(g,down,0,.297,0,.276,.303,.239)
 oval(g,coal,0,.185,0,.283,.19,.244)
 oval(g,down,0,.617,0,.346,.306,.312)
 for(const d of [-1,1]){
  const x=d*.145
  oval(g,ink,x,.604,.286,.058,.075,.039)
  oval(g,'!#fffdee',x-.011,.631,.319,.017)
  oval(g,'#f88a36',d*.217,.546,.219,.062,.026,.041)
  oval(g,'#f8a72c',d*.289,.32,-.016,.105,.204,.122).rotation.z=-d*.702
  oval(g,hair,x,.876,.096,.231,.143,.261).rotation.z=-d*.35
  for(let j=0;j<4;j++)arc(g,j%2?hair:'#695046',[[d*(.023+j*.01),.913,.235-j*.057],
   [d*.165,.924,.336-j*.055],[d*(.303+j*.013),.765,.232-j*.035],[d*.348,.656,.088-j*.026]],.027)
  arc(g,cream,[[d*.192,.41,.144],[d*.121,.31,.209],[d*.111,.161,.243]],.024)
  box(g,brass,d*.111,.23,.23,.065,.037,.036)
 }
 oval(g,'#f36c0b',0,.526,.327,.086,.05,.072)
 oval(g,'#c74710',0,.493,.317,.068,.029,.044)
}
function toes(g){
 oval(g,'#f38320',0,0,0,.085,.064,.102)
 for(let i=-1;i<=1;i++)rod(g,'#ffc041',[0,0,.026],[i*.142,-.01,.226-.041*Math.abs(i)],.056,.028)
}
function buckle(g){
 box(g,ink,0,0,0,.273,.358,.102,.018)
 for(const d of [-1,1]){
  box(g,brass,d*.123,0,.046,.038,.331,.085)
  box(g,gold,0,d*.154,.044,.278,.039,.088)
 }
 box(g,cream,0,0,.062,.181,.221,.044)
 box(g,brass,0,.018,.1,.268,.061,.039)
}
function votes(g){
 box(g,'#212051',0,0,0,1.211,.663,.58,.066)
 box(g,'#b02053',0,.315,0,1.26,.123,.621,.025)
 box(g,ink,0,.383,0,.841,.022,.244,.009)
 for(const d of [-1,1]){
  box(g,'!#ffdf87',0,d*.278,.296,1.14,.032,.019)
  box(g,'!#ff4583',d*.542,0,.286,.038,.533,.015)
  ring(g,'!#ffdf87',d*.414,0,.299,.051,.018)
 }
}
function banner(g){
 cyl(g,wood,0,.652,0,.022,.033,1.41,8)
 oval(g,gold,0,1.391,0,.057)
 rod(g,brass,[-.321,1.288,0],[.321,1.288,0],.029)
 box(g,red,0,.876,.03,.569,.79,.047)
 for(const d of [-1,1])box(g,brass,d*.244,.876,.056,.025,.783,.018)
}
export function spotlightProps(label,sign){
 const flag=(text,color)=>g=>{
  banner(g);label(g,text,0,.898,.067,.445,.546,'#fff1bd',color)
 }
 const board=(text,w,color=plum)=>g=>{
  box(g,wood,0,0,0,w+.126,.428,.088,.019)
  label(g,text,0,0,.051,w,.367,'#ffe6a2',color)
  for(const d of [-1,1])box(g,brass,d*(w*.5+.028),0,.057,.04,.432,.021)
 }
 const stamp=(text,color=red)=>g=>{
  box(g,color,0,0,0,.736,.531,.062,.021)
  label(g,text,0,.001,.039,.705,.499,'#fff2c7',color)
 }
 return {
  ...Object.fromEntries(Array.from({length:6},(_,n)=>['count'+n,sign(n+' 票','#ffe875','#212051',.608,.33)])),
  score5:sign('+5','#ffe875','#212051',.63,.38),
  cottage,door,hill,chick,toes,buckle,lamp,candle:fire,
  general:g=>{boot(g);label(g,'魏延',.131,.893,.309,.387,.181,'#ffefac','#9a2921')},
  visit1:board('一顾 · 不在',1.31),visit2:board('二顾 · 还没回',1.58),visit3:board('三顾 · 出山',1.31,'#10604f'),
  nap:sign('Z','#ffefbf','#20323d',.225,.243),
  tent:flag('马谡',red),hillSign:board('街 亭',.82),dry:stamp('断水'),higher:board('必有高论',1.118),
  never:stamp('从未','#245747'),thus:stamp('如此','#245747'),brazen:stamp('厚颜'),shame:stamp('无耻'),verdict:board('无耻之人',1.457,red),
  poll:g=>{votes(g);label(g,'投票箱',0,-.012,.305,.654,.287,'#ffefa3','#212051','sans-serif')},
  ticket:sign('KUN','#241637','#ffd26a',.389,.189),
  neon:sign('MUSIC','#ffc8f9','#30184a',1.41,.417),
 }
}
