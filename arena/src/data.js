export const colors=['#ff4c62','#44dcff','#ffcc36','#8cec78']
export const stages=[
 {name:'花月楼台',en:'MOON COURT',event:'借东风',desc:'灯笼亮起后，花瓣随风横扫。逆风移动，或借力回场。',floor:7.1,ledges:[[-3.7,2.36,1.84],[3.7,2.36,1.84],[0,3.92,1.55]],accent:'#ff9883'},
 {name:'泡泡环礁',en:'BUBBLE REEF',event:'水母涨潮',desc:'两道气泡泉轮流上涌。喷泉既能救场，也会把你送上天。',floor:6.8,ledges:[[-4.5,2.32,1.45],[0,3.16,2.1],[4.5,2.32,1.45]],accent:'#42ffe5'},
 {name:'霓虹加时赛',en:'OVERTIME',event:'全场压哨',desc:'计分牌倒数结束后，巨型篮球弹跳横穿屋顶。留意落点。',floor:7.4,ledges:[[-3.1,2.52,2.1],[3.1,2.52,2.1]],accent:'#f8c250'}
]
export const roster=[
 {id:'iori',name:'八神庵',en:'IORI',role:'连击',color:'#d96aff',mass:1.02,speed:6.1,jump:11.6,h:1.84,
 passive:'紫印',tip:'紫焰命中会留印 4 秒，下一次近身攻击引爆，追加 6% 伤害。',moves:['逆月三连','赤月横扫','地走紫焰','残影滑步','紫焰升弧','月下逆火','夜幕焚空']},
 {id:'star',name:'派大星',en:'PATRICK',role:'重装',color:'#ff7a97',mass:1.28,speed:4.65,jump:10.7,h:1.56,passive:'石头底下',tip:'站稳不动 1.5 秒后休息，每秒恢复 2% 损伤，受击或行动中断。',moves:['点赞连拍','海星大回旋','打错电话啦','石头滑行','水母升空','海星坐墩','石头砸场']},
 {id:'lin',name:'林黛玉',en:'DAIYU',role:'游击',color:'#ffafcd',mass:.88,speed:5.7,jump:12.2,h:1.77,passive:'落英',tip:'空中按住跳跃可缓降。花瓣命中后，短时间拖慢对手。',moves:['绢扇拂花','葬花回风','落花笺','穿花步','柳絮扶风','潇湘花阵','倒拔垂杨柳']},
 {id:'beat',name:'节拍零号',en:'BEAT–00',role:'机动',color:'#ffac41',mass:.98,speed:6.55,jump:11.7,h:1.86,passive:'两拍半',tip:'每 2.5 秒进入一次高光节拍，脚下亮环时命中可增加伤害和击退。',moves:['切拍三连','反身扣篮','弧线投篮','变向突破','起跳补扣','低位反弹','全场返场秀']},
 {id:'sage',name:'云策',en:'ORACLE',role:'控场',color:'#51f2e4',mass:1,speed:5.15,jump:11.4,h:1.91,passive:'运筹',tip:'防御成功额外积攒 6 点能量，触发间隔 1 秒。',moves:['羽扇三叠','空城风压','飞羽传书','借东风','乘风归台','八阵回流','空城绝响']}
, {id:'monkey',name:'孙悟空',en:'WUKONG',role:'奇袭',color:'#ff8152',mass:.96,speed:6.35,jump:11.7,h:1.85,
 passive:'毫毛',tip:'闪避穿过攻击时获得一枚毫毛。下一次身外身会多出一道分身，各自独立判定。',moves:['灵猴探月','金睛一瞥','仙桃','筋斗云','腾云','身外身','花果山点将']}
]
export const labels=['轻击 · 三连','蓄力重击','原地技能','侧向技能','上方技能','下方技能','满能量必杀']
export const actions=['left','right','up','down','jump','light','heavy','skill','guard','ult']
export const actionNames=['向左','向右','上方向','下蹲 / 下穿','跳跃','轻击','重击','技能','防御','必杀']
export const defaults=[
 'KeyA KeyD KeyW KeyS Space KeyJ KeyK KeyL KeyI KeyU',
 'ArrowLeft ArrowRight ArrowUp ArrowDown Numpad0 Numpad1 Numpad2 Numpad3 Numpad5 Numpad4',
 'KeyF KeyH KeyT KeyG KeyR KeyV KeyB KeyN KeyY KeyM',
 'Digit1 Digit3 Digit2 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0'
].map(s=>s.split(' '))
export const btns=['←','→','↑','↓','A','X','Y','B','LB','RB']
export const short=k=>k.replace('Key','').replace('Digit','').replace('Numpad','N').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowDown','↓').replace('ArrowUp','↑').replace('Space','空格').replace('ShiftRight','右⇧').replace('ShiftLeft','左⇧')
export const rules=['自由混战','双人组队']
export const items=['花露','星核','护符']
export const specs=[
 // neutral speed, damage, dash velocity, recovery velocity, ultimate type
 [10,12,14,14,'nova'],[6.7,14,10,15,'rock'],[8,8,15,15,'tree'],[9.6,11,16,13.4,'balls'],[7.7,10,10,14,'gust'],[8.2,9,13,14.3,'cloud']
]
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const asset=path=>globalThis.rrMedia?.[path]||path
export const details=[
 ['三段 4 / 5 / 8%，第三段挑飞','蓄满 24%，适合引爆紫印','贴地紫焰 12%，留印 4 秒','前冲 10%，可在空中追击','旋身上挑 10%，回场带短暂无敌','21% 反击，未招架时 13%','周身紫焰 27%，可引爆紫印'],
 ['双手连拍 6 / 7 / 10%','转身扫过前后，最高 24%','气泡 14%，减速 1.44 秒','滑行 15%，可推离平台','向上弹起 10%，跃升快','地面 16%，空中急坠 13%','最近对手头顶落岩，27%'],
 ['扇面轻拂 4 / 5 / 8%','前后花弧 12～24%','花笺 8%，减速 1.13 秒','穿行 10%，前 0.18 秒无敌','向上 10%，按住跳跃缓降','花阵持续 2.6 秒，命中 13% 并减速','花柳席卷两侧，范围 5.35，27%'],
 ['切拍 4 / 5 / 8%，亮环加伤','举手下扣 12～24%','弧线弹地，11%','快速突破 10%','起跳抢位 10%','低位拍球，反弹 13%','向两侧各送出一颗 23% 巨球'],
 ['羽扇三连，触及 1.99，4 / 5 / 8%','正前风压 12～24%','直线飞羽 10%','顺风位移 10%','上升风场 10%','阵心牵引 13%，持续 2.6 秒','两股旋风向外推进，各 23%'],
 ['灵猴三连 4 / 5 / 8%','金色弧光 12～24%','仙桃弹地一次，命中 9%','翻身腾挪 10%','驾云起跳 10%','延迟 0.25 秒分身 7%，有毫毛时追加一击','金云外推，范围 5.35，27%']
]
