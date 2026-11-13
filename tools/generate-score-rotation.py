"""Long-form original arrangements with distinct orchestration and eight-bar development."""
from pathlib import Path
import json,os,subprocess,tempfile
import numpy as np
import soundfile as sf
from orchestral_score import render_score
OUT=Path(__file__).resolve().parents[1]/'assets/audio';SR=24000
font=Path(os.environ.get('OUTER_RIM_SOUNDFONT','/usr/share/sounds/sf2/FluidR3_GM.sf2'))
manifest=json.loads((OUT/'manifest.json').read_text())
tracks=[('battle-republic','battle',110,64,48,1),('battle-shadow','battle',104,64,42,2),('battle-frontline','battle',120,72,45,3),('battle-vanguard','battle',128,80,47,6),('flight-alt','flight',112,64,47,5),('ship-watch','ship',72,48,48,2),('ship-quiet','ship',68,40,50,4),('clash-rise-alt','clash-rise',120,64,43,2),('clash-finale-alt','clash-finale',132,72,45,3),('clash-finale-long','clash-finale',138,80,46,1),('explore-alt','tension',92,48,47,5)]
for ident,name,bpm,bars,root,variation in tracks:
 data=render_score(name,bpm,bars,root,SR,font,variation)
 # Playback overlaps tails with the next arrangement; only millisecond ramps are needed.
 data=np.tanh(data*.85);edge=120;data[:edge]*=np.linspace(0,1,edge)[:,None];data[-edge:]*=np.linspace(1,0,edge)[:,None]
 with tempfile.NamedTemporaryFile(suffix='.wav') as w:
  sf.write(w.name,data,SR,subtype='PCM_16')
  subprocess.run(['ffmpeg','-y','-v','error','-threads','1','-i',w.name,'-af','loudnorm=I=-22:TP=-2:LRA=10,aresample=24000','-c:a','libmp3lame','-b:a','128k',str(OUT/(ident+'.mp3'))],check=True)
 manifest[ident]=dict(file=ident+'.mp3',duration=round(len(data)/SR,3),sampleRate=SR,peak=round(float(np.max(np.abs(data))),4),bpm=bpm,originalArrangement=True)
 print(ident,manifest[ident]['duration'],flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
