"""Original AT-ST mechanical sound design: servos, relay ticks and hydraulic release."""
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parents[1] / 'assets/audio'
sample_rate = 24000
manifest = json.loads((root / 'manifest.json').read_text())
performances = [('', 1.3), ('-challenge', 1.6), ('-pain', .75), ('-defeat', 2.4)]
for index, (suffix, duration) in enumerate(performances):
    rng = np.random.default_rng(65740 + index)
    t = np.arange(int(sample_rate * duration)) / sample_rate
    progress = t / duration
    frequency = (145 + 85 * np.sin(np.pi * progress))
    if suffix == '-defeat':
        frequency *= 1 - .65 * progress
    phase = np.cumsum(frequency) / sample_rate * 2 * np.pi
    motors = .15 * np.sin(phase) + .07 * np.sin(phase * 2.03) + .04 * np.sin(phase * .49)
    hiss = sosfilt(
        butter(2, [300, 2600], btype='band', fs=sample_rate, output='sos'),
        rng.normal(size=len(t)),
    )
    data = motors * (.65 + .35 * np.sin(t * 7)) + .065 * hiss
    onsets = [.05, .23, .6, 1.1] if suffix == '-defeat' else [.02, .19, .45]
    for onset in onsets:
        elapsed = t - onset
        data += .18 * np.sin(2 * np.pi * 720 * elapsed) * np.exp(-np.maximum(elapsed, 0) * 55) * (elapsed >= 0)
    if suffix == '-defeat':
        data += .2 * hiss * np.exp(-t * 2)
    if suffix == '-pain':
        data += .16 * hiss * np.exp(-t * 10)
    data -= data.mean()
    data *= np.minimum(1, t / .025) * np.minimum(1, (duration - t) / .12)
    data *= min(1, .8 / max(.01, np.max(np.abs(data))))
    name = 'kaiju-atst' + suffix
    with tempfile.NamedTemporaryFile(suffix='.wav') as temporary:
        sf.write(temporary.name, data, sample_rate, subtype='PCM_16')
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-i', temporary.name,
            '-c:a', 'libmp3lame', '-b:a', '128k', str(root / (name + '.mp3')),
        ], check=True)
    manifest[name] = dict(
        file=name + '.mp3', duration=duration, sampleRate=sample_rate,
        peak=round(float(np.max(np.abs(data))), 4), source='Original project synthesis',
        style='mechanical', creature='atst', fundamental=145,
    )
(root / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
