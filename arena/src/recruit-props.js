import {spotlightProps} from './spotlight-props.js'
// Painted labels are cached independently of the prop instances. All solids
// use triangles in the fight scene so the same shelf also works in Canvas 2D.
import {T,pi,tau,sin,cos,paint,panel,box,cyl,oval,ring,rod,add} from './art.js'
const gold='!#ffd078',pale='!#fff1cd',cyan='!#62ffef',orange='!#ff8830',red='#ae3129',jade='#146a59',wood='#673624',black='#13142a',metal='#52577e',blue='#3b44ad',paper='#f6da9d'
const textures=new Map()
function label(g,txt,x,y,z,w,h,ink='#ffdf98',ground='',font='serif'){
 const key=[txt,ink,ground,font,w/h].join('|')
 if(!textures.has(key))textures.set(key,paint(384,Math.min(512,Math.round(384*h/w)),(c,W,H)=>{
  if(ground){c.fillStyle=ground;c.fillRect(0,0,W,H);c.strokeStyle=ink;c.lineWidth=Math.max(2,H*.023);c.strokeRect(5,5,W-10,H-10)}
  c.fillStyle=ink;c.font='900 '+Math.floor(Math.min(H*.78,W*1.45/txt.length))+'px '+font
  c.textAlign='center';c.textBaseline='middle';c.fillText(txt,W/2,H*.53,W*.93)
 }))
 return panel(g,textures.get(key),x,y,z,w,h,true)
}
const sign=(txt,front,bg,w=.52,h=.29)=>g=>{
 box(g,bg,0,0,0,w+.032,h+.032,.071,.022)
 label(g,txt,0,0,.041,w,h,front,bg,'sans-serif')
}
function scroll(g){
 box(g,paper,0,0,0,.64,.36,.023)
 box(g,red,0,.151,.014,.62,.012,.008)
 box(g,red,0,-.151,.014,.62,.012,.008)
 label(g,'令',0,.001,.02,.25,.243,'#542917')
 for(const s of [-1,1]){
  cyl(g,wood,s*.32,0,0,.034,.034,.45,10)
  for(let i=0;i<3;i++)box(g,jade,s*(.156+i*.046),0,.016,.014,.16+.031*(i%2),.008)
  for(const end of [-1,1])cyl(g,gold,s*.32,.239*end,0,.027,.026,.055,9)
 }
}
function paperShip(g){
 const hull=new T.ExtrudeGeometry(new T.Shape([[-.87,.21],[-.48,-.16],[.49,-.16],[.86,.21],[0,.108]].map(p=>new T.Vector2(...p))),{depth:.38,bevelEnabled:false})
 add(g,hull,wood,0,0,-.19)
 box(g,'#bd772f',0,.15,0,1.49,.046,.46)
 box(g,red,0,-.073,0,1.111,.035,.388)
 rod(g,wood,[-.11,.11,0],[-.11,1.108,0],.025)
 for(let j=0;j<6;j++){
  const v=j/5
  box(g,j%2?paper:'#edbc7d',-.095+.062*sin(pi*v),.265+.128*j,0,.69-.22*v,.132,.068)
  box(g,wood,-.095+.062*sin(pi*v),.326+.128*j,.035,.731-.22*v,.013,.023)
 }
 label(g,'蜀',-.059,.581,.043,.42,.462,'#9a2320')
 box(g,red,.064,1.079,0,.34,.111,.032)
 for(let i=-2;i<=2;i++){
  rod(g,gold,[.245*i,.196,.2],[.245*i-.236,-.047,.49],.013)
  oval(g,paper,.245*i-.236,-.057,.49,.043,.02,.073)
 }
}
function ox(g){
 box(g,wood,0,.45,0,.91,.444,.471,.036)
 for(let j=-1;j<=1;j++)box(g,'#b67040',0,.46+j*.121,.242,.86,.11,.032)
 box(g,wood,.471,.715,0,.28,.411,.346,.038).rotation.z=.46
 box(g,'#ba8251',.625,.622,0,.32,.204,.307,.036)
 for(const s of [-1,1]){
  oval(g,gold,.518,.774,.167*s,.032)
  rod(g,paper,[.441,.842,.104*s],[.573,1.035,.321*s],.052,.009)
  for(const x of [-.289,.289]){
   ring(g,wood,x,.207,s*.258,.187,.042)
   oval(g,gold,x,.207,s*.261,.044)
   for(let j=0;j<4;j++)box(g,'#bd8043',x,.207,s*.267,.354,.019,.024).rotation.z=j*pi/4
  }
 }
 rod(g,wood,[-.438,.606,.02],[-.687,.81,.02],.027)
 box(g,red,-.128,.838,0,.401,.37,.38,.043)
 for(const x of [-.246,-.018])box(g,gold,x,.838,0,.025,.376,.391)
}
function lantern(g){
 cyl(g,'!#ff8a41',0,.012,0,.17,.142,.344,8)
 cyl(g,'!#ffcf66',0,.198,0,.116,.17,.04,8)
 for(const s of [-1,1])cyl(g,red,0,.184*s,0,.124,.129,.036,8)
 for(let j=0;j<8;j++){
  const a=tau*j/8
  rod(g,gold,[.143*cos(a),-.169,.143*sin(a)],[.171*cos(a),.179,.171*sin(a)],.004)
 }
 rod(g,red,[0,-.182,0],[0,-.341,0],.018,.009)
 oval(g,pale,0,-.242,0,.023)
}
function gate(g){
 box(g,'#69463e',0,.134,0,3.44,.264,.93)
 for(const side of [-1,1]){
  for(let i=0;i<2;i++)cyl(g,red,side*(.847+.53*i),1.233,0,.105,.108,2.28)
  for(const y of [.253,.413,2.03,2.22])box(g,gold,side*1.101,y,0,.777,.059,.402)
  box(g,'#954134',side*1.116,1.208,-.14,.693,1.826,.19)
  for(let j=0;j<7;j++)box(g,wood,side*1.116,.524+.227*j,.014,.617,.032,.115)
  for(let j=0;j<5;j++)box(g,'#da985c',side*(.89+j*.114),1.212,.026,.023,1.574,.049)
  rod(g,wood,[side*1.057,2.203,0],[side*1.057,1.795,0],.011)
  oval(g,'!#ff782a',side*1.057,1.723,.222,.142,.219,.136)
 }
 for(const y of [2.27,2.818]){
  const w=y>2.6?1.18:1.84
  box(g,red,0,y,0,w*1.681,.393,.667)
  for(const s of [-1,1]){
   box(g,'#20494b',s*w*.492,y+.244,0,w*1.089,.225,1.11).rotation.z=-s*.146
   rod(g,gold,[0,y+.224,.556],[s*w,y+.093,.55],.023)
   rod(g,jade,[s*w*.769,y+.193,0],[s*(w+.141),y+.372,0],.058,.028)
  }
 }
 label(g,'西 城',0,2.207,.39,.872,.341,'#ffc574','#392421')
}
function lute(g){
 box(g,wood,0,0,0,1.357,.11,.306,.034)
 for(const s of [-1,1])box(g,gold,s*.571,.064,0,.038,.033,.279)
 for(let j=0;j<7;j++)box(g,pale,0,.084,j*.038-.112,1.25,.004,.004)
 for(const s of [-1,1])box(g,wood,s*.541,-.224,0,.081,.409,.227,.02)
}
function pouch(g){
 oval(g,'#c9393d',0,-.018,0,.196,.207,.168)
 cyl(g,red,0,.151,0,.144,.087,.131,12)
 ring(g,gold,0,.112,0,.126,.018,true)
 for(const s of [-1,1])ring(g,gold,s*.065,.138,.123,.05,.009)
 rod(g,gold,[0,.117,.128],[.134,-.214,.17],.009)
 label(g,'锦',0,-.032,.174,.181,.181,'#ffe9ad','#b93230')
}
function stoneSeal(g){
 box(g,jade,0,0,0,.5,.265,.504,.019)
 box(g,red,0,-.161,0,.536,.063,.531,.009)
 box(g,gold,0,-.115,0,.545,.024,.534)
 oval(g,'#279d89',0,.187,0,.132,.124,.122)
 ring(g,gold,0,.246,0,.093,.017)
 label(g,'天  下',0,0,.254,.416,.175,'#fae494','#174437')
}
export const stagePieces={edict:scroll,ship:paperShip,ox,lantern,gate,lute,pouch,signet:stoneSeal,
 argument:sign('理','#572313','#f6d695',.45,.53),reply:sign('据','#572313','#ffdb8e',.45,.53),
 truth:sign('服','#ffffd9','#c33922',.47,.55)}

