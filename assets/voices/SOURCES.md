# Voice audio sources

All dialogue is newly authored for this game. Speech is generated offline with **Kokoro-82M v1.0**, using stock voice embeddings, then pitch/level treatment and selected radio/droid filters. No television recordings, actor voice clones or paid API are used. Wookiee, Geonosian, Embo and wildlife vocalisations are original procedural non-speech calls. Bracketed captions describe or translate those calls; they are not spoken English.

- Kokoro model (Apache-2.0): https://huggingface.co/hexgrad/Kokoro-82M
- Official ONNX model and stock embeddings: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1
- kokoro-onnx runtime (MIT): https://github.com/thewh1teagle/kokoro-onnx
- ONNX Runtime (MIT): https://github.com/microsoft/onnxruntime
- FFmpeg/LAME provides MP3 encoding; no music, films or sampled animal recordings are included.

`tools/voice-script.json` records each speaker's stock voice, pitch, mode and full script. `voice-content.js` is the matching browser content table. Each speaker has a 24 kHz mono 64 kbit/s MP3 sprite and JSON cue sheet, including the script/profile SHA-256 used by the resumable generator. Clips have fades and 220 ms silent separation. The generator normalises bounded peak levels and checks finite, non-silent samples.

To regenerate, install the Python requirements in an isolated virtual environment, obtain `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the official release above, then run:

```
python tools/generate-voices.py --model-dir /path/to/kokoro-model --workers 4 --cache /path/to/voice-cache
```

The generator requires FFmpeg on PATH. No model files, inference packages, network credentials or runtime AI service are needed by the game. These are intentionally modest synthetic performances; they do not reproduce the television cast's acting. Existing gameplay, difficulty and save formats are unchanged.

Downloaded model checksums (SHA-256):

```
beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a  kokoro-v1.0.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin
```

## Alien performance revision

Embo, Poggle, Tarfful, Geonosian warriors and background alien residents use `tools/alien_performances.py` version 1. Embo uses newly generated stock Kokoro syllables, shaped into a restrained low vocal register with breath and saturation. These syllables are invented dialogue, not canonical Kyuzo or an actor imitation. Poggle/warriors use different pitched formants and individual resonant clicks; Tarfful layers irregular chest rumble, vowel changes and breath; civilian calls use softer formant phrases. Pain/exertion calls are shorter than conversational phrases. Translated/descriptive captions are unchanged. No film or animal recordings are used.

Rebuild just these sprites with `--speakers embo poggle tarfful enemy-geonosian civilian-alien`. The performance revision participates in each sprite signature, so audio and byte-range URLs refresh together. The other voices and wildlife retain their existing sources. Offline construction checks: `python tools/test_alien_performances.py` with the voice-generation environment.

## Directed stock delivery

The 46 spoken heroes use explicit measured, warm, brisk, command, menacing, dry or lively direction in `tools/voice-script.json`. `tools/voice_direction.py` changes pace by event with offline pitch-preserving FFmpeg WSOLA (`atempo`) processing, retains the existing stock voice/pitch identity, adds restrained helmet contour to clone voices, a breath-following rasp to Bossk and dry original mandible clicks around Trench's intelligible Basic. Calm dialogue and urgent actions have separate bounded peak targets. A small pronunciation dictionary changes only spoken synthesis input; captions retain the authored spelling. Revisioned bank metadata records the direction style and processing version.

Embo's `alien-v2` performance uses a coprime phrase traversal: all fifteen mission cues receive distinct invented articulated phrases instead of repeating a four-phrase cycle. They are original syllables, not a claim to canonical Kyuzo. Poggle, Tarfful, wildlife and local species keep their distinct original performances. This is original stock synthesis and sound design, not a television actor recreation.

Offline checks: `python -m unittest discover -s tools -p 'test_voice_direction.py'` and `python -m unittest discover -s tools -p 'test_alien_performances.py'` in the voice-generation environment. Runtime playback still uses only the shipped MP3 atlases and JSON cues, with no AI service or model dependency.

6.42 replaces spelled human/radio exertions with short nonverbal performances derived from Kokoro stock voiced-vowel seeds. Forty-nine banks use the original local `vocal-v1` contour, breath and timing processor; they are synthetic performances, not recordings or clones of franchise actors. The bake now removes DC offset from every bank, retains short fades and caps exertion loudness. Obi-Wan and Kit's ability calls match their revised powers. All 3,076 cues and 86 soundtrack/effect files were decoded by the full audio audit; existing alien/wildlife identities and original music are retained.

## Earlier-era archives (6.44)

| Character | Stock Kokoro voice | Direction | Pitch |
| --- | --- | --- | --- |
| Malgus | bm_george | menacing | 0.78 |
| Revan | am_adam | measured | 0.93 |
| Bastila | bf_emma | measured | 0.99 |
| Satele | af_heart | command | 0.93 |
| HK-47 | am_echo | dry + original droid processing | 0.88 |
| Qui-Gon | bm_lewis | warm | 0.91 |

Each has 52 authored cues. Four enemy banks add 80 faction-specific cues. Human damage reactions use `vocal-v1`; HK reactions use original electronic processing. Exact dialogue, assignments and parameters remain in `tools/voice-script.json`. No actor samples or cloning are used.
