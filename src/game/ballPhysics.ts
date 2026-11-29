import * as THREE from 'three';

const _deltaVelocity = new THREE.Vector3();
const _contactArm = new THREE.Vector3();
const _angularImpulse = new THREE.Vector3();

/** Apply the angular impulse caused by a hit away from a sphere's center of mass. */
export function applyImpactAngularImpulse(
  angularVelocity: THREE.Vector3,
  contactNormal: THREE.Vector3,
  incomingVelocity: THREE.Vector3,
  outgoingVelocity: THREE.Vector3,
  radius: number,
): void {
  const r = Math.max(0.5, radius);
  _deltaVelocity.subVectors(outgoingVelocity, incomingVelocity);
  if (_deltaVelocity.lengthSq() < 1e-8) return;

  // The contact point sits opposite the car-to-ball normal. A soccer ball is
  // closer to a thin spherical shell than a solid sphere (I ≈ 2/3 m r²).
  _contactArm.copy(contactNormal).multiplyScalar(-r);
  _angularImpulse.crossVectors(_contactArm, _deltaVelocity).multiplyScalar(1.5 / (r * r));
  angularVelocity.add(_angularImpulse);
}
