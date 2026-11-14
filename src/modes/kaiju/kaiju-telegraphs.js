// Plane geometry is authored in XY; flattening it changes the sign of its local Y axis.
// Keep the rendered attack bearing consistent with the simulation's atan2(x, z).
export function orientKaijuWarning(mesh, hazard) {
  const bearing =
    hazard.shape === 'line'
      ? Math.atan2(hazard.end.x - hazard.x, hazard.end.z - hazard.z)
      : hazard.angle - Math.PI / 2;
  mesh.rotation.set(-Math.PI / 2, 0, bearing);
  return mesh;
}
