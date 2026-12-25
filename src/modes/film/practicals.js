import { THREE, mesh, material } from '../../world/geometry/frontlines-primitives.js';
import { ease } from './blocking.js';

function projection(scene, x) {
  const unit = new THREE.Group(),
    image = new THREE.Group(),
    globe = new THREE.Group();
  scene.add(unit);
  unit.position.set(x, 0, 0.16);
  const dark = material('#253544', { metalness: 0.46, roughness: 0.36 });
  const blue = new THREE.MeshBasicMaterial({ color: '#57efff' });
  for (const [y, r, h, m] of [
    [0.07, 0.38, 0.14, dark],
    [0.41, 0.23, 0.68, dark],
    [0.72, 0.36, 0.12, dark],
    [0.783, 0.305, 0.014, blue],
    [0.8, 0.255, 0.027, dark],
  ]) {
    mesh(new THREE.CylinderGeometry(r, r * 0.93, h, 32), m, unit, 0, y, 0);
  }
  unit.add(image);
  image.position.y = 0.82;
  image.add(globe);
  globe.position.y = 0.61;
  const glow = (color, opacity) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  const cyan = glow('#2fe6ff', 0.67);
  const wire = glow('#60eaff', 0.26);
  wire.wireframe = true;
  mesh(new THREE.SphereGeometry(0.36, 24, 14), wire, globe);
  mesh(new THREE.SphereGeometry(0.354, 24, 14), glow('#036eae', 0.48), globe);
  const rays = glow('#16cbff', 0.105);
  for (const r of [0.23, 0.31])
    mesh(new THREE.CylinderGeometry(r, 0.064, 0.53, 36, 1, true), rays, image, 0, 0.265, 0);
  for (const [r, tilt, roll] of [
    [0.48, 1.3, 0.23],
    [0.51, 1.75, -0.42],
    [0.41, 0.36, 0],
  ]) {
    const orbit = new THREE.Group();
    globe.add(orbit);
    orbit.rotation.set(tilt, roll, 0);
    mesh(new THREE.TorusGeometry(r, 0.003, 5, 64), cyan, orbit);
    mesh(new THREE.SphereGeometry(0.019, 10, 8), blue, orbit, r, 0, 0);
  }
  // A plotted course above the graticule and a travelling locator.
  const route = new THREE.CatmullRomCurve3(
    [
      [-0.32, -0.18, 0.17],
      [-0.21, 0.04, 0.33],
      [0.093, 0.18, 0.348],
      [0.32, 0.086, 0.195],
    ].map((p) => new THREE.Vector3(...p))
  );
  const amber = new THREE.MeshBasicMaterial({ color: '#ffc56b' });
  mesh(new THREE.TubeGeometry(route, 32, 0.006, 5, false), amber, globe);
  for (const f of [0, 1])
    mesh(new THREE.SphereGeometry(0.021, 10, 8), amber, globe).position.copy(route.getPoint(f));
  const dot = mesh(new THREE.SphereGeometry(0.016, 12, 10), blue, globe);
  const scan = mesh(new THREE.TorusGeometry(0.36, 0.004, 4, 48), cyan, image, 0, 0.6, 0);
  scan.rotation.x = Math.PI / 2;
  const light = new THREE.PointLight('#31deff', 0, 3);
  light.position.set(x, 1.38, 0.22);
  scene.add(light);
  return (time, t, fx) => {
    const show = Number(!!fx?.projected),
      start = Number(!!fx?.wasProjected);
    unit.visible = !!(show || start);
    const size = start + (show - start) * ease((t - 0.06) * 2.8);
    image.scale.set(1, size + 0.0001, 1);
    image.visible = size > 0.01;
    globe.rotation.set(0.14, 0.58 * Math.sin(time * 0.72), -0.19);
    const height = Math.sin(time * 2.7);
    scan.position.y = 0.61 + 0.36 * height;
    scan.scale.setScalar(Math.sqrt(1 - height * height));
    dot.position.copy(route.getPoint((time * 0.46) % 1));
    light.intensity = size * (1.82 + 0.21 * Math.sin(time * 7));
    return unit.visible;
  };
}

function debris(scene) {
  const sparks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: '#ffbf62' }),
    76
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const flame = new THREE.PointLight('#ff7926', 0, 7);
  flame.position.set(0.28, 2.2, -1.3);
  scene.add(flame);
  const pin = new THREE.Object3D();
  return (age) => {
    sparks.visible = age >= 0 && age < 1.6;
    flame.intensity = sparks.visible ? 26 * Math.exp(-age * 5) : 0;
    if (!sparks.visible) return;
    for (let i = 0; i < sparks.count; i++) {
      const dt = Math.max(0, age - (i % 9) * 0.033);
      const vx = 4.7 * Math.sin(i * 2.4),
        vy = 0.5 + 1.4 * Math.cos(i * 4.3);
      const y = 2.36 + dt * (vy - 4.9 * dt);
      pin.position.set(0.28 + vx * dt, y, -1.35 + Math.sin(i * 7.1) * dt * 1.6);
      pin.rotation.z = Math.atan2(vy - 9.8 * dt, vx);
      pin.scale.set(dt > 0 && y > 0 ? 0.054 + 0.054 * (i % 3) : 0, 0.011, 0.011);
      pin.updateMatrix();
      sparks.setMatrixAt(i, pin.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  };
}

// Use shot-relative time for triggers and film time for continuous motion.
// Scrubbing and exporting don't have to replay the previous frames.
export function practicals(scene, x) {
  const lights = scene.children
    .filter((c) => c.isLight)
    .map((light) => ({ light, color: light.color.clone(), power: light.intensity }));
  const strips = [];
  scene.traverse((o) => {
    if (
      o.material?.isMeshBasicMaterial &&
      !o.material.transparent &&
      !strips.some((s) => s.surface === o.material)
    )
      strips.push({ surface: o.material, color: o.material.color.clone() });
  });
  const red = new THREE.Color('#ff381c'),
    cold = new THREE.Color('#4373e8');
  let project, scatter;
  return (shot, time, t) => {
    const fx = shot.camera === 'Portrait' ? null : shot.fx;
    const mix = ease((t - 0.09) * 3.7);
    const weight = (mode) =>
      Number(fx?.before === mode) * (1 - mix) + Number(fx?.light === mode) * mix;
    const alarm = weight('Alarm') * (0.79 + 0.2 * Math.sin(time * 4.7));
    const dark = weight('Blackout');
    for (const { light, color, power } of lights) {
      light.color
        .copy(color)
        .lerp(red, alarm)
        .lerp(cold, dark * 0.56);
      light.intensity = power * (1 - dark * (light.isPointLight ? 1 : 0.59));
    }
    for (const { surface, color } of strips)
      surface.color
        .copy(color)
        .lerp(red, alarm)
        .multiplyScalar(1 - dark * 0.93);
    const age = fx?.effect === 'Impact' ? time - shot.start - 0.24 : -1;
    if (fx?.effect === 'Impact') scatter ??= debris(scene);
    if (fx?.projected || fx?.wasProjected) project ??= projection(scene, x);
    scatter?.(age);
    return { projected: project?.(time, t, fx), impact: age >= 0 ? Math.exp(-age * 3.45) : 0 };
  };
}
