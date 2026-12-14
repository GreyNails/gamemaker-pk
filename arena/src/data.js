import {recruits,newSpecs,newDetails} from './expansion.js'
export const colors=['#81f7d8','#ffc67c']
export const stages=[
 {name:'潇湘月庭',en:'MOON COURT',event:'花雨随风',desc:'灯笼亮起后，花瓣随风横扫。注意风向，提前调整站位。',floor:7.1,ledges:[],accent:'#ff9883'},
 {name:'泡泡环礁',en:'BUBBLE REEF',event:'水母涨潮',desc:'气泡泉从场地两侧轮流上涌，能将斗士托到空中。',floor:6.8,ledges:[],accent:'#42ffe5'},
 {name:'霓虹加时赛',en:'OVERTIME',event:'全场压哨',desc:'计分牌倒数结束后，巨型篮球弹跳横穿屋顶。留意落点。',floor:7.4,ledges:[],accent:'#f8c250'}
]
export const roster=[
 {id:'iori',name:'八神庵',en:'IORI YAGAMI',role:'连击',color:'#d96aff',mass:1.02,speed:6.1,jump:11.6,h:1.84,
 passive:'紫印',tip:'地走紫焰或洗剪吹命中后留下 4 秒紫印。下一次其他招式引爆紫印，追加 6 点伤害。',moves:['逆月三连','赤月横扫','地走紫焰','残影滑步','紫焰升弧','月下逆火','夜幕焚空']},
 {id:'star',name:'派大星',en:'PATRICK STAR',role:'重装',color:'#ff7a97',mass:1.28,speed:4.65,jump:10.7,h:1.56,passive:'石头底下',tip:'站定 1.5 秒后每秒恢复 2 HP。半血后，落地站稳变为肌肉形态，普通站姿招式威力提升约 20%。加赛禁止回血。',moves:['点赞连拍','海星大回旋','打错电话啦','石头滑行','水母升空','海星坐墩','石头砸场']},
 {id:'lin',name:'林黛玉',en:'LIN DAIYU',role:'游击',color:'#ffafcd',mass:.88,speed:5.7,jump:12.2,h:1.77,passive:'落英',tip:'按住跳跃缓降。保持一扇之距，用扇缘多打 3 至 5 点伤害。花瓣令对手减速，此时用轻重击、穿花步或柳絮扶风追击可追加 4 点。',moves:['绢扇拂花','葬花回风','落花笺','穿花步','柳絮扶风','潇湘花阵','倒拔垂杨柳']},
 ...recruits
]
export const labels=['轻击 · 三连','蓄力重击','原地技能','侧向技能','上方技能','下方技能','满能量必杀']
export const actions=['left','right','up','down','jump','light','heavy','skill','guard','ult','trick']
export const actionNames=['向左','向右','上方向','下蹲','跳跃','轻击','重击','技能','防御','必杀','奇招']
export const defaults=[
 'KeyA KeyD KeyW KeyS Space KeyJ KeyK KeyL KeyI KeyU KeyO',
 'ArrowLeft ArrowRight ArrowUp ArrowDown Numpad0 Numpad1 Numpad2 Numpad3 Numpad5 Numpad4 Numpad6'
].map(s=>s.split(' '))
export const btns=['←','→','↑','↓','A','X','Y','B','LB','RB','RT']
export const short=k=>k.replace('Key','').replace('Digit','').replace('Numpad','N').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowDown','↓').replace('ArrowUp','↑').replace('Space','空格').replace('ShiftRight','右⇧').replace('ShiftLeft','左⇧')
export const items=['花露','星核','护符']
export const specs=[
 // neutral speed, damage, dash velocity, rising velocity, ultimate type
 [10,12,14,14,'nova'],[6.7,14,10,15,'rock'],[8,8,15,15,'tree'],
 ...newSpecs
]
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const asset=path=>globalThis.rrMedia?.[path]||path
export const details=[
 ['三段伤害 4 / 5 / 8，第三段挑空','蓄满造成 24 点伤害，适合引爆紫印','紫焰贴地，伤害 12，留印 4 秒','前冲造成 10 点伤害，可在空中追击','旋身上挑，伤害 10，起手短暂无敌','招架成功反击 21 点，否则造成 13 点伤害','周身紫焰，伤害 27，可引爆紫印'],
 ['双手连拍，三段伤害 6 / 7 / 10','扫过前后，最高造成 24 点伤害','气泡命中造成 14 点伤害，减速 1.44 秒','贴地滑行撞开对手，伤害 15','向上弹起，伤害 10，跃升快','原地产生 16 点伤害，空中急坠伤害 13','落岩砸向对手，伤害 27'],
 ['扇面轻拂，三段伤害 4 / 5 / 8','花弧扫过前后，伤害 12～24','花笺命中造成 8 点伤害，减速 1.13 秒','穿行造成 10 点伤害，前 0.18 秒无敌','乘风而起，伤害 10，按住跳跃缓降','花阵持续 2.6 秒，命中造成 13 点伤害并减速','距离≤3.9、高差≤1.7 时发动，伤害 27，超出范围保留能量'],
 ...newDetails
]
