// Keep extras separate from roles, voice assignments and the four leads.
// Explicit choices are stored on the scene so the editor can override prose.
export const crowdSizes = ['Auto', 'None', '6', '12', '24', '36', '50'];
const group =
  /\b(?:crowds?|people|aliens|patrons|spectators|passengers|bystanders|onlookers|shoppers|merchants|villagers|traders|guests|customers|civilians|travell?ers|workers|randoms|extras|locals|visitors|refugees|revell?ers)\b/i;
export function crowdCue(text) {
  if (
    /\b(?:deserted|empty (?:room|hall|street|market|cantina|plaza|spaceport)|no one else|no crowd|crowd (?:dispersed|vanished|left|cleared)|everyone (?:left|had gone))\b/i.test(
      text
    )
  )
    return 0;
  const count = text.match(
    /\b(\d+|fifty|forty|thirty|twenty|a dozen|twelve|ten|six)\s+(?:random |other |alien )?(\w+)/i
  );
  if (count && group.test(count[2]))
    return Math.min(
      50,
      Number(count[1]) ||
        ({
          fifty: 50,
          forty: 40,
          thirty: 30,
          twenty: 20,
          'a dozen': 12,
          twelve: 12,
          ten: 10,
          six: 6,
        }[count[1].toLowerCase()] ??
          0)
    );
  if (
    /\b(?:packed|teeming|throng|mob|jammed with|sea of people|huge crowd|massive crowd|hundreds of|thousands of)\b/i.test(
      text
    ) &&
    (group.test(text) || /\b(?:cantina|market|spaceport|plaza|square|street)\b/i.test(text))
  )
    return 50;
  if (
    /\b(?:bustling|crowded|busiest|busy (?:market|cantina|spaceport|street)|crowds)\b/i.test(text)
  )
    return 36;
  if (/\b(?:small crowd|handful of|few patrons|few people)\b/i.test(text)) return 6;
  if (/\b(?:crowd|spectators)\b/i.test(text)) return 24;
  if (/\b(?:patrons|passengers|shoppers|merchants|vendors|bystanders|onlookers)\b/i.test(text))
    return 12;
}
export function extraCount(scene) {
  if (scene.extras === 'None') return 0;
  const n = Number(scene.extras || 'Auto');
  if (Number.isFinite(n)) return Math.max(0, Math.min(50, Math.floor(n)));
  const auto =
    scene.autoExtras ??
    { Cantina: 12, Spaceport: 12 }[scene.place] ??
    (scene.layout === 'Market' ? 12 : 0);
  return Number.isFinite(auto) ? Math.max(0, Math.min(50, Math.floor(auto))) : 0;
}
