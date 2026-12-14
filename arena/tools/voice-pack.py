"""Legacy 53-take importer for the old Mandarin-only pack.
For the current 148-take game, use tools/prepare-dialogue.py instead.

Use one WAV per performed take under the folder passed on the command line.
The runtime also accepts individual audio overrides without this build step.
"""
import argparse
import base64
import json
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('takes',type=Path)
parser.add_argument('--output',type=Path,default=Path('src/voice-takes.json'))
args = parser.parse_args()
rate = 24000
# Formant colour and target delivery rate are separate. Avoid slowing down a
# punchline just to deepen the voice. Pauses at the ends remain silent.
profiles = {'iori': (.882,1.02,78,2400), 'star': (1.163,1.061,112,1700),
            'star2': (.948,1.055,82,1900), 'lin': (1.011,1.071,104,3100)}
data = {}
for wav in sorted(args.takes.glob('*.wav')):
    role, slot = wav.stem.split('-')
    k = int(slot)
    pitch,speed,hp,presence = profiles[role]
    duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(wav)]))
    limit = [.68, .86, .88, .79, .93, .96, 2.6, 1.47, 2.42, 2.39, 2.36, 2.51, 2.38, 2.86][k]
    tempo = max(speed,(duration-.07)/limit) / pitch
    flt = f'atrim=start=0.049,asetpts=PTS-STARTPTS,aresample={rate},asetrate={round(rate*pitch)},aresample={rate},atempo={tempo:.6f},highpass=f={hp},equalizer=f={presence}:t=q:w=1.08:g=1.94,acompressor=threshold=.125:ratio=3:attack=7:release=67:makeup=1.42,afade=t=in:d=0.009'
    def render(cmd,output='mulaw'):
        return subprocess.check_output(['ffmpeg','-v','error','-threads','1','-i',str(wav),'-af',cmd,'-ar',str(rate),'-ac','1','-f',output,'-'])
    # Target about -17 dBFS over the voiced phrase. Leave headroom at peaks.
    import array, math
    samples = array.array('f',render(flt,'f32le'))
    rms = math.sqrt(sum(x*x for x in samples)/len(samples))
    gain = min(.155/max(.001,rms),.937/max(map(abs,samples)))
    end = len(samples)/rate
    encoded = render(flt+f',volume={gain:.4f},afade=t=out:st={max(0,end-.034):.5f}:d=0.033')
    assert end>.15 and max(map(abs,samples))>.03 and rms>.007, wav.name
    data[wav.stem] = base64.b64encode(encoded).decode()
    print(wav.stem,round(len(encoded)/rate,3),round(gain*rms,3))
if len(data)!=53:raise SystemExit('Expected 53 takes, found '+str(len(data)))
args.output.write_text(json.dumps(data,indent=1)+'\n')
