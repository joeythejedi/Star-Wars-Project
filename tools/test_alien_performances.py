"""Offline audio construction checks. Run with the voice-generation environment."""
import unittest
import numpy as np
import alien_performances as alien

class Performances(unittest.TestCase):
    def render(self, ident, event='arrival', index=0, seed=17):
        def carrier(text, voice):
            self.assertEqual(voice, 'am_onyx')
            self.assertFalse(text.startswith('['))
            t = np.arange(24000) / 24000
            return np.sin(2 * np.pi * 140 * t) * .1
        return alien.render(ident, event, index, np.random.default_rng(seed), 24000, carrier)

    def test_all_profiles_are_finite_reproducible_and_bounded(self):
        for ident in alien.PROFILES:
            for event in ['arrival', 'hurt', 'ability', 'mission', 'win', 'death']:
                x = self.render(ident, event)
                self.assertTrue(np.isfinite(x).all(), ident)
                self.assertGreater(len(x), 2400)
                self.assertLess(len(x), 24000 * 5)
                self.assertGreater(np.sqrt(np.mean(x*x)), .01)
                self.assertLess(np.max(np.abs(x)), 1.5)
                self.assertTrue(np.array_equal(x, self.render(ident, event)))
                self.assertLess(abs(np.mean(x)), .02)
                self.assertLess(abs(x[0]), .0001)
                self.assertLess(abs(x[-1]), .0001)

    def test_species_and_utterances_have_different_performances(self):
        rendered = [self.render(ident) for ident in sorted(alien.PROFILES)]
        for i, a in enumerate(rendered):
            for b in rendered[i+1:]:
                n = min(len(a), len(b))
                self.assertLess(abs(np.corrcoef(a[:n], b[:n])[0, 1]), .9)
        for ident in alien.PROFILES - {'embo'}:
            self.assertLess(len(self.render(ident, 'hurt')), len(self.render(ident, 'mission')))

    def test_embo_has_enough_articulated_phrases_for_the_mission_pool(self):
        self.assertGreaterEqual(len(set(alien.PHRASES)), 15)
        self.assertEqual(len({alien.phrase_for('mission', i) for i in range(15)}), 15)
        for ident in alien.PROFILES:
            self.assertFalse(np.array_equal(self.render(ident), self.render(ident, seed=19)))

if __name__ == '__main__': unittest.main()
