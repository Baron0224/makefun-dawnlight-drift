// The cast: charging power, the lure's flight, and where it lands. Aim and power together
// decide the distance, and the distance decides the zone (near, mid or far), which is one
// of the three things that choose which fish comes to look. Pure physics, no drawing.

import { CAST, FIELD, PIXELS_PER_METRE, ROD_TIP } from './config.js';

export function clampAngle(angleDeg) {
  return Math.min(CAST.maxAngle, Math.max(CAST.minAngle, angleDeg));
}

/** Power while the button is held: fills in one second, then holds with a nervous wobble. */
export function chargePower(heldSeconds) {
  const t = Math.min(1, heldSeconds / CAST.chargeSeconds);
  return t < 1 ? t : 1 - Math.abs(Math.sin((heldSeconds - CAST.chargeSeconds) * 9)) * 0.06;
}

/** Launch velocity in pixels per second for this angle, power and rod. */
export function launchVelocity(angleDeg, power, stats) {
  const rad = (clampAngle(angleDeg) * Math.PI) / 180;
  const speed = stats.castSpeed * (0.25 + 0.75 * power);
  return { vx: Math.cos(rad) * speed, vy: -Math.sin(rad) * speed };
}

/** A lure in flight, starting at the rod tip. */
export function createFlight(angleDeg, power, stats) {
  const v = launchVelocity(angleDeg, power, stats);
  return { x: ROD_TIP.x, y: ROD_TIP.y, vx: v.vx, vy: v.vy, angle: angleDeg, power };
}

/** Advance the flight one step; returns true on the step the lure meets the water. */
export function stepFlight(flight, dt) {
  flight.vy += CAST.gravity * dt;
  flight.x += flight.vx * dt;
  flight.y += flight.vy * dt;
  if (flight.y >= FIELD.waterY) {
    flight.y = FIELD.waterY;
    return true;
  }
  return false;
}

/** Metres of line out when the lure lands at this x. */
export function landingDistanceM(landX) {
  return Math.max(2, (landX - ROD_TIP.x) / PIXELS_PER_METRE);
}

/** The farthest this rod can throw at full power and a kind angle, in metres. */
export function maxDistanceM(stats) {
  const flight = createFlight(45, 1, stats);
  let guard = 0;
  while (!stepFlight(flight, 1 / 120) && guard < 1200) guard += 1;
  return landingDistanceM(flight.x);
}

/** Which band of the lake a cast of this distance fishes: near, mid or far. */
export function castZone(distanceM, stats) {
  const share = distanceM / maxDistanceM(stats);
  if (share < CAST.nearZone) return 'near';
  if (share < CAST.midZone) return 'mid';
  return 'far';
}
