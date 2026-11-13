"""Original species calls: formants, breath, chirps and clicks; no sampled animals or actors."""
import numpy as np
from alien_performances import voice_syllable, filtered_noise, envelope
VERSION = 2
# Pitch, formants, breath, syllable duration, call count. Each habitat has its own contour.
PROFILES = {
 'gungan': (145,(480,1000,2400),.24,.2,4),
 'duros': (120,(360,1300,2800),.18,.24,3),
 'moncal': (105,(330,900,2100),.28,.28,3),
 'quarren': (82,(270,650,1800),.52,.22,4),
 'neimoidian': (190,(520,1600,2900),.12,.31,3),
 'pauan': (76,(300,800,1700),.2,.4,2),
 'lurmen': (690,(1050,2100,3700),.06,.12,5),
 'sullustan': (250,(650,1750,3300),.12,.16,4),
 'blurrg': (72,(290,650,1700),.4,.32,3),
 'peko': (980,(1400,2600,4100),.03,.13,4),
 'varactyl': (510,(750,1800,3300),.12,.23,3),
 'wyyyschokk': (190,(900,2200,3900),.6,.09,5),
 'sporewing': (1700,(1900,3300,4800),.02,.1,3),
 'bog-hopper': (150,(350,900,1900),.2,.15,3),
 'frost-burrower': (360,(550,1300,2600),.3,.2,2),
 'kath-hound': (95,(400,1100,2300),.5,.28,2),
 'mesa-glider': (700,(950,2300,3900),.1,.3,2),
 'scurrier': (1250,(1500,2800,4200),.1,.08,5),
 'wookiee': (67,(330,780,2100),.65,.36,3),
 'trandoshan': (110,(620,1700,3000),.75,.23,3),
 'ithorian': (92,(270,720,1650),.12,.4,3),
 'rodian': (290,(580,1800,3200),.18,.17,4),
 'geonosian': (380,(900,2200,3900),.45,.12,4),
}
def render(ident,event,index,rng,sr):
    species=ident.split('-',1)[1]
    pitch,vowels,rough,duration,count=PROFILES[species]
    alarm=event=='death'
    chunks=[]
    for i in range(count if not alarm else max(1,count-1)):
        length=duration*rng.uniform(.8,1.2)*(1.2 if alarm else 1)
        f=pitch*(1.3 if alarm else 1)*rng.uniform(.92,1.08)*(1+.12*np.sin(i+index))
        sample=voice_syllable(length,sr,rng,f,vowels,roughness=rough,intensity=.6)
        t=np.arange(len(sample))/sr
        if species in ('wyyyschokk','geonosian'):
            sample*=.5+.5*np.sin(t*(65 if species=='wyyyschokk' else 38))**2
        if species=='ithorian':
            sample+=.18*np.sin(2*np.pi*f*.73*t)*envelope(len(t),sr)
        if species in ('trandoshan','kath-hound','wookiee'):
            sample+=filtered_noise(len(t),sr,rng,200,2400)*envelope(len(t),sr)*.18
        chunks.extend([sample,np.zeros(int(sr*rng.uniform(.04,.14)))])
    return np.concatenate(chunks)
