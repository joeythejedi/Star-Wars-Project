"""Original creature vocal design and physical attack Foley. No franchise samples."""
from pathlib import Path
import json, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt, iirpeak, lfilter
import soundfile as sf
OUT=Path(__file__).resolve().parents[1]/'assets/audio';SR=24000
rng=np.random.default_rng(61745)
manifest=json.loads((OUT/'manifest.json').read_text())
# Fundamental, duration, formant, roughness, articulation: authored per creature.
profiles={
 'gorog':(42,2.8,340,.25,'bellow'),'rancor':(65,2.1,550,.4,'rasp'),
 'sarlacc':(31,3,250,.5,'wet'),'wampa':(85,1.9,730,.25,'howl'),
 'zillo':(36,2.6,1100,.18,'shriek'),'krayt':(48,2.3,440,.25,'bark'),
 'acklay':(240,1.5,1900,.2,'click'),'reek':(90,1.7,390,.5,'snort'),
 'nexu':(170,1.4,980,.35,'rasp'),'exogorth':(28,3.2,210,.7,'breath'),
 'roggwart':(68,2,650,.45,'bellow'),'rathtar':(95,1.6,500,.45,'wet'),
 'summa':(21,3.5,170,.2,'howl'),'gundark':(110,1.8,900,.3,'bark'),
 'mythosaur':(32,3,350,.32,'bellow'),'oggdo':(100,1.6,370,.38,'croak'),
 'terentatek':(56,2.2,760,.5,'rasp'),'drexl':(180,1.7,1600,.25,'shriek'),
 'colo':(45,2.7,280,.42,'wet'),'fambaa':(38,2.6,420,.15,'horn'),
 'krykna':(200,1.5,2200,.3,'click'),'mudhorn':(72,1.8,330,.6,'snort'),
 'gorax':(55,2.5,620,.35,'bellow'),'klorslug':(60,2,290,.65,'wet'),
 'mynock':(380,1.2,2500,.15,'chirp'),'geonosian-queen':(125,2.4,1700,.32,'shriek'),
}
def band(n,lo,hi):return sosfilt(butter(2,[lo,hi],btype='band',fs=SR,output='sos'),n)
def save(name,data,extra=None):
 data=np.tanh(data);peak=np.max(np.abs(data));data*=min(1,.8/max(.001,peak));edge=240;data[:edge]*=np.linspace(0,1,edge);data[-edge:]*=np.linspace(1,0,edge)
 with tempfile.NamedTemporaryFile(suffix='.wav') as w:
  sf.write(w.name,data,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
 manifest[name]=dict(file=name+'.mp3',duration=round(len(data)/SR,3),sampleRate=SR,peak=round(float(np.max(np.abs(data))),4),**(extra or {}))
for ident,(pitch,duration,formant,roughness,style) in profiles.items():
 t=np.arange(int(duration*SR))/SR;u=t/duration
 contour=1+.2*np.sin(np.pi*u)-.35*u+.02*np.sin(t*27)
 phase=2*np.pi*np.cumsum(pitch*contour)/SR
 voiced=sum(np.sin(k*phase)/k**1.25 for k in range(1,16))
 b,a=iirpeak(formant,2.8,fs=SR);resonance=lfilter(b,a,voiced)
 noise=band(rng.normal(size=len(t)),100,min(6500,formant*3))
 data=voiced*.17+resonance*.5+noise*roughness
 if style in ('bark','click','croak','chirp'):data*=np.maximum(0,np.sin(t*({'bark':9,'click':39,'croak':24,'chirp':18}[style])))**1.4
 if style in ('wet','rasp','snort'):data*=.6+.4*np.sin(t*({'wet':19,'rasp':47,'snort':13}[style]))**2
 if style in ('shriek','howl'):data+=.11*np.sin(phase*2.03+.5*np.sin(t*12))
 if style=='breath':data=noise*.45+voiced*.04
 if style=='horn':data=voiced*.22+resonance*.6
 data*=np.sin(np.pi*u)**.8
 save('kaiju-'+ident,data,dict(creature=ident,style=style,fundamental=pitch))
for action in ('strike','bite','sweep','travel','spit','cast','throw'):
 for stage in ('windup','impact'):
  duration=.6 if stage=='windup' else .85;t=np.arange(int(duration*SR))/SR;n=rng.normal(size=len(t))
  if action=='strike':data=band(n,70,1200)*.3+np.sin(2*np.pi*(75*t-20*t*t))*.22
  elif action=='bite':data=band(n,350,5000)*.3+np.sin(2*np.pi*230*t)*np.exp(-t*25)*.15
  elif action=='sweep':data=band(n,180,2400)*.34
  elif action=='travel':data=band(n,55,1400)*.3+np.sin(2*np.pi*48*t)*.13
  elif action=='spit':data=band(n,300,3500)*.34*(.6+.4*np.sin(t*55))
  elif action=='cast':data=band(n,550,6000)*.2+np.sin(2*np.pi*(180*t+320*t*t))*.1
  else:data=band(n,80,3000)*.3*(.5+.5*np.sin(t*65))
  data*=np.sin(np.pi*t/duration)**1.5 if stage=='windup' else np.exp(-t*8)*(1-np.exp(-t*180))
  save(f'kaiju-{action}-{stage}',data)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
