"""Offline direction checks; use the voice-generation environment."""
import unittest
import json
from pathlib import Path
import numpy as np
import voice_direction as direction

class Direction(unittest.TestCase):
    def test_styles_events_and_cache_inputs_are_bounded(self):
        for style in direction.STYLES:
            for event in direction.EVENT_SPEED:
                self.assertGreaterEqual(direction.speed(style,event),.85)
                self.assertLessEqual(direction.speed(style,event),1.16)
            self.assertGreater(direction.speed(style,'attack'),direction.speed(style,'ship'))
        self.assertGreater(direction.phrase_gain('hurt'),direction.phrase_gain('mission'))
        with self.assertRaises(ValueError): direction.speed('missing','arrival')

    def test_pronunciation_is_spoken_only_and_preserves_ordinary_words(self):
        self.assertEqual(direction.spoken_text('Return to Kashyyyk.'),'Return to Kash eek.')
        self.assertEqual(direction.spoken_text('The Gen’Dai returns.'),'The Jen dye returns.')
        self.assertEqual(direction.spoken_text('Keep moving.'),'Keep moving.')
        self.assertEqual(direction.spoken_text('Kashyyykian'), 'Kashyyykian')

    def test_signatures_are_finite_reproducible_and_keep_words(self):
        sr=24000;t=np.arange(sr)/sr
        speech=np.sin(t*2*np.pi*150)*.1*np.sin(np.pi*t)**2
        for ident in ['rex','bossk','trench','mace']:
            a=direction.shape(speech,ident,'ability',sr,np.random.default_rng(13))
            b=direction.shape(speech,ident,'ability',sr,np.random.default_rng(13))
            self.assertTrue(np.array_equal(a,b))
            self.assertTrue(np.isfinite(a).all())
            self.assertGreater(len(a),sr*.9)
            self.assertLess(np.max(np.abs(a)),.5)
            self.assertGreater(np.sqrt(np.mean(a*a)),.005)
        self.assertGreater(len(direction.shape(speech,'trench','arrival',sr,np.random.default_rng(1))),len(speech))

    def test_tempo_changes_duration_without_changing_stock_pitch(self):
        sr=24000;t=np.arange(sr*2)/sr
        raw=np.sin(2*np.pi*220*t)*.15
        out=direction.stretch(raw,1.1,sr)
        self.assertAlmostEqual(len(out)/len(raw),.98/1.1,delta=.04)
        frequency=np.fft.rfftfreq(len(out),1/sr)[np.argmax(np.abs(np.fft.rfft(out)))]
        self.assertAlmostEqual(frequency,220,delta=3)
        self.assertTrue(np.isfinite(out).all())

    def test_every_speech_hero_has_explicit_direction_and_aliens_keep_their_own_performances(self):
        data=json.loads((Path(__file__).parent/'voice-script.json').read_text())
        hero=[p for p in data.values() if 'arrival' in p['lines']]
        self.assertEqual(len(hero),55)
        self.assertEqual(sum('direction' in p for p in hero),52)
        for p in hero:
            if 'direction' in p:self.assertIn(p['direction'],direction.STYLES)
            else:self.assertIn(p['performance'],['alien-v1','alien-v2'])

if __name__=='__main__':unittest.main()
