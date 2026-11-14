"""Offline, resumable Kokoro voice bake. Runtime has no Python, AI service or model dependency.
Usage: voice-venv/bin/python tools/generate-voices.py --model-dir /path/to/model --workers 6
Install kokoro-onnx, onnxruntime, soundfile, numpy, scipy in an isolated venv; ffmpeg on PATH.
Model: official kokoro-onnx model-files-v1.1 release, Kokoro-82M v1.0 (Apache-2.0).
"""
import argparse, concurrent.futures, hashlib, json, os, subprocess, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt
import alien_performances
import world_performances
import voice_direction
import vocal_performances
ROOT = Path(__file__).resolve().parents[1]
BAKE_VERSION = 4

_KOKORO = None
def get_kokoro(model_dir):
    global _KOKORO
    if _KOKORO is None:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        session = ort.InferenceSession(str(Path(model_dir)/'kokoro-v1.0.onnx'), sess_options=opts, providers=['CPUExecutionProvider'])
        _KOKORO = Kokoro.from_session(session, str(Path(model_dir)/'voices-v1.0.bin'))
    return _KOKORO

def build(item, model_dir, cache_dir):
    ident, profile = item
    out = ROOT / 'assets/voices'
    spec = {'bakeVersion':BAKE_VERSION,'profile':profile}
    if profile.get('exertion'): spec['exertionVersion'] = vocal_performances.VERSION
    if profile.get('performance'): spec['alienVersion'] = 2 if profile.get('performance') == 'alien-v2' else alien_performances.VERSION
    if profile.get('direction'): spec['directionVersion'] = voice_direction.VERSION
    if profile.get('performance') == 'world-v1': spec['worldVersion'] = world_performances.VERSION
    signature = hashlib.sha256(json.dumps(spec, sort_keys=True).encode()).hexdigest()
    meta_path = out / (ident + '.json')
    if meta_path.exists() and (out / (ident + '.mp3')).exists():
        old = json.loads(meta_path.read_text())
        if old.get('signature') == signature:
            if profile.get('performance') == 'world-v1' and old.get('performance',{}).get('version') != world_performances.VERSION:
                old['performance']={'style':'world-v1','version':world_performances.VERSION}
                meta_path.write_text(json.dumps(old,ensure_ascii=False,indent=2)+'\n')
            return ident, 'cached'
    sr = 24000
    def speech(text, voice, speed=.98):
        key = hashlib.sha256((voice+'|'+text+('' if speed == .98 else '|speed:'+str(speed))).encode()).hexdigest()
        cached = Path(cache_dir)/(key+'.wav')
        if cached.exists():
            return sf.read(cached)[0]
        sample,_ = get_kokoro(model_dir).create(text,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us')
        tmp = cached.with_suffix('.'+str(os.getpid())+'.wav')
        sf.write(tmp,sample,sr,subtype='PCM_16');tmp.replace(cached)
        return sample
    cursor = 0
    parts = []
    cues = {}
    rng = np.random.default_rng(int(signature[:8],16))
    for event, lines in profile['lines'].items():
        cues[event] = []
        for index, text in enumerate(lines):
            mode = profile['mode']
            nonverbal = mode in ('growl','insect','alien','grazer','small','bird') or text.startswith('[')
            vocal=profile.get('exertion')=='vocal-v1' and text.startswith('[') and event in ('hurt','death','attack')
            if vocal:
                sample=vocal_performances.render(speech(vocal_performances.seed_text(index),profile['voice']),index,sr,rng,event=='death')
                pitch=profile['pitch'];sample=np.interp(np.arange(0,len(sample),pitch),np.arange(len(sample)),sample)
                if mode=='radio' or ident in ('vader','grievous','tambor','trench','plo'):
                    sample=sosfilt(butter(2,[220,4800],btype='bandpass',fs=sr,output='sos'),sample)
            elif profile.get('electronicReactions') and event=='death':
                t=np.arange(int(sr*(.2+.025*(index%6))))/sr
                sample=(np.sin(2*np.pi*(460+index*65)*t*np.exp(-t*5))*.12+rng.normal(0,.12,len(t)))*np.exp(-t*13)
                sample=sosfilt(butter(2,[250,5000],btype='bandpass',fs=sr,output='sos'),sample)
            elif profile.get('performance') == 'world-v1':
                sample = world_performances.render(ident,event,index,rng,sr)
            elif profile.get('performance') in ('alien-v1', 'alien-v2'):
                sample = alien_performances.render(ident,event,index,rng,sr,speech)
            elif nonverbal:
                # Original non-speech calls, not English TTS reading translated subtitles.
                vocal_mode = mode if mode in ('growl','insect','alien','grazer','small','bird') else 'breath'
                length = float(rng.uniform(.45, 1.25))
                t = np.arange(int(sr * length)) / sr
                env = np.sin(np.pi * t / length)**1.3
                f0 = {'growl':75,'insect':420,'alien':155,'grazer':100,'small':850,'bird':1500,'breath':180}[vocal_mode]
                f0 *= rng.uniform(.8,1.2)
                phase = 2*np.pi*np.cumsum(f0*(1+.18*np.sin(t*12)+.15*t/length))/sr
                sample = sum(np.sin(phase*n)/n for n in range(1,7))*.22
                if vocal_mode == 'breath': sample *= .15
                sample += rng.standard_normal(len(t))*(.10 if vocal_mode in ('growl','grazer','breath') else .025)
                sample *= env*(.7+.3*np.sin(t*(55 if mode=='insect' else 20)))
            else:
                direction = profile.get('direction')
                sample = speech(voice_direction.spoken_text(text) if direction else text, profile['voice'])
                if direction: sample = voice_direction.stretch(sample, voice_direction.speed(direction, event), sr)
                # Fixed stock-voice pitch variation creates identities without cloning actors.
                pitch = profile['pitch']
                sample = np.interp(np.arange(0,len(sample),pitch),np.arange(len(sample)),sample)
                if mode in ('droid','radio') or ident in ('vader','grievous','tambor','trench','plo'):
                    sample = sosfilt(butter(2,[220,4800],btype='bandpass',fs=sr,output='sos'),sample)
                if mode=='droid':
                    t=np.arange(len(sample))/sr;sample*=.78+.22*np.sin(2*np.pi*42*t)
                if ident in ('savage','bossk','grievous','vader','krell'):
                    sample=np.tanh(sample*1.5)/1.5
            if profile.get('direction'):
                sample = voice_direction.shape(sample, ident, event, sr, rng)
            if event == 'hurt' and profile.get('shortHurt'):
                # Trim TTS padding and keep exertions brief; do not clip the ends of words.
                audible = np.flatnonzero(np.abs(sample) > .008)
                if len(audible): sample = sample[max(0,audible[0]-240):min(len(sample),audible[-1]+720)]
                if len(sample) > sr*.95:
                    sample = np.interp(np.linspace(0,len(sample)-1,int(sr*.95)),np.arange(len(sample)),sample)
            assert np.isfinite(sample).all() and np.max(np.abs(sample))>.001,(ident,event,index)
            # All banks, including undirected NPC speech, need a centred waveform.
            sample=sosfilt(butter(1,35,'highpass',fs=sr,output='sos'),sample)
            sample-=np.mean(sample)
            # Short fades avoid clicks; amplitude normalisation avoids clipping, not huge level jumps.
            fade=min(240,len(sample)//8);sample[:fade]*=np.linspace(0,1,fade);sample[-fade:]*=np.linspace(1,0,fade)
            peak=np.max(np.abs(sample));sample=sample*min(2.5,(voice_direction.phrase_gain(event) if profile.get('direction') else .80)/peak)
            if vocal:
                rms=np.sqrt(np.mean(sample**2));sample*=min(1,.12/max(rms,1e-6))
            # Category loudness is measured over the voiced portion, with bounded gain.
            if not nonverbal or vocal:
                voiced=sample[np.abs(sample)>.012]
                if len(voiced):
                    target=.10 if vocal else .135 if event in ('attack','ability','combat') else .12
                    sample*=min(1.7,max(.55,target/max(.001,np.sqrt(np.mean(voiced**2)))))
                    sample=np.tanh(sample*1.18)/1.18
                    sample*=min(1,.78/max(.001,np.max(np.abs(sample))))
            duration=len(sample)/sr
            cues[event].append({'start':round(cursor/sr,5),'duration':round(duration,5),'text':text})
            parts.extend([sample,np.zeros(int(sr*.22))]);cursor+=len(sample)+int(sr*.22)
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name,np.concatenate(parts),sr,subtype='PCM_16')
        mp3=out/(ident+'.tmp.mp3')
        subprocess.run(['ffmpeg','-y','-v','error','-i',wav.name,'-c:a','libmp3lame','-b:a','64k',str(mp3)],check=True)
        mp3.replace(out/(ident+'.mp3'))
    meta = {'signature':signature,'speaker':ident,'duration':round(cursor/sr,5),'cues':cues}
    if profile.get('performance'): meta['performance'] = {'style':profile['performance'],'version':world_performances.VERSION if profile['performance']=='world-v1' else 2 if profile['performance']=='alien-v2' else alien_performances.VERSION}
    if profile.get('exertion'):meta['exertion']={'style':profile['exertion'],'version':vocal_performances.VERSION}
    if profile.get('direction'): meta['direction'] = {'style':profile['direction'],'version':voice_direction.VERSION}
    meta_path.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    return ident, round(cursor/sr,1)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--model-dir',required=True);parser.add_argument('--workers',type=int,default=4);parser.add_argument('--cache',default=str(Path.home()/'.cache/outer-rim-voices'))
    parser.add_argument('--speakers',nargs='+',help='Rebuild only these speaker IDs')
    args=parser.parse_args();Path(args.cache).mkdir(parents=True,exist_ok=True)
    data=json.loads((ROOT/'tools/voice-script.json').read_text())
    (ROOT/'src/audio/voice-content.js').write_text('// Original game dialogue; generated stock voices, not television actor recordings.\nexport const voiceContent = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n')
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as executor:
        selected = {key:value for key,value in data.items() if not args.speakers or key in args.speakers}
        if args.speakers and set(args.speakers)-set(selected): raise ValueError('Unknown speaker ID')
        futures=[executor.submit(build,item,args.model_dir,args.cache) for item in selected.items()]
        for f in concurrent.futures.as_completed(futures): print(*f.result(),flush=True)
