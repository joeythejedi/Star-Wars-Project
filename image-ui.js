import {portraitFor,portraitAlt} from './portraits.js';
import {locationFor} from './location-art.js';
const safe=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function missionArt(m){const place=locationFor(m);return place?{file:place.file,alt:place.name+' landscape'}:{file:portraitFor(m.hero),alt:'Protagonist portrait / '+m.hero};}
export function missionThumb(m,cls='mission-photo'){const art=missionArt(m);return `<img class="${cls}" src="${art.file}" alt="${safe(art.alt)}" loading="lazy" decoding="async">`;}
export function heroThumb(id,cls='hero-inset'){return `<img class="${cls}" src="${portraitFor(id)}" alt="${safe(portraitAlt(id,id))}" loading="lazy" decoding="async">`;}
const bosses=[{id:'dooku',name:'Count Dooku',file:portraitFor('dooku')},{id:'grievous',name:'General Grievous',file:'assets/portraits/grievous.jpg'},{id:'sidious',name:'Darth Sidious',file:'assets/portraits/sidious.jpg'},{id:'maul',name:'Maul',file:portraitFor('maul')}];
export function opponentDossier(m){const name=(m.enemy||'').toLowerCase(),boss=bosses.find(b=>name.includes(b.id)||b.id==='sidious'&&name.includes('palpatine'));return boss?`<aside class="opponent-dossier"><img src="${boss.file}" alt="${boss.name} portrait" loading="lazy"><div><small>OPPONENT REFERENCE</small><strong>${boss.name}</strong><span>Read the attack warnings. Exploit recovery openings.</span></div></aside>`:'';}
export function bossGallery(){return `<section class="boss-gallery"><p class="eyebrow">NAMED OPPONENTS / VISUAL REFERENCES</p><div>${bosses.map(b=>`<figure><img src="${b.file}" alt="${b.name} portrait" loading="lazy"><figcaption>${b.name}</figcaption></figure>`).join('')}</div></section>`;}
export function setDialogArt(dialog,m,cls='dialog-scene'){
 let image=dialog.querySelector(':scope > [data-scene-image]');if(!image){image=document.createElement('img');image.dataset.sceneImage='';dialog.prepend(image);}const art=missionArt(m);image.className=cls;image.src=art.file;image.alt=art.alt;image.decoding='async';
}
export function epiloguePortraits(){return `<div class="epilogue-portraits" aria-label="Characters in the final chronicle">${['anakin','obiwan','padme','maul','ahsoka','rex'].map(id=>heroThumb(id)).join('')}</div>`;}
// Explicit click only. Browsing artwork changes no campaign state or timers.
export function installArtworkViewer(){
 const dialog=document.createElement('dialog');dialog.id='artwork-viewer';dialog.innerHTML='<form method="dialog"><button class="close" aria-label="Close artwork">×</button></form><h2></h2><img alt=""><p>Downloaded reference imagery · <a href="assets/locations/sources.json">Location sources</a></p>';document.body.append(dialog);
 document.addEventListener('click',e=>{const button=e.target.closest('[data-open-art]');if(!button)return;const img=button.querySelector('img');if(!img)return;dialog.querySelector('h2').textContent=button.dataset.openArt;dialog.querySelector('img').src=img.getAttribute('src');dialog.querySelector('img').alt=img.alt;dialog.showModal();});
}
