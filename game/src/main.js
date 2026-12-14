// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints the lake with the HUD over it. Two screens: the title,
// and the fishing itself (the shop and the day-end summary are world phases). Progress —
// coins, tackle, records, the day count — is kept in this browser between visits.
//
// ?seed=N fixes the lake's luck. ?shot=cover|fight|bite|log (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.

import { SAVE_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EV_BITE, EV_BUY, EV_CAST, EV_DAYEND, EV_ESCAPE, EV_HOOK, EV_LAND, EV_NIBBLE, EV_NOTHING,
  EV_RUN, EV_SELL, EV_SNAP, EV_SPLASH, EV_SPOOK, createWorld,
} from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { drawHud } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const save = JSON.parse(raw);
    const s = world.state;
    if (Number.isFinite(save.coins)) s.coins = save.coins;
    if (save.gear) s.gear = save.gear;
    if (save.records) s.records = save.records;
    if (Number.isFinite(save.day)) s.day = save.day;
    if (Number.isFinite(save.totalCatches)) s.totalCatches = save.totalCatches;
  } catch {
    // A fresh lake is a fine lake.
  }
}

function saveProgress() {
  try {
    const s = world.state;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: s.coins, gear: s.gear, records: s.records, day: s.day, totalCatches: s.totalCatches,
    }));
  } catch {
    // Storage can be off; the day still counts while the tab is open.
  }
}

function reactToEvents(events) {
  if (events & EV_CAST) audio.play('cast');
  if (events & EV_SPLASH) audio.play('splash');
  if (events & EV_NIBBLE) audio.play('nibble');
  if (events & EV_BITE) { audio.play('bite'); announce('The bobber plunged! Strike now!'); }
  if (events & EV_HOOK) { audio.play('hook'); announce(world.state.message); }
  if (events & EV_SPOOK) { audio.play('spook'); announce(world.state.message); }
  if (events & EV_RUN) audio.play('run');
  if (events & EV_SNAP) { audio.play('snap'); announce('The line snapped.'); }
  if (events & EV_ESCAPE) { audio.play('spook'); announce('The fish shook free.'); }
  if (events & EV_LAND) {
    audio.play('land');
    const c = world.state.lastCatch;
    announce(`Caught a ${c.name}, ${c.kg.toFixed(2)} kilograms, worth ${c.value} coins.`);
    saveProgress();
  }
  if (events & EV_NOTHING) announce(world.state.message);
  if (events & EV_SELL) { audio.play('sell'); saveProgress(); }
  if (events & EV_BUY) { audio.play('buy'); saveProgress(); }
  if (events & EV_DAYEND) { announce('The day is done.'); saveProgress(); }
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, world.stats(), (ctx, state, stats) => drawHud(ctx, state, stats, 'play'));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  loadSave();
  const input = createInput(canvas, renderer, () => world.state);
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const snapshot = input.read();
    if (screen === 'title') {
      if (snapshot.pressed || snapshot.action === 'confirm') {
        screen = 'play';
        announce('Fishing. Aim with the mouse, hold to charge, release to cast.');
      }
      world.step(STEP, { angle: null, angleDelta: 0, held: false, pressed: false, action: null });
      accumulator = 0;
    } else {
      let first = true;
      while (accumulator >= STEP) {
        const stepInput = first ? snapshot : { ...snapshot, pressed: false, action: null };
        first = false;
        reactToEvents(world.step(STEP, stepInput));
        accumulator -= STEP;
      }
    }
    renderer.draw(world.state, world.stats(), (ctx, state, stats) => drawHud(ctx, state, stats, screen));
  }

  announce('Dawnlight Drift. Press Space or click to start fishing.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
