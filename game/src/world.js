// The lake's rules and state, with no drawing and no browser in it: spots, the day's
// clock and the weather, aiming and casting, the wait for a bite (nibbles that must not
// be struck at, then the real plunge that must), the fight, the creel, the catch log,
// records and the shop. step() advances one fixed step from one input snapshot and
// returns what happened as bit flags, so main.js can play sounds and announce without
// the world knowing about either.

import { BITE, CASTS_PER_DAY, FIELD, PIXELS_PER_METRE, ROD_TIP, SPOTS, TIME_OF_DAY, WEATHERS } from './config.js';
import { castZone, chargePower, clampAngle, createFlight, landingDistanceM, stepFlight } from './cast.js';
import { FIGHT_ESCAPED, FIGHT_LANDED, FIGHT_RUN_START, FIGHT_RUN_WARN, FIGHT_SNAPPED, createFight, stepFight } from './fight.js';
import { buyGear, creelValue, deriveStats, lureWeatherBonus, sellCreel } from './gear.js';
import { randInt, randRange } from './random.js';
import { makeBubble, makeCoinPop, makeRing, makeSplash, stepParticles as stepParticlesState } from './particles.js';
import { SPECIES, fishLengthPx, fishValue, pickSpecies, rollWeight, speciesById } from './species.js';

export const EV_CAST = 1;
export const EV_SPLASH = 2;
export const EV_NIBBLE = 4;
export const EV_BITE = 8;
export const EV_HOOK = 16;
export const EV_SPOOK = 32;
export const EV_RUN_WARN = 64;
export const EV_RUN = 128;
export const EV_SNAP = 256;
export const EV_ESCAPE = 512;
export const EV_LAND = 1024;
export const EV_SELL = 2048;
export const EV_BUY = 4096;
export const EV_DAYEND = 8192;
export const EV_NOTHING = 16384;

const AMBIENT_COUNT = 6;

