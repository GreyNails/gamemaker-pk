// Generate the lightweight chapter browser directly from the same playable
// moves and the encoded MP4. No network services or copied cue times.
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve,sep} from 'node:path'
import {acts} from '../src/demonstration.js'
import {details} from '../src/data.js'
import {lines,muscleTips} from '../src/repertoire.js'
import assert from 'node:assert/strict'

const root=process.argv[2]?resolve(process.argv[2])+sep:fileURLToPath(new URL('../',import.meta.url))
const video=root+'All-Moves.mp4'
const chapters=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-show_chapters','-of','json',video])).chapters
assert.equal(chapters.length,acts.length)
const keys=['J × 3','长按 K','L','← / → ＋ L','↑ ＋ L','↓ ＋ L','U','半血变身','O','前 ＋ O','后 ＋ O','↑ ＋ O','↓ ＋ O','起跳后 O']
const pad=['X × 3','长按 Y','B','← / → ＋ B','↑ ＋ B','↓ ＋ B','RB','自动','RT','前 ＋ RT','后 ＋ RT','↑ ＋ RT','↓ ＋ RT','起跳后 RT']
const thumb={pot:.56,wind:.52,screen:.42,flood:.55,ink:.5,riff:.51,strap:.59,credit:.39,luna:.55,salon:.55,
 mayo:.53,wallet:.53,brain:.54,jelly:.54,phone:.54,sister:.47,council:.59,quiz:.72}
let frame=0
const records=acts.map(a=>{
 const {index:i,frames,k,id,c,name,label,fighter,entry,powered,extra,query}=a
 const chapter=chapters[i]
 assert.equal(chapter.tags.title,fighter+' · '+name)
 const first=frame
 frame+=frames
 assert(Math.abs(chapter.start_time-first/60)<.001&&Math.abs(chapter.end_time-frame/60)<.001)
 const pct=extra?thumb[extra.id]:a.willow?.545:[.44,.574,.344,.276,.252,.34,.465,.69][k]
 const still=first+Math.round(pct*frames)
 let tip=entry?'每条命首次降至 50 HP 或以下且存活时，落地并恢复行动后变身。重生后恢复普通形态。':extra?extra.tip:details[c][k]+'。'
 if(powered){
  if(extra){
   tip=tip.split('。')[0]+'。'+muscleTips[k-8]+'。'
   if(extra.id==='quiz')tip='被考卷击中的人用左右方向答题。算术题升级，答对减免 10 点伤害。'
   if(extra.id==='wallet')tip='给对手办一张健身卡，一次最多拿走 36 点能量。'
   if(extra.id==='mayo')tip='吨装酱池更宽，持续 4.6 秒。踩中后会打滑一次，停在酱里会持续减速。'
   if(extra.id==='brain')tip='脑花回旋，从背后打中对手，令左右方向互换 2.4 秒。'
  }else tip=['三连逐次加重，第三拍将对手抛起。','按住蓄力，转身横扫身前和身后。','甩出气泡，命中后让对手减速。','压低重心，贴着地面冲过对手。','向上升起，把头顶的对手挑飞。','原地重压，空中使用会加快下坠。','落岩砸向对手，消耗整条能量。'][k]
 }
 return {i,id,first,last:frame,still,key:id+'-'+k,name,fighter,label,type:extra?.type,tip,query,voice:lines[id][k],input:keys[k],pad:pad[k]}
})
let html=readFileSync(new URL('./theatre.html',import.meta.url),'utf8')
const filter='select='+records.map(r=>'eq(n\\,'+r.still+')').join('+')+',crop=1040:546:120:36,scale=240:126:flags=lanczos,tile=8x7'
const atlas=execFileSync('ffmpeg',['-loglevel','error','-i',video,'-an','-vf',filter,'-frames:v','1','-vcodec','libwebp','-quality','82','-f','image2pipe','-'],{maxBuffer:2**23})
assert(atlas.length>40000)
html=html.replace('__ATLAS__',atlas.toString('base64')).replace('__MOVES__',JSON.stringify(records).replaceAll('<','\\u003c'))
const target=root+'Theatre.html'
writeFileSync(target+'.part',html);renameSync(target+'.part',target)
console.log('Theatre',records.length,'chapters,',frame,'frames,',atlas.length,'preview bytes')
