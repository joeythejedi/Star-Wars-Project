// Exploration colour follows the setting; combat/cinematics/outcomes keep their own score.
export function habitatMusic(mood, biome = '') {
  if (mood !== 'explore') return mood;
  if (/ocean|coast|water|tidal|abyss/.test(biome)) return 'tidal';
  if (/swamp|marsh|bog/.test(biome)) return 'wetlands';
  if (/temple|sanctuary|monastery|tomb/.test(biome)) return 'sanctuary';
  if (/desert|dune|sand|mesa/.test(biome)) return 'dunes';
  if (/city|urban|skyline/.test(biome)) return 'skyline';
  if (/ice|snow|cave|crystal/.test(biome)) return 'frost';
  if (/forest|wood|jungle|fung|grass|swamp|canopy/.test(biome)) return 'canopy';
  if (/industrial|factory|hangar|refinery|prison|ship|foundry|bank/.test(biome)) return 'industry';
  return mood;
}
