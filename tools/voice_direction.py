"""Offline direction for original stock performances; no actor samples or voice cloning."""
import re
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt
VERSION = 3
STYLES = {
    'measured': .94, 'warm': .99, 'brisk': 1.04, 'command': 1.0,
    'menacing': .93, 'dry': .97, 'lively': 1.05,
}
EVENT_SPEED = {'arrival': 0, 'hurt': .1, 'win': -.02, 'fail': -.035, 'energy': -.015,
               'ship': -.035, 'kill': .045, 'mission': -.025, 'objective': .025,
               'attack': .09, 'ability': .04, 'combat': .075, 'death': .08, 'crew': -.025}
PRONUNCIATION = {'Kashyyyk': 'Kash eek', 'Muunilinst': 'Moon ih linst',
                 "Gen’Dai": 'Jen dye', "Gen\'Dai": 'Jen dye',
                 "Twi’lek": 'Twee lek', "Twi\'lek": 'Twee lek'}
CLONES = {'rex','cody','wolffe','echo','fives','hunter','tech','commandos', 'wrecker'}

def spoken_text(text):
    for word, spoken in PRONUNCIATION.items():
        text = re.sub(r'(?<!\w)' + re.escape(word) + r'(?!\w)', spoken, text, flags=re.I)
    return text

def speed(style, event):
    if style not in STYLES: raise ValueError('Unknown voice direction: ' + str(style))
    return round(max(.85, min(1.16, STYLES[style] + EVENT_SPEED.get(event, 0))), 3)

def stretch(sample, rate, sr):
    # WSOLA preserves the stock voice pitch while changing delivery pace; baseline speech is cached.
    if abs(rate - .98) < .0001: return np.asarray(sample, dtype=np.float64).copy()
    result = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '1', '-f', 'f32le', '-ar', str(sr),
                             '-ac', '1', '-i', 'pipe:0', '-af', 'atempo=' + str(rate/.98),
                             '-f', 'f32le', 'pipe:1'], input=np.asarray(sample, dtype='<f4').tobytes(),
                            stdout=subprocess.PIPE, check=True)
    return np.frombuffer(result.stdout, dtype='<f4').astype(np.float64)

def phrase_gain(event):
    return .78 if event in ('hurt','attack','ability','combat','death') else .7

def shape(sample, ident, event, sr, rng):
    sample = np.asarray(sample, dtype=np.float64).copy()
    sample = sosfilt(butter(1, 75, 'highpass', fs=sr, output='sos'), sample)
    if ident in CLONES:
        # A light helmet contour keeps related voices coherent without crushing consonants.
        sample = sosfilt(butter(1, [160, 6500], 'bandpass', fs=sr, output='sos'), sample)
    if ident == 'bossk':
        envelope = np.sqrt(np.maximum(0, sosfilt(butter(1, 30, fs=sr, output='sos'), sample**2)))
        rasp = sosfilt(butter(2, [1100, 4300], 'bandpass', fs=sr, output='sos'), rng.normal(0, 1, len(sample)))
        sample += rasp * envelope * .16
    if ident == 'trench' and event != 'hurt':
        # Dry mandible consonants frame intelligible Basic; they never replace the words.
        pad = int(sr*.055)
        sample = np.pad(sample, (pad, pad))
        n = int(sr*.023); t = np.arange(n)/sr
        for onset in [0, int(sr*.028), len(sample)-n]:
            click = (np.sin(2*np.pi*1560*t) + rng.normal(0,.3,n)) * np.sin(np.pi*np.arange(n)/n)**2 * np.exp(-t*170)
            sample[onset:onset+n] += click*.11
    if event in ('attack','hurt','ability','combat'):
        # Gentle peak compression adds presence, without a radio buzz or clipped attacks.
        sample = np.tanh(sample*1.15)/1.15
    return sample
