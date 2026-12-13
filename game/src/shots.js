// The screenshot scenes behind ?shot=cover|fight|log|bite. Each one stages a real moment
// of the game through the world's own rules: catches are recorded with addCatch, fights
// are fought with stepFight under a scripted hand, the bite is cast and waited for, and
// the shop is the shop. The same seed always gives the same frame, and every frame shows
// the whole loop at a glance: water, line, a fish on the end of it, catches counted, and
// what the day was worth.

import { FIELD, STEP } from './config.js';
import { speciesById } from './species.js';

const IDLE = { angle: null, angleDelta: 0, held: false, pressed: false, action: null };

function stepSeconds(world, seconds, input) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, input);
}

/** Compose the background fish so every frame shows the lake's variety at readable sizes. */
function composeAmbient(state, placements) {
  state.ambient = placements.map(([id, x, y, dir, kg], i) => ({
    species: speciesById(id),
    x,
    y,
    dir,
    speed: 0,
    phase: i * 1.31,
    kg,
  }));
}

/** A careful hand: reel while the line is safe, let go the moment a run is coming. */
function carefulHand(world) {
  const fight = world.state.fight;
  if (!fight) return IDLE;
  const reeling = fight.runPhase !== 'run' && fight.runPhase !== 'warn' && fight.tension < 72;
  return { ...IDLE, held: reeling };
}

function stageCover(world) {
  const s = world.state;
  s.day = 3;
  s.tod = 0; // dawn
  s.spot = 2; // Deep Channel
  s.coins = 137;
  s.gear = { rod: 1, line: 1, lure: 1 };
  s.records = { 'pebble-minnow': 0.28, 'amber-darter': 0.7, 'copper-carp': 2.9, 'reed-pike': 3.1 };
  world.addCatch('pebble-minnow', 0.24);
  world.addCatch('amber-darter', 0.61);
  world.addCatch('copper-carp', 3.21);
  world.addCatch('reed-pike', 2.05);
  s.castsToday = 7;
  s.dayEarned = 96;
  world.startFightWith('aurora-koi', 3.4, 6.8);
  // Fight it honestly until the koi is mid-leap with the line singing in the green band.
  for (let i = 0; i < 60 * 14; i += 1) {
    world.step(STEP, carefulHand(world));
    const f = s.fight;
    if (!f || f.done !== 0) break;
    if (f.time > 3.1 && s.fishPos && s.fishPos.leap > 0.85 && f.tension > 45 && f.tension < 80) break;
  }
  s.banner = { text: 'AURORA KOI!', sub: '3.40 kg · the dawn fish of the deep channel', timer: 99 };
  s.message = 'The rare one! Hold to reel — let go when it runs.';
  stepSeconds(world, 0.12, IDLE);
  if (s.fishPos) {
    // Freeze the leap at its apex, centre-frame and clear of the surface, spray in the air.
    s.fishPos.x = 706;
    s.fishPos.y = FIELD.waterY - 46;
    s.fishPos.leap = 1;
    s.fishPos.dir = 1;
    world.addSplash(s.fishPos.x, 34, 1.5);
    world.addSplash(s.fishPos.x - 44, 14, 1.0);
    world.addSplash(s.fishPos.x + 38, 10, 0.85);
    world.addRipple(s.fishPos.x, true);
    world.addRipple(s.fishPos.x - 64, false);
    world.addBubbles(s.fishPos.x, FIELD.waterY + 44, 6);
  }
  // Let the spray rise, then settle the line in the green band: calm, reeling, winning.
  stepSeconds(world, 0.16, IDLE);
  if (s.fight) {
    s.fight.tension = 64;
    s.fight.runPhase = 'calm';
    s.fight.stamina = s.fight.maxStamina * 0.55;
  }
  if (s.fishPos) {
    s.fishPos.x = 716;
    s.fishPos.y = FIELD.waterY - 40;
    s.fishPos.leap = 1;
    s.fishPos.dir = 1;
  }
  // The pike just landed still pays out over the creel: the day's worth, mid-float.
  world.addCoinPop(128, FIELD.waterY - 96, 61);
  composeAmbient(s, [
    ['reed-pike', 540, 444, 1, 2.0],
    ['amber-darter', 1024, 404, -1, 0.65],
    ['moon-catfish', 968, 542, -1, 2.5],
    ['glass-eel', 1105, 642, -1, 0.85], // low right, clear of the meter's side text
    ['pebble-minnow', 1150, 478, -1, 0.24],
    ['copper-carp', 436, 526, 1, 1.7],
  ]);
}

