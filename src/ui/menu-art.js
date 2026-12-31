// These are display crops. Keep the original files and the game roster independent.
const covers = {
  random: ['portraits/archive/vader.jpg', '46% 25%'],
  directory: ['locations/coruscant.webp', '40% 48%'],
  story: ['portraits/anakin.jpg', '50% 32%'],
  freeplay: ['menu/solo.jpg', '55% 34%'],
  online: ['portraits/obiwan.jpg', '41% 28%'],
  simulation: ['menu/astromech.jpg', '55% 35%'],
  more: ['menu/bounty-hunter.jpg', '51% 30%'],
  arena: ['portraits/mace.jpg', '58% 19%'],
  kaiju: ['locations/geonosis.webp', '71% 50%'],
  duel: ['portraits/maul.png', '48% 32%'],
  frontline: ['menu/captain.jpg', '42% 20%'],
  space: ['menu/pilot.jpg', '54% 34%'],
  film: ['portraits/yoda.jpg', '50% 32%'],
  survival: ['locations/naboo.webp', '46% 50%'],
  light: ['portraits/archive/quigon.jpg', '50% 42%'],
  dark: ['portraits/dooku.jpg', '40% 25%'],
};

export function menuCover(mode) {
  const [file, position] = covers[mode];
  return { src: 'assets/' + file, position };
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
