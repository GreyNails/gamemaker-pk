"""Encode the gallery captured by reel.cjs and verify the picture, audio and chapter table."""
import argparse
import json
from pathlib import Path
import subprocess
import wave

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('folder', type=Path, default=Path('reel'), nargs='?')
parser.add_argument('--new', action='store_true', help='Start from the first trick')
parser.add_argument('--compact', action='store_true', help='720p version for sharing')
parser.add_argument('--nvenc', action='store_true', help='Use the NVIDIA H.264 encoder for the compact version')
parser.add_argument('-o', '--output', type=Path)
opt = parser.parse_args()
folder = opt.folder.resolve()
chapters = json.loads((folder/'chapters.json').read_text())
expansion = chapters[0][0] == 53
if expansion and opt.new:
    parser.error('--new selects tricks from the original reel only')
stem = 'Roster-Moves' if expansion else 'New-Moves' if opt.new else 'All-Moves'
target = opt.output or Path(__file__).resolve().parents[1] / (stem + ('' if opt.compact else '-HD') + '.mp4')
if opt.nvenc and not opt.compact:
    parser.error('--nvenc is for the compact version')
timing = json.loads((folder/'events.json').read_text())
seconds, fps = timing['duration'], timing.get('fps', 30)
assert fps in (30, 60)
edits = {'spotlight': ('KUN-Zhuge', 'KUN 与诸葛亮 · 九招试演', [67,77,74,76,78,64,63,65,62]),
         'signature': ('Signature-Lines', '三招原声实录', [62,75,91])}
edit = timing.get('cut')
if edit:
    if opt.new:
        parser.error('--new selects tricks from the original reel only')
    basename, title, ids = edits[edit]
    stem = basename
    target = opt.output or Path(__file__).resolve().parents[1] / (stem + ('-720p' if opt.compact else '') + '.mp4')
    assert [c[0] for c in chapters] == ids
else:
    assert [c[0] for c in chapters] == list(range(53,92) if expansion else range(53))
    title = '诸葛亮、KUN 与五五开' if expansion else '奇招六式' if opt.new else '首发阵容试演'
cuts = chapters[29:] if opt.new else chapters
offset = round(cuts[0][1]*fps)
frames = round(seconds*fps)-offset
length = frames/fps
audio = folder/'reel.wav'
if not audio.exists():
    subprocess.run(['node','tools/reel-sound.cjs',str(folder/'events.json'),str(audio)],check=True)
with wave.open(str(audio),'rb') as f:
    assert abs(f.getnframes()/f.getframerate()-seconds) < .001 and f.getnchannels() == 2
assert all((folder/f'frame-{i:05}.jpg').stat().st_size > 1000 for i in range(offset, offset+frames))
meta = [';FFMETADATA1','title=次元擂台 · '+title]
starts = [round(c[1]*fps)-offset for c in cuts]+[frames]
keys = ','.join(f'{frame/fps:.7f}' for frame in starts[:-1])
for i, (_,start,hero,skill) in enumerate(cuts):
    meta += ['[CHAPTER]','TIMEBASE=1/'+str(fps),'START='+str(starts[i]),
             'END='+str(starts[i+1]),'title='+hero+' · '+skill]
table = folder/(stem+'.txt')
table.write_text('\n'.join(meta)+'\n',encoding='utf-8')
tmp = target.with_suffix('.mp4.part')
video = ['-c:v','libx264','-crf','17','-threads','10','-preset','medium']
if edit:
    video = ['-c:v','libx264','-threads','8','-crf','18','-preset','medium',
             '-maxrate','18700k','-bufsize','23800k']
scale = 'scale=in_range=full:out_range=limited:out_color_matrix=bt709'
if opt.compact:
    target_rate, peak = (6150, 7280) if opt.new or expansion or edit else (4060, 4480)
    if opt.nvenc:
        video = ['-c:v','h264_nvenc','-preset','slow','-rc','vbr_hq','-rc-lookahead','32',
                 '-bf','3','-spatial_aq','1','-temporal_aq','1','-forced-idr','1']
    else:
        video = ['-c:v','libx264','-threads','10','-preset','medium']
    video.extend(['-b:v',f'{target_rate}k','-maxrate',f'{peak}k','-bufsize',f'{2*peak}k'])
    scale += ':w=1280:h=720:flags=lanczos'
subprocess.run(['ffmpeg','-xerror','-loglevel','error','-framerate',str(fps),
 '-start_number',str(offset),'-i',str(folder/'frame-%05d.jpg'),'-ss',str(offset/fps),'-i',str(audio),
 '-f','ffmetadata','-i',str(table),'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
 *video,'-force_key_frames',keys,'-filter_threads','4','-vf',scale,'-colorspace','bt709',
 '-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p',
 '-c:a','aac','-b:a','224k','-movflags','+faststart','-t',str(length),'-y','-f','mp4',str(tmp)],check=True)
info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_chapters','-of','json',str(tmp)]))
assert len(info['chapters']) == len(cuts)
for i, c in enumerate(info['chapters']):
    assert abs(float(c['start_time'])-starts[i]/fps) < .002
    assert c['tags']['title'] == ' · '.join(cuts[i][2:])
video, audio = info['streams'][:2]
assert int(video['nb_frames']) == frames and video['r_frame_rate'] == f'{fps}/1'
assert abs(float(audio['duration'])-length) < .005
subprocess.run(['ffmpeg','-xerror','-v','error','-threads','6','-i',str(tmp),'-f','null','-'],check=True)
tmp.replace(target)
print(target, frames, length, len(cuts), target.stat().st_size)
