import unittest,json
from pathlib import Path
import numpy as np
import vocal_performances as vocal
class VocalPerformances(unittest.TestCase):
    def test_exertions_are_brief_finite_distinct_and_reproducible(self):
        sr=24000;t=np.arange(sr)/sr
        seed=(np.sin(2*np.pi*180*t)+.3*np.sin(2*np.pi*360*t))*np.sin(np.pi*t)**2*.2
        signatures=set()
        for index in range(10):
            a=vocal.render(seed,index,sr,np.random.default_rng(7))
            b=vocal.render(seed,index,sr,np.random.default_rng(7))
            self.assertTrue(np.array_equal(a,b));self.assertTrue(np.isfinite(a).all())
            self.assertLessEqual(len(a)/sr,.7);self.assertGreaterEqual(len(a)/sr,.2)
            self.assertLess(abs(float(a.mean())),1e-8);self.assertGreater(float(np.std(a)),.01)
            signatures.add(a.tobytes())
        self.assertEqual(len(signatures),10)
        with self.assertRaises(ValueError):vocal.render(np.zeros(sr),0,sr,np.random.default_rng(1))
    def test_revised_hurt_banks_are_captions_for_vocals_not_syllables_for_speech(self):
        data=json.loads((Path(__file__).resolve().parents[1]/'tools/voice-script.json').read_text())
        revised=[p for p in data.values() if p.get('exertion')=='vocal-v1']
        self.assertGreater(len(revised),40)
        for profile in revised:
            for line in profile['lines'].get('hurt',[]):self.assertTrue(line.startswith('['),line)
if __name__=='__main__':unittest.main()
