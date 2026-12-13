// Headless checks for Dawnlight Drift's pure logic: a scripted angler plays whole days
// across seeds, a masher proves the line can snap, species tables are sampled per spot and
// hour, the shop is exercised, and two same-seed runs must agree catch for catch.
// Run: node tests/logic.test.mjs

import { STEP } from '../game/src/config.js';
import { castZone, maxDistanceM } from '../game/src/cast.js';
import { deriveStats } from '../game/src/gear.js';
import { createRandom } from '../game/src/random.js';
import { pickSpecies } from '../game/src/species.js';
import {
  EV_ESCAPE, EV_LAND, EV_SNAP, EV_SPOOK, createWorld,
} from '../game/src/world.js';

let failures = 0;
function check(name, condition, detail = '') {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) failures += 1;
}

const IDLE = { angle: null, angleDelta: 0, held: false, pressed: false, action: null };

/** A reading angler: charges a strong cast, strikes only on the plunge, eases off on runs. */
function readingAngler(state) {
  if (state.phase === 'aim') return { ...IDLE, angle: 45, held: true };
  if (state.phase === 'charge') return { ...IDLE, angle: 45, held: state.power < 0.88 };
  if (state.phase === 'wait' && state.wait && state.wait.stage === 'bite') return { ...IDLE, pressed: true };
  if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    return { ...IDLE, held: f.runPhase !== 'run' && f.runPhase !== 'warn' && f.tension < 74 };
  }
  if (state.phase === 'dayend') return { ...IDLE, action: 'confirm' };
  return IDLE;
}

/** A masher: slams the cast out, strikes at every dip, and never lets go in a fight. */
function mashingAngler(state) {
  if (state.phase === 'dayend') return { ...IDLE, action: 'confirm' };
  const dipping = state.phase === 'wait' && state.bobber && state.bobber.dip > 0.05;
  const held = state.phase === 'charge' ? state.power < 0.9 : true;
  return { ...IDLE, angle: 45, held, pressed: dipping };
}

function playDays(seed, angler, days) {
  const world = createWorld(createRandom(seed));
  const tally = { landed: 0, snapped: 0, escaped: 0, spooked: 0, catches: [] };
  let guard = 0;
  while (world.state.day <= days && guard < 60 * 60 * 12) {
    guard += 1;
    const events = world.step(STEP, angler(world.state));
    if (events & EV_LAND) {
      tally.landed += 1;
      const c = world.state.lastCatch;
      tally.catches.push(`${c.speciesId}:${c.kg}`);
    }
    if (events & EV_SNAP) tally.snapped += 1;
    if (events & EV_ESCAPE) tally.escaped += 1;
    if (events & EV_SPOOK) tally.spooked += 1;
  }
  return { world, tally };
}

// 1. Whole days of fishing actually catch fish.
const runs = [];
for (const seed of [7, 42, 1234, 2026]) {
  const { tally } = playDays(seed, readingAngler, 2);
  runs.push(tally);
  check(`seed ${seed}: reading angler lands fish`, tally.landed >= 3, `landed=${tally.landed} snapped=${tally.snapped} escaped=${tally.escaped} spooked=${tally.spooked}`);
}
const totalLanded = runs.reduce((n, r) => n + r.landed, 0);
check('catches happen across seeds', totalLanded >= 12, `total landed=${totalLanded}`);

// 2. Mashing breaks lines and spooks fish: reading beats mashing.
const mash = playDays(7, mashingAngler, 2).tally;
check('masher snaps lines or spooks fish', mash.snapped + mash.spooked > 0, `snapped=${mash.snapped} spooked=${mash.spooked} landed=${mash.landed}`);
check('reading angler out-fishes masher', runs[0].landed > mash.landed, `reader=${runs[0].landed} masher=${mash.landed}`);

// 3. Striking at a nibble spooks the fish.
{
  const world = createWorld(createRandom(99));
  let spooked = false;
  let guard = 0;
  while (guard < 60 * 120 && !spooked) {
    guard += 1;
    const s = world.state;
    let input = readingAngler(s);
    if (s.phase === 'wait' && s.wait && s.wait.stage === 'nibbling') input = { ...IDLE, pressed: true };
    if (world.step(STEP, input) & EV_SPOOK) spooked = true;
  }
  check('striking at a nibble spooks the fish', spooked);
}

