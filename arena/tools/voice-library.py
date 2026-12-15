"""Decode the exact in-game voice bank to named, editable PCM takes."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import csv
import argparse
import base64
import json
import io
import subprocess
import struct
import wave

root = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument('--output', type=Path, default=root/'Voice-Lines.zip')
args = ap.parse_args()
takes = json.loads((root/'src/voice-takes.json').read_text())
extra = json.loads((root/'src/calls.json').read_text())
assert not takes.keys() & extra.keys()
takes.update(extra)
rows = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {acts} from './src/demonstration.js'
import {voiceSource} from './src/voice-sources.js'
import {lines} from './src/repertoire.js'
import {calls,entrances} from './src/calls.js'
import {roster} from './src/data.js'
const context={select:'登场',throw:'投技',win:'胜利',break:'爆气',parry:'弹反'}
const moves=acts.map(a=>[a.id+'-'+a.k,a.fighter,a.name,lines[a.id][a.k]])
for(const {id,name} of roster) for(const [k,line] of Object.entries(entrances[id])) moves.push([id+'-'+k,name,context[k],line])
for(const [k,line] of Object.entries(calls)) moves.push(['ref-'+k,'英文裁判',k,line])
console.log(JSON.stringify(moves.map(row=>[...row,voiceSource(row[0])])))
"""],cwd=root))
assert {r[0] for r in rows} == set(takes) and len(rows)==148 and all(all(r) for r in rows)
def decode(i):
    v = (~i)&255
    magnitude = ((((v&15)*8+132)<<((v>>4)&7))-132)
    return struct.pack('<h', -magnitude if v&128 else magnitude)

pcm = tuple(decode(i) for i in range(256))
archive = args.output
archive.parent.mkdir(parents=True,exist_ok=True)
tmp = archive.with_suffix('.zip.part')
table = io.StringIO()
writer = csv.writer(table)
writer.writerow(['文件','角色','招式或场合','台词','秒','来源'])
doc = """# 次元擂台 · 配音分轨

本包提供 92 条中文招式配音、30 条角色登场及实战台词、26 条英文报幕。每段为 24 kHz、16 位、单声道 WAV。文件名与游戏内编号一致，招式名称与台词见「台词表.csv」。

林黛玉和派大星分别参考 [央视网 1987 版《红楼梦》](https://tv.cctv.com/2009/12/27/VIDE1355623946576347.shtml) 和 [央视网《新海绵宝宝》](https://tv.cctv.com/2017/02/16/VIDENe66KMNgzQLeAHFMHIfo170216.shtml) 的人物对白。诸葛亮、KUN、五五开各有 3 条剪自项目提供的视频，其余各 15 条按对应视频中的声音合成。来源见台词表。英文裁判与八神庵使用独立设计的声音。使用 [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) 合成新台词，并做动态处理、均衡和混响。新合成的台词不代表原说话人的实际发言。

WAV 从游戏内的 μ-law 音频解码，保留实机播放前的分轨。音乐和出招音效由游戏另行混合。

要换成自己的录音，在「设置 → 台词试听与替换」中选择角色或裁判与台词，点击「替换录音」。录音保存在当前浏览器，点击「恢复内置」可以还原。轻击在第三段发声，必杀和奇招在起手时发声。短台词建议控制在 1.4 秒以内，长台词建议在 3.5 秒以内。

开发者可将 148 段录音放在同一目录，保持文件名，用 python3 tools/prepare-dialogue.py WAV 重新生成音库，再用 npm run build 打包。此流程会重新处理音色和音量，建议使用未经处理的录音。
"""
with ZipFile(tmp, 'w', ZIP_DEFLATED, compresslevel=6) as z:
    for key, fighter, name, text, source in rows:
        raw = base64.b64decode(takes[key],validate=True)
        output = io.BytesIO()
        with wave.open(output,'wb') as w:
            w.setparams((1,2,24000,len(raw),'NONE','not compressed'))
            w.writeframes(b''.join(pcm[v] for v in raw))
        path = 'WAV/'+key+'.wav'
        z.writestr(path,output.getvalue())
        writer.writerow([path,fighter,name,text,round(len(raw)/24000,3),source])
    z.writestr('台词表.csv',table.getvalue().encode('utf-8-sig'))
    z.writestr('说明.md',doc)
with ZipFile(tmp) as z:
    assert not z.testzip()
    for key in takes:
        with wave.open(io.BytesIO(z.read('WAV/'+key+'.wav'))) as w:
            assert w.getsampwidth()==2 and w.getframerate()==24000 and w.getnchannels()==1
            assert w.getnframes()==len(base64.b64decode(takes[key]))
tmp.replace(archive)
print(archive.name,len(takes),'PCM WAV recordings',archive.stat().st_size,'bytes')
