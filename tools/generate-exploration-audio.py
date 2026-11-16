"""Offline original score and ambience; no samples beyond the credited FluidR3 bank."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt
from orchestral_score import render_score

OUT = Path(__file__).resolve().parents[1] / 'assets/audio'
SR = 24000
font = Path(os.environ.get('OUTER_RIM_SOUNDFONT', '/usr/share/sounds/sf2/FluidR3_GM.sf2'))
manifest = json.loads((OUT / 'manifest.json').read_text())

def encode(name, data, **metadata):
    data = np.tanh(data * .85)
    edge = min(int(SR * .08), len(data) // 4)
    shape = (edge,) if data.ndim == 1 else (edge, 1)
    data[:edge] *= np.linspace(0, 1, edge).reshape(shape)
    data[-edge:] *= np.linspace(1, 0, edge).reshape(shape)
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name, data, SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav.name, '-af',
            'loudnorm=I=-23:TP=-3:LRA=10,aresample=24000', '-c:a', 'libmp3lame',
            '-b:a', '128k', str(OUT / (name + '.mp3'))], check=True)
    manifest[name] = dict(file=name + '.mp3', duration=round(len(data) / SR, 3),
        sampleRate=SR, peak=round(float(np.max(np.abs(data))), 4), **metadata)
    print(name, manifest[name]['duration'], flush=True)

for name, bpm, bars, root, variation in [
    ('tidal', 74, 40, 50, 5), ('wetlands', 82, 40, 45, 6),
    ('sanctuary', 62, 32, 48, 4), ('canopy-dawn', 92, 40, 50, 3),
    ('frost-echo', 64, 32, 47, 2),
]:
    encode(name, render_score(name, bpm, bars, root, SR, font, variation),
        bpm=bpm, originalArrangement=True)

for index, family in enumerate(['tidal', 'wetlands', 'sanctuary']):
    duration = 36
    t = np.arange(SR * duration) / SR
    rng = np.random.default_rng(65800 + index)
    noise = rng.normal(size=len(t))
    low = sosfilt(butter(2, [90, 1800], btype='band', fs=SR, output='sos'), noise)
    if family == 'tidal':
        swell = (.5 + .5 * np.sin(2 * np.pi * t / 9)) ** 3
        data = low * (.025 + .1 * swell)
        for frequency in [680, 820]:
            data += .005 * np.sin(2 * np.pi * frequency * t + np.sin(t * .7)) * np.maximum(0, np.sin(t * .19)) ** 12
    elif family == 'wetlands':
        data = low * .035
        for i in range(14):
            start = rng.uniform(.5, duration - 1)
            elapsed = t - start
            gate = (elapsed > 0) * np.exp(-np.maximum(0, elapsed) * 12)
            data += .025 * np.sin(2 * np.pi * (380 + i * 41) * elapsed) * gate
        data += .006 * np.sin(2 * np.pi * 2200 * t) * (.5 + .5 * np.sin(t * 23))
    else:
        data = low * .018 + .006 * np.sin(2 * np.pi * 54 * t)
        for start in [5, 17, 29]:
            elapsed = t - start
            gate = (elapsed >= 0) * np.exp(-np.maximum(0, elapsed) * .8)
            data += .014 * (np.sin(2 * np.pi * 430 * elapsed) + .4 * np.sin(2 * np.pi * 643 * elapsed)) * gate
    encode('ambient-' + family, data, source='Original project synthesis', loop=True)
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
