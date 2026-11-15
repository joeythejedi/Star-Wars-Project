import * as THREE from '../../../vendor/three/three.module.js';

export { THREE };
export const material = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
export function mesh(geometry, surface, parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function box(parent, surface, size, position) {
  return mesh(new THREE.BoxGeometry(...size), surface, parent, ...position);
}
