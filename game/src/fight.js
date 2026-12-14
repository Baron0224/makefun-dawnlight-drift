// The fight: a tug of war the player has to read, not mash. Holding the reel pulls the fish
// in and winds the tension up; the fish answers with runs that spike the tension, telegraphed
// a beat early so a watching player lets go in time. Too much tension for too long snaps the
// line; too much slack lets the fish shake the hook. Reeling while the tension sits in the
// green band tires the fish, and a tired fish runs weaker. Each species fights its own way:
// darting fish warn late, divers surge deep after a run, brutes pull harder the heavier
// they are. Pure numbers, no drawing.

import { FIGHT } from './config.js';
import { randRange } from './random.js';

export const FIGHT_LANDED = 1;
export const FIGHT_SNAPPED = 2;
export const FIGHT_ESCAPED = 4;
export const FIGHT_RUN_WARN = 8;
export const FIGHT_RUN_START = 16;

export function createFight(species, kg, distanceM, random) {
  const temper = species.temper ?? 'steady';
  return {
    species,
    kg,
    dist: distanceM,
    startDist: distanceM,
    tension: 18,
    strain: 0,
    slack: 0,
    stamina: species.stamina * (0.7 + kg / species.maxKg),
    maxStamina: species.stamina * (0.7 + kg / species.maxKg),
    runPhase: 'calm', // calm -> warn -> run -> rest -> calm ...
    runTimer: randRange(random, species.runEvery[0], species.runEvery[1]),
    runLength: 0,
    time: 0,
    done: 0,
    // Darting fish give less warning; a brute's pull grows with its weight.
    warnSeconds: temper === 'darting' ? FIGHT.warnSeconds * 0.68 : FIGHT.warnSeconds,
    runPowerMul: temper === 'brute' ? 0.75 + 0.55 * (kg / species.maxKg) : 1,
    diveSurge: temper === 'diver' ? 0.55 : 0,
  };
}

/** How hard the fish can still pull: full strength fresh, a shadow of itself when tired. */
export function fishStrength(fight) {
  return 0.35 + 0.65 * (fight.stamina / fight.maxStamina);
}

function advanceRunCycle(fight, dt, random) {
  let events = 0;
  fight.runTimer -= dt;
  if (fight.runTimer > 0) return events;
  if (fight.runPhase === 'calm' || fight.runPhase === 'rest') {
    fight.runPhase = 'warn';
    fight.runTimer = fight.warnSeconds ?? FIGHT.warnSeconds;
    events |= FIGHT_RUN_WARN;
  } else if (fight.runPhase === 'warn') {
    fight.runPhase = 'run';
    fight.runLength = randRange(random, fight.species.runSeconds[0], fight.species.runSeconds[1]);
    fight.runTimer = fight.runLength;
    events |= FIGHT_RUN_START;
  } else {
    fight.runPhase = 'rest';
    fight.runTimer = randRange(random, fight.species.runEvery[0], fight.species.runEvery[1]);
    // A diver does not stop at the end of its run: it sounds, and takes line with it.
    if (fight.diveSurge) fight.dist += fight.diveSurge * fishStrength(fight);
  }
  return events;
}

/**
 * One step of the fight. `reeling` is the held button. Returns event flags; fight.done
 * carries the ending (landed, snapped or escaped) once the fight is over.
 */
export function stepFight(fight, reeling, dt, stats, random) {
  if (fight.done !== 0) return fight.done;
  fight.time += dt;
  let events = advanceRunCycle(fight, dt, random);
  const strength = fishStrength(fight);
  const running = fight.runPhase === 'run';

  if (reeling) {
    const pull = stats.reelSpeed * (running ? 0.35 : 1) * (1.25 - 0.5 * strength);
    fight.dist -= pull * dt;
    fight.tension += FIGHT.reelTensionRate * dt * (0.7 + 0.6 * strength);
    if (fight.tension >= FIGHT.greenLow && fight.tension <= FIGHT.greenHigh) {
      fight.stamina = Math.max(0, fight.stamina - dt * 1.5);
    }
  } else {
    fight.tension -= FIGHT.tensionDecay * dt;
    fight.dist += FIGHT.driftRate * dt * (running ? 1.5 : 1);
  }

  if (running) {
    fight.tension += fight.species.runPower * (fight.runPowerMul ?? 1) * strength * dt;
    fight.dist += 0.5 * strength * dt;
  }

  fight.tension = Math.max(0, fight.tension);
  fight.dist = Math.max(0, fight.dist);

  if (fight.tension > stats.tensionLimit) {
    fight.strain += dt;
    if (fight.strain >= stats.strainGrace) fight.done = FIGHT_SNAPPED;
  } else {
    fight.strain = Math.max(0, fight.strain - dt * 2);
  }

  if (fight.tension < FIGHT.slackTensionBelow && !reeling) {
    fight.slack += dt;
    if (fight.slack >= fight.species.slackLimit) fight.done = FIGHT_ESCAPED;
  } else {
    fight.slack = Math.max(0, fight.slack - dt * 1.5);
  }

  if (fight.dist <= FIGHT.landDistance) fight.done = FIGHT_LANDED;
  // A fish that wins back twenty-two metres of line reaches the snags and is gone.
  if (fight.dist > fight.startDist + 22) fight.done = FIGHT_ESCAPED;
  if (fight.done !== 0) events |= fight.done;
  return events;
}

/** Tension as a 0..1 share of what the line can take, for the meter and the rod's bend. */
export function tensionShare(fight, stats) {
  return Math.min(1.15, fight.tension / stats.tensionLimit);
}

/**
 * How far the line sags below the straight rod-to-fish chord, in pixels. A slack line
 * hangs in a deep curve; as tension climbs the curve pulls straight and sings. The sag
 * falls off with the square of the remaining slack, so the last of the curve vanishes
 * exactly when the line is about to snap — the player reads danger in the line itself.
 */
export function lineSag(share, phase) {
  const slack = Math.max(0, 1 - Math.min(1, share));
  if (phase === 'wait') return 8 + slack * slack * 30;
  return 6 + slack * slack * 52;
}

/** Rod bend in pixels for a tension share: gentle at rest, deep and trembling near the limit. */
export function rodBend(share) {
  const s = Math.min(1, Math.max(0, share));
  return s * s * 44 + s * 30;
}
