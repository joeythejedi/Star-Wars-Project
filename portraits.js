// The original SVGs remain available for heroes without a sourced photograph.
const filmPortraits={anakin:'jpg',obiwan:'jpg',padme:'jpg',maul:'png',dooku:'jpg'};
export function portraitFor(id){return Object.hasOwn(filmPortraits,id)?`assets/portraits/${id}.${filmPortraits[id]}`:`assets/${id}.svg`;}
export function portraitAlt(id,name){return Object.hasOwn(filmPortraits,id)?`Film portrait of ${name}`:`Original illustration of ${name}`;}
