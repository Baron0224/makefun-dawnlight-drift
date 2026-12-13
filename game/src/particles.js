// Water particles: splash droplets, expanding rings, rising bubbles and the coin pops
// that float up when a catch lands in the creel. Pure state updates with no drawing and
// no browser, so the logic tests can step them headlessly and check they stay finite,
// bounded and deterministic for a fixed seed. render.js paints what this file moves.

import { FIELD } from './config.js';
import { randRange } from './random.js';

const GRAVITY = 640;

/** A burst of droplets thrown up from the surface at x. `power` scales the throw. */
export function makeSplash(random, x, count, power) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    drops.push({
      x: x + randRange(random, -22, 22),
      y: FIELD.waterY - 2,
      vx: randRange(random, -95, 95) * power,
      vy: randRange(random, -330, -110) * power,
      r: randRange(random, 2.2, 4.6),
      life: randRange(random, 0.4, 0.85),
      maxLife: 0.85,
    });
  }
  return drops;
}

/** One expanding surface ring centred on x; big rings mark strikes and landings. */
export function makeRing(x, big) {
  return { x, y: FIELD.waterY + 3, r: big ? 10 : 5, max: big ? 92 : 44, alpha: 0.9 };
}

/** A bubble released at (x, y) that wobbles upward and pops at the surface. */
export function makeBubble(random, x, y) {
  return {
    x: x + randRange(random, -8, 8),
    y,
    r: randRange(random, 2, 5.5),
    speed: randRange(random, 26, 58),
    wobble: randRange(random, 0, 6.28),
    life: randRange(random, 1.6, 3.2),
  };
}

/** The "+61c" that floats off the creel when a catch lands: the day's worth, made visible. */
export function makeCoinPop(x, y, value) {
  return { x, y, text: `+${value}c`, life: 1.6, maxLife: 1.6 };
}

/**
 * Advance every particle list one step. Mutates the arrays in place and returns them,
 * dropping anything spent. All motion is closed-form arithmetic on the particle's own
 * numbers, so two runs with the same seed and inputs agree exactly.
 */
export function stepParticles(particles, dt) {
  const { splashes, ripples, bubbles, coinPops } = particles;
  for (const s of splashes) {
    s.vy += GRAVITY * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  particles.splashes = splashes.filter((s) => s.life > 0 && s.y < FIELD.waterY + 30);

  for (const r of ripples) {
    r.r += dt * 58;
    r.alpha = Math.max(0, 0.9 * (1 - r.r / r.max));
  }
  particles.ripples = ripples.filter((r) => r.r < r.max);

  for (const b of bubbles) {
    b.wobble += dt * 5;
    b.y -= b.speed * dt;
    b.x += Math.sin(b.wobble) * 14 * dt;
    b.life -= dt;
  }
  particles.bubbles = bubbles.filter((b) => b.life > 0 && b.y > FIELD.waterY + 6);

  for (const p of coinPops) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  particles.coinPops = coinPops.filter((p) => p.life > 0);
  return particles;
}
