"""Original exploration phrases, authored independently of film/game melodies."""

def exploration_bar(name, bar, root, beat, note):
    if name not in ('tidal', 'wetlands', 'sanctuary', 'canopy-dawn', 'frost-echo'):
        return False
    start = bar * 4 * beat
    if name == 'tidal':
        chord = root + [0, 5, 2, 7, -2, 0, 9, 5][(bar // 3) % 8]
        for interval in (0, 7, 14):
            note(0, chord + interval, start, 3.9 * beat, 29)
        note(2, chord - 12, start, 3.8 * beat, 34)
        for step, interval in enumerate([12, 19, 21, 14, 24, 19]):
            note(4, chord + interval, start + step * beat * .6, .9 * beat, 28 + (bar % 3) * 3)
        if bar % 6 >= 3:
            for offset, pitch in [(0, 26), (1.5, 24), (3, 19)]:
                note(6, chord + pitch, start + offset * beat, 1.3 * beat, 43)
    elif name == 'wetlands':
        chord = root + [0, -3, 2, -5, 0, 5, -2, 3][(bar // 3) % 8]
        for interval in (0, 7, 10):
            note(0, chord + interval, start, 3.85 * beat, 25)
        for offset, interval in [(0, -12), (1.5, -5), (3.25, -12)]:
            note(2, chord + interval, start + offset * beat, .55 * beat, 38)
        for step, interval in enumerate([19, 15, 22, 17, 14]):
            note(4, chord + interval, start + step * .75 * beat, .35 * beat, 32)
        if bar % 4 == 2:
            note(6, chord + 12, start + .5 * beat, 2.8 * beat, 38)
    elif name == 'sanctuary':
        chord = root + [0, 2, -5, 5, 0, 7, 3, -2][(bar // 4) % 8]
        for interval in (0, 7, 16):
            note(0, chord + interval, start, 3.95 * beat, 25)
        if bar % 2 == 0:
            note(2, chord - 12, start, 7.5 * beat, 29)
        for offset, interval in [(0.25, 24), (2.5, 31)]:
            note(4, chord + interval, start + offset * beat, 1.2 * beat, 32)
        if bar % 8 in (3, 4, 5):
            note(6, root + [24, 28, 26][bar % 8 - 3], start + beat, 2.7 * beat, 39)
    elif name == 'canopy-dawn':
        chord = root + [0, 2, 7, 5, 0, -3, 5, 9][(bar // 2) % 8]
        for interval in (0, 7, 14):
            note(0, chord + interval, start, 3.7 * beat, 31)
        for step, interval in enumerate([12, 16, 21, 19, 14, 23, 21, 16]):
            note(4, chord + interval, start + step * beat / 2, .45 * beat, 30 + (step % 3) * 3)
        note(2, chord - 12, start, 3.8 * beat, 35)
        if bar % 4 in (1, 2):
            for offset, interval in [(0, 24), (1, 21), (2.5, 26)]:
                note(6, chord + interval, start + offset * beat, beat, 42)
    else:
        chord = root + [0, 5, -2, 2, -5, 0, 7, 3][(bar // 4) % 8]
        for interval in (0, 7, 14):
            note(0, chord + interval, start, 3.95 * beat, 25)
        for offset, interval in [(0, 31), (1.5, 26), (3, 33)]:
            note(4, chord + interval, start + offset * beat, .9 * beat, 28)
        if bar % 4 == 1:
            note(6, chord + 19, start + .5 * beat, 2.8 * beat, 37)
        if bar % 2 == 0:
            note(2, chord - 12, start, 7.8 * beat, 28)
    return True
