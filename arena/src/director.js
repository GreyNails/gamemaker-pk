import {T,pi,sin,cos} from './art.js'
import {ramp,unit} from './duel.js'
import {clamp} from './data.js'

// Each shot is a choice of subject, world-space frame height, orbit, height
// above the eyeline and dutch angle. Hard cuts occur on a hand or foot accent.
const shots={
 fleet:[[0,'hands',1.72,.49,.18,.05],[.138,'both',3.24,.145,.219,-.036],[.387,'target',2.72,-.57,.16,.048],[.566,'both',3.48,-.106,.146,-.03]],
 gate:[[0,'head',1.47,.36,.063,-.05],[.129,'both',4.47,.201,.187,.036],[.317,'both',3.76,-.61,.683,-.026],[.565,'both',2.93,.195,.119,.033]],
 debate:[[0,'player',2.2,.427,.109,.028],[.082,'both',3.15,.053,.137,-.069],[.335,'head',1.55,.43,.069,-.038],[.382,'both',3.44,-.24,.179,.051],[.686,'both',3.16,.079,.06,-.063]],
 lanterns:[[0,'hands',1.95,.451,.216,-.046],[.152,'sky',4.64,.247,.17,.036],[.382,'sky',4.54,-.051,.457,-.035],[.621,'both',3.47,-.212,.111,.05]],
 bag:[[0,'both',3.84,.27,.104,.021],[.183,'both',3.68,-.04,.091,-.032],[.38,'both',3.79,.116,.123,.01],[.604,'head',1.67,.156,.021,-.02],[.69,'both',3.87,-.064,.129,-.036]],
 tripod:[[0,'player',2.68,.263,-.12,.04],[.151,'sky',5.28,-.104,.119,-.047],[.349,'sky',4.96,-.19,.417,.064],[.556,'sky',4.14,.127,.103,-.04]],
 clock:[[0,'feet',2.24,.171,.179,.032],[.115,'both',3.61,-.069,.196,-.049],[.341,'both',3.73,.143,.143,.037],[.502,'both',3.49,-.29,.21,-.046],[.683,'both',3.29,.114,.071,.052]],
 crossover:[[0,'hands',1.73,.514,.116,.052],[.131,'feet',2.38,-.06,.212,-.038],[.282,'both',3.34,-.215,.38,.01],[.578,'both',3.04,.091,.113,-.023]],
 encore:[[0,'head',1.42,.437,.072,.033],[.147,'both',3.53,-.063,.21,-.031],[.395,'both',3.53,.263,.21,.031],[.625,'both',2.64,-.176,.113,-.051]],
 tipoff:[[0,'player',2.52,.53,.103,.038],[.1,'sky',4.67,.148,-.11,-.063],[.359,'sky',4.91,-.14,.21,.031],[.593,'sky',3.93,.127,.057,-.059]],
 solo:[[0,'hands',2.41,.21,.12,.021],[.113,'both',3.14,.08,.123,-.023],[.241,'both',2.93,-.071,.107,.015],[.61,'both',2.82,.093,.094,-.04],[.742,'both',3.47,.19,.14,.037]],
 buzzer:[[0,'player',2.65,.445,-.04,.039],[.159,'sky',5.13,.031,.027,-.054],[.422,'sky',5.53,-.145,.173,.05],[.617,'both',3.49,.118,.086,-.063]],
 coffee:[[0,'instrument',1.91,.499,.205,-.048],[.191,'both',3.26,.184,.273,.045],[.373,'both',3.39,-.245,.455,-.051],[.588,'both',3.62,.114,.058,.047]],
 double:[[0,'head',1.69,.457,.15,.057],[.187,'both',3.34,-.081,.148,-.046],[.396,'payload',2.57,-.279,.136,.032],[.526,'both',3.73,-.124,.166,-.058]],
 disconnect:[[0,'hands',1.9,.395,.18,-.051],[.159,'both',3.12,.2,.146,.036],[.346,'both',2.93,-.177,.334,-.045],[.566,'both',3.21,.01,.073,.046]],
 rocket:[[0,'player',2.25,.532,.109,-.054],[.141,'sky',4.07,.194,.031,.053],[.321,'sky',5.48,-.209,-.05,-.072],[.592,'sky',4.29,.053,.17,.033]],
 desk:[[0,'hands',1.65,.463,.152,.027],[.147,'both',2.93,.107,.225,-.057],[.364,'target',2.42,-.417,.159,.061],[.569,'both',3.31,.106,.088,-.038]],
 parachute:[[0,'player',2.88,.34,-.096,.049],[.101,'sky',7.41,.047,.051,-.031],[.373,'sky',6.95,-.131,.123,.034],[.61,'both',3.64,.142,.013,-.053]],
 sister:[[0,'player',2.75,.289,-.113,-.052],[.173,'sky',6.14,-.197,.019,.021],[.398,'player',3.08,-.27,-.067,.056],[.57,'sky',4.41,.245,.112,-.052],[.749,'both',3.67,-.131,.128,.041]],
 council:[[0,'player',2.61,.337,.057,-.077],[.139,'assembly',4.65,.022,.138,.024],[.397,'assembly',4.28,-.184,.171,-.036],[.63,'sky',4.63,.274,.117,.051],[.751,'both',3.31,-.179,.196,-.036]],
 quiz:[[0,'player',2.87,.18,.142,.038],[.156,'classroom',4.62,-.087,.089,-.018],[.633,'classroom',4.41,.167,.137,.017],[.755,'classroom',4.09,-.214,.078,-.049]],
 riff:[[0,'instrument',1.46,.36,.15,-.073],[.184,'both',2.78,-.14,.095,.036],[.419,'player',1.88,.47,-.065,.091],[.596,'both',2.82,.18,-.031,-.05]],
 strap:[[0,'feet',1.69,.28,.06,.05],[.198,'both',2.93,-.27,.25,-.081],[.441,'feet',1.66,-.37,.29,-.06],[.587,'both',2.89,.18,.065,.049]],
 credit:[[0,'player',1.83,.38,.049,.06],[.132,'both',3.12,-.19,.131,-.047],[.503,'target',1.99,-.33,.244,.089],[.666,'both',3.06,.17,.066,-.039]],
 luna:[[0,'player',1.69,.56,-.11,-.064],[.163,'sky',4.05,-.13,-.136,.075],[.487,'target',2.52,-.41,.31,.06],[.625,'sky',3.61,.15,.164,-.068]],
 salon:[[0,'salon',2.31,.12,.159,.041],[.288,'face',1.31,-.49,.146,-.038],[.462,'salon',2.22,-.177,.086,.037],[.632,'both',2.69,.21,.098,-.066]],
 mayo:[[0,'player',2.28,.41,.159,-.084],[.177,'both',3.02,-.12,.16,.061],[.382,'target',2.21,-.61,.26,-.079],[.592,'both',3.47,.138,.19,.044]],
 wallet:[[0,'both',2.71,.239,.132,-.051],[.235,'target',2.14,-.37,.273,.046],[.548,'both',2.96,.267,.234,-.072]],
 brain:[[0,'mind',2.09,-.258,.067,-.061],[.153,'both',3.22,.211,.16,.065],[.417,'both',2.97,.343,.137,.047],[.631,'both',3.11,-.179,.196,-.048]],
 jelly:[[0,'player',2.31,.61,-.119,.051],[.155,'sky',4.029,.156,-.07,-.064],[.37,'target',2.74,-.412,.165,.039],[.564,'sky',3.64,-.166,.13,.068]],
 phone:[[0,'head',1.58,.408,.086,-.047],[.149,'both',3.09,-.119,.125,.059],[.464,'both',2.74,.32,.034,-.054],[.681,'both',2.8,-.24,.167,.03]],
 pot:[[0,'hands',1.67,.483,.163,.046],[.181,'target',2.83,-.25,.16,-.042],[.373,'both',3.13,.007,.11,.032],[.596,'sky',3.79,-.16,-.091,-.05]],
 wind:[[0,'head',1.59,.362,.067,-.038],[.18,'both',3.12,.261,.136,.054],[.393,'sky',3.48,-.275,.129,-.069],[.626,'both',3.62,.127,.06,.038]],
 screen:[[0,'head',1.42,.372,.063,.045],[.153,'both',2.83,-.122,.111,-.027],[.292,'both',2.77,.326,.568,-.066],[.555,'both',2.69,-.21,.038,.052]],
 flood:[[0,'head',1.19,.428,.114,-.043],[.161,'both',3.08,.039,.096,.012],[.335,'target',3.2,-.265,-.15,.069],[.567,'sky',3.97,.11,.126,-.048]],
 ink:[[0,'hands',1.74,.561,.198,-.059],[.158,'both',2.89,-.11,.08,.024],[.35,'both',2.7,.207,.129,-.061],[.484,'sky',4.26,-.22,.096,.053]]
}
export const tint={
 fleet:0x6bfadc,gate:0xfad46c,debate:0xa2ffe2,lanterns:0xffb94f,bag:0xff714e,tripod:0x44d9b8,
 clock:0xffbf48,crossover:0xff7a24,encore:0xd375ff,tipoff:0xffcc56,solo:0x66ecff,buzzer:0xff5734,
 coffee:0xffac6a,double:0xff62ce,disconnect:0x54dfff,rocket:0xff5950,desk:0xaa80ff,parachute:0x65ffd1,
 sister:0xfeb2c8,council:0xff3867,quiz:0x6effda,pot:0xff81a8,wind:0x80f9df,screen:0xff9763,flood:0x38ddff,ink:0xff393c,
 riff:0xf13bff,strap:0xff3250,credit:0xffb52d,luna:0x984cff,salon:0xfd2f57,
 mayo:0xffed5f,wallet:0x90fc93,brain:0xff62d9,jelly:0x70eaff,phone:0xff6144}
