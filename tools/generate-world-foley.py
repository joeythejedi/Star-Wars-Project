"""Original terrain footsteps and environmental beds, no external recordings."""
from pathlib import Path
import json, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
OUT=Path(__file__).resolve().parents[1]/'assets/audio';SR=24000
rng=np.random.default_rng(162435)
manifest=json.loads((OUT/'manifest.json').read_text())
def band(noise,lo,hi):return sosfilt(butter(2,[lo,hi],btype='band',fs=SR,output='sos'),noise)
def save(name,data):
 data=np.tanh(data);edge=min(240,len(data)//4);data[:edge]*=np.linspace(0,1,edge);data[-edge:]*=np.linspace(1,0,edge)
 with tempfile.NamedTemporaryFile(suffix='.wav') as w:
  sf.write(w.name,data,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
 manifest[name]=dict(file=name+'.mp3',duration=round(len(data)/SR,3),sampleRate=SR,peak=round(float(np.max(np.abs(data))),4))
for surface in ('metal','stone','sand','soft'):
 for variant in range(3):
  t=np.arange(int(SR*.38))/SR;n=rng.normal(size=len(t));f=1+variant*.08
  if surface=='metal':data=.25*band(n,500,6000)*np.exp(-t*45)+.18*np.sin(2*np.pi*170*f*t)*np.exp(-t*20)+.08*np.sin(2*np.pi*410*f*t)*np.exp(-t*13)
  elif surface=='stone':data=.3*band(n,180,4200)*np.exp(-t*45)+.15*np.sin(2*np.pi*92*f*t)*np.exp(-t*28)
  elif surface=='sand':data=.34*band(n,350,3500)*np.exp(-t*14)*(1-np.exp(-t*90))
  else:data=.28*band(n,160,2600)*np.exp(-t*19)*(1-np.exp(-t*130))+.1*np.sin(2*np.pi*74*f*t)*np.exp(-t*30)
  save(f'step-{surface}-{variant}',data)
t=np.arange(SR*12)/SR;n=rng.normal(size=len(t))
for environment in ('wind','forest','industrial','water'):
 if environment=='wind':data=band(n,90,1500)*(.16+.08*np.sin(2*np.pi*t/12))
 elif environment=='forest':
  data=band(n,700,4500)*(.13+.04*np.sin(2*np.pi*t/6))
  for i in range(8):
   start=int((.8+i*1.3)*SR);u=np.arange(int(.12*SR))/SR;data[start:start+len(u)]+=.035*np.sin(2*np.pi*(1900+500*np.sin(u*30))*u)*np.sin(np.pi*u/.12)**2
 elif environment=='industrial':data=.09*np.sin(2*np.pi*50*t)+.025*np.sin(2*np.pi*150*t)+band(n,110,1600)*.09
 else:data=band(n,170,2200)*(.1+.12*(.5+.5*np.sin(2*np.pi*t/6))**2)
 save('ambient-'+environment,data)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
