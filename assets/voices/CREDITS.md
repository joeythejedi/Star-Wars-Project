# Voice credits

Dialogue: original game dialogue authored for this project. Human-language speech: generated locally with Kokoro-82M v1.0 stock voices (Apache-2.0 model) using kokoro-onnx (MIT). Radio/droid processing and procedural alien/wildlife calls: original project sound design. No franchise audio clips or television actor voice clones are included.

The full per-speaker voice assignments, dialogue, processing modes and generation instructions are in [SOURCES.md](SOURCES.md) and `tools/voice-script.json`. Attribution to the open model/tool authors does not imply their endorsement of this game.

Spoken playable-character hurt pools use ten short stock-voice exertions rather than full sentences. Offline trimming removes leading/trailing padding and bounds each revised reaction to 0.95 seconds. These remain synthetic approximations, not actor performances. Existing alien hurt performances are retained.

The spoken heroes have five additional individually authored mission reflections each (185 lines replacing shared filler). These use their existing stock-voice assignments. Runtime scheduling defers reflections during imminent danger, rejects calm-only travel lines in combat, and lets injury/objective feedback interrupt a long reflection. The three playable alien performances and event pool sizes are unchanged.

Spoken hero delivery now has authored event pacing, pitch-preserving offline time stretching, restrained clone-helmet contour, original Bossk rasp and Trench mandible clicks. Embo's revised invented-syllable traversal removes a four-phrase repetition bug. Subtitles remain the original authored words/translations. These refinements do not turn stock synthesis into the original actors' voices.

6.42 replaces spelled human/radio exertions with short nonverbal performances derived from Kokoro stock voiced-vowel seeds. Forty-nine banks use the original local `vocal-v1` contour, breath and timing processor; they are synthetic performances, not recordings or clones of franchise actors. The bake now removes DC offset from every bank, retains short fades and caps exertion loudness. Obi-Wan and Kit's ability calls match their revised powers. All 3,076 cues and 86 soundtrack/effect files were decoded by the full audio audit; existing alien/wildlife identities and original music are retained.

6.44 adds six playable earlier-era banks, with 52 cues each, and four 20-cue enemy faction banks: Jedi defenders, Sith expedition fighters, Republic expedition soldiers and Exchange mercenaries. HK-47 uses stock speech with original droid processing and electronic damage reactions; the other five heroes use directed stock voices and nonverbal exertions. These are original game performances, not actor recordings or voice clones.

6.57 adds 52 cues each for Sabine Wren and Darth Nihilus. Sabine uses directed Kokoro stock speech with short nonverbal exertions. Nihilus uses original synthesized low formant murmurs, breath and short echoes, with descriptive subtitles; these sounds are neither canonical speech nor an actor imitation. Both banks are baked offline, served locally and use the existing shared event scheduler in all modes.
