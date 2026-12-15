"""Trim and master recorded or synthesized dialogue. Does not train a voice model.
Input files keyed e.g. lin-8.wav, iori-select.wav, ref-final.wav, 24 kHz mono.
Set --listen to keep the pre-encode WAVs for listening tests.
"""
from pathlib import Path
import subprocess as sp
import argparse,base64,json,math,wave
import numpy as np
from scipy import signal
from concurrent.futures import ThreadPoolExecutor

ap=argparse.ArgumentParser()
ap.add_argument('inputs',type=Path)
ap.add_argument('--listen',type=Path)
ap.add_argument('--out',type=Path,default=Path('src'))
ap.add_argument('--only',nargs='+',help='Only these roles or specific takes, e.g. cai or cai-10')
args=ap.parse_args()
root=Path(__file__).resolve().parents[1]
if args.listen: args.listen.mkdir(exist_ok=True,parents=True)
args.out.mkdir(exist_ok=True,parents=True)
db=json.loads(sp.check_output(['node','--input-type=module','-e',"""
import {acts} from './src/demonstration.js'
import {calls,entrances} from './src/calls.js'
import {samples} from './src/voice-sources.js'
const time=Object.fromEntries(acts.map(a=>[a.id+'-'+a.k,(a.frames-(a.k===0?54:a.k===13?35:15))/60-.13]))
const misc={...Object.fromEntries(Object.keys(calls).map(k=>['ref-'+k,1.39])),...Object.fromEntries(Object.entries(entrances).flatMap(([id,m])=>Object.keys(m).map(k=>[id+'-'+k,1.96])))}
console.log(JSON.stringify({time,misc,samples}))
"""],cwd=root))
if args.only:
 keys=set(db['time'])|set(db['misc'])
 unknown=set(args.only)-keys-{key.split('-')[0] for key in keys}
 if unknown:ap.error('unknown voice ids: '+', '.join(sorted(unknown)))
sr=24000
# Preserve the fine structure of standard dialogue. A separate cabinet and
# a low parallel layer give English calls weight, without slowing delivery.
def run(a,flt):
 opts=['-f','f32le','-ac','1','-ar',str(sr)]
 return np.frombuffer(sp.check_output(['ffmpeg','-hide_banner','-v','error','-threads','1',*opts,'-i','pipe:0','-af',flt,*opts,'pipe:1'],input=a.astype('<f4').tobytes()),dtype='<f4').astype(float)
def filt(a,freq,gain,band):
 w=2*np.pi*freq/sr;alpha=math.sin(w)/(2*band);g=10**(gain/40)
 return signal.lfilter([1+alpha*g,-2*math.cos(w),1-alpha*g],[1+alpha/g,-2*math.cos(w),1-alpha/g],a)
