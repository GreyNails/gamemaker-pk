// Recreate the player reference from the very same 1V1 frame data.
import {writeFileSync} from 'node:fs'
import {Fight} from '../src/fight.js'
import {acts} from '../src/demonstration.js'
import {details,roster,specs} from '../src/data.js'
import {lines} from '../src/repertoire.js'
import {cooldown} from '../src/tricks.js'
const input=['J 连按','K 蓄力松开','L','前或后 + L','上 + L','下 + L','U','','O','前 + O','后 + O','上 + O','下 + O','空中 O']
const guide=[
 '先用羽书逼对方跳，再用上方技能「孔明灯」截住。若对手改走地面，等攒出两计后用轻击接重击。防守方可蹲防八阵图，见「空城计」亮起就跳离地面。',
 '接近时用击地传球迫使对手蹲防。成功变向后换边，再用「练习两年半」点亮聚光。防守方要留意起跳和投球高度，看到舞池出现可立即跳开。',
 '靠弹幕牵制，近距离用静音打断对方的出招计划。血量落后时先用轻击试探，确认命中再接拍桌。留够 20 点能量，向前按奇招即可加倍。防守方可在五五开开伞时离开地面光圈。'
]
const look=[
 '十一羽扇固定在右手，袖口和衣摆跟随重力蒙版摆动。纸页、灯火、八阵纹和羽扇划风声提示出招。',
 '背带与宽裤保留原模型造型，球从手掌过渡到投射轨迹。橙色球缝、2.5 秒计时盘、运球与鞋底摩擦声标记动作节奏。',
 '耳机线跟随耳侧、衣领、前胸和衣摆移动。命中时闪出像素边框，按键、提示音和牌面翻动声分开触发。开伞时十二根伞绳随双手移动。'
]
const doc=[
 '# 次元擂台 · 新增角色与 39 招',
 '',
 '从「招式试演」选择角色和招式。表中名称可从解压后的桌面游戏目录打开实时试演。奇招还可点「练这招」进入实操。小红书版在「招式试演」选择同名招式。',
 '',
 '三人均使用 Meshy 模型。54 条台词里有 11 条原声剪辑和 43 条参考合成配音。可直接[听三句招式原声](Signature-Lines.mp3)。',
 '',
 '## 三招原声',
 '',
 '| 角色与招式 | 键盘 1 / 手柄 | 台词 | 录音来源与剪辑 |',
 '|---|---|---|---|',
 '| 诸葛亮 · [舌战群儒](Rift-Rumble.html?preview=zhuge&move=10) | 后 + O / 后 + RT | '+lines.zhuge[10]+' | 项目提供的《建议全文背诵》约 04:44 至 04:49。压低背景歌曲，剪去「我」和「有」，保留「如此」后的停顿。 |',
 '| KUN · [你干嘛，回放一下](Rift-Rumble.html?preview=cai&move=10) | 后 + O / 后 + RT | '+lines.cai[10]+' | 取自[你干嘛哎哟.WAV](https://github.com/r0ysue/TeslaLockChimeChineseFunClips/blob/a0343c56373e0d148e0969e18fec375091fca1c5/%E4%BD%A0%E5%B9%B2%E5%98%9B%E5%93%8E%E5%93%9F.WAV)，在笑声前收尾。 |',
 '| 五五开 · [伞兵一号，准备就绪](Rift-Rumble.html?preview=lu&move=13) | 空中 O / 空中 RT | '+lines.lu[13]+' | 取自[伞兵一号.WAV](https://github.com/r0ysue/TeslaLockChimeChineseFunClips/blob/a0343c56373e0d148e0969e18fec375091fca1c5/%E4%BC%9E%E5%85%B5%E4%B8%80%E5%8F%B7.WAV)，剪去呼号和口令之间的本名。 |',
 '',
 '三段都按原速播放。其余八段原声来自项目提供的视频，包括诸葛亮的登场和断连，KUN 的登场、「唱跳说唱篮球」和「练习两年半」，五五开的「十七张牌」、「卡布奇诺」和胜利台词。',
 '',
 '## 输入和判定',
 '',
 '- 键盘 1 用 A、D 移动，W、S 控制上下方向，空格跳跃，I 防御。前指向对手，后远离对手。方向与技能键同时按下。',
 '- 键盘 2 的轻、重、技、防、必、奇分别对应小键盘 1、2、3、5、4、6。手柄依次用 X、Y、B、LB、RB、RT。触屏请使用对应圆钮。',
 '- 每秒 60 帧。表格列出站立普通版起手帧，重击从松键计算，必杀另有 60 帧特写。基础伤害会受连段、强化、破招和被动影响。投射物在起手后还需飞行。',
 '- 轻击列首段数据，连续按三次出完整连段。重击可蓄力，蓄满提高伤害，超过四成时克制蹲防。强化技能消耗 25 能量，必杀消耗 100。奇招共用 '+cooldown+' 秒冷却，命中后双方进入特写，落空可被反击。',
 '- 地面距离按角色中心计算。突进、升空招的距离是随角色移动的判定范围。标注「低」的技能可用蹲防化解。',
 ''
]
for(const c of [3,4,5]){
 const group=acts.filter(a=>a.c===c),def=roster[c],heading=group[0].fighter
 const info=c-3
 doc.push('## '+heading+'（'+def.id+'）','','**'+def.passive+'**　'+def.tip,'',guide[info],'',look[info],'',
  '| 键盘 1 | 招式 | 起手帧 | 判定距离 | 伤害与效果 | 台词 |',
  '|---|---|---:|---|---|---|')
 for(const {id,name,k,query,extra} of group){
  let wind,reach,text
  if(extra){
   wind=extra.wind;reach=extra.range
   text=extra.damage+' 点。'+extra.tip
  }else{
   const f=new Fight({versus:true,stage:0,slots:[{char:c},{char:0}],lives:1,seed:1})
   const p=f.players[0];p.energy=100
   f.begin(p,k)
   const m=p.move
   wind=Math.ceil(m.wind*60-1e-8)
   reach=m.projectile?'飞行 '+specs[c][0]+'/秒':m.trap?'阵半径 1.75':m.range
   if(m.tier==='low')reach+=' · 低'
   text=details[c][k]
  }
  doc.push('| '+[input[k],'['+name+'](Rift-Rumble.html'+query+')',wind,reach,text,lines[id][k]].join(' | ')+' |')
 }
 doc.push('')
}
writeFileSync(new URL('../新增角色.md',import.meta.url),doc.join('\n'))
