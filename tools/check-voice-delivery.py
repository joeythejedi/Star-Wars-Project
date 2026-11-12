"""Decode shipped directed atlases and audit actual cue audio. Requires numpy and ffmpeg."""
import json
import subprocess
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
profiles=json.loads((ROOT/'tools/voice-script.json').read_text())
count=0;lowest=1.;highest=0.;longest_hurt=0.
for ident,profile in profiles.items():
    if not profile.get('direction') and profile.get('performance')!='alien-v2':continue
    base=ROOT/'assets/voices'/ident
    meta=json.loads(base.with_suffix('.json').read_text())
    if profile.get('direction'):
        assert meta.get('direction')=={'style':profile['direction'],'version':3},ident+' stale direction'
    else:assert meta.get('performance')=={'style':'alien-v2','version':2},ident
    result=subprocess.run(['ffmpeg','-v','error','-threads','1','-i',str(base.with_suffix('.mp3')),
        '-ar','24000','-ac','1','-f','f32le','pipe:1'],stdout=subprocess.PIPE,check=True)
    pcm=np.frombuffer(result.stdout,dtype='<f4')
    assert np.isfinite(pcm).all(),ident
    for event,cues in meta['cues'].items():
        for i,cue in enumerate(cues):
            assert cue['text']==profile['lines'][event][i],ident+' caption'
            start=int(round(cue['start']*24000));end=int(round((cue['start']+cue['duration'])*24000))
            audio=pcm[start:end]
            assert len(audio)>1200 and end<=len(pcm)+24,(ident,event,i,'extent')
            rms=float(np.sqrt(np.mean(audio**2)));peak=float(np.max(np.abs(audio)))
            assert rms>.002,(ident,event,i,'silent cue',rms)
            assert peak<.99,(ident,event,i,'clipping',peak)
            assert abs(float(np.mean(audio)))<.04,(ident,event,i,'DC offset')
            if event=='hurt' and profile.get('shortHurt'):
                longest_hurt=max(longest_hurt,cue['duration']);assert cue['duration']<=.951,(ident,'long hurt')
            lowest=min(lowest,rms);highest=max(highest,peak);count+=1
print(f'Decoded {count} directed/alien cues: minimum RMS {lowest:.4f}, maximum peak {highest:.4f}, longest directed hurt {longest_hurt:.3f}s; captions and extents match.')
