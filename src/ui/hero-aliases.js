// Alternate names are search hints only. They never replace roster IDs or merge eras.
const names = new Map(
  Object.entries({
    grievous: 'Grevious',
    sidious: 'Palpatine Sheev Emperor',
    dooku: 'Darth Tyranus',
    obiwan: 'Ben Kenobi Obi Wan',
    traya: 'Kreia',
    commandos: 'Delta Squad Boss Fixer Scorch Sev',
    ahsoka: 'Snips Fulcrum',
    rex: 'CT-7567 CT7567',
    cody: 'CC-2224 CC2224',
    fives: 'CT-5555 CT5555',
    anakin: 'Skyguy Ani',
    hunter: 'Clone Force 99 Bad Batch',
    tech: 'Clone Force 99 Bad Batch',
    wrecker: 'Clone Force 99 Bad Batch',
    crosshair: 'Clone Force 99 Bad Batch',
    hk47: 'HK-47',
    syfo: 'Sifo Dyas Syfo Dyas',
    sifo: 'Sifo Dyas Syfo Dyas',
    vader: 'Darth Vader',
    shaakti: 'Shak Ti',
  })
);
export function heroAliases(id) {
  return names.get(id) || '';
}
