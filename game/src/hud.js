// Everything the player reads: the top bar (day, light, weather, spot, coins, catches),
// the day log panel that shows what the day was worth, the power and tension meters, the
// bite cue that must be read in a split second, banners, the tackle shop with the catch
// log and the twelve-species records, the day-end summary and the title screen. Panels
// stay at the edges so the water stays clear.

import { CASTS_PER_DAY, FIELD, FONT, SPOTS, TIME_OF_DAY, WEATHERS } from './config.js';
import { GEAR_KINDS, creelValue, nextTier, statLine } from './gear.js';
import { tensionShare } from './fight.js';
import { SPECIES } from './species.js';
import { drawFish } from './render.js';

const PANEL = 'rgba(9,20,36,0.84)';
const PANEL_EDGE = 'rgba(160,205,235,0.55)';
const INK = '#f2f7fc';
const MUTED = '#a9bfd4';
const GOLD = '#ffd166';
const GOOD = '#7fe3a8';
const BAD = '#ff6b5e';

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = INK, align = 'left', bold = false) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** A tiny weather glyph: sun, cloud, rain or wind, drawn to read at thumbnail size. */
function weatherGlyph(ctx, weatherId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (weatherId === 'clear') {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5);
      ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.stroke();
    }
  } else if (weatherId === 'wind') {
    ctx.strokeStyle = '#bfe3f5';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const dy of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(-12, dy);
      ctx.quadraticCurveTo(2, dy - 4, 12, dy);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = weatherId === 'rain' ? '#8fa8c4' : '#c3d2e4';
    ctx.beginPath();
    ctx.ellipse(-3, 1, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -2, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (weatherId === 'rain') {
      ctx.strokeStyle = '#9fd0f5';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(dx, 7);
        ctx.lineTo(dx - 2, 13);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  panel(ctx, 12, 8, FIELD.width - 24, 46, 12);
  const tod = TIME_OF_DAY[state.tod];
  const weather = WEATHERS[state.weather];
  text(ctx, 'DAWNLIGHT DRIFT', 28, 31, 22, GOLD, 'left', true);
  text(ctx, `Day ${state.day}`, 292, 31, 21, INK, 'left', true);
  ctx.fillStyle = tod.id === 'night' ? '#dfeaff' : GOLD;
  ctx.beginPath();
  ctx.arc(392, 31, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, tod.name, 406, 31, 20);
  weatherGlyph(ctx, weather.id, 492, 31);
  text(ctx, weather.name, 510, 31, 20, weather.id === 'rain' ? '#9fd0f5' : INK, 'left', true);
  text(ctx, SPOTS[state.spot].name, 632, 31, 20);
  text(ctx, `Casts ${state.castsToday}/${CASTS_PER_DAY}`, 806, 31, 19, MUTED);
  // Coins.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(1012, 31, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('c', 1012, 32);
  text(ctx, `${state.coins}`, 1030, 31, 23, GOLD, 'left', true);
  text(ctx, `Caught ${state.catchesToday}`, 1120, 31, 21, GOOD, 'left', true);
}

function drawSpotTabs(ctx, state) {
  for (let i = 0; i < SPOTS.length; i += 1) {
    const x = 14 + i * 154;
    const active = state.spot === i;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.92)' : PANEL;
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 62, 146, 32, 9);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${i + 1} ${SPOTS[i].name}`, x + 73, 79, 14.5, active ? '#22304a' : INK, 'center', true);
  }
  // The forecast rides with the tabs: tomorrow's sky, one glance away.
  const fx = 14 + SPOTS.length * 154 + 2;
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.roundRect(fx, 62, 196, 32, 9);
  ctx.fill();
  ctx.stroke();
  weatherGlyph(ctx, WEATHERS[state.forecast].id, fx + 24, 79);
  text(ctx, `Tomorrow: ${WEATHERS[state.forecast].name}`, fx + 44, 79, 15, MUTED, 'left', true);
}

function drawDayLog(ctx, state) {
  const x = 1004;
  const y = 62;
  const w = 262;
  const rows = state.log.slice(-4).reverse();
  const h = 46 + Math.max(1, rows.length) * 27 + 68;
  panel(ctx, x, y, w, h);
  text(ctx, `DAY ${state.day} LOG`, x + 14, y + 20, 18, GOLD, 'left', true);
  text(ctx, `${state.catchesToday} caught`, x + w - 14, y + 20, 16, GOOD, 'right', true);
  if (rows.length === 0) {
    text(ctx, 'No fish yet today.', x + 14, y + 50, 16, MUTED);
  }
  rows.forEach((entry, i) => {
    const ry = y + 48 + i * 27;
    text(ctx, entry.name, x + 14, ry, 16, entry.record ? GOLD : INK, 'left', entry.record);
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + 188, ry, 15, MUTED, 'right');
    text(ctx, `${entry.value}c`, x + w - 14, ry, 17, GOLD, 'right', true);
  });
  const footY = y + h - 46;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.moveTo(x + 12, footY - 14);
  ctx.lineTo(x + w - 12, footY - 14);
  ctx.stroke();
  text(ctx, `Sold ${state.dayEarned}c · Creel ${creelValue(state)}c`, x + 14, footY + 2, 16, INK, 'left', true);
  const found = Object.keys(state.records).length;
  text(ctx, `Species found ${found}/${SPECIES.length}`, x + 14, footY + 26, 15, found >= SPECIES.length ? GOLD : MUTED, 'left', true);
  text(ctx, `Tmrw: ${WEATHERS[state.forecast].name}`, x + w - 14, footY + 26, 14, MUTED, 'right');
}

function drawMessage(ctx, state) {
  panel(ctx, 14, FIELD.height - 58, FIELD.width - 28, 44, 10);
  text(ctx, state.message, 28, FIELD.height - 36, 19);
}

function meter(ctx, x, y, w, share, colour, label) {
  ctx.fillStyle = 'rgba(9,20,36,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, 30, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, 22);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.min(1, share), 22);
  text(ctx, label, x + w / 2, y + 11, 16, '#0b1524', 'center', true);
}

function drawMeters(ctx, state, stats) {
  const cx = FIELD.width / 2;
  if (state.phase === 'charge') {
    meter(ctx, cx - 210, 600, 420, state.power, state.power > 0.9 ? BAD : GOLD, `CAST POWER ${Math.round(state.power * 100)}% — release!`);
    text(ctx, `Angle ${Math.round(state.aimAngle)}° · mouse or ↑↓ to aim`, cx, 648, 17, INK, 'center');
  }
  if (state.phase === 'aim') {
    text(ctx, 'Hold SPACE / mouse to charge the cast', cx, 616, 19, INK, 'center', true);
  }
  if (state.phase === 'fight' && state.fight) {
    const fight = state.fight;
    const share = tensionShare(fight, stats);
    const x = cx - 220;
    const y = 618;
    const w = 440;
    // A slim meter hugging the bottom edge: the water keeps the frame, the cue keeps its size.
    ctx.fillStyle = 'rgba(9,20,36,0.82)';
    ctx.beginPath();
    ctx.roundRect(x - 66, y - 36, w + 78, 62, 10);
    ctx.fill();
    // Green band where reeling tires the fish.
    const greenL = x + (30 / stats.tensionLimit) * w;
    const greenR = x + (80 / stats.tensionLimit) * w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = 'rgba(127,227,168,0.45)';
    ctx.fillRect(greenL, y, greenR - greenL, 14);
    ctx.fillStyle = share > 0.85 ? BAD : share > 0.6 ? GOLD : GOOD;
    ctx.fillRect(x, y, w * Math.min(1, share), 14);
    ctx.strokeStyle = BAD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w - 2, y - 3);
    ctx.lineTo(x + w - 2, y + 17);
    ctx.stroke();
    // Fish stamina: a hairline under the tension bar, draining as the green band works.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, y + 18, w, 4);
    ctx.fillStyle = '#8ec9f2';
    ctx.fillRect(x, y + 18, w * Math.max(0, fight.stamina / fight.maxStamina), 4);
    const cue = fight.runPhase === 'run'
      ? 'IT IS RUNNING — LET GO!'
      : share > 0.88
        ? 'SNAP RISK — EASE OFF!'
        : fight.runPhase === 'warn'
          ? 'It is about to run…'
          : fight.stamina <= 0
            ? 'It is tired — reel it in!'
            : 'Hold to reel · green band tires it';
    text(ctx, cue, cx, y - 18, 22, fight.runPhase === 'run' || share > 0.88 ? BAD : INK, 'center', true);
    text(ctx, `${Math.round(Math.min(1, share) * 100)}%`, x - 14, y + 7, 17, share > 0.85 ? BAD : share > 0.6 ? GOLD : GOOD, 'right', true);
    text(ctx, 'FISH', x - 14, y + 20, 11, MUTED, 'right', true);
    text(ctx, `Line ${Math.round(fight.dist)} m · ${fight.species.name} ${fight.kg.toFixed(2)} kg`, cx + w / 2 + 24, y + 6, 16, MUTED, 'left');
  }
}

/** Text with a dark outline, for cues that must read over sky, hills and water alike. */
function outlinedText(ctx, value, x, y, size, colour) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 6);
  ctx.strokeStyle = 'rgba(9,20,36,0.88)';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function drawBiteCue(ctx, state) {
  if (state.phase !== 'wait' || !state.wait || !state.bobber) return;
  const x = state.bobber.x;
  if (state.wait.stage === 'bite') {
    // The read the whole game turns on: a big gold badge and the order to strike, sized
    // to survive a thumbnail. The bobber itself is under, ringed with foam (render.js).
    const pulse = 1 + Math.sin(state.time * 18) * 0.07;
    outlinedText(ctx, 'STRIKE!', x, FIELD.waterY - 136, 40, GOLD);
    outlinedText(ctx, 'Real bite — strike now!', x, FIELD.waterY - 102, 20, INK);
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, FIELD.waterY - 56, 33 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, '!', x, FIELD.waterY - 54, 54, '#22304a', 'center', true);
  } else if (state.wait.stage === 'nibbling' && state.wait.dipping) {
    outlinedText(ctx, 'nibble… wait', x, FIELD.waterY - 52, 20, 'rgba(242,247,252,0.95)');
  }
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const y = 138;
  ctx.font = `700 56px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(9,20,36,0.85)';
  ctx.strokeText(state.banner.text, FIELD.width / 2, y);
  ctx.fillStyle = GOLD;
  ctx.fillText(state.banner.text, FIELD.width / 2, y);
  ctx.font = `700 23px ${FONT}`;
  ctx.lineWidth = 6;
  ctx.strokeText(state.banner.sub, FIELD.width / 2, y + 42);
  ctx.fillStyle = INK;
  ctx.fillText(state.banner.sub, FIELD.width / 2, y + 42);
}

/** Clickable shop regions, shared by the drawing and the mouse so they always agree. */
export function shopLayout(state) {
  const regions = [];
  const x = 640;
  regions.push({ action: 'sell', x, y: 196, w: 500, h: 52 });
  GEAR_KINDS.forEach((entry, i) => {
    regions.push({ action: `buy-${entry.kind}`, x, y: 260 + i * 96, w: 500, h: 86 });
  });
  regions.push({ action: 'close', x, y: 556, w: 500, h: 48 });
  return regions;
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,20,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 70, 56, FIELD.width - 140, FIELD.height - 112, 16);
  text(ctx, 'TACKLE SHOP & CATCH LOG', 100, 92, 28, GOLD, 'left', true);
  text(ctx, `${state.coins} coins`, FIELD.width - 100, 92, 24, GOLD, 'right', true);
  weatherGlyph(ctx, WEATHERS[state.weather].id, 116, 120);
  text(ctx, `${WEATHERS[state.weather].name} today · Tomorrow: ${WEATHERS[state.forecast].name} · Species ${Object.keys(state.records).length}/${SPECIES.length} · 4 waters · 12 tackle`, 136, 120, 15, MUTED);

  // Left: the catch log, the day-so-far line, then the twelve records in two columns —
  // spaced so no line can touch the next at any catch count.
  const lx = 100;
  text(ctx, `Caught on day ${state.day}`, lx, 152, 20, INK, 'left', true);
  const todays = state.log.filter((e) => e.day === state.day).slice(-7);
  if (todays.length === 0) text(ctx, 'Nothing yet — the lake owes you one.', lx, 182, 17, MUTED);
  todays.forEach((entry, i) => {
    const y = 182 + i * 27;
    text(ctx, entry.name, lx, y, 17, entry.record ? GOLD : INK, 'left', entry.record);
    text(ctx, `${entry.kg.toFixed(2)} kg`, lx + 250, y, 16, MUTED, 'right');
    text(ctx, `${entry.value}c`, lx + 330, y, 17, GOLD, 'right', true);
    if (entry.record) text(ctx, 'RECORD', lx + 420, y, 14, GOOD, 'left', true);
  });
  const biggest = state.log.filter((e) => e.day === state.day).reduce((b, e) => (b === null || e.kg > b.kg ? e : b), null);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lx, 378);
  ctx.lineTo(lx + 500, 378);
  ctx.stroke();
  text(ctx, `Day ${state.day} so far: ${state.catchesToday} fish · sold ${state.dayEarned}c · biggest ${biggest ? `${biggest.name} ${biggest.kg.toFixed(2)} kg` : '—'}`, lx, 398, 15, MUTED);
  text(ctx, 'Biggest of each kind — 12 species', lx, 428, 19, INK, 'left', true);
  SPECIES.forEach((species, i) => {
    const best = state.records[species.id];
    const colX = lx + (i % 2) * 262;
    const y = 458 + Math.floor(i / 2) * 31;
    // A thumbnail of the species itself beside its record: the log you can recognise.
    drawFish(ctx, species, colX + 24, y, 38, 1, i * 1.7, 0);
    text(ctx, species.name, colX + 58, y, 14.5, best ? INK : MUTED);
    text(ctx, best ? `${best.toFixed(2)}` : '—', colX + 248, y, 14.5, best ? GOLD : MUTED, 'right', true);
  });

  // Right: sell the creel, then the three gear ladders.
  const regions = shopLayout(state);
  const sell = regions[0];
  ctx.fillStyle = creelValue(state) > 0 ? 'rgba(127,227,168,0.9)' : 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fill();
  text(ctx, `SELL CREEL — ${creelValue(state)} coins (${state.creel.length} fish)`, sell.x + sell.w / 2, sell.y + sell.h / 2, 20, '#0b1524', 'center', true);
  GEAR_KINDS.forEach((entry, i) => {
    const r = regions[i + 1];
    const owned = entry.tiers[state.gear[entry.kind]];
    const next = nextTier(state.gear, entry.kind);
    const afford = next !== null && state.coins >= next.price;
    ctx.fillStyle = afford ? 'rgba(255,209,102,0.92)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    const ink = afford ? '#22304a' : INK;
    text(ctx, `${entry.label}: ${owned.name}`, r.x + 16, r.y + 20, 19, ink, 'left', true);
    // Tier pips: how far up this ladder you are, of four.
    for (let p = 0; p < entry.tiers.length; p += 1) {
      ctx.fillStyle = p <= state.gear[entry.kind] ? (afford ? '#22304a' : GOLD) : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 88 + p * 18, r.y + 70, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (next) {
      text(ctx, `BUY ${next.name} — ${next.price}c`, r.x + r.w - 16, r.y + 20, 18, ink, 'right', true);
      text(ctx, next.note, r.x + 16, r.y + 46, 16, afford ? '#4a3a10' : MUTED);
    } else {
      text(ctx, 'BEST OWNED', r.x + r.w - 16, r.y + 20, 18, GOOD, 'right', true);
      text(ctx, owned.note, r.x + 16, r.y + 46, 16, MUTED);
    }
    // The numbers the money buys, owned → next, so the upgrade is legible at a glance.
    text(ctx, statLine(entry.kind, owned, next), r.x + 16, r.y + 70, 16, afford ? '#22304a' : GOLD, 'left', true);
  });
  const close = regions[regions.length - 1];
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(close.x, close.y, close.w, close.h, 10);
  ctx.fill();
  text(ctx, 'BACK TO THE LAKE (S)', close.x + close.w / 2, close.y + close.h / 2, 19, INK, 'center', true);
  // The shop note sits under the buttons in the right column, clear of the records list.
  if (state.shopNote) text(ctx, state.shopNote, close.x + close.w / 2, 632, 16, GOLD, 'center');
}