// 3b. The two ways to lose a hooked fish, driven directly: bully it and the line snaps;
// never reel and it shakes free or reaches the snags.
{
  const bully = createWorld(createRandom(5));
  bully.startFightWith('reed-pike', 3.4, 12);
  let snapped = false;
  for (let i = 0; i < 60 * 60 && !snapped; i += 1) {
    if (bully.step(STEP, { ...IDLE, held: true }) & EV_SNAP) snapped = true;
  }
  check('holding the reel through every run snaps the cotton line', snapped);

  const sleeper = createWorld(createRandom(5));
  sleeper.startFightWith('copper-carp', 2.5, 12);
  let escaped = false;
  for (let i = 0; i < 60 * 120 && !escaped; i += 1) {
    if (sleeper.step(STEP, IDLE) & EV_ESCAPE) escaped = true;
  }
  check('never reeling lets the fish escape', escaped);
}

// 4. Species distribution really does move with spot, hour and zone.
function sampleSpecies(spot, tod, zone, rareBias, n = 4000) {
  const random = createRandom(555);
  const counts = {};
  for (let i = 0; i < n; i += 1) {
    const s = pickSpecies(random, spot, tod, zone, rareBias);
    if (s) counts[s.id] = (counts[s.id] ?? 0) + 1;
  }
  return counts;
}
const shallowNoon = sampleSpecies('shallows', 'noon', 'near', 0.15);
check('shallows at noon: minnows and darters rule', (shallowNoon['pebble-minnow'] ?? 0) + (shallowNoon['amber-darter'] ?? 0) > 3000, JSON.stringify(shallowNoon));
check('shallows at noon: no catfish, no koi', !shallowNoon['moon-catfish'] && !shallowNoon['aurora-koi']);
const channelDawn = sampleSpecies('channel', 'dawn', 'far', 2.2);
check('deep channel at dawn with a Glow Shiner: koi appear', (channelDawn['aurora-koi'] ?? 0) > 100, JSON.stringify(channelDawn));
const channelNight = sampleSpecies('channel', 'night', 'far', 0.15);
check('deep channel at night: catfish dominate', (channelNight['moon-catfish'] ?? 0) > 1500, JSON.stringify(channelNight));

// 5. Gear changes the fishing, and the shop moves coins.
{
  const twig = deriveStats({ rod: 0, line: 0, lure: 0 });
  const carbon = deriveStats({ rod: 2, line: 2, lure: 2 });
  check('better rod casts farther', maxDistanceM(carbon) > maxDistanceM(twig) + 8, `twig=${maxDistanceM(twig).toFixed(1)}m carbon=${maxDistanceM(carbon).toFixed(1)}m`);
  check('better line tolerates more tension', carbon.tensionLimit > twig.tensionLimit);
  check('better lure widens the strike window', carbon.strikeWindow > twig.strikeWindow);
  check('far zone needs distance', castZone(maxDistanceM(twig) * 0.2, twig) === 'near' && castZone(maxDistanceM(twig) * 0.95, twig) === 'far');

  const { world } = playDays(42, readingAngler, 1);
  const s = world.state;
  const creelBefore = s.creel.length;
  const coinsBefore = s.coins;
  world.step(STEP, { ...IDLE, action: 'shop' });
  if (s.phase === 'dayend') world.step(STEP, { ...IDLE, action: 'confirm' });
  if (s.phase !== 'shop') world.openShop();
  world.step(STEP, { ...IDLE, action: 'sell' });
  check('selling the creel pays coins', s.creel.length === 0 && s.coins >= coinsBefore, `creel was ${creelBefore}, coins ${coinsBefore} -> ${s.coins}`);
  s.coins = 500;
  const speedBefore = deriveStats(s.gear).castSpeed;
  world.step(STEP, { ...IDLE, action: 'buy-rod' });
  check('buying a rod raises cast speed and costs coins', deriveStats(s.gear).castSpeed > speedBefore && s.coins < 500, `coins=${s.coins}`);
  world.step(STEP, { ...IDLE, action: 'buy-line' });
  world.step(STEP, { ...IDLE, action: 'buy-lure' });
  check('buying line and lure works', s.gear.line === 1 && s.gear.lure === 1);
  s.coins = 0;
  world.step(STEP, { ...IDLE, action: 'buy-rod' });
  check('an empty purse cannot buy', s.gear.rod === 1);
}

