"""Original offline synthesis: no sampled recordings or borrowed franchise melodies.
Requires numpy, scipy, soundfile and ffmpeg. Run with the voice-generation venv.
"""
from pathlib import Path
import json, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/audio'
SR = 24000
rng = np.random.default_rng(70421)
def envelope(n, attack=.03, release=.15):
    e=np.ones(n);a=min(int(attack*SR),n//2);r=min(int(release*SR),n//2)
    if a: e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2
    if r: e[-r:]=np.cos(np.linspace(0,np.pi/2,r))**2
    return e
def save(name,data,fade=True):
    data=np.tanh(data*.85)
    peak=float(np.max(np.abs(data)));data*=.82/max(.82,peak)
    if fade: data[:int(SR*.3)]*=np.linspace(0,1,int(SR*.3))[:,None] if data.ndim==2 else np.linspace(0,1,int(SR*.3))
    if fade: data[-int(SR*.45):]*=np.linspace(1,0,int(SR*.45))[:,None] if data.ndim==2 else np.linspace(1,0,int(SR*.45))
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name,data,SR,subtype='PCM_16')
        subprocess.run(['ffmpeg','-y','-v','error','-i',w.name]+(['-af','loudnorm=I=-20:TP=-2:LRA=9,aresample=24000'] if name in ('ship','tension','battle','flight') else [])+['-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
    return {'file':name+'.mp3','duration':round(len(data)/SR,3),'sampleRate':SR,'peak':round(float(np.max(np.abs(data))),4)}
OUT.mkdir(exist_ok=True)
manifest=json.loads((OUT/'manifest.json').read_text()) if (OUT/'manifest.json').exists() else {}
# Sampled orchestral instruments, performing only the newly authored score.
from orchestral_score import render_score
import os
font=Path(os.environ.get('OUTER_RIM_SOUNDFONT','/usr/share/sounds/sf2/FluidR3_GM.sf2'))
for name,bpm,bars,root in [('ship',68,16,45),('tension',88,32,42),('battle',118,32,45),('flight',96,16,47)]:
    track=render_score(name,bpm,bars,root,SR,font)
    manifest[name]=save(name,track);print(name,manifest[name],flush=True)
for name,notes in [('terminal-start',[(720,.09),(1080,.13)]),('terminal-work',[(540,.065),(820,.08)]),('terminal-complete',[(660,.09),(880,.09),(1320,.22)])]:
    data=np.zeros(int(SR*1.1));offset=.02
    for f,d in notes:
        t=np.arange(int(SR*d))/SR;y=(np.sin(2*np.pi*f*t)+.18*np.sin(2*np.pi*f*2*t))*envelope(len(t),.006,.04)*.4
        i=int(offset*SR);data[i:i+len(y)]+=y;offset+=d+.05
    # Effects retain a quick onset; music's slow fade is inappropriate for interface feedback.
    manifest[name]=save(name,data,fade=False)
t=np.arange(SR*6)/SR
engine=sum(np.sin(2*np.pi*f*t)*g for f,g in [(48,.20),(72,.12),(120,.08),(240,.03)])
engine+=sosfilt(butter(2,1100,fs=SR,output='sos'),rng.normal(size=len(t)))*.12
# Tiny edge ramps prevent a discontinuity in the low engine loop.
edge=72;engine[:edge]*=np.linspace(0,1,edge);engine[-edge:]*=np.linspace(1,0,edge)
# The engine has only millisecond edge ramps, rather than a music-style fade.
with tempfile.NamedTemporaryFile(suffix='.wav') as w:
 sf.write(w.name,engine,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/'ship-engine.mp3')],check=True)
manifest['ship-engine']={'file':'ship-engine.mp3','duration':6,'sampleRate':SR,'peak':float(np.max(np.abs(engine)))}
t=np.arange(SR*2)/SR
whoosh=sosfilt(butter(2,1700,fs=SR,output='sos'),rng.normal(size=len(t)))*np.sin(np.pi*t/2)**2*.4
whoosh+=np.sin(2*np.pi*(95*t+90*t*t))*np.sin(np.pi*t/2)**2*.12
manifest['ship-pass']=save('ship-pass',whoosh)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
