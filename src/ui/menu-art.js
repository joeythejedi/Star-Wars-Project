// These are display crops. Keep the original files and the game roster independent.
const covers = {
  random: ['portraits/archive/vader.jpg', '46% 25%'],
  directory: ['locations/coruscant.webp', '40% 48%'],
  story: ['portraits/padme.jpg', '50% 19%'],
  freeplay: ['portraits/aayla.png', '48% 22%'],
  online: ['portraits/obiwan.jpg', '41% 28%'],
  simulation: ['locations/coruscant.webp', '63% 45%'],
  more: ['portraits/kiadi.jpg', '57% 30%'],
  arena: ['portraits/mace.jpg', '58% 19%'],
  kaiju: ['locations/geonosis.webp', '71% 50%'],
  duel: ['portraits/maul.png', '48% 32%'],
  frontline: ['portraits/repainted/rex-framed.svg', '50% 24%'],
  space: ['portraits/anakin.jpg', '50% 28%'],
  film: ['portraits/yoda.jpg', '50% 32%'],
  survival: ['portraits/archive/bossk.png', '49% 22%'],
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