// 6. Determinism: the same seed plays the same days, catch for catch.
{
  const a = playDays(2026, readingAngler, 2).tally;
  const b = playDays(2026, readingAngler, 2).tally;
  check('same seed, same catches', JSON.stringify(a.catches) === JSON.stringify(b.catches), `${a.catches.length} catches`);
  check('catch log matches landed count', a.catches.length === a.landed);
}

// 7. A full day ends and the next begins with a summary of what it was worth.
{
  const world = createWorld(createRandom(31));
  let sawDayEnd = false;
  let guard = 0;
  while (guard < 60 * 60 * 30 && world.state.day < 2) {
    guard += 1;
    world.step(STEP, readingAngler(world.state));
    if (world.state.phase === 'dayend' && !sawDayEnd) {
      sawDayEnd = true;
      check('day summary records the day', world.state.daySummary !== null && world.state.daySummary.day === 1,
        JSON.stringify(world.state.daySummary));
    }
  }
  check('day 1 ends and day 2 begins', sawDayEnd && world.state.day === 2,
    `casts=${world.state.castsToday} phase=${world.state.phase} steps=${guard}`);
}

// 8. The four screenshot scenes stage the states the judge must see.
{
  const { stageShot } = await import('../game/src/shots.js');
  const cover = createWorld(createRandom(7));
  stageShot('cover', cover);
  const cs = cover.state;
  check('cover: koi hooked mid-fight at dawn', cs.phase === 'fight' && cs.fight.species.id === 'aurora-koi' && cs.tod === 0,
    `tension=${cs.fight?.tension.toFixed(0)} leap=${cs.fishPos?.leap.toFixed(2)} dist=${cs.fight?.dist.toFixed(1)}`);
  check('cover: log shows four catches and coins', cs.log.length === 4 && cs.coins === 137 && cs.catchesToday === 4);
  check('cover: fish leaping near the surface', cs.fishPos.leap > 0.6 && cs.fishPos.y < 320);

  const fight = createWorld(createRandom(7));
  stageShot('fight', fight);
  const fs = fight.state;
  check('fight: pike running, tension in the red', fs.phase === 'fight' && fs.fight.runPhase === 'run' && fs.fight.tension > 85,
    `tension=${fs.fight?.tension.toFixed(0)}`);
  check('fight: splashes in the air', fs.splashes.length > 5, `splashes=${fs.splashes.length}`);

  const log = createWorld(createRandom(7));
  stageShot('log', log);
  const ls = log.state;
  check('log: shop open over six catches', ls.phase === 'shop' && ls.log.length === 6 && ls.creel.length === 6);
  check('log: two records on the day', ls.log.filter((e) => e.record).length >= 2,
    ls.log.map((e) => `${e.name}${e.record ? '*' : ''}`).join(', '));

  const bite = createWorld(createRandom(7));
  stageShot('bite', bite);
  const bs = bite.state;
  check('bite: real bite staged, bobber plunged', bs.phase === 'wait' && bs.wait.stage === 'bite' && bs.bobber.dip === 1,
    `stage=${bs.wait?.stage} dip=${bs.bobber?.dip}`);
  check('bite: a carp at the bobber, strike window still open', bs.wait.species.id === 'copper-carp' && bs.wait.timer > 0 && bs.fishPos !== null,
    `species=${bs.wait?.species?.id} kg=${bs.wait?.kg} window=${bs.wait?.timer.toFixed(2)}s bobberX=${bs.bobber?.x.toFixed(0)}`);
  check('bite: rings spreading from the plunge', bs.ripples.length >= 1 && bs.splashes.length > 0,
    `ripples=${bs.ripples.length} splashes=${bs.splashes.length}`);
}

