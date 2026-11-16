# Original game soundtrack and sound design

The four compositions—ship, tension, battle and flight—are original scores for this project. They are not arrangements, extractions or copies of Star Wars/Battlefront soundtrack recordings or themes. Instrumentation draws on the broad space-opera style: bowed strings, cello ostinatos, contrabass, French horn, flute, harp, timpani and cymbals.

Instrument samples are from **FluidR3 General MIDI**, copyright 2000–2002, 2008 Frank Wen and 2008 Toby Smithe, distributed under the MIT licence. Full notices and contributor credits are preserved in [FluidR3-LICENSE.txt](FluidR3-LICENSE.txt). Source package: https://deb.debian.org/debian/pool/main/f/fluid-soundfont/fluid-soundfont-gm_3.1-5.3_all.deb

The score was rendered offline using [FluidSynth](https://www.fluidsynth.org/). No SoundFont, synthesizer library or runtime music-generation dependency is shipped to players. Only the finished recordings are served.

Terminal start, processing and completion tones, engine hum and flyby/whoosh are original procedural sound design. They use no downloaded film or game effects.

`tools/orchestral_score.py` contains the original note events, harmony, voicing, dynamics and instrumentation. `tools/generate-soundscape.py` renders the score and effects to 24 kHz MP3. Regenerate with the voice-generation Python environment (numpy/scipy/soundfile), a system `libfluidsynth` and FFmpeg:

```
OUTER_RIM_SOUNDFONT=/path/to/FluidR3_GM.sf2 python tools/generate-soundscape.py
```

Music is normalised offline to -20 LUFS with -2 dB true-peak headroom. `manifest.json` records durations and pre-normalisation source peaks. Playback has separate user-controlled music and terminal/ship levels; dialogue ducks the music. Music files selected through the Audio menu stay in that user's browser, rather than being uploaded or added to campaign saves.

Gong strikes, ratcheting winches and pulsing pumps have separate start/work/completion cues. These nine original recordings are synthesized from inharmonic bronze modes, filtered noise and mechanical oscillations with deterministic seeds. Regenerate them with `python tools/generate-station-audio.py` in the same Python environment; no samples or external services are used.

Quiet saber hum, sustained jetpack exhaust and a two-part mechanical breathing loop are original synthesized character Foley. `python tools/generate-character-audio.py` generates these three files from harmonic oscillations and filtered noise; no actor performances or franchise audio are used. Character loops follow the shared combat-effects volume and pause independently from dialogue.

`python tools/generate-world-foley.py` generates twelve terrain footfalls (three each for metal, stone, sand and softer ground) and four quiet environmental beds (wind, forest, industrial machinery and water). These are original filtered-noise/harmonic designs with fixed seeds, not location or franchise recordings. Combat volume controls footsteps; World/terminals/ships volume controls ambience. Only actual grounded travel triggers footfalls.

`python tools/generate-kaiju-audio.py` creates twenty-six individually authored creature vocals and fourteen physical attack cues (wind-up/impact for strike, bite, sweep, travel, spit, cast and throw). Each creature has its own pitch, resonances, roughness, articulation and duration. These original synthesized interpretations are not recordings from Star Wars games/films. Audio follows actual hazard deadlines and world positions; overlapping volleys coalesce to avoid excessive volume.

`OUTER_RIM_SOUNDFONT=/path/to/FluidR3_GM.sf2 python tools/generate-clash-score.py` renders two original escalation arrangements (middle phase and finale) and short victory/defeat resolutions using the credited MIT-licensed instrument bank. Middle/finale tracks build pace, string density and brass/percussion; outcome cues do not loop. All four are normalised to -20 LUFS / -2 dB true peak.

`tools/world_performances.py`, baked through `tools/generate-voices.py`, creates distinct original nonverbal calls for ten habitat animals and five resident species. Formant excitation, breath noise, irregular syllables and paired tones distinguish them; no animal recordings, actor samples or canonical alien-language recordings are used. Quiet and alarm cues share the existing positional voice/volume/pause system.

`tools/generate-habitat-score.py` adds three original longer exploration compositions: Canopy (harp/woodwind answering phrases), Frost (spaced strings and high harp) and Industry (low-string pulse, restrained brass and mechanical percussion). These use the credited FluidR3 bank and are normalised to -20 LUFS / -2 dB true peak. They introduce separate progressions/orchestration rather than copying franchise themes. Habitat selection leaves combat, flight, outcomes and user-selected music in control of their existing contexts.

`dunes.mp3` and `skyline.mp3` are additional original exploration compositions for desert and city settings. Render with `tools/generate-specialist-score.py` using the same credited FluidR3 bank. The sniper, ricochet, squad-revival and Gen’Dai recovery effects are original runtime synthesis in `combat-audio.js`.

Release 6.43 adds eleven longer original arrangements (125–160 seconds) with changing orchestration and phrase development. `tools/generate-score-rotation.py` renders these with the same credited FluidR3 samples and FluidSynth, then normalizes them to -22 LUFS/-2 dB true peak. The original shorter recordings remain in the rotating library. Playback overlaps musical boundaries instead of looping through the original fade-downs. `OUTER_RIM_SOUNDFONT=/path/to/FluidR3_GM.sf2 python tools/generate-score-rotation.py` regenerates the recordings.

`python tools/generate-creature-variations.py` produces three new independently synthesized gestures per creature (challenge, pain and defeat), adding 78 recordings. They share each creature's authored vocal anatomy, with distinct envelopes, articulations and pitch trajectories; they are not extracted franchise sounds. Physical attack Foley also receives species-specific resonant layers at runtime.

AT-ST challenge, pain, movement and defeat sounds are original procedural mechanical performances generated by `tools/generate-walker-audio.py`; no film/game recordings are used. Reinforcement blaster timbres and saber sweeps are generated locally by WebAudio.

6.58 exploration additions: tidal, wetlands, sanctuary, canopy-dawn and frost-echo are original authored arrangements rendered locally with the already credited FluidR3 bank. `tools/exploration_arrangements.py` holds the phrases; `tools/generate-exploration-audio.py` generates their static MP3s and three original synthesized ambience beds. No film or commercial-game recordings are used.
