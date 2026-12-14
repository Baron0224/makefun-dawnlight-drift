// The fish of Dawnlight Drift: twelve original species, each with its own silhouette,
// colours, weight range, price and fighting temperament. Where and when a species bites
// is a weight table over spot, time of day, weather and cast zone, so moving spot,
// waiting for dusk or fishing the rain really does change what is on the end of the
// line. No drawing and no browser here: render.js paints what this file describes.

import { pickWeighted, randRange } from './random.js';

/**
 * shape: bodyH = body height as a share of length; tail = 'fork' | 'round' | 'long';
 * pattern = 'plain' | 'stripe' | 'scales' | 'spots' | 'glass' | 'whiskers' | 'aurora'
 *   | 'bars' | 'disc' | 'trout' | 'bass' | 'armor';
 * scale = drawn size multiplier, so a minnow stays tiny next to the Mossback.
 * temper: how it fights — 'steady' runs true, 'darting' warns late and runs often,
 * 'diver' surges deep after each run, 'brute' pulls harder the heavier it is.
 * runPower: how hard its runs pull (tension per second at full stamina).
 * stamina: seconds of green-zone reeling to tire it. slackLimit: seconds of slack line
 * before it shakes the hook. spots/times/zones: bite weights (0 = never);
 * weathers: multipliers on top (1 = indifferent).
 */