export function createWorld(random) {
  const state = {
    time: 0,
    phase: 'aim', // aim | charge | flight | wait | fight | landed | lost | shop | dayend
    day: 1,
    tod: 0,
    spot: 0,
    weather: 0,
    forecast: 2,
    castsToday: 0,
    coins: 12,
    gear: { rod: 0, line: 0, lure: 0 },
    creel: [],
    log: [],
    records: {},
    catchesToday: 0,
    dayEarned: 0,
    totalCatches: 0,
    aimAngle: 42,
    chargeHeld: 0,
    power: 0,
    flight: null,
    bobber: null,
    wait: null,
    fight: null,
    fishPos: null,
    banner: null,
    message: 'Aim with the mouse. Hold to charge, release to cast.',
    ripples: [],
    splashes: [],
    bubbles: [],
    coinPops: [],
    ambient: [],
    lastCatch: null,
    daySummary: null,
    shopNote: '',
  };

  function rollWeather() {
    const total = WEATHERS.reduce((sum, w) => sum + w.rollWeight, 0);
    let roll = random() * total;
    for (let i = 0; i < WEATHERS.length; i += 1) {
      roll -= WEATHERS[i].rollWeight;
      if (roll <= 0) return i;
    }
    return 0;
  }

  state.weather = rollWeather();
  state.forecast = rollWeather();

  /** The fish drifting in frame are the ones this spot, hour and weather actually hold. */
  function refreshAmbient() {
    state.ambient = [];
    for (let i = 0; i < AMBIENT_COUNT; i += 1) {
      const zone = ['near', 'mid', 'far'][randInt(random, 0, 2)];
      const species = pickSpecies(random, SPOTS[state.spot].id, TIME_OF_DAY[state.tod].id, zone, 0.4, WEATHERS[state.weather].id) ?? SPECIES[0];
      state.ambient.push({
        species,
        x: randRange(random, 380, 1240),
        y: randRange(random, FIELD.waterY + 54, FIELD.height - 84),
        dir: random() < 0.5 ? -1 : 1,
        speed: randRange(random, 14, 34),
        phase: randRange(random, 0, 6.28),
        kg: randRange(random, species.minKg, Math.min(species.maxKg, species.minKg + 2.2)),
      });
    }
  }
  refreshAmbient();

  function stats() {
    return deriveStats(state.gear);
  }

  function setBanner(text, sub, seconds) {
    state.banner = { text, sub, timer: seconds };
  }

  function addRipple(x, big) {
    state.ripples.push(makeRing(x, big));
  }

  function addSplash(x, count, power) {
    state.splashes.push(...makeSplash(random, x, count, power));
  }

  function addBubbles(x, y, count) {
    for (let i = 0; i < count; i += 1) state.bubbles.push(makeBubble(random, x, y));
  }

  function addCoinPop(x, y, value) {
    state.coinPops.push(makeCoinPop(x, y, value));
  }

  function recordCatch(species, kg) {
    const value = fishValue(species, kg);
    const record = kg > (state.records[species.id] ?? 0);
    if (record) state.records[species.id] = kg;
    const entry = { day: state.day, speciesId: species.id, name: species.name, kg, value, record };
    state.creel.push(entry);
    state.log.push(entry);
    state.catchesToday += 1;
    state.totalCatches += 1;
    state.lastCatch = entry;
    return entry;
  }

  function finishCastPhase() {
    state.flight = null;
    state.wait = null;
    state.fight = null;
    state.bobber = null;
    state.fishPos = null;
    if (state.castsToday >= CASTS_PER_DAY) {
      endDay();
    } else {
      state.phase = 'aim';
    }
  }

  function endDay() {
    const todays = state.log.filter((e) => e.day === state.day);
    const biggest = todays.reduce((best, e) => (best === null || e.kg > best.kg ? e : best), null);
    state.daySummary = {
      day: state.day,
      caught: state.catchesToday,
      earned: state.dayEarned,
      creelValue: creelValue(state),
      biggest,
      weather: WEATHERS[state.weather].name,
      forecast: WEATHERS[state.forecast].name,
      speciesFound: Object.keys(state.records).length,
    };
    state.phase = 'dayend';
  }

  function nextDay() {
    state.day += 1;
    state.tod = 0;
    state.castsToday = 0;
    state.catchesToday = 0;
    state.dayEarned = 0;
    state.daySummary = null;
    state.weather = state.forecast;
    state.forecast = rollWeather();
    state.phase = 'aim';
    refreshAmbient();
    state.message = `Day ${state.day}. ${WEATHERS[state.weather].name} over the lake — tomorrow looks ${WEATHERS[state.forecast].name.toLowerCase()}.`;
  }

  function beginWait(landX) {
    const distanceM = landingDistanceM(landX);
    const zone = castZone(distanceM, stats());
    const spot = SPOTS[state.spot];
    const weather = WEATHERS[state.weather];
    const species = pickSpecies(random, spot.id, TIME_OF_DAY[state.tod].id, zone, stats().rareBias, weather.id);
    state.bobber = { x: landX, y: FIELD.waterY, dip: 0 };
    state.wait = {
      species,
      kg: species === null ? 0 : rollWeight(random, species),
      zone,
      distanceM,
      stage: species === null ? 'empty' : 'approach',
      timer: species === null ? 3.2 : randRange(random, BITE.approachMin, BITE.approachMax) / (stats().biteRate * spot.biteScale * weather.biteScale * lureWeatherBonus(stats(), weather.id)),
      nibblesLeft: randInt(random, BITE.nibbleMin, BITE.nibbleMax),
      dipping: false,
      fishT: 0,
      fishX: landX + 190,
      fishY: FIELD.waterY + 130,
    };
    state.phase = 'wait';
    state.message = species === null ? 'The bobber sits still...' : 'Watch the bobber. Small dips are nibbles — wait for the plunge!';
    addRipple(landX, false);
  }

  function hookFish() {
    const w = state.wait;
    state.fight = createFight(w.species, w.kg, w.distanceM, random);
    state.phase = 'fight';
    state.message = `${w.species.name} on! Hold to reel. Let go when it runs!`;
    setBanner('HOOKED!', `${w.species.name} — ${w.kg.toFixed(2)} kg`, 1.1);
    addSplash(state.bobber.x, 16, 1);
    addRipple(state.bobber.x, true);
  }

  function stepWait(dt, input) {
    const w = state.wait;
    let events = 0;
    w.fishT = Math.min(1, w.fishT + dt * 0.45);
    const bobX = state.bobber.x;
    w.fishX += (bobX + 26 - w.fishX) * Math.min(1, dt * 1.6);
    w.fishY += (FIELD.waterY + 34 - w.fishY) * Math.min(1, dt * 1.6);
    state.fishPos = w.species === null ? null : { x: w.fishX, y: w.fishY, dir: -1, leap: 0, species: w.species, kg: w.kg };
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);

    if (w.stage === 'empty') {
      w.timer -= dt;
      if (input.pressed || w.timer <= 0) {
        events |= EV_NOTHING;
        state.message = 'Nothing here. Try another spot, time or distance.';
        finishCastPhase();
      }
      return events;
    }

    if (input.pressed) {
      if (w.stage === 'bite') {
        hookFish();
        return events | EV_HOOK;
      }
      if (w.stage === 'nibbling') {
        w.stage = 'gone';
        w.timer = 0.8;
        state.message = 'Too soon! That was only a nibble — the fish bolted.';
        addSplash(bobX, 8, 0.7);
        return events | EV_SPOOK;
      }
      state.message = 'Reeled in empty. Cast again.';
      finishCastPhase();
      return events;
    }

    w.timer -= dt;
    if (w.stage === 'approach' && w.timer <= 0) {
      w.stage = 'nibbling';
      w.dipping = false;
      w.timer = randRange(random, BITE.nibbleGapMin, BITE.nibbleGapMax);
    } else if (w.stage === 'nibbling') {
      if (w.dipping) {
        state.bobber.dip = 0.45;
        if (w.timer <= 0) {
          w.dipping = false;
          w.nibblesLeft -= 1;
          w.timer = w.nibblesLeft > 0 ? randRange(random, BITE.nibbleGapMin, BITE.nibbleGapMax) : 0.35;
        }
      } else if (w.timer <= 0) {
        if (w.nibblesLeft > 0) {
          w.dipping = true;
          w.timer = BITE.nibbleDipSeconds;
          addRipple(bobX, false);
          events |= EV_NIBBLE;
        } else {
          w.stage = 'bite';
          w.timer = Math.max(0.35, stats().strikeWindow + WEATHERS[state.weather].strikeMod);
          state.bobber.dip = 1;
          addRipple(bobX, true);
          addSplash(bobX, 6, 0.6);
          state.message = 'IT PLUNGED! Strike now!';
          events |= EV_BITE;
        }
      }
    } else if (w.stage === 'bite') {
      state.bobber.dip = 1;
      if (w.timer <= 0) {
        w.stage = 'gone';
        w.timer = 0.8;
        state.message = 'Too late — it spat the hook and drifted off.';
        events |= EV_SPOOK;
      }
    } else if (w.stage === 'gone') {
      w.fishX += dt * 260;
      w.fishY += dt * 60;
      if (w.timer <= 0) finishCastPhase();
    }
    return events;
  }

  function stepFightPhase(dt, input) {
    const fight = state.fight;
    const events0 = stepFight(fight, input.held, dt, stats(), random);
    let events = 0;
    if (events0 & FIGHT_RUN_WARN) events |= EV_RUN_WARN;
    if (events0 & FIGHT_RUN_START) {
      events |= EV_RUN;
      addSplash(state.fishPos?.x ?? state.bobber.x, 10, 0.9);
    }
    const fx = Math.min(FIELD.width - 60, ROD_TIP.x + fight.dist * PIXELS_PER_METRE);
    const nearSurface = fight.dist < 9;
    const leapCycle = nearSurface ? Math.max(0, Math.sin(fight.time * 2.4)) ** 3 : 0;
    state.fishPos = {
      x: fx,
      y: FIELD.waterY + 30 + Math.sin(fight.time * 3.1) * 9 - leapCycle * 78,
      dir: fight.runPhase === 'run' ? 1 : -1,
      leap: leapCycle,
      species: fight.species,
      kg: fight.kg,
    };
    if (state.bobber) state.bobber.x = fx;
    if (leapCycle > 0.9 && random() < 0.35) {
      addSplash(fx, 9, 1.2);
      addBubbles(fx, FIELD.waterY + 40, 3);
    }
    if (fight.runPhase === 'run' && random() < 0.12) addBubbles(fx, state.fishPos.y + 16, 2);

    if (fight.done === FIGHT_LANDED) {
      const entry = recordCatch(fight.species, fight.kg);
      state.phase = 'landed';
      state.banner = null;
      setBanner(
        `${fight.species.name}!`,
        `${fight.kg.toFixed(2)} kg · worth ${entry.value} coins${entry.record ? ' · NEW RECORD!' : ''}`,
        2.2,
      );
      state.message = 'In the creel. Sell it at the shop (S) when you like.';
      state.phaseTimer = 2.2;
      // The catch lands with weight: spray at the dock, a ring, and its worth floating up.
      addSplash(ROD_TIP.x - 40, 26, 1.35);
      addSplash(ROD_TIP.x + 30, 14, 1.0);
      addRipple(ROD_TIP.x - 40, true);
      addBubbles(ROD_TIP.x - 40, FIELD.waterY + 46, 5);
      addCoinPop(128, FIELD.waterY - 74, entry.value);
      events |= EV_LAND;
    } else if (fight.done === FIGHT_SNAPPED) {
      state.phase = 'lost';
      state.phaseTimer = 1.7;
      setBanner('LINE SNAPPED!', 'Ease off when it runs — or buy a stronger line.', 1.7);
      state.message = 'The line gave way. The fish keeps the lure as a souvenir.';
      events |= EV_SNAP;
    } else if (fight.done === FIGHT_ESCAPED) {
      state.phase = 'lost';
      state.phaseTimer = 1.7;
      setBanner('IT SHOOK FREE!', 'Slack line lets a fish work the hook loose.', 1.7);
      state.message = 'Gone. Keep some tension on, even while it runs.';
      events |= EV_ESCAPE;
    }
    return events;
  }

  function handleAction(action) {
    let events = 0;
    if (state.phase === 'shop') {
      if (action === 'sell') {
        const gained = sellCreel(state);
        state.dayEarned += gained;
        state.shopNote = gained > 0 ? `Sold the creel for ${gained} coins.` : 'The creel is empty.';
        if (gained > 0) events |= EV_SELL;
      } else if (action === 'buy-rod' || action === 'buy-line' || action === 'buy-lure') {
        const kind = action.slice(4);
        const result = buyGear(state, kind);
        state.shopNote = result.ok
          ? `${result.bought.name} bought. ${result.bought.note}`
          : result.reason === 'best-owned' ? 'You already own the best.' : 'Not enough coins yet.';
        if (result.ok) events |= EV_BUY;
      } else if (action === 'close' || action === 'shop') {
        state.phase = 'aim';
        state.shopNote = '';
      }
      return events;
    }
    if (state.phase === 'dayend') {
      if (action === 'confirm' || action === 'close') nextDay();
      return events;
    }
    if (state.phase !== 'aim') return events;
    if (action === 'spot0' || action === 'spot1' || action === 'spot2' || action === 'spot3') {
      state.spot = Number(action.slice(4));
      refreshAmbient();
      state.message = `${SPOTS[state.spot].name}. ${SPOTS[state.spot].note}`;
    } else if (action === 'time') {
      if (state.tod < TIME_OF_DAY.length - 1) {
        state.tod += 1;
        state.castsToday += 1;
        refreshAmbient();
        state.message = `You wait for ${TIME_OF_DAY[state.tod].name.toLowerCase()}. Different fish stir now.`;
        if (state.castsToday >= CASTS_PER_DAY) { endDay(); events |= EV_DAYEND; }
      } else {
        endDay();
        events |= EV_DAYEND;
      }
    } else if (action === 'weather') {
      state.weather = state.forecast;
      state.forecast = rollWeather();
      state.castsToday += 1;
      refreshAmbient();
      state.message = `The sky turns ${WEATHERS[state.weather].name.toLowerCase()}. ${state.weather === 2 ? 'Rain — the trout and the Mossback stir.' : state.weather === 3 ? 'Wind chops the surface; read the bobber closely.' : 'Different fish feed in this light.'}`;
      if (state.castsToday >= CASTS_PER_DAY) { endDay(); events |= EV_DAYEND; }
    } else if (action === 'shop') {
      state.phase = 'shop';
      state.shopNote = '';
    }
    return events;
  }

  function stepParticles(dt) {
    stepParticlesState(state, dt);
    if (state.phase === 'wait' && state.fishPos && random() < 0.03) {
      addBubbles(state.fishPos.x, state.fishPos.y + 12, 1);
    }
    for (const a of state.ambient) {
      a.x += a.dir * a.speed * dt;
      a.phase += dt * 2;
      if (a.x > FIELD.width + 90) { a.x = 340; a.dir = 1; }
      if (a.x < 320) { a.x = FIELD.width + 60; a.dir = -1; }
    }
    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }
  }

  /** One fixed step. input: { angle, angleDelta, held, pressed, action }. */
  function step(dt, input) {
    state.time += dt;
    let events = 0;
    if (input.action) events |= handleAction(input.action);

    if (state.phase === 'aim' || state.phase === 'charge') {
      if (input.angle !== null && input.angle !== undefined) state.aimAngle = clampAngle(input.angle);
      if (input.angleDelta) state.aimAngle = clampAngle(state.aimAngle + input.angleDelta * dt * 40);
    }

    if (state.phase === 'aim' && input.held) {
      state.phase = 'charge';
      state.chargeHeld = 0;
    }
    if (state.phase === 'charge') {
      state.chargeHeld += dt;
      state.power = chargePower(state.chargeHeld);
      if (!input.held) {
        state.flight = createFlight(state.aimAngle, state.power, stats());
        state.phase = 'flight';
        state.castsToday += 1;
        if (state.castsToday % 3 === 0 && state.tod < TIME_OF_DAY.length - 1) state.tod += 1;
        events |= EV_CAST;
      }
    } else if (state.phase === 'flight') {
      if (stepFlight(state.flight, dt)) {
        const landX = Math.min(FIELD.width - 30, state.flight.x);
        state.flight = null;
        beginWait(landX);
        addSplash(landX, 10, 0.8);
        events |= EV_SPLASH;
      }
    } else if (state.phase === 'wait') {
      events |= stepWait(dt, input);
    } else if (state.phase === 'fight') {
      events |= stepFightPhase(dt, input);
    } else if (state.phase === 'landed' || state.phase === 'lost') {
      state.phaseTimer -= dt;
      if (state.phase === 'landed' && state.fishPos) {
        state.fishPos.x += (140 - state.fishPos.x) * Math.min(1, dt * 5);
        state.fishPos.y += (FIELD.waterY - 64 - state.fishPos.y) * Math.min(1, dt * 5);
        state.fishPos.leap = 1;
      }
      if (state.phaseTimer <= 0) finishCastPhase();
    }

    stepParticles(dt);
    return events;
  }

  // ---- helpers the screenshot scenes and tests use to stage real states ----

  function addCatch(speciesId, kg) {
    return recordCatch(speciesById(speciesId), kg);
  }

  function startFightWith(speciesId, kg, distanceM) {
    const species = speciesById(speciesId);
    state.bobber = { x: ROD_TIP.x + distanceM * PIXELS_PER_METRE, y: FIELD.waterY, dip: 1 };
    state.wait = null;
    state.fight = createFight(species, kg, distanceM, random);
    state.phase = 'fight';
    state.message = `${species.name} on! Hold to reel. Let go when it runs!`;
    state.fishPos = { x: state.bobber.x, y: FIELD.waterY + 36, dir: -1, leap: 0, species, kg };
  }

  function openShop() {
    state.phase = 'shop';
    state.shopNote = '';
  }

  function fishLength(species, kg) {
    return fishLengthPx(species, kg);
  }

  return { state, step, stats, addCatch, startFightWith, openShop, endDay, nextDay, fishLength, addSplash, addRipple, addBubbles, addCoinPop, refreshAmbient };
}
