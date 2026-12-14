// Original set dressing. Re-use each prop between takes, including the
// articulated parts; no scene graphs or GPU materials are created per frame.
import {T,pi,tau,sin,cos,paint,panel,add,group,box,cyl,oval,ring,rod,arc,batch,seedRandom} from './art.js'
const gold='!#ffce72',ivory='!#fff4d3',jade='#28766a',wood='#692221',black='#211524',wine='#ac2333'
const V=T.Vector3,vec=(...a)=>new V(...a),random=seedRandom(1069)
function enamel(color,metalness=.2,roughness=.28){
 return new T.MeshStandardMaterial({color,metalness,roughness})
}
function logo(p,text,x,y,z,w,h,bg,ink,font='Noto Serif CJK SC'){
 const tex=paint(512,256,c=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,512,256)}
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  c.font='900 191px "'+font+'",serif';c.fillText(text,256,119,482)
 })
 return panel(p,tex,x,y,z,w,h,true)
}
function plate(p,shape,color,x,y,z,thick=.03,r=.007){
 const g=new T.ExtrudeGeometry(shape,{depth:thick,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:r,bevelThickness:r,curveSegments:13})
 return add(p,g,color,x,y,z)
}
function blossom(c,x,y,r,col,n=5){
 c.save();c.translate(x,y);c.fillStyle=col
 for(let i=0;i<n;i++){
  c.rotate(tau/n);c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-r*.94,-r*.52,-r*.19,-r*1.45,0,-r*.85)
  c.bezierCurveTo(r*.34,-r*1.32,r*.79,-r*.26,0,0);c.fill()
 }
 c.fillStyle='#ffc969';c.beginPath();c.arc(0,0,.186*r,0,tau);c.fill();c.restore()
}
// Ink wash at different scales on the screen and on the blue-and-white glaze.
function silk(width,height,blue=false){
 return paint(width,height,(c,w,h)=>{
  const rnd=seedRandom(blue?247:83)
  const g=c.createLinearGradient(0,h,0,0)
  g.addColorStop(0,blue?'#a2e0e2':'#91ccc1');g.addColorStop(.64,blue?'#f6ffff':'#ffefc7');g.addColorStop(1,blue?'#d1f6fe':'#e9b672')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle=blue?'#e6fff0':'#d7442f';c.beginPath();c.arc(w*.662,h*.26,h*.135,0,tau);c.fill()
  for(let j=0;j<6;j++){
   c.fillStyle=blue?'#1445aa26':'#14374924';c.beginPath();c.moveTo(0,h)
   for(let i=0;i<=w;i+=3){
    const u=i/w
    c.lineTo(i,h*(.558+.068*j+cos(u*14+j)*.112+sin(19*u+j*.3)*.05+.016*sin(73*u)+.009*rnd()))
   }
   c.lineTo(w,h);c.fill()
  }
  function twig(x,y,ang,n,sw){
   for(let j=0;j<n;j++){
    const q=sw*(1-j/n),l=(.6+rnd()*.69)*h*.041
    const a=x+cos(ang)*l,b=y+sin(ang)*l
    c.strokeStyle=blue?'#133585':'#382226';c.lineCap='round';c.lineWidth=q+.6
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
    ang+=.46*(rnd()-.51)
    if(j%4===2&&sw>3)twig(a,b,ang+(rnd()>.5?1:-1)*(.56+rnd()),Math.ceil(n*.42),q*.42)
    if(q<5&&rnd()<.87)blossom(c,a,b,h*(.007+.031*rnd()),blue?['#2a59ab','#3774c5','#68accb'][j%3]:['#ff6755','#bc2133','#fff4ce'][j%3])
    x=a;y=b
   }
  }
  twig(-4,h*.86,-.67,32,h*.047);twig(w,h*.57,pi+.79,21,h*.031)
  for(let i=0;i<70;i++)blossom(c,rnd()*w,rnd()*h,rnd()*h*.011,blue?'#144ec0':'#ff8971')
  for(let i=0;i<56;i++){
   c.fillStyle=blue?'#2556ac':'#99412d'
   c.fillRect(i*w/56,0,w/100,h*.024);c.fillRect(i*w/56,h*.96,w/100,h*.04)
  }
 })
}
function pot(g){
 const body=new T.MeshStandardMaterial({map:silk(1024,256,true),roughness:.24,metalness:.1,side:T.DoubleSide})
 add(g,new T.CylinderGeometry(.736,.494,.83,72,1,true),body,0,.527,0)
 cyl(g,'#123456',0,.119,0,.505,.477,.194,54)
 cyl(g,'#371e32',0,.186,0,.49,.49,.07,48)
 for(const [y,r,w,c] of [[.13,.495,.032,gold],[.147,.494,.016,ivory],[.225,.525,.014,'#284472'],[.811,.696,.017,'#2b559c'],[.91,.728,.026,gold],[.962,.742,.054,'#e0fef3'],[1.02,.742,.014,gold]]){
  ring(g,c,0,y,0,r,w,true)
 }
 for(const dir of [-1,1]){
  const h=ring(g,gold,dir*.716,.716,0,.142,.032)
  h.scale.y=1.42;oval(g,jade,dir*.755,.706,0,.072,.061,.125)
  for(let i=0;i<7;i++)oval(g,i%2?gold:'#e8545b',dir*.791,.551-.052*i,0,.028)
 }
}
function screenLeaf(g){
 box(g,wood,0,1.06,0,.796,2.04,.052,.028)
 panel(g,silk(512,1024),0,1.15,.032,.704,1.616,false)
 for(const d of [-1,1]){
  box(g,gold,.373*d,1.047,.032,.014,2.058,.013)
  box(g,'#4c182b',.302*d,.166,.008,.086,.32,.073)
  for(let i=0;i<2;i++)cyl(g,gold,d*.392,.481+i*1.18,0,.03,.03,.159,12)
  for(let i=0;i<4;i++){
   box(g,wood,d*(.06+i*.078),1.722,.043,.012,.477,.009)
   box(g,gold,d*(.061+i*.078),.196,.039,.081,.081,.017).rotation.z=pi/4
  }
 }
 for(const y of [.092,.309,1.481,1.822,1.971,2.058])box(g,gold,0,y,.053,.716,.015,.016)
 rod(g,wood,[-.15,2.084,0],[.15,2.084,0],.029)
 oval(g,gold,0,2.109,.017,.054,.074,.041)
}
function seal(g){
 const lacquer=enamel('#c71628',.33,.24)
 box(g,lacquer,0,.294,0,1.18,.596,1.07,.074)
 for(const h of [.057,.134,.504,.603]){
  box(g,gold,0,h,0,1.204,.029,1.09,.013)
 }
 cyl(g,jade,0,.68,0,.302,.407,.19,32)
 ring(g,gold,0,.954,0,.297,.064)
 ring(g,'#6cfee5',0,.954,0,.239,.026)
 for(let i=0;i<8;i++){
  const a=i*pi/4
  oval(g,gold,sin(a)*.42,.644,cos(a)*.42,.049,.094,.048)
 }
 logo(g,'有 理',0,.329,.547,.929,.402,null,'#fff1a9')
 for(let i=0;i<5;i++)box(g,'#ff7634',0,.153,-.38+i*.19,1.013,.024,.019)
}
function brush(g){
 const a=enamel('#7e3423',.21,.34)
 cyl(g,a,0,.09,0,.035,.054,1.084,16)
 for(const y of [-.47,-.413,-.356,.59,.639])cyl(g,gold,0,y,0,.056,.056,.027,18)
 cyl(g,'#fffaea',0,-.578,0,.052,.088,.163,21)
 cyl(g,'#202036',0,-.759,0,.089,.002,.209,21)
 ring(g,gold,0,.69,0,.041,.012)
 for(let j=0;j<11;j++)rod(g,j%3?wine:gold,[.016,.73,0],[.14+sin(j*1.49)*.068,.41,.051*cos(j*1.35)],.008,.003)
}
function leafFan(g){
 const shape=new T.Shape()
 shape.moveTo(-.119,.528);shape.bezierCurveTo(-.196,.711,-.093,.965,0,1.167)
 shape.bezierCurveTo(.169,.909,.161,.651,.117,.528);shape.lineTo(.019,.106);shape.lineTo(-.019,.106)
 const m=new T.MeshStandardMaterial({color:'#ffb6ae',side:T.DoubleSide,roughness:.79})
 add(g,new T.ShapeGeometry(shape),m)
 rod(g,gold,[0,0,.012],[0,1.147,.012],.023,.007)
 for(const d of [-1,1])for(let i=0;i<8;i++){
  const y=.451+i*.071
  rod(g,ivory,[0,y,.012],[d*(.103-i*.004),y+.071,.012],.005,.002,5)
 }
 oval(g,'#ec3b51',0,.388,.017,.039,.069,.027)
}
function tear(g){
 const geo=new T.SphereGeometry(1,38,24),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),k=.8-.31*y
  p.setXYZ(i,p.getX(i)*k,y+.48*max(0,y)**3,p.getZ(i)*k)
 }
 geo.computeVertexNormals()
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{u:{value:0}},
  vertexShader:`varying vec3 v,n,m;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;m=position;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 v,n,m;uniform float u;
   void main(){
    vec3 N=normalize(n),V=normalize(v);
    float f=pow(1.-max(dot(N,V),0.),1.65);
    float w=abs(sin(m.y*8.+u*3.1+sin(m.x*7.+u*2.)+sin(m.z*5.-u*3.)));
    float b=pow(max(0.,dot(N,normalize(vec3(-.68,.72,.44)))),21.);
    vec3 c=mix(vec3(.015,.18,.57),vec3(.066,.98,1.),f+.18*w)+b+f*.54;
    gl_FragColor=vec4(c,clamp(.11+.79*f+.35*b+.12*pow(w,9.),.0,.92));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 g.water=add(g,geo,m);g.water.renderOrder=2
}
const {max}=Math
function bass(g){
 const s=new T.Shape()
 s.moveTo(.231,-.008);s.bezierCurveTo(.084,-.04,.26,-.092,.171,-.134)
 s.bezierCurveTo(.04,-.118,.081,-.083,-.102,-.171)
 s.bezierCurveTo(-.387,-.258,-.406,.189,-.164,.172)
 s.bezierCurveTo(-.093,.175,-.011,.097,.15,.16)
 s.bezierCurveTo(.325,.258,.373,.174,.212,.108)
 s.bezierCurveTo(.048,.06,.077,.004,.231,-.008)
 plate(g,s,enamel('#731127',.36,.22),0,0,-.039,.066,.012)
 plate(g,s,'#db2a3c',0,0,.029,.003,.002)
 const pick=new T.Shape()
 pick.moveTo(-.187,.032);pick.bezierCurveTo(-.08,.037,.051,.172,.091,.075)
 pick.bezierCurveTo(.056,-.13,.036,-.063,-.179,-.12);pick.lineTo(-.187,.032)
 plate(g,pick,'#24142b',0,0,.036,.005,.002)
 box(g,'#804327',.474,.022,.003,.851,.087,.062,.009)
 box(g,'#211631',.48,.022,.043,.865,.076,.026,.003)
 for(let j=0;j<19;j++){
  const x=.074+.829*(Math.exp(j/26)-1)
  box(g,'#fff4bc',x,.022,.058,.0027,.074,.007)
  if(j%3===1)oval(g,ivory,x+.014,.022,.061,.005)
 }
 for(let k=0;k<3;k++)box(g,k===0?'#d7c1ae':'#130f21',-.211+k*.088,.019,.051,.041,.12,.014,.004)
 box(g,wine,.986,.032,.009,.251,.114,.04,.029).rotation.z=.091
 for(let j=0;j<4;j++){
  const y=-.008+j*.019
  rod(g,j===0?'!#fe82ff':ivory,[-.224,y,.066],[.918+j*.049,y,.066],.0017+.00032*j)
  rod(g,gold,[.918+j*.049,y,.066],[.918+j*.049,.123,.059],.006)
  oval(g,ivory,.918+j*.049,.123,.039,.018,.026,.011)
  oval(g,gold,-.219+.058*j,-.088+.008*j,.063,.014,.014,.01)
 }
 const logo=ring(g,gold,-.236,.098,.047,.037,.006)
 logo.scale.y=.92
 oval(g,black,-.224,.105,.055,.026,.029,.004)
}
function speaker(g){
 box(g,'#17102c',0,.93,0,.88,1.86,.58,.064)
 for(const r of [-1,1])box(g,'!#b372fb',r*.392,.93,.299,.011,1.67,.016)
 for(let j=0;j<2;j++){
  const y=.527+j*.804
  for(const [r,c] of [[.341,'#936082'],[.306,'!#de5fe9'],[.277,'#251734'],[.105,'#b6a5be']])ring(g,c,0,y,.293,r,.018)
  oval(g,'#191620',0,y,.293,.29,.29,.045)
  oval(g,'#643495',0,y,.317,.107,.107,.054)
 }
 for(let i=0;i<5;i++)oval(g,i===0?'!#ff3d69':gold,-.277+.141*i,1.769,.305,.023)
}
function credit(g){
 const disk=enamel('#ffae37',.4,.245)
 cyl(g,disk,0,0,0,.416,.416,.094,48).rotation.x=pi*.5
 for(const d of [-1,1]){
  ring(g,gold,0,0,d*.048,.399,.025)
  ring(g,ivory,0,0,d*.052,.328,.009)
  box(g,'#b55324',.015,0,d*.052,.093,.386,.034,.018)
  box(g,ivory,0,0,d*.073,.084,.38,.028,.014)
  box(g,ivory,-.049,.124,d*.073,.074,.087,.026,.006).rotation.z=.61
  box(g,ivory,0,-.186,d*.073,.23,.038,.024,.01)
 }
 for(let j=0;j<36;j++){
  const a=tau*j/36
  box(g,'#d3782c',.417*sin(a),.417*cos(a),0,.024,.014,.084).rotation.z=-a
 }
}
function cabinet(g){
 const violet='!#d569ff',ruby='!#ff3366'
 box(g,'#221331',0,1.18,0,1.266,2.32,.73,.068)
 for(const d of [-1,1]){
  box(g,'#962152',.63*d,1.19,.086,.095,2.41,1.01,.032)
  box(g,violet,.648*d,1.19,.59,.025,2.39,.042)
  box(g,gold,.66*d,2.25,.563,.04,.285,.056)
 }
 box(g,black,0,2.156,.48,1.18,.334,.29,.042)
 logo(g,'1 UP',0,2.152,.631,1.14,.34,'#451851','#fff975','Arial')
 box(g,'#080c1c',0,1.525,.453,1.164,1.059,.174,.07)
 box(g,'!#252652',0,1.532,.521,1.048,.924,.077,.071)
 const screen=paint(512,448,(c,w,h)=>{
  c.fillStyle='#1e1643';c.fillRect(0,0,w,h)
  for(let i=0;i<72;i++){c.fillStyle=i%2?'#f7a9c5':'#afffff';c.fillRect(random()*w,random()*h,4,4)}
  c.fillStyle='#a03bea';c.beginPath();c.arc(256,206,174,0,tau);c.fill()
  c.fillStyle='#f8d444';c.font='900 149px monospace';c.textAlign='center';c.fillText('+7',256,238)
  c.fillStyle='#fff';c.font='bold 45px monospace';c.fillText('CONTINUE?',256,313)
  for(let y=0;y<h;y+=6){c.fillStyle='#0003';c.fillRect(0,y,w,2)}
 })
 panel(g,screen,0,1.54,.571,1.011,.89,false)
 box(g,'#301a45',0,.913,.49,1.34,.191,.542,.053)
 box(g,ruby,0,.89,.764,1.295,.031,.016)
 rod(g,'#e5cfc7',[-.336,.991,.576],[-.341,1.12,.691],.026)
 oval(g,ruby,-.341,1.12,.691,.058)
 for(let i=0;i<3;i++)cyl(g,[ruby,gold,violet][i],.14+i*.135,1.018,.661,.046,.046,.034,14)
 box(g,black,0,.438,.366,.492,.531,.119,.039)
 box(g,gold,0,.536,.427,.231,.127,.043,.015)
 box(g,black,0,.536,.45,.162,.032,.009)
}
function chair(g){
 const seat='#992032'
 cyl(g,'#8a92a5',0,.062,0,.29,.47,.124,30)
 cyl(g,'#d6b788',0,.283,0,.09,.09,.468,24)
 box(g,seat,0,.548,0,.91,.158,.67,.074)
 box(g,seat,0,.927,-.273,.87,.783,.181,.084).rotation.x=-.09
 for(const d of [-1,1]){
  box(g,'#cbc2c9',.417*d,.7,.06,.049,.338,.05)
  box(g,black,.417*d,.872,.034,.126,.083,.467,.029)
  for(let i=0;i<4;i++)oval(g,gold,.36*d,.65+i*.167,-.195,.023)
 }
}
function pole(g){
 const tex=paint(256,512,(c,w,h)=>{
  c.fillStyle='#ffe2b7';c.fillRect(0,0,w,h)
  for(let j=-3;j<6;j++){
   c.fillStyle=j%2?'#d52947':'#2158be';c.beginPath();c.moveTo(0,128*j)
   c.lineTo(256,128*j+256);c.lineTo(256,128*j+314);c.lineTo(0,128*j+58);c.fill()
  }
 })
 cyl(g,new T.MeshStandardMaterial({map:tex}),0,1.17,0,.15,.15,1.31,36)
 for(const y of [.47,1.86]){
  cyl(g,'#ba9762',0,y,0,.196,.196,.16,26)
  ring(g,gold,0,y,0,.2,.015,true)
 }
 cyl(g,'#50475a',0,.2,0,.079,.127,.421)
 oval(g,ivory,0,2.07,0,.21)
}
function comb(g){
 box(g,wine,0,.012,0,.81,.097,.065,.032)
 box(g,gold,.06,.024,.038,.626,.016,.012)
 for(let j=0;j<21;j++)rod(g,ivory,[-.09+j*.023,-.012,0],[-.09+j*.023,-.224,0],.0091,.0038,6)
}
function dryer(g){
 cyl(g,'#aa123f',0,0,0,.095,.139,.427,24).rotation.z=-pi/2
 cyl(g,black,.248,0,0,.064,.094,.16,24).rotation.z=-pi/2
 oval(g,'#d63551',-.215,0,0,.107,.142,.139)
 box(g,'#541424',-.119,-.154,0,.099,.303,.113,.028).rotation.z=-.18
 for(const x of [-.18,.16,.291])ring(g,gold,x,0,0,x<0?.143:x<.2?.109:.08,.011).rotation.y=pi/2
}
function fringe(g){
 oval(g,'#8b061e',0,.074,-.014,.204,.138,.183)
 for(let i=0;i<16;i++){
  const a=i/15,x=cos(a*pi)*.184,z=sin(a*pi)*.154
  const tip=[x-.104,-.06-.194*sin(a*pi),z+.042]
  const start=[x*.52+.049,.148,z*.37]
  rod(g,['#a70e18','#e32729','#b30c32','#8f0921'][i%4],start,tip,.066,.004,9)
  arc(g,'#fe492d',[start,[x,.082,z+.01],tip],.0051)
 }
}
function sauce(g){
 const yellow='#ffdf75',red='#ee4c37'
 const glaze=enamel('#ffe692',.04,.21)
 cyl(g,glaze,0,0,0,.303,.295,.82,42)
 oval(g,glaze,0,.391,0,.305,.186,.305)
 oval(g,glaze,0,-.408,0,.296,.085,.296)
 cyl(g,red,0,.565,0,.146,.165,.219,32)
 cyl(g,yellow,0,.739,0,.052,.105,.182,24)
 for(const [y,r] of [[-.395,.297],[-.311,.296],[.311,.303],[.626,.153]])ring(g,gold,0,y,0,r,.014,true)
 const label=paint(768,256,(c,w,h)=>{
  c.fillStyle='#b72f2d';c.fillRect(0,0,w,h)
  for(let i=0;i<10;i++){blossom(c,i*86,35,26,'#fff0ad');blossom(c,i*86,238,21,'#f78e4b')}
  c.fillStyle='#fff8b0';c.textAlign='center';c.font='900 90px Arial'
  c.fillText('MAYO',w/2,148)
  c.font='bold 39px Arial';c.fillText('♪   100 %   ♪',w/2,203)
  c.font='900 98px Arial';c.fillText('♪',155,173);c.fillText('♫',624,173)
 })
 cyl(g,new T.MeshStandardMaterial({map:label,roughness:.53}),0,0,0,.314,.306,.564,42).rotation.y=pi
}
function wallet(g){
 box(g,'#582428',0,0,0,.943,1.47,.124,.06)
 box(g,'#934033',0,0,.066,.873,1.395,.061,.039)
 box(g,'#72332e',0,-.021,.099,.812,1.276,.049,.04)
 box(g,'#69dba6',0,.346,.132,.682,.483,.028,.02).rotation.z=-.043
 box(g,'#fff2bd',0,.193,.153,.697,.465,.032,.029).rotation.z=.069
 logo(g,'VIP',0,.278,.174,.549,.19,null,'#943222','Arial')
 box(g,'#a7573b',0,-.205,.171,.78,.702,.043,.021)
 for(let j=0;j<5;j++){
  box(g,'#6f3524',0,.067-j*.114,.2,.616,.012,.02)
 }
 for(let i=0;i<16;i++)for(const d of [-1,1]){
  box(g,gold,.419*d,-.648+i*.086,.104,.008,.045,.008)
 }
 oval(g,gold,0,-.592,.173,.085,.085,.021)
}
function note(g){
 box(g,'#47a879',0,0,0,.422,.224,.008,.004)
 box(g,'#96faba',0,0,.006,.384,.185,.004)
 for(const d of [-1,1])ring(g,'#247653',.143*d,0,.012,.032,.008)
 logo(g,'★',0,0,.015,.186,.18,null,'#116f43','Arial')
}
function brain(g){
 for(const d of [-1,1]){
  const p=group(g,.137*d,0,0)
  oval(p,'#cf446b',0,0,0,.182,.241,.283)
  for(let i=0;i<10;i++){
   const a=i*tau/10
   oval(p,i%2?'#ff92a7':'#fa7696',.047*d,.16*sin(a),.205*cos(a),.144,.112,.122)
   oval(p,i%2?'#ff8891':'#f67089',.142*d,.091*cos(a),.135*sin(a),.06,.09,.098)
  }
  for(let i=0;i<4;i++){
   const x=d*.035
   arc(p,'#fda6ad',[[x,.262,-.133+i*.093],[x+.088*d,.198,-.121+i*.106],[x+.153*d,.116,-.144+i*.116],[x+.154*d,.052,-.164+i*.094]],.026)
  }
 }
 oval(g,'#f45672',.033,-.241,-.061,.083,.128,.14)
}
function network(g){
 // Bag viewed slightly from above. Longitudinal and diagonal cords meet
 // along a curved bottom, leaving the caught fighter readable.
 ring(g,gold,0,0,0,.726,.036,true)
 ring(g,'#754138',0,-.05,0,.72,.024,true)
 for(let i=0;i<14;i++){
  const a=i*tau/14
  for(const d of [-1,1]){
   const pts=Array.from({length:8},(_,j)=>{
    const t=j/7,r=.72*(1-t**2*.89),q=a+t*d*1.43
    return [cos(q)*r,-.017-t*1.15,sin(q)*r]
   })
   arc(g,'#e4f4d3',pts,.0067)
  }
 }
 ring(g,gold,0,-1.16,0,.08,.01,true)
}
function jelly(g){
 const bell=new T.MeshStandardMaterial({color:'#fd569c',emissive:'#b51a5b',transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide})
 add(g,new T.SphereGeometry(.34,32,13,0,tau,0,pi*.5),bell)
 ring(g,'!#ff9eeb',0,0,0,.338,.022,true)
 for(let i=0;i<7;i++){
  const a=i*tau/7
  oval(g,'!#feabd0',.236*sin(a),.221,.236*cos(a),.047,.041,.063)
  arc(g,i%2?'#ff43a0':'!#ffc3ed',Array.from({length:10},(_,j)=>[.229*sin(a)+.048*cos(a+j*.78),-.058*j,.218*cos(a)+.06*sin(j*.97+a)]),.016)
 }
}
function receiver(g){
 const red=enamel('#d41626',.17,.18)
 arc(g,red,[[-.48,-.057,0],[-.367,.047,0],[0,.087,0],[.378,.052,0],[.485,-.052,0]],.086)
 box(g,red,0,.087,0,.59,.118,.139,.04)
 for(const d of [-1,1]){
  const p=group(g,.473*d,-.082,0)
  p.rotation.z=-d*.38
  cyl(p,red,0,0,0,.103,.166,.202,24)
  oval(p,red,0,.071,0,.116,.093,.124)
  cyl(p,'#3a1d3a',0,-.121,0,.166,.152,.058,24)
  ring(p,gold,0,-.087,0,.166,.014,true)
  for(let j=0;j<7;j++)oval(p,'#aa5865',cos(j*tau/7)*.094,-.152,sin(j*tau/7)*.094,.018)
 }
}
function telephone(g){
 const red=enamel('#e11b37',.16,.19)
 box(g,red,0,.196,0,1.24,.384,.844,.112)
 const p=group(g,0,.414,-.047)
 p.rotation.x=-.31
 box(p,red,0,-.002,0,1.067,.31,.687,.083)
 const r=group(p,0,.162,.022)
 cyl(r,black,0,0,0,.301,.301,.032,32)
 ring(r,gold,0,.014,0,.301,.016,true)
 cyl(r,'#ffd5a9',0,.016,0,.128,.128,.051,26)
 for(let j=0;j<10;j++)oval(r,ivory,.219*cos(j*tau/10),.018,.219*sin(j*tau/10),.046,.015,.046)
 for(const d of [-1,1]){
  box(g,red,d*.363,.57,-.268,.128,.338,.159,.047)
  box(g,black,d*.363,.74,-.265,.084,.068,.107,.031)
 }
 logo(g,'★ LINE',0,.225,.431,.681,.149,null,'#ffe885','Arial')
}
function bicep(g){
 oval(g,'#eb8b58',.245,.174,0,.29,.18,.154)
 oval(g,'#fda670',.503,.102,0,.179,.122,.115)
 rod(g,'#f59064',[.594,.086,0],[.672,.488,0],.112,.079)
 oval(g,'#fe996e',.632,.515,0,.116,.11,.111)
 ring(g,gold,.664,.415,0,.084,.018,true)
}
// Smooth custom curves are used for the telephone cord, the cloth tie,
// and the net handle. All vertices update in place.
function cable(g){
 const n=164,w=7,buf=new T.BufferGeometry()
 const pts=new T.BufferAttribute(new Float32Array((n+1)*w*3),3).setUsage(T.DynamicDrawUsage)
 const normals=new T.BufferAttribute(new Float32Array(pts.array.length),3).setUsage(T.DynamicDrawUsage)
 const index=[]
 for(let i=0;i<n;i++)for(let j=0;j<w;j++){
  const a=i*w+j,b=i*w+(j+1)%w
  index.push(a,a+w,b,b,a+w,b+w)
 }
 buf.setIndex(index);buf.setAttribute('position',pts);buf.setAttribute('normal',normals)
 const m=add(g,buf,new T.MeshStandardMaterial({color:'#77192d',side:T.DoubleSide}))
 m.frustumCulled=false
 const axis=vec(),a=vec(),b=vec(),u=vec(),v=vec()
 g.mapCurve=(fn,r,col,wide=1)=>{
  m.material.color.set(col)
  v.set(0,0,1)
  fn(0,a)
  for(let i=0;i<=n;i++){
   if(i<n){fn((i+1)/n,b);axis.subVectors(b,a).normalize()}
   u.crossVectors(axis,v)
   if(u.lengthSq()<.02)u.crossVectors(axis,vec(0,1,0))
   u.normalize();v.crossVectors(u,axis).normalize()
   for(let j=0;j<w;j++){
    const x=cos(tau*j/w),y=sin(tau*j/w)
    const k=i*w+j
    pts.setXYZ(k,a.x+r*(x*u.x*wide+y*v.x),a.y+r*(x*u.y*wide+y*v.y),a.z+r*(x*u.z*wide+y*v.z))
    normals.setXYZ(k,x*u.x+y*v.x,x*u.y+y*v.y,x*u.z+y*v.z)
   }
   a.copy(b)
  }
  pts.needsUpdate=normals.needsUpdate=true
 }
}
function cloud(g){
 // Five interlocking cloud scrolls with brass outlines and thread tassels.
 const shell=paint(768,336,(ctx,w,h)=>{
  const gradient=ctx.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.44,'#fff1dd')
  gradient.addColorStop(.79,'#f9b4be');gradient.addColorStop(1,'#c3467d')
  const curve=new Path2D('M 8 224 C 127 179 121 110 217 128 C 245 9 495 -28 519 111 C 608 66 685 163 641 206 Q 698 211 757 153 C 750 281 623 305 531 271 C 427 375 231 334 200 262 C 115 300 54 277 8 224Z')
  ctx.fillStyle=gradient;ctx.fill(curve);ctx.lineWidth=12;ctx.strokeStyle='#be723a';ctx.stroke(curve)
  ctx.strokeStyle='#ffe3a4';ctx.lineWidth=6;ctx.stroke(curve)
  for(const [x,y,r] of [[349,142,94],[548,186,68],[219,198,44],[435,245,48]]){
   ctx.beginPath()
   for(let i=0;i<81;i++){
    const theta=i*.145,radius=(i/80)*r
    ctx.lineTo(x+radius*cos(theta),y+radius*sin(theta)*.84)
   }
   ctx.strokeStyle='#da8d55';ctx.lineWidth=7;ctx.stroke()
   ctx.strokeStyle='#fff7db';ctx.lineWidth=3.5;ctx.stroke()
  }
 })
 panel(g,shell,0,.013,.28,1.87,.691)
 for(let j=0;j<7;j++){
  const t=j/6
  oval(g,j%2?'#f1b0c2':'#ffe1cf',1.23*t-.6,.013-.084*cos(t*pi*3),0,.28,.14,.36)
 }
 for(const dir of [-1,1]){
  rod(g,gold,[dir*.59,-.053,0],[dir*.59,-.38,0],.008)
  oval(g,wine,dir*.59,-.38,0,.043,.069,.043)
  cyl(g,'#ec525b',dir*.59,-.52,0,.027,.058,.19)
  ring(g,gold,dir*.59,-.434,0,.038,.009,true)
 }
}
function exam(g){
 const linen='#136c68'
 box(g,linen,0,0,0,1.61,1.12,.145,.059)
 box(g,'#ffecc0',0,0,.058,1.54,1.04,.088,.029)
 box(g,linen,0,0,.119,1.6,1.12,.048,.028)
 const cover=paint(768,512,(c,w,h)=>{
  c.fillStyle='#0e605a';c.fillRect(0,0,w,h);c.strokeStyle='#8fc4ab';c.lineWidth=2
  for(let i=0;i<w;i+=48){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
  for(let i=0;i<h;i+=48){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
  c.fillStyle='#0a4f50';c.fillRect(84,118,612,219)
  c.strokeStyle='#f6d481';c.lineWidth=9;c.strokeRect(11,11,746,490);c.lineWidth=3;c.strokeRect(26,26,716,460)
  c.fillStyle='#ffefbb';c.textAlign='center';c.font='900 121px "Noto Serif CJK SC",serif';c.fillText('海 星 高 数',390,264,527)
  c.font='bold 49px Georgia';c.fillText('π  =  ★',397,414)
 })
 panel(g,cover,0,0,.148,1.574,1.09,false)
 for(let i=0;i<7;i++)ring(g,gold,-.79,(i-3)*.135,.034,.151,.023).rotation.x=pi/2
 for(const x of [-.68,.68])for(const y of [-.481,.481])oval(g,gold,x,y,.164,.023,.023,.015)
}
function paper(g){
 const page=paint(384,512,(c,w,h)=>{
  c.fillStyle='#ffefcf';c.fillRect(0,0,w,h)
  c.fillStyle='#153d43';c.font='900 47px "Noto Serif CJK SC",serif';c.fillText('随 堂 测 验',36,74,298)
  for(let i=0;i<8;i++)c.fillRect(37,108+i*44,i%3?279:192,5)
  c.strokeStyle='#d42d3f';c.lineWidth=14
  c.beginPath();c.ellipse(244,244,82,116,.23,0,tau);c.stroke()
 })
 panel(g,page,0,0,0,.38,.516,false)
}
function ballot(g){
 const frame=new T.Shape()
 frame.moveTo(-.266,-.169);frame.lineTo(-.093,-.169);frame.lineTo(-.132,-.293)
 frame.lineTo(.036,-.169);frame.lineTo(.266,-.169)
 frame.quadraticCurveTo(.314,-.169,.314,-.119);frame.lineTo(.314,.119)
 frame.quadraticCurveTo(.314,.169,.266,.169);frame.lineTo(-.266,.169)
 frame.quadraticCurveTo(-.314,.169,-.314,.119);frame.lineTo(-.314,-.119)
 frame.quadraticCurveTo(-.314,-.169,-.266,-.169)
 plate(g,frame,'#710935',0,0,-.031,.031,.019)
 plate(g,frame,ivory,0,0,.021,.017,.004)
 logo(g,'同意',0,-.011,.047,.48,.257,null,'#b3183b')
}
function streamer(g){
 // A curved strip, with gold-woven edges and a scalloped tail. Use the
 // tangent along the drape and a rotating cross-section for the fabric.
 const rows=61,cols=7,geo=new T.PlaneGeometry(1,1,cols-1,rows-1)
 const paintBand=reddish=>paint(256,1024,(c,w,h)=>{
  const gradient=c.createLinearGradient(0,0,w,0)
  for(const [j,red,white] of [[0,'#860f2b','#ecbb85'],[.27,'#e63a52','#fde3bb'],[.48,'#ffa7ae','#fff5e5'],[.76,'#d02249','#ffefd6'],[1,'#ac032b','#efbd97']])gradient.addColorStop(j,reddish?red:white)
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  c.fillStyle='#f5bf69'
  for(const x of [8,18,w-22,w-12])c.fillRect(x,0,x===8||x===w-12?6:3,h)
  for(let i=0;i<13;i++)blossom(c,i%2?62:193,i*75+52,24,reddish?'#ffeda68b':'#db926e60')
  c.strokeStyle='#d7a247';c.lineWidth=3;c.strokeRect(25,952,206,59)
 })
 const colors=[paintBand(false),paintBand(true)]
 const mat=new T.MeshStandardMaterial({map:colors[0],roughness:.52,side:T.DoubleSide})
 const mesh=add(g,geo,mat)
 mesh.frustumCulled=false
 const pos=geo.attributes.position,A=vec(),B=vec(),axis=vec(),right=vec(),forward=vec(),out=vec()
 g.flow=(curve,red,scale,time)=>{
  mat.map=colors[red?1:0]
  curve(0,A)
  for(let i=0;i<rows;i++){
   const k=i/(rows-1)
   if(i<rows-1){curve((i+1)/(rows-1),B);axis.subVectors(B,A).normalize()}
   right.set(-axis.y,axis.x,0).normalize()
   forward.crossVectors(axis,right).normalize()
   const twist=.46*sin(9.12*k-time*4.19)+.64*cos(3.64*k+time*2.61)
   for(let j=0;j<cols;j++){
    const u=2*j/(cols-1)-1
    const across=scale*u*(.047+.051*sin(k*1.71))
    const fold=.027*(1-u*u)*sin(13*k-time*5+u*.93)*scale
    out.copy(A).addScaledVector(right,cos(twist)*across-sin(twist)*fold)
    out.addScaledVector(forward,sin(twist)*across+cos(twist)*fold)
    if(i===rows-1)out.addScaledVector(axis,-.067*(1-Math.abs(u)))
    pos.setXYZ(i*cols+j,out.x,out.y,out.z)
   }
   A.copy(B)
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
import {stagePieces} from './recruit-props.js'
const props={...stagePieces,silk:streamer,cloud,exam,paper,ballot,pot,screenLeaf,seal,brush,leafFan,tear,bass,speaker,credit,cabinet,chair,pole,comb,dryer,fringe,sauce,wallet,note,brain,network,jelly,receiver,telephone,bicep,cable}
export class Shelf{
 constructor(parent){
  this.root=group(parent);this.root.name='Stage props';this.cache=new Map();this.used=[]
 }
 reset(){for(const o of this.used)o.visible=false;this.used.length=0}
 get(name,x=0,y=0,z=0,size=1,rz=0,ry=0,rx=0){
  if(!this.cache.has(name))this.cache.set(name,[])
  const items=this.cache.get(name)
  let o=items.find(m=>!m.visible)
  if(!o){
   o=group(this.root);o.name=name;props[name](o)
   if(!['silk','cable','tear'].includes(name)){
    // Batch only the opaque matte parts. Preserve enamel and painted surfaces.
    const gloss=[]
    o.traverse(m=>{if(m.isMesh&&!m.material.map&&m.material.metalness>.01)gloss.push([m,m.parent])})
    for(const [m] of gloss)m.removeFromParent()
    batch(o)
    for(const [m,p] of gloss)p.add(m)
    o.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=m.receiveShadow=!['note','fringe','jelly','leafFan','ballot','paper'].includes(name)})
   }
   items.push(o)
  }
  this.used.push(o)
  o.visible=true;o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ')
  o.scale.setScalar(max(.0001,size))
  return o
 }
}
