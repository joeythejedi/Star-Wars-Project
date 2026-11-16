"""Original alien performances, baked offline. Invented syllables are not canonical language.

Embo uses articulated stock-TTS syllables as a carrier; the other profiles use
formant-filtered vocal excitation, breath and resonant clicks. No actor samples.
"""
import numpy as np
from scipy.signal import butter, sosfilt, iirpeak, lfilter

VERSION = 1
PROFILES = {'nihilus', 'embo', 'poggle', 'tarfful', 'enemy-geonosian', 'civilian-alien'}
PHRASES = [
    'Koh rah. Sho vah.', 'Eh roh kah. Thoh sah.', 'Sho nah, koh reh.',
    'Voh kah. Eh shoh.', 'Kah roh, thah voh.', 'Sho keh. Rah koh.',
    'Oh vah, keh shoh.', 'Thoh rah. Koh sah.', 'Reh koh, sho vah.',
    'Keh vah. Roh shah.', 'Oh koh. Thah reh.', 'Vah sho, keh rah.',
    'Rah keh. Sho thoh.', 'Eh vah, koh shah.', 'Keh roh. Vah thah.',
    'Sho rah, voh keh.', 'Koh thah. Eh vah.', 'Reh sha. Koh voh.',
    'Thah koh, roh veh.', 'Voh reh. Sha kah.',
]

def phrase_for(event, index):
    # Seven is coprime to twenty: every mission cue gets a distinct articulated phrase.
    return PHRASES[(index * 7 + sum(map(ord, event))) % len(PHRASES)]

def envelope(n, sr, attack=.025, release=.09):
    e = np.ones(n)
    a, r = min(n // 3, int(attack * sr)), min(n // 2, int(release * sr))
    if a: e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r: e[-r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e

def filtered_noise(n, sr, rng, low, high):
    return sosfilt(butter(2, [low, high], btype='bandpass', fs=sr, output='sos'), rng.normal(0, 1, n))

def voice_syllable(duration, sr, rng, pitch, vowel, roughness=.1, intensity=1):
    n = int(sr * duration)
    t = np.arange(n) / sr
    # Slow pitch gesture plus breath-scale irregularity avoids the old periodic buzzer.
    contour = 1 + .06 * np.sin(t * 8 + rng.uniform(0, 6)) + .12 * np.sin(np.pi * t / duration)
    jitter = sosfilt(butter(1, 35, fs=sr, output='sos'), rng.normal(0, 1, n)) * .06
    phase = 2 * np.pi * np.cumsum(pitch * (contour + jitter)) / sr
    source = sum(np.sin(k * phase + .09 * np.sin(t * 25)) / k ** 1.35 for k in range(1, 22))
    source += roughness * filtered_noise(n, sr, rng, 130, 5000)
    out = np.zeros(n)
    for frequency, weight in zip(vowel, [1, .65, .3]):
        b, a = iirpeak(frequency, 4.5, fs=sr)
        out += lfilter(b, a, source) * weight
    out /= max(.04, np.max(np.abs(out)))
    return out * envelope(n, sr) * intensity

def render(ident, event, index, rng, sr, speech):
    if ident == 'nihilus':
        chunks=[]
        for j in range(1 if event in ('hurt','attack') else 3):
            duration=rng.uniform(.25,.45)
            voice=voice_syllable(duration,sr,rng,rng.uniform(52,72),(270,630,1550),roughness=.45)
            noise=filtered_noise(len(voice),sr,rng,250,2100)*envelope(len(voice),sr)
            voice=.55*voice+.05*noise
            delay=int(sr*.09);echo=np.zeros(len(voice)+delay*2);echo[:len(voice)]+=voice;echo[delay:delay+len(voice)]+=voice*.25;echo[delay*2:]+=voice*.12
            chunks.extend([echo,np.zeros(int(sr*.07))])
        return np.concatenate(chunks)
    pain = event in ('hurt', 'death')
    forceful = event in ('attack', 'ability', 'win', 'death')
    if ident == 'embo':
        # Actual syllable articulation; subtitles translate the intent, not these sounds.
        phrase = phrase_for(event, index)
        if pain:
            import vocal_performances
            raw=speech(vocal_performances.seed_text(index),'am_onyx')
            return vocal_performances.render(raw,index,sr,rng,event=='death')
        elif event == 'attack': phrase = ['Koh!', 'Sha vah!', 'Thah!'][index % 3]
        raw = np.asarray(speech(phrase, 'am_onyx'), dtype=np.float64)
        active = np.flatnonzero(np.abs(raw) > .004)
        if len(active): raw = raw[max(0, active[0] - 240):min(len(raw), active[-1] + 600)]
        rate = (.93 if pain else .87) + rng.uniform(-.025, .025)
        raw = np.interp(np.arange(0, len(raw), rate), np.arange(len(raw)), raw)
        raw = sosfilt(butter(2, [95, 4200], fs=sr, btype='bandpass', output='sos'), raw)
        raw = np.tanh(raw * (2.4 if forceful else 1.7)) / 1.7
        breath = filtered_noise(len(raw), sr, rng, 800, 4800)
        rms = np.sqrt(sosfilt(butter(1, 22, fs=sr, output='sos'), raw ** 2).clip(0))
        raw += breath * rms * (.16 if pain else .07)
        return raw * envelope(len(raw), sr)

    royal = ident == 'poggle'
    wookiee = ident == 'tarfful'
    civilian = ident == 'civilian-alien'
    count = rng.integers(1, 3) if pain else rng.integers(3, 6)
    if event == 'attack': count = rng.integers(1, 3)
    chunks = []
    vowels = [(420, 1050, 2200), (330, 780, 2100), (620, 1400, 2500)]
    for i in range(count):
        duration = rng.uniform(.18, .34) if not wookiee else rng.uniform(.25, .48)
        pitch = rng.uniform(64, 96) if wookiee else rng.uniform(110, 165) if royal else rng.uniform(170, 235) if civilian else rng.uniform(220, 310)
        vowel = vowels[(index + i) % len(vowels)]
        syllable = voice_syllable(duration, sr, rng, pitch, vowel,
                                  roughness=.55 if wookiee else .12,
                                  intensity=.55 + .25 * (i == count - 1))
        if wookiee:
            t = np.arange(len(syllable)) / sr
            # Layer an irregular chest rumble and airy rasp; no uniform amplitude trill.
            syllable += .24 * np.sin(2 * np.pi * pitch * .49 * t + .4 * np.sin(t * 17)) * envelope(len(t), sr)
            syllable += filtered_noise(len(t), sr, rng, 180, 1500) * envelope(len(t), sr) * (.16 if forceful else .08)
        elif not civilian:
            # Individual dry consonant clicks; queen speech is slower and lower than warriors.
            for onset in np.linspace(.01, duration * .7, 2 if royal else 3):
                start = int(onset * sr)
                size = min(len(syllable) - start, int(.035 * sr))
                t = np.arange(size) / sr
                click = (np.sin(2 * np.pi * (1250 if royal else 2050) * t) + rng.normal(0, .5, size)) * np.exp(-t * 150)
                syllable[start:start + size] += click * .25
        chunks.append(syllable)
        chunks.append(np.zeros(int(sr * rng.uniform(.035, .11))))
    out = np.concatenate(chunks)
    out = sosfilt(butter(2, 5300 if not wookiee else 3600, fs=sr, output='sos'), out)
    return out * envelope(len(out), sr)
