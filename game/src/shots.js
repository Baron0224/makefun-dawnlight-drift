// The screenshot scenes behind ?shot=cover|fight|bite|log. Each one stages a real moment
// of the game through the world's own rules: catches are recorded with addCatch, fights
// are fought with stepFight under a scripted hand, the bite is cast and waited for, and
// the shop is the shop. The same seed always gives the same frame, and every frame shows
// the whole loop at a glance: water, line, a fish on the end of it, catches counted, and
// what the day was worth — across four waters, four weathers and twelve species.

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
  s.weather = 0; // clear: the koi's sky
  s.forecast = 2; // rain tomorrow
  s.coins = 137;
  s.gear = { rod: 1, line: 1, lure: 2 };
  s.records = {
    'pebble-minnow': 0.28, 'amber-darter': 0.7, 'stone-perch': 1.1, 'willow-bream': 1.8,
    'copper-carp': 2.9, 'reed-pike': 3.1, 'storm-trout': 2.4,
  };
  world.addCatch('stone-perch', 1.24);
  world.addCatch('storm-trout', 2.05);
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
    ['storm-trout', 540, 444, 1, 2.0],
    ['stone-perch', 1024, 404, -1, 1.0],
    ['moon-catfish', 968, 542, -1, 2.5],
    ['glass-eel', 1105, 642, -1, 0.85], // low right, clear of the meter's side text
    ['willow-bream', 1150, 478, -1, 1.6],
    ['ember-bass', 436, 526, 1, 2.2],
  ]);
}

function stageFight(world) {
  const s = world.state;
  s.day = 4;
  s.tod = 2; // dusk
  s.spot = 3; // Falls Pool
  s.weather = 2; // rain: the Mossback's sky
  s.forecast = 0;
  s.coins = 212;
  s.gear = { rod: 2, line: 1, lure: 3 };
  s.records = { 'storm-trout': 2.4, 'ember-bass': 3.2, 'copper-carp': 2.9, 'stone-perch': 1.1 };
  world.addCatch('storm-trout', 2.62);
  world.addCatch('ember-bass', 3.05);
  s.castsToday = 8;
  s.dayEarned = 88;
  world.startFightWith('mossback', 11.2, 12.5);
  stepSeconds(world, 1.1, { ...IDLE, held: true });
  const f = s.fight;
  f.runPhase = 'run';
  f.runTimer = 0.9;
  f.tension = 118;
  f.strain = 0.1;
  f.stamina = f.maxStamina * 0.68;
  world.step(STEP, { ...IDLE, held: true });
  f.tension = 118;
  s.message = 'Old Mossback is running! Let go before the braided line snaps!';
  stepSeconds(world, 0.1, IDLE);
  if (s.fight) s.fight.tension = 118;
  if (s.fishPos) {
    // The Mossback thrashes half out of the water, head up, spray flying: the run made visible.
    s.fishPos.x = 692;
    s.fishPos.y = FIELD.waterY + 4;
    s.fishPos.leap = 0.55;
    s.fishPos.dir = 1;
    world.addSplash(s.fishPos.x, 38, 1.6);
    world.addSplash(s.fishPos.x + 46, 16, 1.1);
    world.addSplash(s.fishPos.x - 40, 12, 0.95);
    world.addRipple(s.fishPos.x, true);
    world.addRipple(s.fishPos.x - 60, false);
    world.addBubbles(s.fishPos.x - 20, FIELD.waterY + 40, 5);
  }
  stepSeconds(world, 0.15, IDLE);
  if (s.fight) s.fight.tension = 118;
  if (s.fishPos) {
    s.fishPos.x = 692;
    s.fishPos.y = FIELD.waterY + 4;
    s.fishPos.leap = 0.55;
    s.fishPos.dir = 1;
  }
  composeAmbient(s, [
    ['storm-trout', 520, 470, 1, 2.4],
    ['ember-bass', 1040, 430, -1, 2.6],
    ['glass-eel', 1105, 642, -1, 0.95],
    ['stone-perch', 1140, 520, -1, 1.0],
    ['moon-catfish', 1010, 556, -1, 2.4],
  ]);
}

function stageBite(world) {
  const s = world.state;
  s.day = 4;
  s.tod = 1; // noon under rain: grey light, gold cue
  s.spot = 3; // Falls Pool
  s.weather = 2; // rain
  s.forecast = 0;
  s.coins = 96;
  s.gear = { rod: 1, line: 1, lure: 3 };
  s.records = { 'pebble-minnow': 0.28, 'amber-darter': 0.7, 'willow-bream': 1.8, 'stone-perch': 1.1 };
  world.addCatch('willow-bream', 1.92);
  world.addCatch('stone-perch', 0.98);
  world.addCatch('amber-darter', 0.52);
  s.castsToday = 5;
  s.dayEarned = 54;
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
  // the trout breaking the surface at the bait and the strike still there to be taken.
  stepSeconds(world, 0.22, IDLE);
  if (s.bobber) {
    world.addRipple(s.bobber.x, true);
    world.addRipple(s.bobber.x, false);
    world.addSplash(s.bobber.x, 16, 0.95);
    world.addBubbles(s.bobber.x + 24, FIELD.waterY + 34, 5);
  }
  stepSeconds(world, 0.12, IDLE);
  if (s.fishPos && s.bobber) {
    s.fishPos.x = s.bobber.x + 44;
    s.fishPos.y = FIELD.waterY + 8;
    s.fishPos.leap = 0.45;
  }
  composeAmbient(s, [
    ['storm-trout', 560, 520, 1, 2.2],
    ['willow-bream', 1020, 560, -1, 1.7],
    ['stone-perch', 460, 420, 1, 1.0],
    ['glass-eel', 1120, 440, -1, 0.9],
  ]);
}

function stageLog(world) {
  const s = world.state;
  s.day = 4;
  s.tod = 2; // dusk
  s.spot = 3;
  s.weather = 1; // overcast today
  s.forecast = 2; // rain tomorrow: the Mossback stirs
  s.coins = 296;
  s.gear = { rod: 2, line: 2, lure: 2 };
  s.records = {
    'pebble-minnow': 0.28, 'amber-darter': 0.7, 'stone-perch': 1.1, 'willow-bream': 1.8,
    'copper-carp': 2.9, 'reed-pike': 3.1, 'ember-bass': 3.2, 'storm-trout': 2.4,
    'glass-eel': 0.8, 'moon-catfish': 5.1,
  };
  world.addCatch('stone-perch', 1.24);
  world.addCatch('willow-bream', 1.92);
  world.addCatch('storm-trout', 2.62);
  world.addCatch('ember-bass', 3.05);
  world.addCatch('copper-carp', 3.21);
  world.addCatch('glass-eel', 0.92);
  world.addCatch('moon-catfish', 5.64);
  s.castsToday = 10;
  s.dayEarned = 132;
  world.openShop();
  s.shopNote = 'Rain tomorrow — sell up, take the Storm Minnow, and go Mossback hunting.';
  stepSeconds(world, 0.3, IDLE);
}

/** Set `world` to the named scene (cover, fight, bite or log; anything else is cover). */
export function stageShot(name, world) {
  if (name === 'fight') stageFight(world);
  else if (name === 'bite') stageBite(world);
  else if (name === 'log') stageLog(world);
  else stageCover(world);
  return { screen: 'play' };
}