const pos=new T.Vector3(),aim=new T.Vector3(),old=new T.Quaternion(),pin=new T.Vector3()
export function direct(f,actors,cam,rig,reduced){
 const s=f.cut
 if(!s)return
 const {i,j,d,u,n,a,accent}=s
 const p=f.players[i],q=f.players[j],h=actors[i].anchors,g=actors[j].anchors
 const seq=shots[a.id]
 let k=0
 while(k<seq.length-1&&u>=seq[k+1][0])k++
 const [at,sight,height,angle,elevation,bank]=seq[k]
 const r=unit((u-at)/((seq[k+1]?.[0]??1)-at))
 const w=ramp(u,0,.046)*(1-ramp(u,.846,1))
 const distance=Math.abs(q.x-p.x)
 const high=Math.max(q.y+q.def.h,p.y+p.def.h)
 const impact=accent<0?0:Math.exp(-(n-accent)*.29)
 const aspect=cam.aspect
 let span=height,wide=false
 switch(sight){
  case 'assembly':wide=true;aim.set(q.x,1.63,-.63);span=Math.max(height,9.16/aspect);break
  case 'classroom':wide=true;aim.set((p.x+q.x)*.5,1.61,.15);span=Math.max(height,(distance+2.31)/aspect);break
  case 'payload':aim.set(q.x-d*.34,q.y+1.24,.271);break
  case 'head':aim.copy(h.head);aim.y-=p.c===1?.08:.176;aim.x+=.063*d;break
  case 'mind':aim.copy(g.head);aim.y+=.113;break
  case 'face':aim.copy(g.head);aim.y-=.103;break
  case 'feet':aim.set((p.x+q.x)*.5,.603,.05);span=Math.max(height,(distance+1.09)/aspect);break
  case 'instrument':aim.copy(h.right).lerp(h.left,.52);aim.y+=.129;break
  case 'hands':aim.copy(h.right);aim.lerp(h.head,.374);aim.x+=.139*d;break
  case 'player':aim.set(p.x+d*.09,p.y+p.def.h*.644,.124);break
  case 'target':aim.set(q.x-d*.11,q.y+q.def.h*.544,q.cue.z+.061);break
  case 'salon':aim.set((p.x+q.x)*.5,1.184,.045);break
  default:
   wide=true
   aim.set((p.x+q.x)*.5,Math.max(1.05,high*.5+.054)+(a.id==='ink'&&sight==='sky'?.656:sight==='sky'?.175:0),.02)
   span=Math.max(height,high+.59,(distance+2.27)/aspect)
   if(a.id==='parachute'&&sight==='sky'){span=Math.max(span,high+3.37);aim.y+=.95}
   if(a.id==='clock'){span=Math.max(span,3.68,4.431/aspect);aim.y+=.23}
   if(a.id==='bag'){aim.y=1.406;span=Math.max(span,5.81/aspect)}
   if(a.id==='tripod'){aim.y=Math.max(2.059,high*.5+.206);span=Math.max(span,high+1.096,5.08,6.019/aspect)}
   if(a.id==='tipoff'){
    aim.y=Math.max(1.631,high*.5+.149)
    span=Math.max(span,high+1.294,5.99/aspect)
   }
   if(a.id==='lanterns'){span=Math.max(span,5.149);aim.y=1.954}
   if(a.id==='gate'){span=Math.max(span,4.27,4.08/aspect);aim.y+=.39}
   if(a.id==='buzzer'){
    span=Math.max(span,(distance+3.98)/aspect,sight==='sky'?high+1.786:3.911)
    aim.y=sight==='sky'?Math.max(1.94,high*.5+.73):1.516
   }
   if(a.id==='sister'&&sight==='sky'){span=Math.max(span,high+1.35);aim.y+=.26}
 }
 if(!wide)span*=Math.max(1,1.38/aspect)
 const kick=reduced?0:impact
 const mag=span/(2*Math.tan(cam.fov*pi/360))*(1-(wide?.044:.076)*r-.043*kick)
 const orbit=d*(angle+(k%2?-.18:.17)*(r-.47))
 const alt=elevation+.061*(.5-r)
 const shake=kick*.026
 pos.set(sin(orbit)*cos(alt),sin(alt),cos(orbit)*cos(alt)).multiplyScalar(mag).add(aim)
 pos.y+=shake*cos(n*2.634);pos.x+=shake*sin(n*3.52)
 pos.y=Math.max(.129,pos.y)
 if(!reduced){
  old.copy(cam.quaternion)
  cam.position.lerp(pos,w);cam.lookAt(aim);cam.rotateZ((bank*(1-.433*r)+.021*kick*sin(n*2))*d)
  cam.quaternion.slerp(old,1-w);cam.updateMatrixWorld(true)
  rig.dist+=(pos.distanceTo(aim)-rig.dist)*w
 }
 rig.intro=w*(reduced?.24:wide?.68:.94);rig.flash=kick*.72;rig.color.setHex(tint[a.id])
 rig.point.copy(pin.set(q.x,q.y+q.def.h*.67,q.cue.z).project(cam))
}