// 9. v3 feel logic: particles stay finite and deterministic, the line straightens as
// tension climbs, gear cards carry real numbers, and a landed catch pays out visibly.
{
  const { makeBubble, makeCoinPop, makeRing, makeSplash, stepParticles } = await import('../game/src/particles.js');
  const { lineSag, rodBend } = await import('../game/src/fight.js');
  const { statLine, RODS, LINES, LURES } = await import('../game/src/gear.js');
  const { fishLengthPx, speciesById } = await import('../game/src/species.js');

  function runParticles(seed) {
    const random = createRandom(seed);
    const p = {
      splashes: makeSplash(random, 700, 30, 1.4),
      ripples: [makeRing(700, true), makeRing(650, false)],
      bubbles: [makeBubble(random, 700, 420), makeBubble(random, 720, 500)],
      coinPops: [makeCoinPop(128, 220, 61)],
    };
    let finite = true;
    for (let i = 0; i < 240; i += 1) {
      stepParticles(p, STEP);
      for (const s of p.splashes) finite = finite && Number.isFinite(s.x) && Number.isFinite(s.y);
      for (const b of p.bubbles) finite = finite && b.y > 300;
    }
    return { p, finite };
  }
  const pa = runParticles(11);
  const pb = runParticles(11);
  check('particles stay finite and bubbles stay underwater', pa.finite);
  check('particles are deterministic for a fixed seed',
    JSON.stringify(pa.p) === JSON.stringify(pb.p));
  check('spent particles are cleaned up', pa.p.splashes.length === 0 && pa.p.coinPops.length === 0 && pa.p.ripples.length === 0,
    `splashes=${pa.p.splashes.length} pops=${pa.p.coinPops.length} ripples=${pa.p.ripples.length}`);
  check('coin pop carries its value', makeCoinPop(0, 0, 61).text === '+61c');

  check('line sag shrinks as tension climbs', lineSag(0, 'fight') > lineSag(0.5, 'fight') && lineSag(0.5, 'fight') > lineSag(1, 'fight'),
    `slack=${lineSag(0, 'fight').toFixed(1)} half=${lineSag(0.5, 'fight').toFixed(1)} tight=${lineSag(1, 'fight').toFixed(1)}`);
  check('a waiting line sags less than a slack fight line', lineSag(0, 'wait') < lineSag(0, 'fight'));
  check('rod bend deepens with tension', rodBend(0) === 0 && rodBend(0.5) > 0 && rodBend(1) > rodBend(0.5),
    `half=${rodBend(0.5).toFixed(1)} full=${rodBend(1).toFixed(1)}`);

  check('rod card shows cast and reel numbers', statLine('rod', RODS[1], RODS[2]).includes('780') && statLine('rod', RODS[1], RODS[2]).includes('940'));
  check('line card shows the tension cap climb', statLine('line', LINES[1], LINES[2]).includes('132') && statLine('line', LINES[1], LINES[2]).includes('168'));
  check('lure card shows strike window and rare rate', statLine('lure', LURES[0], LURES[1]).includes('0.55') && statLine('lure', LURES[0], LURES[1]).includes('0.70'));
  check('best-owned card shows only owned numbers', !statLine('rod', RODS[2], null).includes('→'));

  const koi = speciesById('aurora-koi');
  check('heavier fish draw longer', fishLengthPx(koi, 4.5) > fishLengthPx(koi, 2) && fishLengthPx(koi, 2) > fishLengthPx(koi, 1.4));

  const lander = createWorld(createRandom(5));
  lander.startFightWith('copper-carp', 1.2, 2);
  let landed = false;
  for (let i = 0; i < 60 * 60 && !landed; i += 1) {
    const f = lander.state.fight;
    const held = f && f.runPhase !== 'run' && f.runPhase !== 'warn' && f.tension < 74;
    if (lander.step(STEP, { ...IDLE, held }) & EV_LAND) landed = true;
  }
  check('landing a catch floats its worth over the creel', landed && lander.state.coinPops.length > 0,
    `pops=${lander.state.coinPops.map((p) => p.text).join(',')}`);
  check('landing throws spray and bubbles', lander.state.splashes.length > 0 && lander.state.bubbles.length > 0,
    `splashes=${lander.state.splashes.length} bubbles=${lander.state.bubbles.length}`);
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