function drawDayEnd(ctx, state) {
  const s = state.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(5,10,20,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 340, 150, 600, 360, 16);
  text(ctx, `DAY ${s.day} — WHAT IT WAS WORTH`, FIELD.width / 2, 196, 27, GOLD, 'center', true);
  const lines = [
    [`Fish caught`, `${s.caught}`],
    [`Coins earned selling`, `${s.earned}c`],
    [`Still in the creel`, `${s.creelValue}c`],
    [`Biggest fish`, s.biggest ? `${s.biggest.name} · ${s.biggest.kg.toFixed(2)} kg` : '—'],
    [`Coins in purse`, `${state.coins}c`],
    [`Sky today → tomorrow`, `${s.weather ?? ''} → ${s.forecast ?? ''}`],
    [`Species found`, `${s.speciesFound ?? 0}/${SPECIES.length}`],
  ];
  lines.forEach(([label, value], i) => {
    const y = 240 + i * 34;
    text(ctx, label, 396, y, 19, MUTED);
    text(ctx, value, FIELD.width - 396, y, 20, INK, 'right', true);
  });
  text(ctx, `Press ENTER for day ${s.day + 1}`, FIELD.width / 2, 492, 20, GOOD, 'center', true);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,20,0.42)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 300, 96, 680, 440, 18);
  text(ctx, 'DAWNLIGHT DRIFT', FIELD.width / 2, 156, 52, GOLD, 'center', true);
  text(ctx, 'Four waters, four weathers, twelve fish — and a line you must read.', FIELD.width / 2, 200, 20, INK, 'center');
  const lines = [
    'Pick a spot (1–4), mind the light (T) and the sky (W) — fish keep hours and weather.',
    'Aim with the mouse, HOLD to charge, release to cast.',
    'Nibbles dip the bobber a little. The real bite PLUNGES it:',
    'strike then, and only then.',
    'Hold to reel. When the fish runs, LET GO or the line snaps.',
    'Sell your catch, buy better tackle: koi at dawn, the Mossback in the rain.',
  ];
  lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 248 + i * 30, 17.5, i === 3 ? GOLD : MUTED, 'center', i === 3));
  // A little parade of the lake's fish under the words.
  const parade = [SPECIES[7], SPECIES[5], SPECIES[10]];
  parade.forEach((species, i) => {
    drawFish(ctx, species, 480 + i * 170, 452, 120, 1, state.time * 6 + i * 2, 0);
  });
  text(ctx, 'Press SPACE or click to start fishing', FIELD.width / 2, 512, 22, GOOD, 'center', true);
}

/** Draw every readable layer over the painted lake. `screen` is 'title' or 'play'. */
export function drawHud(ctx, state, stats, screen) {
  if (screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  if (state.phase !== 'shop' && state.phase !== 'dayend') {
    drawSpotTabs(ctx, state);
    drawDayLog(ctx, state);
    drawMeters(ctx, state, stats);
    drawBiteCue(ctx, state);
    drawBanner(ctx, state);
    drawMessage(ctx, state);
  }
  if (state.phase === 'shop') drawShop(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
}
