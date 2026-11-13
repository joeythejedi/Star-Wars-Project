"""Decode every shipped voice cue and sound file; record technical and exertion-script findings."""
import argparse,json,re,subprocess
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
def decode(path):
    out=subprocess.run(['ffmpeg','-v','error','-threads','1','-i',str(path),'-ar','24000','-ac','1','-f','f32le','pipe:1'],stdout=subprocess.PIPE,check=True)
    return np.frombuffer(out.stdout,dtype='<f4')
def measurements(pcm):
    return {'seconds':round(len(pcm)/24000,3),'peak':round(float(np.max(np.abs(pcm))),5),'rms':round(float(np.sqrt(np.mean(pcm.astype(float)**2))),5),'dc':round(float(np.mean(pcm)),5)}
def audit():
    profiles=json.loads((ROOT/'tools/voice-script.json').read_text());report={'voiceBanks':[],'sounds':[],'issues':[],'voiceCues':0,'spelledExertions':0}
    nonsense=re.compile(r'^(?:hrr?gh|ngh|nhh|hmph|argh|ugh|oof|gah)[!., ]*$',re.I)
    for ident,profile in profiles.items():
        path=ROOT/'assets/voices'/ident;meta=json.loads(path.with_suffix('.json').read_text());pcm=decode(path.with_suffix('.mp3'));stats=measurements(pcm);stats.update(speaker=ident,cues=0,nonverbal=0)
        for event,lines in profile['lines'].items():
            cues=meta['cues'].get(event,[])
            if len(cues)!=len(lines):report['issues'].append([ident,event,'cue count'])
            for index,cue in enumerate(cues):
                start=round(cue['start']*24000);end=round((cue['start']+cue['duration'])*24000);audio=pcm[start:end]
                stats['cues']+=1;report['voiceCues']+=1
                if cue['text'].startswith('['):stats['nonverbal']+=1
                if event in ('hurt','death','attack') and nonsense.fullmatch(cue['text']):report['spelledExertions']+=1
                if index>=len(lines) or cue['text']!=lines[index]:report['issues'].append([ident,event,index,'caption mismatch'])
                if len(audio)<1200 or end>len(pcm)+24 or not np.isfinite(audio).all():report['issues'].append([ident,event,index,'invalid extent']);continue
                m=measurements(audio)
                if m['rms']<.0005 or m['peak']>=.99 or abs(m['dc'])>.04:report['issues'].append([ident,event,index,m])
        report['voiceBanks'].append(stats)
    for path in sorted((ROOT/'assets/audio').glob('*.mp3')):
        pcm=decode(path);stats=measurements(pcm);stats['file']=path.name
        if not np.isfinite(pcm).all() or stats['rms']<.0001 or stats['peak']>=.99 or abs(stats['dc'])>.04:report['issues'].append([path.name,stats])
        report['sounds'].append(stats)
    return report
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--report',required=True);args=parser.parse_args();report=audit();Path(args.report).write_text(json.dumps(report,indent=2)+'\n')
    print(f"Audited {len(report['voiceBanks'])} voice banks / {report['voiceCues']} cues and {len(report['sounds'])} sounds; {len(report['issues'])} technical issues, {report['spelledExertions']} spelled exertions.")
    if report['issues']:print(json.dumps(report['issues'],indent=2));raise SystemExit(1)
