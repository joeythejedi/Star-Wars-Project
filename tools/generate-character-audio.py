"""Original sustained character Foley, synthesized offline without recordings."""
from pathlib import Path
import json, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
OUT=Path(__file__).resolve().parents[1]/'assets/audio'
SR=24000
rng=np.random.default_rng(27015)
manifest=json.loads((OUT/'manifest.json').read_text())
for name,seconds in [('saber-hum',4),('jetpack-loop',4),('vader-breath',6)]:
 t=np.arange(SR*seconds)/SR
 if name=='saber-hum':
  data=(np.sin(2*np.pi*98*t)*.12+np.sin(2*np.pi*196*t)*.04+np.sin(2*np.pi*294*t)*.025)*(1+.12*np.sin(2*np.pi*3*t))
 elif name=='jetpack-loop':
  noise=sosfilt(butter(2,[90,2400],btype='band',fs=SR,output='sos'),rng.normal(size=len(t)))
  data=noise*.25+np.sin(2*np.pi*62*t)*.1+np.sin(2*np.pi*124*t)*.04
 else:
  data=np.zeros(len(t));noise=rng.normal(size=len(t))
  for start,duration,band,level in [(0.2,1.8,[300,1600],.28),(3,2.2,[130,800],.34)]:
   i=int(start*SR);n=int(duration*SR);u=np.arange(n)/SR
   breath=sosfilt(butter(3,band,btype='band',fs=SR,output='sos'),noise[i:i+n])
   breath+=.12*np.sin(2*np.pi*85*u)
   data[i:i+n]+=breath*np.sin(np.pi*np.arange(n)/n)**.7*level
 edge=240;data[:edge]*=np.linspace(0,1,edge);data[-edge:]*=np.linspace(1,0,edge);data=np.tanh(data)
 with tempfile.NamedTemporaryFile(suffix='.wav') as w:
  sf.write(w.name,data,SR,subtype='PCM_16')
  subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
 manifest[name]=dict(file=name+'.mp3',duration=seconds,sampleRate=SR,peak=round(float(np.max(np.abs(data))),4))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
