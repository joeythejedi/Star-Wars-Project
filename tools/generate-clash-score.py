"""Original phase escalation and outcome scores using the credited FluidR3 bank."""
from pathlib import Path
import json, os, subprocess, tempfile
import numpy as np
import soundfile as sf
from orchestral_score import render_score
OUT=Path(__file__).resolve().parents[1]/'assets/audio';SR=24000
font=Path(os.environ.get('OUTER_RIM_SOUNDFONT','/usr/share/sounds/sf2/FluidR3_GM.sf2'))
manifest=json.loads((OUT/'manifest.json').read_text())
for name,bpm,bars,root in [('clash-rise',124,16,45),('clash-finale',138,16,45),('victory',96,4,48),('defeat',72,3,45)]:
 data=render_score(name,bpm,bars,root,SR,font);data=np.tanh(data*.85);data*=min(1,.82/max(.001,np.max(np.abs(data))))
 data[:int(SR*.08)]*=np.linspace(0,1,int(SR*.08))[:,None];data[-int(SR*.6):]*=np.linspace(1,0,int(SR*.6))[:,None]
 with tempfile.NamedTemporaryFile(suffix='.wav') as w:
  sf.write(w.name,data,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-v','error','-i',w.name,'-af','loudnorm=I=-20:TP=-2:LRA=9,aresample=24000','-c:a','libmp3lame','-b:a','128k',str(OUT/(name+'.mp3'))],check=True)
 manifest[name]=dict(file=name+'.mp3',duration=round(len(data)/SR,3),sampleRate=SR,peak=round(float(np.max(np.abs(data))),4));print(name,flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
