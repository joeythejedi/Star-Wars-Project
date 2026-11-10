"""Deterministic original apparatus Foley. No samples; numpy/soundfile/ffmpeg."""
from pathlib import Path
import json, subprocess, tempfile
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/audio'
SR = 24000
rng = np.random.default_rng(90314)
manifest = json.loads((OUT/'manifest.json').read_text())
for family in ('gong', 'winch', 'pump'):
    for stage in ('start', 'work', 'complete'):
        duration = (1.8 if family == 'gong' else .65) if stage != 'complete' else 2.2
        t = np.arange(int(SR*duration))/SR
        if family == 'gong':
            # Inharmonic bronze modes: quiet working taps, full completion strike.
            f = 155 if stage == 'work' else 118
            data = sum(np.sin(2*np.pi*f*ratio*t)*np.exp(-t*(1.4+i*.45))/(1+i)
                       for i,ratio in enumerate((1,1.47,2.09,2.56,3.73,5.14)))
            data *= .18 if stage == 'work' else .35
        elif family == 'winch':
            pulses = np.exp(-((t*14)%1)*18)
            noise = sosfilt(butter(2,[550,3200],btype='band',fs=SR,output='sos'),rng.normal(size=len(t)))
            data = .14*np.sin(2*np.pi*84*t)+.24*noise*pulses
            if stage == 'complete': data *= np.exp(-t*2); data += .15*np.sin(2*np.pi*190*t)*np.exp(-t*9)
        else:
            noise = sosfilt(butter(2,[180,2000],btype='band',fs=SR,output='sos'),rng.normal(size=len(t)))
            data = .22*noise*(.65+.35*np.sin(2*np.pi*5*t))+.12*np.sin(2*np.pi*56*t)
            if stage == 'complete': data *= np.exp(-t*2); data += .12*np.sin(2*np.pi*320*t)*np.exp(-t*12)
        edge = min(240, len(t)//4)
        data[:edge] *= np.linspace(0,1,edge);data[-edge:] *= np.linspace(1,0,edge)
        data = np.tanh(data)
        name = f'{family}-{stage}'
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name,data,SR,subtype='PCM_16')
            subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
        manifest[name] = dict(file=name+'.mp3',duration=round(duration,3),sampleRate=SR,peak=round(float(np.max(np.abs(data))),4))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
