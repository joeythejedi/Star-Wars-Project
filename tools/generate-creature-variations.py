"""Original multi-gesture creature performances, not pitch-shifted copies of one roar."""
from pathlib import Path
import json,tempfile,subprocess
import numpy as np
from scipy.signal import butter,sosfilt,iirpeak,lfilter
import soundfile as sf
OUT=Path(__file__).resolve().parents[1]/'assets/audio';SR=24000
manifest=json.loads((OUT/'manifest.json').read_text())
for name,spec in list(manifest.items()):
 if not spec.get('creature'):continue
 f0=spec['fundamental'];seed=sum(map(ord,name));style=spec['style']
 for kind,index in [('challenge',0),('pain',1),('defeat',2)]:
  rng=np.random.default_rng(seed+index*137);length=spec['duration']*[.92,.46,1.18][index];t=np.arange(int(length*SR))/SR;u=t/length
  pitch=f0*(1+(.12 if index==0 else .28 if index==1 else -.1)*np.sin(np.pi*u)-(.14 if index<2 else .47)*u)
  phase=2*np.pi*np.cumsum(pitch*(1+.025*np.sin(t*(17+index*5))))/SR
  voice=sum(np.sin(k*phase+rng.uniform(-.1,.1))/k**1.3 for k in range(1,18))
  noise=sosfilt(butter(2,[90,4500],fs=SR,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))
  formant=max(260,min(2500,f0*5));b,a=iirpeak(formant,3,fs=SR)
  voice=.18*voice+.35*lfilter(b,a,voice)+noise*(.28 if index==1 else .16)
  envelope=np.sin(np.pi*u)**(.65 if index==2 else 1.1)
  if index==0:envelope*=.3+.7*np.sin(np.pi*u*2)**2
  if style in ('click','bark','croak','chirp'):envelope*=np.maximum(0,np.sin(t*(18+index*9)))**.7
  if style in ('wet','snort','rasp'):voice*=.72+.28*np.sin(t*(35+index*7))**2
  voice=np.tanh(voice*1.2)*envelope;voice-=voice.mean();voice*=min(1,.75/max(.001,np.max(np.abs(voice))))
  ident=name+'-'+kind
  with tempfile.NamedTemporaryFile(suffix='.wav') as w:
   sf.write(w.name,voice,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-v','error','-threads','1','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/(ident+'.mp3'))],check=True)
  manifest[ident]={'file':ident+'.mp3','duration':round(length,3),'sampleRate':SR,'peak':round(float(np.max(np.abs(voice))),4),'performance':kind,'species':spec['creature']}
 print(spec['creature'],flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
