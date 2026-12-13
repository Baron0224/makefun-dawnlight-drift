// A small seeded random generator (mulberry32) plus the two draws the lake needs most:
// a range and a weighted pick. The same seed always gives the same day on the water,
// which is what makes the screenshot scenes and the logic tests repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max). */
export function randRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max], both ends included. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One item from `items`, chosen in proportion to `weights` (same length, all >= 0). */
export function pickWeighted(random, items, weights) {
  let total = 0;
  for (const w of weights) total += w;
  if (total <= 0) return items[0];
  let roll = random() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}
