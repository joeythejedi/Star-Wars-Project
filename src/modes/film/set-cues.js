import { crowdCue } from './crowd-cues.js';

const vehicles = [
  ['Freighter', /\b(?:freighter|cargo (?:ship|craft|hauler)|transport ship)\b/i],
  ['Starfighter', /\b(?:star[- ]?fighter|interceptor|fighter craft)\b/i],
  ['Speeder', /\b(?:land[- ]?speeder|speeder(?: bike)?|hovercar)\b/i],
  ['Shuttle', /\b(?:shuttle|dropship|gunship|landing craft)\b/i],
];
const furniture = [
  ['Cargo crates', /\b(?:crates?|cargo boxes|supply boxes|cargo containers?)\b/i],
  ['Fuel drums', /\b(?:fuel (?:tanks?|drums?|cells?)|barrels?)\b/i],
  [
    'Control console',
    /\b(?:control (?:panel|console)|(?<!freight |cargo )terminal|console|computer bank)\b/i,
  ],
  ['Beacon', /\b(?:signal tower|beacon|transmitter|antenna)\b/i],
  ['Supply rack', /\b(?:supply rack|tool rack|weapons? rack|equipment rack)\b/i],
];
export const vehicleOptions = ['Auto', 'None', ...vehicles.map(([name]) => name)];
export const propOptions = ['Auto', 'Clear', ...furniture.map(([name]) => name)];
export const movements = ['Auto', 'Parked', 'Land', 'Take off', 'Fly past'];
const flight = [
  [
    'Take off',
    /\b(?:took off|takes off|took flight|lift(?:s|ed)? off|launched|blasted off|soared away|flew away|departed)\b/i,
  ],
  [
    'Fly past',
    /\b(?:flew (?:by|past|over|overhead)|flies (?:by|past|over|overhead)|raced (?:by|past)|swept (?:by|past|over)|zoomed past|roared overhead|flyby|flypast)\b/i,
  ],
  [
    'Land',
    /\b(?:land(?:ed|s)?|landing(?! (?:pad|platform|gear))|touched down|touches down|descended|came to rest)\b/i,
  ],
];
const inside =
  /\b(?:inside|aboard|on board|in|boarded|entered|through) (?:a |the |his |her |their )?(?:ship|starship|freighter|shuttle|starfighter)\b/i;
const genericShip = /\b(?:ship|starship|spaceship|craft)\b/i;
export function outsideShip(text) {
  return (
    !inside.test(text) &&
    (genericShip.test(text) || vehicles.some(([, re]) => re.test(text))) &&
    (flight.some(([, re]) => re.test(text)) ||
      /\b(?:parked|docked|beside|under|beneath|next to|outside|overhead|near|behind|approached|towards?|rested|waited|stood|hull|ramp)\b/i.test(
        text
      ))
  );
}
export function nextDressing(previous, shot, text) {
  const found = vehicles.find(([, re]) => re.test(text))?.[0];
  const flying = flight.find(([, re]) => re.test(text))?.[0];
  const pilotCue =
    previous?.parked &&
    /^(?:it|the pilot|she|he|they)\b/i.test(text) &&
    !/\b(?:took|takes) off (?:his|her|their|a|the)\b/i.test(text);
  const auto =
    !inside.test(text) &&
    (outsideShip(text) ||
      (found &&
        !/\b(?:plan|dream|thought|story|remembered|picture|model|mentioned)\b/i.test(text)));
  let craft = auto ? found || previous?.parked || 'Shuttle' : previous?.parked;
  if (shot.vehicle && shot.vehicle !== 'Auto')
    craft = shot.vehicle === 'None' ? undefined : shot.vehicle;
  let movement =
    shot.movement && shot.movement !== 'Auto'
      ? shot.movement
      : ((auto || pilotCue) && flying) || 'Parked';
  if (!craft && movement !== 'Parked' && shot.vehicle !== 'None') craft = 'Shuttle';
  if (!craft) movement = 'Parked';
  const parked =
    movement === 'Take off' ? undefined : movement === 'Fly past' ? previous?.parked : craft;
  const props = new Set(previous?.props);
  if (shot.setProp === 'Clear') props.clear();
  else if (shot.setProp && shot.setProp !== 'Auto') props.add(shot.setProp);
  else for (const [name, re] of furniture) if (re.test(text)) props.add(name);
  const crowd = crowdCue(text);
  return {
    craft,
    side: shot.vehicleSide || (previous?.parked ? previous.side : 'Left'),
    movement,
    parked,
    props: [...props],
    dispersed: crowd === 0 ? true : crowd > 0 ? false : previous?.dispersed,
    cheering: /\b(?:cheer(?:s|ed|ing)?|applauded|applause|danc(?:ed|ing))\b/i.test(text),
  };
}
