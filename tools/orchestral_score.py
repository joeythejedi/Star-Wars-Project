"""Original MIDI-style scores rendered offline with FluidSynth and an MIT-licensed bank."""
import ctypes as C
import ctypes.util
from pathlib import Path
import numpy as np
from exploration_arrangements import exploration_bar

def render_score(name, bpm, bars, root, sr, font, variation=0):
    lib=C.CDLL(ctypes.util.find_library('fluidsynth'))
    def bind(name, result, args):
        f=getattr(lib,name);f.restype=result;f.argtypes=args;return f
    pointer=C.c_void_p;integer=C.c_int;char=C.c_char_p
    settings=bind('new_fluid_settings',pointer,[])()
    number=bind('fluid_settings_setnum',integer,[pointer,char,C.c_double])
    for key,value in [('synth.sample-rate',sr),('synth.gain',.5),('synth.reverb.room-size',.65),('synth.reverb.damp',.4),('synth.reverb.level',.25)]:number(settings,key.encode(),value)
    synth=bind('new_fluid_synth',pointer,[pointer])(settings)
    load=bind('fluid_synth_sfload',integer,[pointer,char,integer])
    assert load(synth,str(font).encode(),1)>=0,'SoundFont could not be loaded'
    program=bind('fluid_synth_program_change',integer,[pointer,integer,integer])
    cc=bind('fluid_synth_cc',integer,[pointer,integer,integer,integer])
    on=bind('fluid_synth_noteon',integer,[pointer,integer,integer,integer])
    off=bind('fluid_synth_noteoff',integer,[pointer,integer,integer])
    render=bind('fluid_synth_write_float',integer,[pointer,integer,pointer,integer,integer,pointer,integer,integer])
    palettes=[(48,42,43,60,46,47,73),(49,45,43,61,46,47,68),(48,42,43,70,11,47,71),(44,48,43,60,46,47,72),(49,42,43,69,8,47,73),(48,45,43,61,46,47,75),(49,42,43,60,11,47,68)]
    presets=palettes[variation%len(palettes)]
    for channel,preset,pan in [(i,p,[35,82,64,85,38,64,75][i]) for i,p in enumerate(presets)]:
        program(synth,channel,preset);cc(synth,channel,10,pan)
    events=[];beat=60/bpm
    def note(channel,pitch,start,duration,velocity):
        section=int(start/(32*beat))
        if variation and channel in (1,3,6) and (section+variation)%5==0:return
        velocity=max(18,min(110,round(velocity*(.82+.035*((section+variation)%6))))) if variation else velocity
        events.append((round(start*sr),1,channel,pitch,velocity))
        events.append((round((start+duration)*sr),0,channel,pitch,0))
    battle=name in ('battle','clash-rise','clash-finale')
    progression=[[0,-5,-2,-7,0,3,-2,-5],[0,3,5,-2,0,-5,7,-2],[0,-2,-5,3,-7,0,5,-2],[0,7,3,-5,0,-2,5,-7]][variation%4]
    if name.startswith('clash-'):progression=[0,-2,3,-5,0,-7,3,-2]
    phrases=[[0,2,7,5,3,2],[7,10,9,5,2,0],[3,5,2,0,-2,0],[12,9,7,5,2,3]]
    if variation:
        phrases=[p[variation%len(p):]+p[:variation%len(p)] for p in phrases]
    for bar in range(bars):
        at=bar*4*beat;chord=root+progression[(bar//2)%8]
        if exploration_bar(name, bar, root, beat, note):continue
        if name in ('dunes','skyline'):
            cycle=([0,3,-2,-5,0,7,5,-2] if name=='dunes' else [0,5,-2,3,7,0,-5,-2])
            chord=root+cycle[(bar//3)%8]
            for interval in (0,7,12):note(0,chord+interval,at,3.8*beat,30 if name=='dunes' else 38)
            note(2,chord-12,at,3.9*beat,42)
            motif=([12,19,15,14,22,19] if name=='dunes' else [19,24,22,26,24,19])
            for step,interval in enumerate(motif):note(4,chord+interval,at+step*beat*.6,beat*.8,33+bar%4*3)
            if bar%3==2:
                for step,interval in enumerate([24,27,26,31]):note(6 if name=='dunes' else 3,chord+interval,at+(step+.15)*beat,.9*beat,48)
            if name=='skyline':
                for step in (0,2):note(5,36,at+step*beat,.6,38)
            continue
        if name in ('canopy','frost','industry'):
            if name=='canopy':
                cycle=[0,5,3,7,0,-2,5,0];chord=root+cycle[(bar//4)%8]
                for interval in (0,7,14):note(0,chord+interval,at,3.9*beat,34)
                note(2,chord-12,at,3.8*beat,38)
                for step in range(8):note(4,chord+[12,19,14,22,17,19,24,21][(step+bar)%8],at+step*beat/2,.75*beat,30+step%3*4)
                if bar%4 in (1,3):
                    for step,interval in enumerate([24,26,31,28]):note(6,chord+interval,at+(step+.15)*beat,.8*beat,46)
            elif name=='frost':
                cycle=[0,-2,-5,3,0,7,-2,0];chord=root+cycle[(bar//4)%8]
                for interval in (0,7,12):note(0,chord+interval,at,3.98*beat,28)
                if bar%2==0:note(2,chord-12,at,7.5*beat,34)
                for step in range(2):note(4,chord+[24,31,26,33][(bar+step)%4],at+step*2*beat,1.7*beat,35)
                if bar%8 in (4,5,6):note(6,root+[24,26,27,31,29,26,24,19][bar%8],at+beat,2.4*beat,41)
            else:
                cycle=[0,0,-1,-5,0,3,-2,-7];chord=root+cycle[(bar//4)%8]
                for interval in (0,7,15):note(0,chord+interval,at,3.9*beat,36)
                for step in range(8):note(2,chord-12+[0,0,7,0,0,3,0,7][step],at+step*beat/2,.35*beat,49 if step%2==0 else 37)
                for step in (0,1.5,3):note(5,36,at+step*beat,.65,42)
                if bar%4==3:
                    for step,interval in enumerate([12,13,19]):note(3,chord+interval,at+step*beat,1.4*beat,50)
            continue
        if name in ('victory','defeat'):
            major=name=='victory';chord=root+([0,5,7,0][bar%4] if major else [0,-5,0][bar%3])
            for offset in (0,4 if major else 3,7):note(0,chord+offset,at,3.8*beat,60 if major else 40)
            note(2,chord-12,at,3.9*beat,55)
            melody=[12,16,19,24] if major else [12,10,7,3]
            for step,offset in enumerate(melody):note(3 if major else 6,chord+offset,at+step*beat,.85*beat,76 if major else 43)
            for step in range(8):note(4,chord+[0,7,12,16 if major else 15][step%4],at+step*beat/2,.6*beat,38)
            if major and bar in (0,3):note(9,49,at,1.6,48)
            continue
        arc=(bar%8)/7
        for k,offset in enumerate((0,7,15)):
            note(0,chord+offset,at,3.95*beat,42+int(arc*14))
        note(2,chord-12,at,3.8*beat,53)
        if name=='ship':
            for step in range(4):note(4,chord+[12,19,22,15][(step+bar)%4],at+step*beat,1.2*beat,40)
            if bar%4==2:
                for step in range(3):note(6,root+24+phrases[(bar//4)%4][step],at+step*beat,1.4*beat,45)
        else:
            density=16 if name=='clash-finale' else 8
            for step in range(density):
                note(1,chord+[0,7,12,7,3,7,10,7][(step+bar%3)%8],at+step*beat*4/density,.38*beat if density==8 else .19*beat,68 if name=='clash-finale' else 60 if battle else 45)
            if ((name=='flight' or battle) and bar%4 in (1,2)) or (name=='tension' and bar%8==6):
                for step in range(3):note(3,root+12+phrases[(bar//4)%4][(step+bar)%6],at+(step+.25)*beat,1.1*beat,82 if name=='clash-finale' else 75 if battle else 57)
        if battle or name=='flight':
            for step in ([0,1.5,2,3.5] if battle else [0,2]):note(5,38,at+step*beat,.7,80 if battle else 60)
            if bar%8==0:note(9,49,at,1.6,50)
            if battle and bar%2==1:note(9,38,at+3*beat,.3,48)
        elif name=='tension' and bar%2==0:note(5,38,at,.8,45)
    length=round(bars*4*beat*sr);events.sort()
    left=np.zeros(length,np.float32);right=np.zeros(length,np.float32);cursor=0
    def write(end):
        nonlocal cursor
        end=min(length,end);n=end-cursor
        if n>0:
            render(synth,n,left[cursor:].ctypes.data,0,1,right[cursor:].ctypes.data,0,1);cursor=end
    try:
        for frame,kind,ch,pitch,velocity in events:
            if frame>=length:break
            write(frame)
            if kind:on(synth,ch,pitch,velocity)
            else:off(synth,ch,pitch)
        write(length)
    finally:
        bind('delete_fluid_synth',None,[pointer])(synth)
        bind('delete_fluid_settings',None,[pointer])(settings)
    result=np.column_stack([left,right]);assert np.isfinite(result).all()
    return result
