"""Short nonverbal exertions derived from a stock voiced vowel, never spelled grunt text."""
import numpy as np
from scipy.signal import butter,sosfilt
VERSION=1
CAPTIONS=['[sharp gasp]','[pain grunt]','[strained exhale]','[short gasp]','[low grunt]','[pained cry]','[sharp exhale]','[strained grunt]','[breathy gasp]','[short pain cry]']
def render(source,index,sr,rng,death=False):
    source=np.asarray(source,dtype=float)
    audible=np.flatnonzero(np.abs(source)>.015)
    if not len(audible):raise ValueError('Vocal source is silent')
    source=source[audible[0]:audible[-1]+1]
    # Use the vowel nucleus, omitting voiced punctuation/tails from the synthesis seed.
    left=int(len(source)*.08);right=max(left+2,int(len(source)*.92));source=source[left:right]
    durations=[.28,.38,.32,.24,.48,.58,.3,.43,.35,.52]
    duration=durations[index%10]*(1.2 if death else 1)
    count=int(sr*duration);t=np.arange(count)/sr;u=t/duration
    # A falling vocal contour and soft breath make a single pained effort, not a spoken syllable.
    contour=np.cumsum(1+.06*np.cos(u*np.pi));contour=(contour-contour[0])/(contour[-1]-contour[0])
    voice=np.interp(contour*(len(source)-1),np.arange(len(source)),source)
    breath=sosfilt(butter(2,[700,5500],btype='bandpass',fs=sr,output='sos'),rng.normal(0,1,count))
    envelope=np.minimum(1,u/.08)*np.maximum(0,1-u)**(.6+(index%3)*.2)
    breath*=np.sqrt(np.mean(voice**2))*(.18+(index%3)*.06)
    sample=(voice*(.95+.05*np.sin(2*np.pi*(28+index)*t))+breath)*envelope
    sample-=np.mean(sample)
    return sample