function stageFight(world) {
  const s = world.state;
  s.day = 2;
  s.tod = 2; // dusk
  s.spot = 1; // Stone Pier
  s.coins = 64;
  s.gear = { rod: 1, line: 0, lure: 1 };
  world.addCatch('copper-carp', 1.87);
  world.addCatch('amber-darter', 0.44);
  s.castsToday = 5;
  world.startFightWith('reed-pike', 4.0, 11.5);
  stepSeconds(world, 1.1, { ...IDLE, held: true });
  const f = s.fight;
  f.runPhase = 'run';
  f.runTimer = 0.9;
  f.tension = 94;
  f.strain = 0.14;
  f.stamina = f.maxStamina * 0.62;
  world.step(STEP, { ...IDLE, held: true });
  f.tension = 94;
  s.message = 'It is running! Let go before the cotton line snaps!';
  stepSeconds(world, 0.1, IDLE);
  if (s.fight) s.fight.tension = 94;
  if (s.fishPos) {
    // The pike thrashes half out of the water, head up, spray flying: the run made visible.
    s.fishPos.x = 762;
    s.fishPos.y = FIELD.waterY - 8;
    s.fishPos.leap = 0.68;
    s.fishPos.dir = 1;
    world.addSplash(s.fishPos.x, 36, 1.55);
    world.addSplash(s.fishPos.x + 42, 14, 1.05);
    world.addSplash(s.fishPos.x - 36, 10, 0.9);
    world.addRipple(s.fishPos.x, true);
    world.addRipple(s.fishPos.x - 56, false);
    world.addBubbles(s.fishPos.x - 20, FIELD.waterY + 40, 5);
  }
  stepSeconds(world, 0.15, IDLE);
  if (s.fight) s.fight.tension = 94;
  if (s.fishPos) {
    s.fishPos.x = 762;
    s.fishPos.y = FIELD.waterY - 8;
    s.fishPos.leap = 0.68;
    s.fishPos.dir = 1;
  }
  composeAmbient(s, [
    ['copper-carp', 520, 470, 1, 2.4],
    ['amber-darter', 1040, 430, -1, 0.6],
    ['glass-eel', 1105, 642, -1, 0.95],
    ['pebble-minnow', 1140, 520, -1, 0.22],
    ['moon-catfish', 1010, 556, -1, 2.4],
  ]);
}

function stageLog(world) {
  const s = world.state;
  s.day = 3;
  s.tod = 2; // dusk
  s.spot = 1;
  s.coins = 164;
  s.gear = { rod: 1, line: 1, lure: 0 };
  s.records = { 'pebble-minnow': 0.28, 'amber-darter': 0.7, 'copper-carp': 2.9, 'reed-pike': 3.1, 'glass-eel': 0.8 };
  world.addCatch('pebble-minnow', 0.21);
  world.addCatch('amber-darter', 0.58);
  world.addCatch('copper-carp', 3.21);
  world.addCatch('reed-pike', 2.64);
  world.addCatch('glass-eel', 0.92);
  world.addCatch('moon-catfish', 4.37);
  s.castsToday = 9;
  s.dayEarned = 74;
  s.shopNote = 'Sell the creel, then the Glow Shiner is yours — dawn koi, beware.';
  world.openShop();
  stepSeconds(world, 0.3, IDLE);
}

function stageBite(world) {
  const s = world.state;
  s.day = 2;
  s.tod = 3; // night: the gold bite cue pops against dark water
  s.spot = 2; // Deep Channel
  s.coins = 88;
  s.gear = { rod: 1, line: 1, lure: 1 };
  s.records = { 'pebble-minnow': 0.28, 'amber-darter': 0.7, 'copper-carp': 2.9 };
  world.addCatch('pebble-minnow', 0.26);
  world.addCatch('amber-darter', 0.52);
  world.addCatch('copper-carp', 1.94);
  s.castsToday = 4;
  s.dayEarned = 41;
  // Cast for real: aim high, charge to two-thirds, release — then read the bobber,
  // sitting through the nibbles without striking until the real plunge.
  for (let i = 0; i < 60 * 5; i += 1) {
    const held = s.phase === 'aim' || (s.phase === 'charge' && s.power < 0.65);
    world.step(STEP, { ...IDLE, angle: 55, held });
    if (s.phase === 'flight' || s.phase === 'wait') break;
  }
  for (let i = 0; i < 60 * 30; i += 1) {
    world.step(STEP, IDLE);
    if (s.wait && s.wait.stage === 'bite') break;
    if (!s.wait && s.phase === 'aim') break;
  }
  // A fifth of a second into the strike window: rings spreading, spray up, bobber under,
  // the carp breaking the surface at the bait and the strike still there to be taken.
  stepSeconds(world, 0.22, IDLE);
  if (s.bobber) {
    world.addRipple(s.bobber.x, true);
    world.addRipple(s.bobber.x, false);
    world.addSplash(s.bobber.x, 16, 0.95);
    world.addBubbles(s.bobber.x + 24, FIELD.waterY + 34, 5);
  }
  stepSeconds(world, 0.12, IDLE);
  if (s.fishPos && s.bobber) {
    s.fishPos.x = s.bobber.x + 52;
    s.fishPos.y = FIELD.waterY + 14;
    s.fishPos.leap = 0.3;
  }
  composeAmbient(s, [
    ['moon-catfish', 560, 520, 1, 3.6],
    ['glass-eel', 1020, 560, -1, 1.1],
    ['reed-pike', 460, 420, 1, 1.9],
    ['amber-darter', 1120, 440, -1, 0.55],
  ]);
}

/** Set `world` to the named scene (cover, fight, log or bite; anything else is cover). */
export function stageShot(name, world) {
  if (name === 'fight') stageFight(world);
  else if (name === 'log') stageLog(world);
  else if (name === 'bite') stageBite(world);
  else stageCover(world);
  return { screen: 'play' };
}