function ball(g){
 oval(g,'#ff721c',0,0,0,.138)
 for(let j=0;j<3;j++)ring(g,black,0,0,0,.137,.004).rotation.y=j*pi/3
 ring(g,black,0,0,0,.137,.004,true)
}
function rim(g){
 box(g,'#27486b',0,.426,-.412,1.437,.827,.087,.026)
 box(g,'#dbe7f3',0,.427,-.36,1.355,.75,.034)
 box(g,red,0,.306,-.331,.607,.441,.022)
 box(g,pale,0,.306,-.315,.554,.39,.017)
 label(g,'25',0,.345,-.298,.315,.211,'#213358','','sans-serif')
 box(g,orange,0,.038,-.316,.226,.13,.13)
 ring(g,'#f44c1b',0,0,0,.316,.028,true)
 for(let i=0;i<12;i++){
  const a=tau*i/12
  for(let j=0;j<4;j++){
   const b=a+.148*(j%2),c=a+.148*(1-j%2),r=.316-.027*j,t=r-.027
   for(const s of [-1,1]){
    const d=s>0?c:b*2-c
    rod(g,pale,[r*cos(b),-.134*j,r*sin(b)],[t*cos(d),-.134*(j+1),t*sin(d)],.005,.005,4)
   }
  }
 }
 ring(g,pale,0,-.523,0,.205,.006,true)
}
function goalClock(g){
 cyl(g,black,0,0,0,.65,.65,.074,48).rotation.x=pi/2
 ring(g,gold,0,0,.042,.652,.028)
 ring(g,orange,0,0,.045,.529,.006)
 for(let j=0;j<60;j++){
  const a=tau*j/60
  box(g,j%5?orange:pale,.583*cos(a),.583*sin(a),.046,j%5?.037:.105,.012,.014).rotation.z=a
 }
 label(g,'2.5',0,0,.064,.846,.462,'#ffcf50','','sans-serif')
}
function repeat(g){
 box(g,black,0,0,0,1.088,.661,.132,.048)
 box(g,blue,0,.04,.058,1.017,.476,.056,.017)
 box(g,black,0,.047,.087,.847,.244,.024,.021)
 for(const s of [-1,1]){
  ring(g,cyan,s*.264,.052,.106,.089,.013)
  for(let i=0;i<3;i++)box(g,pale,s*.264,.052,.112,.136,.024,.016).rotation.z=pi*i/3
 }
 label(g,'◀◀  REPLAY',0,-.222,.087,.877,.115,'#fff5b6','','sans-serif')
}
function disc(g){
 box(g,black,0,0,0,.468,.054,.47,.021)
 box(g,'!#17dada',0,.031,0,.421,.017,.42,.007)
 box(g,'!#384ac4',0,.041,0,.345,.008,.345)
}
function banner(g){
 box(g,black,0,0,0,1.36,.544,.083,.034)
 label(g,'0:00',0,.008,.048,1.29,.482,'#ff6c44','#221729','monospace')
}
function mug(g){
 cyl(g,paper,0,0,0,.247,.17,.375,28)
 ring(g,pale,0,.186,0,.247,.016,true)
 cyl(g,'#974925',0,.185,0,.242,.24,.014,28)
 for(let i=0;i<7;i++){
  const r=.138-i*.016
  oval(g,'!#fff1d9',0,.193+i*.001,-.084+i*.026,r,.007,.029)
 }
 ring(g,paper,.242,.02,0,.12,.035)
 label(g,'55',0,-.009,.228,.245,.148,'#642e1d','','sans-serif')
 cyl(g,'#b6d2dc',0,-.204,0,.335,.293,.036,24)
}
function keycap(txt,bg,top,w=.58){
 return g=>{
  box(g,black,0,0,0,w+.081,.462,.323,.027)
  box(g,bg,0,.024,.051,w,.404,.297,.032)
  box(g,top,0,.051,.109,w-.043,.38,.221,.028)
  label(g,txt,0,.052,.222,w-.095,.231,'#1a1e43','','sans-serif')
 }
}
function playingCard(g){
 box(g,'#eff8fb',0,0,0,.24,.35,.013,.004)
 label(g,'♥',0,.004,.012,.162,.179,'#de2435')
 for(const s of [-1,1])label(g,'A',-.083*s,.123*s,.012,.052,.06,'#de2435')
 box(g,blue,0,0,-.009,.222,.33,.004)
}
function modem(g){
 box(g,black,0,0,0,.71,.214,.326,.041)
 box(g,metal,0,.032,0,.692,.197,.31,.028)
 for(const s of [-1,1])rod(g,black,[s*.241,.086,-.103],[s*.331,.471,-.105],.022,.018)
 for(let i=-3;i<=3;i++)box(g,i===3?orange:cyan,i*.073,.003,.165,.034,.031,.012)
}
function gift(g){
 cyl(g,'#efe9fc',0,0,0,.193,.18,.721)
 cyl(g,'#d04049',0,.546,0,.017,.193,.376)
 for(let i=0;i<3;i++){
  const a=i*tau/3
  oval(g,'#ef294d',.175*sin(a),-.29,-.175*cos(a),.137,.246,.087).rotation.y=-a
 }
 ring(g,gold,0,.091,.189,.091,.022)
 oval(g,blue,0,.091,.19,.082,.082,.028)
 cyl(g,metal,0,-.398,0,.14,.178,.131)
 label(g,'礼物',0,-.158,.195,.251,.143,'#b21c4c')
}
function keyboard(g){
 box(g,black,0,-.048,0,1.429,.109,.61,.034)
 for(let i=0;i<30;i++)box(g,i===19?orange:i%3?metal:blue,(i%10-4.5)*.135,.045,-.206+Math.floor(i/10)*.131,.115,.111,.113,.008)
 box(g,cyan,0,.051,.201,.715,.121,.13,.015)
}
function parachute(g){
 for(let j=0;j<12;j++){
  const a=tau*j/12
  add(g,new T.SphereGeometry(1,5,9,a,tau/12,0,pi*.459).scale(1.16,.659,1.16),
   [blue,'#fdf1ce',red][j%3])
 }
}
Object.assign(stagePieces,{basket:ball,rim,dial25:goalClock,repeat,disc,banner,
 mug,poker:playingCard,modem,gift,parachute,deck:keyboard,
 times:keycap('×2','#8834a9','!#ff72c2'),space:keycap('SPACE',blue,'!#6ce8ff',1.234),esc:keycap('ESC',red,orange),
 muted:sign('MUTE','#1a234e','#61eeeb',.64,.24),chat:sign('666','#07183a','#84fff9',.54,.243),
 offline:sign('OFFLINE','#fff1d1','#dd3344',.975,.242),link:sign('ON AIR','#ffffed','#b91d44',.853,.27),
 score:sign('+3','#ffdd72','#181f3b',.49,.365),beat:sign('♪','#331c62','#e7cfff',.28,.345)})
Object.assign(stagePieces,spotlightProps(label,sign))