export const SPECIES = [
  {
    id: 'pebble-minnow', name: 'Pebble Minnow', minKg: 0.05, maxKg: 0.32, pricePerKg: 26,
    runPower: 14, stamina: 4, slackLimit: 3.2, runEvery: [2.2, 3.6], runSeconds: [0.4, 0.7], temper: 'steady',
    spots: { shallows: 10, pier: 5, channel: 1, falls: 2 }, times: { dawn: 6, noon: 8, dusk: 6, night: 2 },
    zones: { near: 8, mid: 4, far: 1 }, weathers: { clear: 1, overcast: 1, rain: 0.8, wind: 1.1 }, rare: false,
    shape: { bodyH: 0.3, tail: 'fork', pattern: 'plain', scale: 0.6, body: '#c9d6dd', belly: '#eef4f6', fin: '#9fb4c0' },
  },
  {
    id: 'amber-darter', name: 'Amber Darter', minKg: 0.18, maxKg: 0.85, pricePerKg: 34,
    runPower: 22, stamina: 6, slackLimit: 2.8, runEvery: [1.8, 3.0], runSeconds: [0.5, 0.9], temper: 'darting',
    spots: { shallows: 8, pier: 6, channel: 2, falls: 3 }, times: { dawn: 8, noon: 6, dusk: 8, night: 1 },
    zones: { near: 5, mid: 7, far: 2 }, weathers: { clear: 1, overcast: 1.2, rain: 1.1, wind: 0.9 }, rare: false,
    shape: { bodyH: 0.28, tail: 'fork', pattern: 'stripe', scale: 0.75, body: '#e89b3c', belly: '#ffd98a', fin: '#c46a1e' },
  },
  {
    id: 'stone-perch', name: 'Stone Perch', minKg: 0.25, maxKg: 1.4, pricePerKg: 38,
    runPower: 26, stamina: 7, slackLimit: 2.4, runEvery: [1.7, 2.9], runSeconds: [0.5, 0.9], temper: 'darting',
    spots: { shallows: 3, pier: 10, channel: 2, falls: 4 }, times: { dawn: 7, noon: 7, dusk: 7, night: 1 },
    zones: { near: 6, mid: 7, far: 2 }, weathers: { clear: 1, overcast: 1.3, rain: 1, wind: 0.8 }, rare: false,
    shape: { bodyH: 0.42, tail: 'round', pattern: 'bars', scale: 0.8, body: '#7d9b4a', belly: '#e8e3b0', fin: '#d96f32' },
  },
  {
    id: 'willow-bream', name: 'Willow Bream', minKg: 0.4, maxKg: 2.2, pricePerKg: 30,
    runPower: 24, stamina: 9, slackLimit: 3.4, runEvery: [2.6, 4.2], runSeconds: [0.6, 1.1], temper: 'steady',
    spots: { shallows: 9, pier: 4, channel: 1, falls: 1 }, times: { dawn: 8, noon: 5, dusk: 8, night: 2 },
    zones: { near: 6, mid: 6, far: 2 }, weathers: { clear: 1, overcast: 1.4, rain: 1.2, wind: 0.7 }, rare: false,
    shape: { bodyH: 0.62, tail: 'round', pattern: 'disc', scale: 0.85, body: '#b8a86a', belly: '#f2ead0', fin: '#8a7a3f' },
  },
  {
    id: 'copper-carp', name: 'Copper Carp', minKg: 0.8, maxKg: 3.6, pricePerKg: 22,
    runPower: 34, stamina: 11, slackLimit: 3.6, runEvery: [2.4, 4.0], runSeconds: [0.8, 1.4], temper: 'diver',
    spots: { shallows: 6, pier: 7, channel: 4, falls: 2 }, times: { dawn: 7, noon: 5, dusk: 7, night: 3 },
    zones: { near: 3, mid: 7, far: 5 }, weathers: { clear: 1, overcast: 1.1, rain: 1.2, wind: 0.9 }, rare: false,
    shape: { bodyH: 0.5, tail: 'fork', pattern: 'scales', scale: 1.0, body: '#b87333', belly: '#e8b07d', fin: '#8a4f1d' },
  },
  {
    id: 'reed-pike', name: 'Reed Pike', minKg: 1.0, maxKg: 4.2, pricePerKg: 30,
    runPower: 44, stamina: 9, slackLimit: 2.6, runEvery: [1.6, 2.8], runSeconds: [0.7, 1.2], temper: 'darting',
    spots: { shallows: 4, pier: 9, channel: 3, falls: 2 }, times: { dawn: 8, noon: 4, dusk: 9, night: 2 },
    zones: { near: 2, mid: 6, far: 6 }, weathers: { clear: 1, overcast: 1.2, rain: 0.9, wind: 1.2 }, rare: false,
    shape: { bodyH: 0.2, tail: 'fork', pattern: 'spots', scale: 1.12, body: '#4d7c4f', belly: '#cfe3b8', fin: '#33542f' },
  },
  {
    id: 'ember-bass', name: 'Ember Bass', minKg: 0.9, maxKg: 4.6, pricePerKg: 36,
    runPower: 42, stamina: 12, slackLimit: 2.2, runEvery: [2.0, 3.4], runSeconds: [0.8, 1.4], temper: 'diver',
    spots: { shallows: 2, pier: 6, channel: 6, falls: 5 }, times: { dawn: 5, noon: 2, dusk: 9, night: 4 },
    zones: { near: 2, mid: 6, far: 6 }, weathers: { clear: 0.9, overcast: 1.3, rain: 1.1, wind: 1.3 }, rare: false,
    shape: { bodyH: 0.4, tail: 'round', pattern: 'bass', scale: 1.0, body: '#3e6b4f', belly: '#d8e6c8', fin: '#2a4a38' },
  },
  {
    id: 'storm-trout', name: 'Storm Trout', minKg: 0.6, maxKg: 3.4, pricePerKg: 52,
    runPower: 40, stamina: 10, slackLimit: 2.0, runEvery: [1.5, 2.6], runSeconds: [0.6, 1.1], temper: 'darting',
    spots: { shallows: 0, pier: 2, channel: 4, falls: 10 }, times: { dawn: 7, noon: 4, dusk: 8, night: 3 },
    zones: { near: 3, mid: 7, far: 5 }, weathers: { clear: 0.5, overcast: 1.2, rain: 2.6, wind: 1.4 }, rare: false,
    shape: { bodyH: 0.26, tail: 'fork', pattern: 'trout', scale: 1.0, body: '#7a8b6f', belly: '#f2e8d8', fin: '#5a6b4f' },
  },
  {
    id: 'glass-eel', name: 'Glass Eel', minKg: 0.3, maxKg: 1.3, pricePerKg: 48,
    runPower: 26, stamina: 7, slackLimit: 1.6, runEvery: [1.4, 2.4], runSeconds: [0.5, 1.0], temper: 'darting',
    spots: { shallows: 3, pier: 5, channel: 7, falls: 4 }, times: { dawn: 2, noon: 1, dusk: 9, night: 7 },
    zones: { near: 1, mid: 5, far: 7 }, weathers: { clear: 0.8, overcast: 1.1, rain: 1.5, wind: 0.9 }, rare: false,
    shape: { bodyH: 0.14, tail: 'long', pattern: 'glass', scale: 1.2, body: '#bfe8e2', belly: '#eafffb', fin: '#7fc4bb' },
  },
  {
    id: 'moon-catfish', name: 'Moon Catfish', minKg: 2.0, maxKg: 7.5, pricePerKg: 26,
    runPower: 40, stamina: 16, slackLimit: 4.0, runEvery: [2.8, 4.4], runSeconds: [1.0, 1.8], temper: 'diver',
    spots: { shallows: 1, pier: 4, channel: 9, falls: 3 }, times: { dawn: 2, noon: 0, dusk: 5, night: 10 },
    zones: { near: 0, mid: 4, far: 9 }, weathers: { clear: 1, overcast: 1.1, rain: 1.3, wind: 0.8 }, rare: false,
    shape: { bodyH: 0.36, tail: 'fork', pattern: 'whiskers', scale: 1.12, body: '#5b6b8c', belly: '#c7d2e8', fin: '#39486b' },
  },
  {
    id: 'aurora-koi', name: 'Aurora Koi', minKg: 1.4, maxKg: 5.0, pricePerKg: 95,
    runPower: 38, stamina: 12, slackLimit: 2.4, runEvery: [1.8, 3.0], runSeconds: [0.7, 1.3], temper: 'steady',
    spots: { shallows: 0, pier: 1, channel: 6, falls: 2 }, times: { dawn: 9, noon: 0, dusk: 2, night: 0 },
    zones: { near: 0, mid: 2, far: 8 }, weathers: { clear: 1.3, overcast: 0.7, rain: 0.4, wind: 0.6 }, rare: true,
    shape: { bodyH: 0.38, tail: 'fork', pattern: 'aurora', scale: 1.05, body: '#f4f1e6', belly: '#ffffff', fin: '#e8b4c8' },
  },
  {
    id: 'mossback', name: 'Old Mossback', minKg: 6.0, maxKg: 16.0, pricePerKg: 70,
    runPower: 56, stamina: 24, slackLimit: 2.8, runEvery: [2.6, 4.2], runSeconds: [1.2, 2.0], temper: 'brute',
    spots: { shallows: 0, pier: 1, channel: 4, falls: 8 }, times: { dawn: 3, noon: 0, dusk: 7, night: 8 },
    zones: { near: 0, mid: 3, far: 9 }, weathers: { clear: 0.12, overcast: 0.5, rain: 2.6, wind: 0.5 }, rare: true,
    shape: { bodyH: 0.3, tail: 'fork', pattern: 'armor', scale: 1.35, body: '#6b7a5e', belly: '#cfd4b8', fin: '#4a5540' },
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}

/**
 * How strongly one species wants this cast: spot x time x zone x weather, rare fish
 * boosted by lure. Weather is a multiplier, so rain can triple a trout's interest
 * while the koi all but vanishes — the forecast is worth reading.
 */
export function speciesWeight(species, spotId, timeId, zone, rareBias, weatherId = 'clear') {
  const base = (species.spots[spotId] ?? 0) * (species.times[timeId] ?? 0) * (species.zones[zone] ?? 0);
  const weatherMul = species.weathers?.[weatherId] ?? 1;
  return (species.rare ? base * rareBias : base) * weatherMul;
}

/** The species that comes to look at this cast, or null when nothing lives that way. */
export function pickSpecies(random, spotId, timeId, zone, rareBias, weatherId = 'clear') {
  const weights = SPECIES.map((s) => speciesWeight(s, spotId, timeId, zone, rareBias, weatherId));
  if (weights.every((w) => w <= 0)) return null;
  return pickWeighted(random, SPECIES, weights);
}

/** A catch weight in kg, skewed small: most fish are ordinary, a few are the story of the day. */
export function rollWeight(random, species) {
  const t = random() ** 1.6;
  return Math.round((species.minKg + t * (species.maxKg - species.minKg)) * 100) / 100;
}

/** What the fishmonger pays: weight times the species rate, at least one coin. */
export function fishValue(species, kg) {
  return Math.max(1, Math.round(kg * species.pricePerKg));
}

/** Drawn length in pixels for a fish of this weight: bigger fish visibly fill more frame. */
export function fishLengthPx(species, kg) {
  const share = (kg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  return 58 + share * 150 + Math.min(52, kg * 9);
}