def voice(pair):
 name,limit=pair
 role,key=name.split('-')
 f=args.inputs/(name+'.wav')
 with wave.open(str(f)) as wav:
  assert (wav.getframerate(),wav.getnchannels(),wav.getsampwidth())==(sr,1,2)
  raw=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2').astype(float)/32768
 peak=max(abs(raw))
 assert peak>.015,name
 rms=np.sqrt(np.mean(raw[:len(raw)//120*120].reshape(-1,120)**2,axis=1))
 voiced=np.where(rms>max(.00165,.027*rms.max()))[0]
 a=raw[max(0,voiced[0]-11)*120:(voiced[-1]+19)*120]
 if role=='ref':
  limit=min(limit,1.1 if key.startswith('round') or key in ['final','ko'] else 1.37)
 if key.isdigit() and name not in db['samples']:
  limit=min(limit,[.78,.99,1.05,.93,1.04,1.06,2.62,1.55,2.49,2.44,2.52,2.66,2.52,2.97][int(key)])
 # Pitch offsets are intentionally small. The stage persona comes primarily
 # from the performance itself. The two star forms share a speaker.
 pitch,tempo,low,eq={
 'zhuge':(1.,1.,65,[(185,1.4,.85),(448,-1.6,.9),(2210,.8,1.2)]),
 'cai':(1.,1.,82,[(372,-1.2,1.12),(1880,1.48,.83),(3140,1.12,1.15)]),
 'lu':(1.,1.,71,[(150,1.2,1.11),(710,-.67,1.17),(2630,1.44,1.24)]),
 'lin':(.988,1.004,112,[(320,-.4,.7),(2250,.68,1.12),(4790,-.72,2.4),(8680,-2.4,1.4)]),
 'star':(.989,1.003,79,[(231,1.52,1.12),(743,.95,1.8),(1400,-.85,1.22),(2450,.77,1.13)]),
 'star2':(.954,.992,66,[(153,1.86,.88),(730,.92,1.8),(1920,1.2,1.)]),
 'iori':(.986,1.039,67,[(143,1.7,.85),(336,-1.8,1.),(2110,2.2,1.05)]),
 'ref':(.901,.906,47,[(109,2.35,.9),(264,-2.07,1.35),(1610,1.04,1.1),(3490,3.65,1.2)])}[role]
 if name in db['samples']:
  if len(a)/sr>limit:raise ValueError(f'{name} overshoots the scene. Adjust the cut or animation, not playback speed.')
 else:tempo=max(tempo,len(a)/sr/(limit-.026))
 if role=='ref' and key in ('fight','ko'):tempo=max(.832,len(a)/sr/(limit-.026))
 if name in ('star-0','star-select','star-12','lin-8','lin-9','lin-2'):pitch=.965
 if (pitch,tempo)!=(1.,1.):
  a=run(a,f'asetrate={round(pitch*sr)},aresample={sr},atempo={tempo/pitch:.5f}')
 a=signal.sosfilt(signal.butter(2,low,btype='highpass',fs=sr,output='sos'),a)
 for args1 in eq:a=filt(a,*args1)
 a*=.16/max(.001,np.sqrt(np.mean(a*a)))
 if role=='ref':
  # An intentionally non-periodic pair of early reflections, followed by a
  # short stone-room tail. Preserve the transient of the consonants.
  a=np.tanh(1.75*a)*.68
  dark=run(a,'asetrate=18720,aresample=24000,atempo=1.28205,lowpass=f=490')
  a[:min(len(dark),len(a))]+=dark[:len(a)]*.21
  ir=np.zeros(6340);ir[0]=1
  ir[[526,1042,1663,2902]]=[.12,-.09,.075,.048]
  rng=np.random.default_rng(42)
  ir[730:]+=rng.normal(0,.007,len(ir)-730)*np.exp(-np.arange(len(ir)-730)/1900.)
  a=signal.fftconvolve(a,ir)[:int(sr*(limit+.16))]
 elif role in ('star','star2','iori'):
  a=.67*np.tanh(1.65*a)
 else:a=.83*np.tanh(1.24*a)
 a*=min(.869/max(abs(a)),(.162 if role=='ref' else .147)/np.sqrt(np.mean(a*a)))
 n=min(len(a)//3,224)
 a[:n]*=np.linspace(0,1,n)
 a[-616:]*=np.linspace(1,0,616)
 if args.listen:
  with wave.open(str(args.listen/(name+'.wav')),'wb') as w:
   w.setparams((1,2,sr,len(a),'NONE','not compressed'));w.writeframes((a*32767).astype('<i2').tobytes())
 raw=sp.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-f','mulaw','-ar',str(sr),'pipe:1'],input=a.astype('<f4').tobytes())
 assert .155<len(raw)/sr and len(raw)/sr<limit+.215,(name,len(raw)/sr,limit)
 print(name,round(len(raw)/sr,3),round(tempo,3),flush=True)
 return name,base64.b64encode(raw).decode()
for batch,filename in [('time','voice-takes'),('misc','calls')]:
 data=json.loads((root/'src'/(filename+'.json')).read_text()) if args.only else {}
 todo={k:v for k,v in db[batch].items() if not args.only or k in args.only or k.split('-')[0] in args.only}
 if not todo:continue
 with ThreadPoolExecutor(max_workers=4) as pool:data.update(dict(pool.map(voice,todo.items())))
 (args.out/(filename+'.json')).write_text(json.dumps(data,indent=1)+'\n')
