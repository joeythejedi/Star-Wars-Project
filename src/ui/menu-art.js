import { portraitFor } from './portraits.js';
// These are display crops. Keep the original files and the game roster independent.
const covers = {
  random: [portraitFor('vader'), '46% 25%'],
  directory: ['assets/locations/coruscant.webp', '40% 48%'],
  story: [portraitFor('padme'), '50% 19%'],
  freeplay: [portraitFor('aayla'), '48% 22%'],
  online: [portraitFor('obiwan'), '41% 28%'],
  simulation: ['assets/locations/coruscant.webp', '63% 45%'],
  more: [portraitFor('kiadi'), '57% 30%'],
  arena: [portraitFor('mace'), '58% 19%'],
  kaiju: ['assets/locations/geonosis.webp', '71% 50%'],
  duel: [portraitFor('maul'), '48% 32%'],
  frontline: [portraitFor('rex'), '50% 24%'],
  space: [portraitFor('anakin'), '50% 28%'],
  film: [portraitFor('yoda'), '50% 32%'],
  survival: [portraitFor('bossk'), '49% 22%'],
  light: [portraitFor('quigon'), '50% 42%'],
  dark: [portraitFor('dooku'), '40% 25%'],
};

export function menuCover(mode) {
  const [file, position] = covers[mode];
  return { src: file, position };
}

export function createMenuImage(mode) {
  const image = document.createElement('img');
  const { src, position } = menuCover(mode);
  image.alt = '';
  image.style.objectPosition = position;
  image.addEventListener(
    'error',
    () => {
      image.src = 'assets/locations/kamino.webp';
      image.style.objectPosition = 'center';
    },
    { once: true }
  );
  image.src = src;
  return image;
}
