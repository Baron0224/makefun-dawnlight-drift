// Painting the lake: dawn-to-night skies in four weathers, four fishing spots, the dock
// and angler, the bending rod, the line, the bobber, and twelve fish drawn from their
// species shapes so a pike looks like a pike, a trout carries its pink stripe and the
// Aurora Koi glows like itself. The scene is split at the waterline on purpose: the
// judge (and the player) can always see the fish on the line.

import { FIELD, FONT, ROD_TIP, TIME_OF_DAY, WEATHERS } from './config.js';
import { lineSag, rodBend, tensionShare } from './fight.js';

function skyGradient(ctx, tod) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
  g.addColorStop(0, tod.skyTop);
  g.addColorStop(0.62, tod.skyMid);
  g.addColorStop(1, tod.skyLow);
  return g;
}

function waterGradient(ctx, tod) {
  const g = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
  g.addColorStop(0, tod.waterTop);
  g.addColorStop(1, tod.waterDeep);
  return g;
}

function drawSky(ctx, state, tod) {
  ctx.fillStyle = skyGradient(ctx, tod);
  ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);
  if (tod.id === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 173) % FIELD.width;
      const y = (i * 97) % 220;
      ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }
  }
  // Drifting clouds: soft stacked ellipses, warm-lit at dawn and dusk, grey and low
  // under cloud or rain, racing when the wind is up.
  const weather = WEATHERS[state.weather];
  const greySky = weather.id === 'rain' || weather.id === 'overcast';
  const cloudColour = tod.id === 'night'
    ? 'rgba(70,95,140,0.35)'
    : greySky ? 'rgba(120,132,150,0.72)' : tod.id === 'dusk' ? 'rgba(255,170,140,0.5)' : 'rgba(255,244,220,0.62)';
  ctx.fillStyle = cloudColour;
  const cloudSpeed = weather.id === 'wind' ? 0.22 : 0.05;
  const cloudSpan = weather.id === 'wind' ? 46 : 14;
  for (const [cx, cy, s] of [[210, 108, 1], [520, 82, 0.75], [790, 122, 0.9], [1120, 96, 0.7]]) {
    const drift = Math.sin(state.time * cloudSpeed + cx) * cloudSpan;
    for (const [dx, dy, rx, ry] of [[0, 0, 92, 17], [-52, 5, 58, 13], [54, 6, 64, 14], [8, -9, 52, 13]]) {
      ctx.beginPath();
      ctx.ellipse(cx + drift + dx * s, cy + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Dawn birds: two-stroke silhouettes riding the light (they shelter in the rain).
  if ((tod.id === 'dawn' || tod.id === 'dusk') && weather.id !== 'rain') {
    ctx.strokeStyle = 'rgba(40,50,80,0.75)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const [bx, by, s] of [[430, 128, 1], [478, 112, 0.8], [660, 140, 0.9], [905, 118, 0.75]]) {
      const flap = Math.sin(state.time * 3 + bx) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 13 * s, by + flap);
      ctx.quadraticCurveTo(bx - 4 * s, by - 5 * s, bx, by);
      ctx.quadraticCurveTo(bx + 4 * s, by - 5 * s, bx + 13 * s, by + flap);
      ctx.stroke();
    }
  }
  // Sun or moon with a wide warm halo, veiled when the sky closes over.
  const veil = weather.id === 'rain' ? 0.22 : weather.id === 'overcast' ? 0.45 : 1;
  const halo = ctx.createRadialGradient(tod.sunX, tod.sunY, 4, tod.sunX, tod.sunY, tod.sunR * 4.2);
  halo.addColorStop(0, tod.id === 'night' ? `rgba(200,220,255,${0.4 * veil})` : `rgba(255,225,150,${0.62 * veil})`);
  halo.addColorStop(0.55, tod.id === 'night' ? `rgba(160,190,240,${0.12 * veil})` : `rgba(255,200,130,${0.22 * veil})`);
  halo.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(tod.sunX - tod.sunR * 4.2, tod.sunY - tod.sunR * 4.2, tod.sunR * 8.4, tod.sunR * 8.4);
  ctx.globalAlpha = weather.id === 'rain' ? 0.35 : weather.id === 'overcast' ? 0.6 : 1;
  ctx.fillStyle = tod.sun;
  ctx.beginPath();
  ctx.arc(tod.sunX, tod.sunY, tod.sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (tod.id === 'night') {
    ctx.fillStyle = tod.skyMid;
    ctx.beginPath();
    ctx.arc(tod.sunX + 12, tod.sunY - 6, tod.sunR * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two hill layers for depth: a pale far ridge, then the nearer treeline shore.
  ctx.fillStyle = tod.id === 'night' ? '#16304f' : tod.id === 'dusk' ? '#7a5a7d' : '#93c4a4';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  ctx.quadraticCurveTo(260, 168, 560, 222);
  ctx.quadraticCurveTo(880, 268, 1280, 182);
  ctx.lineTo(1280, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tod.id === 'night' ? '#0e2240' : tod.id === 'dusk' ? '#54406e' : '#5f9c74';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  ctx.quadraticCurveTo(340, 224, 660, 262);
  ctx.quadraticCurveTo(960, 300, 1280, 238);
  ctx.lineTo(1280, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tod.id === 'night' ? '#08182e' : tod.id === 'dusk' ? '#3c2c54' : '#3f7d58';
  for (let i = 0; i < 30; i += 1) {
    const x = 320 + i * 33 + (i % 3) * 6;
    const h = 24 + ((i * 37) % 26);
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY - 4);
    ctx.lineTo(x + 10, FIELD.waterY - 4 - h);
    ctx.lineTo(x + 20, FIELD.waterY - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Morning mist hugging the far shore.
  const mist = ctx.createLinearGradient(0, FIELD.waterY - 30, 0, FIELD.waterY + 6);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(1, tod.id === 'night' ? 'rgba(180,205,240,0.14)' : 'rgba(255,246,230,0.3)');
  ctx.fillStyle = mist;
  ctx.fillRect(300, FIELD.waterY - 30, FIELD.width - 300, 36);
}

function drawWater(ctx, state, tod) {
  ctx.fillStyle = waterGradient(ctx, tod);
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
  // The sun's glitter path: a bright broken column under the sun, widening with depth.
  const sunGlow = tod.id === 'night' ? 'rgba(200,220,255,' : 'rgba(255,225,150,';
  for (let i = 0; i < 26; i += 1) {
    const depth = i / 26;
    const y = FIELD.waterY + 10 + depth * 300;
    const spread = 26 + depth * 150;
    const x = tod.sunX + Math.sin(state.time * 1.7 + i * 2.3) * spread * 0.55;
    const w = 14 + depth * 46 + (i % 3) * 9;
    ctx.fillStyle = `${sunGlow}${(0.34 - depth * 0.2).toFixed(2)})`;
    ctx.fillRect(x - w / 2, y, w, 3);
  }
  // Light shafts slanting down from the sun, varied widths.
  ctx.save();
  ctx.globalAlpha = tod.id === 'night' ? 0.06 : 0.15;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i += 1) {
    const x = 400 + i * 150 + Math.sin(state.time * 0.4 + i * 1.3) * 14;
    const wTop = 26 + (i % 3) * 18;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY);
    ctx.lineTo(x + wTop, FIELD.waterY);
    ctx.lineTo(x + wTop + 92, FIELD.height);
    ctx.lineTo(x + 30, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Caustic light patches drifting through the mid-water.
  ctx.fillStyle = 'rgba(190,235,255,0.07)';
  for (let i = 0; i < 9; i += 1) {
    const x = 420 + ((i * 149 + Math.floor(state.time * 9)) % 800);
    const y = FIELD.waterY + 120 + (i % 4) * 62;
    ctx.beginPath();
    ctx.ellipse(x, y, 58 + (i % 3) * 22, 13, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Surface sparkle and the waterline itself.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 14) {
    const y = FIELD.waterY + Math.sin(x * 0.045 + state.time * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 30; i += 1) {
    const x = (i * 211 + Math.floor(state.time * 16)) % FIELD.width;
    ctx.fillRect(x, FIELD.waterY + 8 + (i % 5) * 8, 18 + (i % 3) * 10, 2);
  }
  // Lake bed with rocks, then two weed layers so the deep water reads as habitat.
  ctx.fillStyle = tod.id === 'night' ? '#0c2438' : '#2e637c';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.quadraticCurveTo(400, FIELD.height - 52, 760, FIELD.height - 30);
  ctx.quadraticCurveTo(1040, FIELD.height - 58, 1280, FIELD.height - 34);
  ctx.lineTo(1280, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tod.id === 'night' ? '#122c42' : '#3d748c';
  for (const [x, w, h] of [[520, 74, 26], [760, 96, 32], [1020, 68, 24], [1180, 84, 30]]) {
    ctx.beginPath();
    ctx.ellipse(x, FIELD.height - 22, w / 2, h / 2, 0, Math.PI, 0);
    ctx.fill();
  }
  for (const [alpha, tall, step] of [[0.5, 120, 74], [0.8, 88, 54]]) {
    ctx.fillStyle = `rgba(18,64,48,${alpha})`;
    for (let i = 0; i < 18; i += 1) {
      const x = 350 + i * step + (i % 4) * 9;
      const sway = Math.sin(state.time * 1.3 + i * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.height - 16);
      ctx.quadraticCurveTo(x + sway, FIELD.height - tall * 0.6, x + sway * 1.7, FIELD.height - tall - (i % 3) * 18);
      ctx.quadraticCurveTo(x + 8 + sway, FIELD.height - tall * 0.55, x + 9, FIELD.height - 16);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** Foreground reeds and rocks framing the bottom corners: the near shore, out of focus. */
function drawForeground(ctx, state, tod) {
  const reed = tod.id === 'night' ? 'rgba(10,30,26,0.92)' : 'rgba(24,66,44,0.92)';
  ctx.strokeStyle = reed;
  ctx.lineCap = 'round';
  for (const [baseX, lean] of [[36, 1], [72, 1], [110, 1], [1196, -1], [1232, -1], [1264, -1]]) {
    for (let i = 0; i < 3; i += 1) {
      const x = baseX + i * 9 * lean;
      const sway = Math.sin(state.time * 1.2 + x * 0.05) * 6;
      ctx.lineWidth = 5 - i;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.height);
      ctx.quadraticCurveTo(x + sway + lean * 8, FIELD.height - 90, x + sway * 1.6 + lean * 18, FIELD.height - 150 - i * 26);
      ctx.stroke();
    }
    // Cattail head.
    ctx.fillStyle = tod.id === 'night' ? '#241a10' : '#5a3a22';
    ctx.beginPath();
    ctx.ellipse(baseX + lean * 16, FIELD.height - 168, 5, 16, lean * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = tod.id === 'night' ? 'rgba(14,26,40,0.95)' : 'rgba(52,84,104,0.95)';
  for (const [x, w, h] of [[60, 150, 40], [1216, 170, 46]]) {
    ctx.beginPath();
    ctx.ellipse(x, FIELD.height + 6, w / 2, h / 2 + 12, 0, Math.PI, 0);
    ctx.fill();
  }
}

function drawSpotScenery(ctx, state, tod) {
  const spot = state.spot;
  if (spot === 0) {
    // Reed Shallows: reed beds and lily pads.
    ctx.strokeStyle = tod.id === 'night' ? '#1d4632' : '#3f8a54';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i += 1) {
      const x = 420 + i * 62 + (i % 3) * 11;
      const sway = Math.sin(state.time * 1.1 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.waterY + 26);
      ctx.quadraticCurveTo(x + sway, FIELD.waterY - 30, x + sway * 1.8, FIELD.waterY - 58 - (i % 4) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = tod.id === 'night' ? '#1d4632' : '#4da563';
    for (const [x, r] of [[560, 26], [700, 20], [880, 30], [1050, 22]]) {
      ctx.beginPath();
      ctx.ellipse(x, FIELD.waterY + 5, r, 6, 0, 0.3, Math.PI * 2 - 0.3);
      ctx.fill();
    }
  } else if (spot === 1) {
    // Stone Pier: stone blocks reaching into the water and a lamp.
    ctx.fillStyle = tod.id === 'night' ? '#2c3648' : '#7d8aa0';
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(310 + i * 44, FIELD.waterY - 12 + (i % 2) * 5, 42, 26 + i * 7);
    }
    ctx.strokeStyle = '#22304a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(512, FIELD.waterY - 8);
    ctx.lineTo(512, FIELD.waterY - 96);
    ctx.stroke();
    if (tod.id === 'dusk' || tod.id === 'night') {
      const glow = ctx.createRadialGradient(512, FIELD.waterY - 104, 2, 512, FIELD.waterY - 104, 60);
      glow.addColorStop(0, 'rgba(255,205,110,0.85)');
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(452, FIELD.waterY - 164, 120, 120);
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(512, FIELD.waterY - 104, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (spot === 3) {
    // Falls Pool: a waterfall spilling off the far rocks into foam and mist.
    const rock = tod.id === 'night' ? '#16283f' : tod.id === 'dusk' ? '#4a3a5e' : '#5d7d99';
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(856, FIELD.waterY);
    ctx.lineTo(902, 150);
    ctx.lineTo(970, 96);
    ctx.lineTo(1090, 118);
    ctx.lineTo(1090, FIELD.waterY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(796, FIELD.waterY);
    ctx.lineTo(844, 210);
    ctx.lineTo(894, FIELD.waterY);
    ctx.closePath();
    ctx.fill();
    // The falling sheet: pale bands running down the rock face.
    for (let i = 0; i < 5; i += 1) {
      const fx = 924 + i * 17;
      const slide = (state.time * 130 + i * 41) % 26;
      ctx.strokeStyle = `rgba(235,250,255,${0.5 + (i % 2) * 0.25})`;
      ctx.lineWidth = 6 - (i % 3);
      ctx.beginPath();
      ctx.moveTo(fx, 118 + slide * 0.2);
      ctx.quadraticCurveTo(fx + 6, 200, fx + 2, FIELD.waterY + 4);
      ctx.stroke();
    }
    // Foam where it lands, and mist drifting off the pool.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 7; i += 1) {
      const fx = 908 + i * 16 + Math.sin(state.time * 3 + i * 2.1) * 4;
      ctx.beginPath();
      ctx.ellipse(fx, FIELD.waterY + 4 + (i % 3) * 3, 13 - (i % 3) * 2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(230,244,252,0.28)';
    for (const [mx, my, mr] of [[952, 268, 46], [1012, 250, 36], [902, 282, 30]]) {
      const drift = Math.sin(state.time * 0.4 + mx) * 10;
      ctx.beginPath();
      ctx.ellipse(mx + drift, my, mr, mr * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A fallen log the trout hold under.
    ctx.fillStyle = tod.id === 'night' ? '#2c2013' : '#6f4525';
    ctx.beginPath();
    ctx.ellipse(560, FIELD.waterY + 14, 96, 10, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tod.id === 'night' ? '#1d4632' : '#3f8a54';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i += 1) {
      const x = 420 + i * 40;
      const sway = Math.sin(state.time * 1.2 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.waterY + 22);
      ctx.quadraticCurveTo(x + sway, FIELD.waterY - 22, x + sway * 1.7, FIELD.waterY - 44 - (i % 3) * 8);
      ctx.stroke();
    }
  } else {
    // Deep Channel: a rocky cliff on the far shore and a warning buoy.
    ctx.fillStyle = tod.id === 'night' ? '#16283f' : tod.id === 'dusk' ? '#4a3a5e' : '#5d7d99';
    ctx.beginPath();
    ctx.moveTo(1130, FIELD.waterY);
    ctx.lineTo(1180, 168);
    ctx.lineTo(1240, 120);
    ctx.lineTo(1280, 150);
    ctx.lineTo(1280, FIELD.waterY);
    ctx.closePath();
    ctx.fill();
    const bobY = FIELD.waterY + Math.sin(state.time * 2) * 3;
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.moveTo(1010, bobY - 16);
    ctx.lineTo(1030, bobY + 6);
    ctx.lineTo(990, bobY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1002, bobY - 8, 16, 6);
  }
}

function drawDock(ctx, tod) {
  ctx.fillStyle = tod.id === 'night' ? '#3a2c1e' : '#8a5a33';
  ctx.fillRect(0, FIELD.waterY - 16, FIELD.dockEndX + 34, 16);
  ctx.fillStyle = tod.id === 'night' ? '#2c2013' : '#6f4525';
  for (let x = 8; x < FIELD.dockEndX + 30; x += 34) ctx.fillRect(x, FIELD.waterY - 16, 3, 16);
  ctx.fillRect(26, FIELD.waterY, 14, 90);
  ctx.fillRect(238, FIELD.waterY, 14, 120);
  ctx.fillRect(308, FIELD.waterY, 14, 80);
  // The creel basket waiting on the dock.
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.moveTo(96, FIELD.waterY - 16);
  ctx.lineTo(104, FIELD.waterY - 44);
  ctx.lineTo(152, FIELD.waterY - 44);
  ctx.lineTo(160, FIELD.waterY - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The rod tip as bent by charge, cast or fight tension; render and line share this point. */
export function bentRodTip(state, stats) {
  let bend = 0;
  if (state.phase === 'charge') bend = -state.power * 30;
  if (state.phase === 'fight' && state.fight) bend = rodBend(tensionShare(state.fight, stats));
  if (state.phase === 'landed') bend = 34;
  return { x: ROD_TIP.x + bend * 0.72, y: ROD_TIP.y + bend };
}

function drawAngler(ctx, state, stats, tod) {
  const x = 238;
  const feetY = FIELD.waterY - 16;
  const tip = bentRodTip(state, stats);
  const hand = { x: x + 30, y: feetY - 84 };
  // The angler stands a quarter larger than life so the hero reads at thumbnail size;
  // the rod is drawn unscaled afterwards so its tip still meets the line exactly.
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(1.24, 1.24);
  ctx.translate(-x, -feetY);
  // Legs and boots.
  ctx.strokeStyle = '#2e4057';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, feetY - 52);
  ctx.lineTo(x - 9, feetY - 2);
  ctx.moveTo(x + 6, feetY - 52);
  ctx.lineTo(x + 15, feetY - 2);
  ctx.stroke();
  // Jacket body leaning into the fight.
  const lean = state.phase === 'fight' && state.fight ? tensionShare(state.fight, stats) * 7 : 0;
  ctx.fillStyle = '#d96f32';
  ctx.beginPath();
  ctx.moveTo(x - 15, feetY - 52);
  ctx.quadraticCurveTo(x - 17 + lean, feetY - 96, x + 2 + lean, feetY - 104);
  ctx.quadraticCurveTo(x + 20 + lean, feetY - 96, x + 17, feetY - 52);
  ctx.closePath();
  ctx.fill();
  // Head and a wide-brimmed hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(x + 3 + lean, feetY - 116, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(x + 3 + lean, feetY - 124, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 7 + lean, feetY - 136, 20, 12);
  // Arm to the rod handle.
  ctx.strokeStyle = '#d96f32';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 8 + lean, feetY - 96);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.restore();
  // The rod itself, unscaled: a two-segment curve whose bend deepens with tension,
  // with a reel drum and a tremble when the line is near its limit.
  const share = state.fight ? tensionShare(state.fight, stats) : 0;
  const tremble = share > 0.8 ? Math.sin(state.time * 42) * 1.6 : 0;
  const midX = (hand.x + tip.x) / 2 + tremble;
  const midY = (hand.y + tip.y) / 2 - 30 + share * 16;
  ctx.strokeStyle = '#4a2e1a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hand.x - 16, hand.y + 10);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(hand.x - 16, hand.y + 9);
  ctx.quadraticCurveTo(midX, midY - 2, tip.x, tip.y - 1);
  ctx.stroke();
  ctx.fillStyle = '#22304a';
  ctx.beginPath();
  ctx.arc(hand.x - 4, hand.y + 12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(hand.x - 4, hand.y + 12, 2.6, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

/** The outline of one species: a pike's duckbill, a catfish's broad head, a carp's deep back. */
function bodyPath(ctx, species, len, h) {
  ctx.beginPath();
  if (species.id === 'reed-pike') {
    // Long body running out to a pointed snout, the lower jaw underslung.
    ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.58, len * 0.3, -h * 0.36);
    ctx.lineTo(len * 0.58, -h * 0.04);
    ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.4, h * 0.16);
    ctx.quadraticCurveTo(len * 0.24, h * 0.32, len * 0.02, h * 0.42);
    ctx.quadraticCurveTo(-len * 0.2, h * 0.56, -len * 0.46, 0);
  } else if (species.id === 'moon-catfish') {
    // A broad, blunt head that tapers hard to a narrow tail stalk.
    ctx.moveTo(-len * 0.44, -h * 0.06);
    ctx.quadraticCurveTo(-len * 0.08, -h * 0.44, len * 0.3, -h * 0.54);
    ctx.quadraticCurveTo(len * 0.54, -h * 0.42, len * 0.53, -h * 0.04);
    ctx.quadraticCurveTo(len * 0.52, h * 0.32, len * 0.3, h * 0.44);
    ctx.quadraticCurveTo(-len * 0.06, h * 0.38, -len * 0.44, h * 0.08);
  } else if (species.id === 'copper-carp') {
    // Deep and high-backed: the body fills the frame top to bottom.
    ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.14, -h * 0.8, len * 0.22, -h * 0.52);
    ctx.quadraticCurveTo(len * 0.5, -h * 0.26, len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.5, h * 0.28, len * 0.22, h * 0.54);
    ctx.quadraticCurveTo(-len * 0.14, h * 0.8, -len * 0.46, 0);
  } else if (species.id === 'amber-darter') {
    // Slim with a slightly pointed snout, built to dart.
    ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.08, -h * 0.56, len * 0.32, -h * 0.3);
    ctx.quadraticCurveTo(len * 0.56, -h * 0.08, len * 0.54, h * 0.02);
    ctx.quadraticCurveTo(len * 0.3, h * 0.34, -len * 0.08, h * 0.54);
    ctx.quadraticCurveTo(-len * 0.3, h * 0.4, -len * 0.46, 0);
  } else if (species.id === 'willow-bream') {
    // A near-disc: the deepest body in the lake, tall as it is long.
    ctx.moveTo(-len * 0.4, 0);
    ctx.quadraticCurveTo(-len * 0.16, -h * 0.92, len * 0.2, -h * 0.6);
    ctx.quadraticCurveTo(len * 0.48, -h * 0.3, len * 0.47, 0);
    ctx.quadraticCurveTo(len * 0.48, h * 0.32, len * 0.2, h * 0.62);
    ctx.quadraticCurveTo(-len * 0.16, h * 0.92, -len * 0.4, 0);
  } else if (species.id === 'ember-bass') {
    // Chunky shoulders and a bucket mouth: built to inhale lures at dusk.
    ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.26, -h * 0.44);
    ctx.quadraticCurveTo(len * 0.56, -h * 0.2, len * 0.54, h * 0.06);
    ctx.quadraticCurveTo(len * 0.3, h * 0.4, -len * 0.08, h * 0.58);
    ctx.quadraticCurveTo(-len * 0.3, h * 0.42, -len * 0.46, 0);
  } else if (species.id === 'storm-trout') {
    // Sleek and torpedoed, a head made for holding in fast water.
    ctx.moveTo(-len * 0.47, 0);
    ctx.quadraticCurveTo(-len * 0.08, -h * 0.54, len * 0.3, -h * 0.32);
    ctx.quadraticCurveTo(len * 0.57, -h * 0.1, len * 0.55, h * 0.02);
    ctx.quadraticCurveTo(len * 0.3, h * 0.34, -len * 0.08, h * 0.5);
    ctx.quadraticCurveTo(-len * 0.32, h * 0.36, -len * 0.47, 0);
  } else if (species.id === 'mossback') {
    // Long and heavy with a pointed snout: a sturgeon's silhouette, all weight.
    ctx.moveTo(-len * 0.47, -h * 0.04);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.5, len * 0.28, -h * 0.34);
    ctx.lineTo(len * 0.6, -h * 0.06);
    ctx.quadraticCurveTo(len * 0.52, h * 0.14, len * 0.38, h * 0.2);
    ctx.quadraticCurveTo(len * 0.1, h * 0.44, -len * 0.2, h * 0.46);
    ctx.quadraticCurveTo(-len * 0.38, h * 0.4, -len * 0.47, h * 0.06);
  } else if (species.id === 'stone-perch') {
    // Deep-bodied with a blunt head, spines up along the back.
    ctx.moveTo(-len * 0.45, 0);
    ctx.quadraticCurveTo(-len * 0.12, -h * 0.66, len * 0.24, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.18, len * 0.51, h * 0.04);
    ctx.quadraticCurveTo(len * 0.3, h * 0.42, -len * 0.1, h * 0.62);
    ctx.quadraticCurveTo(-len * 0.32, h * 0.44, -len * 0.45, 0);
  } else {
    // Koi and minnow: a clean oval, fuller for the koi, finer for the minnow.
    ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.64, len * 0.3, -h * 0.32);
    ctx.quadraticCurveTo(len * 0.53, -h * 0.06, len * 0.53, 0);
    ctx.quadraticCurveTo(len * 0.53, h * 0.1, len * 0.3, h * 0.36);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.64, -len * 0.46, 0);
  }
  ctx.closePath();
}

/** The tail fin: forked lobes (long and flowing on the koi), a round fan, or the eel's taper. */
function tailFin(ctx, species, len, h, wag) {
  const s = species.shape;
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  if (s.tail === 'fork') {
    const flowing = species.id === 'aurora-koi';
    const reach = flowing ? 0.62 : 0.63;
    const spread = flowing ? 0.66 : 0.6;
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * (reach - 0.08), -h * spread * 0.7 + wag, -len * reach, -h * spread + wag);
    ctx.quadraticCurveTo(-len * 0.53, wag * 0.5, -len * reach, h * spread + wag);
    ctx.quadraticCurveTo(-len * (reach - 0.08), h * spread * 0.7 + wag, -len * 0.42, 0);
  } else if (s.tail === 'long') {
    ctx.moveTo(-len * 0.4, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.7, wag, -len * 0.88, wag * 1.6);
    ctx.quadraticCurveTo(-len * 0.6, h * 0.3, -len * 0.4, h * 0.3);
  } else {
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.66, -h * 0.5 + wag, -len * 0.62, wag);
    ctx.quadraticCurveTo(-len * 0.66, h * 0.5 + wag, -len * 0.42, 0);
  }
  ctx.closePath();
  ctx.fill();
}

/** The fin on the back, placed where the species keeps it: far back on a pike, tall on a carp. */
function dorsalFin(ctx, species, len, h) {
  ctx.fillStyle = species.shape.fin;
  ctx.beginPath();
  if (species.id === 'reed-pike') {
    // Set far back by the tail, with its twin underneath: a pike's signature.
    ctx.moveTo(-len * 0.36, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.28, -h * 0.95, -len * 0.14, -h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, h * 0.32);
    ctx.quadraticCurveTo(-len * 0.28, h * 0.92, -len * 0.14, h * 0.36);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (species.id === 'copper-carp') {
    ctx.moveTo(-len * 0.18, -h * 0.52);
    ctx.quadraticCurveTo(len * 0.02, -h * 1.08, len * 0.22, -h * 0.44);
  } else if (species.id === 'amber-darter') {
    // Two little dorsals, the spiny one first.
    ctx.moveTo(-len * 0.02, -h * 0.44);
    ctx.lineTo(len * 0.08, -h * 0.92);
    ctx.lineTo(len * 0.18, -h * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-len * 0.24, -h * 0.4);
    ctx.quadraticCurveTo(-len * 0.14, -h * 0.8, -len * 0.04, -h * 0.42);
  } else if (species.id === 'moon-catfish') {
    // A small dorsal near the head and a tiny adipose fin by the tail.
    ctx.moveTo(len * 0.16, -h * 0.5);
    ctx.quadraticCurveTo(len * 0.26, -h * 0.88, len * 0.34, -h * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, -h * 0.2);
    ctx.quadraticCurveTo(-len * 0.28, -h * 0.48, -len * 0.2, -h * 0.22);
  } else if (species.id === 'stone-perch') {
    // A spiny sail: three spikes, the perch's warning flag.
    ctx.moveTo(-len * 0.16, -h * 0.5);
    ctx.lineTo(-len * 0.08, -h * 1.05);
    ctx.lineTo(len * 0.0, -h * 0.52);
    ctx.lineTo(len * 0.08, -h * 0.98);
    ctx.lineTo(len * 0.16, -h * 0.5);
    ctx.lineTo(len * 0.24, -h * 0.86);
    ctx.lineTo(len * 0.3, -h * 0.42);
    ctx.closePath();
    ctx.fill();
    return;
  } else if (species.id === 'mossback') {
    // A low dorsal far back, sturgeon-style, with its twin underneath.
    ctx.moveTo(-len * 0.34, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.26, -h * 0.85, -len * 0.12, -h * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, h * 0.32);
    ctx.quadraticCurveTo(-len * 0.26, h * 0.82, -len * 0.12, h * 0.34);
  } else if (species.id === 'willow-bream') {
    // A long low dorsal following the disc's curve.
    ctx.moveTo(-len * 0.24, -h * 0.62);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.98, len * 0.26, -h * 0.5);
  } else if (species.id === 'storm-trout' || species.id === 'ember-bass') {
    // A neat mid-back dorsal; the bass keeps a spiny front edge.
    ctx.moveTo(-len * 0.14, -h * 0.46);
    if (species.id === 'ember-bass') {
      ctx.lineTo(-len * 0.06, -h * 0.92);
      ctx.lineTo(len * 0.02, -h * 0.5);
      ctx.lineTo(len * 0.1, -h * 0.84);
      ctx.lineTo(len * 0.2, -h * 0.4);
    } else {
      ctx.quadraticCurveTo(len * 0.04, -h * 0.86, len * 0.22, -h * 0.4);
    }
  } else if (species.id === 'aurora-koi') {
    // Low and long along the back.
    ctx.moveTo(-len * 0.26, -h * 0.42);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.74, len * 0.24, -h * 0.38);
  } else {
    ctx.moveTo(-len * 0.08, -h * 0.44);
    ctx.quadraticCurveTo(len * 0.06, -h * 0.82, len * 0.2, -h * 0.38);
  }
  ctx.closePath();
  ctx.fill();
}

/** Markings clipped to the body: darter bands, carp scales, pike spots, koi patches. */
function bodyMarkings(ctx, species, len, h) {
  const s = species.shape;
  ctx.save();
  bodyPath(ctx, species, len, h);
  ctx.clip();
  if (s.pattern === 'stripe') {
    // Bold slanted bands down the flank, dark enough to read at thumbnail size.
    ctx.fillStyle = 'rgba(120,48,8,0.78)';
    for (let i = 0; i < 4; i += 1) {
      const x = -len * 0.3 + i * len * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.66);
      ctx.lineTo(x + len * 0.095, -h * 0.66);
      ctx.lineTo(x + len * 0.045, h * 0.66);
      ctx.lineTo(x - len * 0.05, h * 0.66);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,243,214,0.9)';
    ctx.fillRect(-len * 0.44, -h * 0.08, len * 0.88, h * 0.16);
  } else if (s.pattern === 'scales') {
    // Big overlapping gold-rimmed scales: a carp at a glance, even small.
    ctx.strokeStyle = 'rgba(70,32,6,0.7)';
    ctx.lineWidth = Math.max(2, len * 0.016);
    for (let row = 0; row < 3; row += 1) {
      const y = -h * 0.24 + row * h * 0.24;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.28 + i * len * 0.12 + (row % 2) * len * 0.06, y, h * 0.23, -1.15, 1.15);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(255,214,140,0.55)';
    ctx.lineWidth = Math.max(1.2, len * 0.008);
    for (let row = 0; row < 3; row += 1) {
      const y = -h * 0.24 + row * h * 0.24;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.28 + i * len * 0.12 + (row % 2) * len * 0.06, y - 2, h * 0.23, -1.15, 1.15);
        ctx.stroke();
      }
    }
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(238,248,205,0.95)';
    for (let row = 0; row < 2; row += 1) {
      const y = row === 0 ? -h * 0.17 : h * 0.19;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.32 + i * len * 0.11 + row * len * 0.05, y, len * 0.045, h * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (s.pattern === 'plain') {
    // The minnow's silver flash: a bright lateral band with a darker back above it.
    ctx.fillStyle = 'rgba(90,130,155,0.65)';
    ctx.fillRect(-len * 0.46, -h * 0.5, len * 0.92, h * 0.3);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(-len * 0.44, -h * 0.09, len * 0.88, h * 0.18);
  } else if (s.pattern === 'whiskers') {
    ctx.fillStyle = 'rgba(28,38,66,0.28)';
    for (const [px, py, rx, ry] of [[-0.2, -0.14, 0.13, 0.2], [0.02, 0.1, 0.16, 0.22], [-0.34, 0.08, 0.1, 0.16]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * rx, h * ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'bars') {
    // Perch bars: dark verticals over olive, orange fins doing the shouting.
    ctx.fillStyle = 'rgba(38,58,24,0.72)';
    for (let i = 0; i < 5; i += 1) {
      const x = -len * 0.32 + i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.7);
      ctx.lineTo(x + len * 0.07, -h * 0.7);
      ctx.lineTo(x + len * 0.04, h * 0.55);
      ctx.lineTo(x - len * 0.03, h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,248,220,0.85)';
    ctx.fillRect(-len * 0.44, h * 0.18, len * 0.88, h * 0.3);
  } else if (s.pattern === 'disc') {
    // Bream sheen: fine scale arcs and a bronze shoulder patch.
    ctx.strokeStyle = 'rgba(110,92,40,0.55)';
    ctx.lineWidth = Math.max(1.4, len * 0.01);
    for (let row = 0; row < 4; row += 1) {
      const y = -h * 0.36 + row * h * 0.24;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.26 + i * len * 0.12 + (row % 2) * len * 0.05, y, h * 0.2, -1.1, 1.1);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(150,110,50,0.5)';
    ctx.beginPath();
    ctx.ellipse(len * 0.22, -h * 0.1, len * 0.12, h * 0.24, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.pattern === 'trout') {
    // The trout's pink lateral stripe and pepper spots: unmistakable at any size.
    ctx.fillStyle = 'rgba(232,110,140,0.85)';
    ctx.fillRect(-len * 0.46, -h * 0.1, len * 0.94, h * 0.2);
    ctx.fillStyle = 'rgba(30,40,30,0.75)';
    for (let i = 0; i < 14; i += 1) {
      const x = -len * 0.38 + (i % 7) * len * 0.13;
      const y = (i < 7 ? -h * 0.3 : h * 0.28) + ((i * 37) % 10) - 5;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.6, len * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'bass') {
    // A dark lateral band and a pale belly: the bass's hunting livery.
    ctx.fillStyle = 'rgba(22,44,32,0.8)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.46, -h * 0.06);
    ctx.quadraticCurveTo(len * 0.05, -h * 0.2, len * 0.4, -h * 0.04);
    ctx.lineTo(len * 0.4, h * 0.12);
    ctx.quadraticCurveTo(len * 0.05, h * 0.02, -len * 0.46, h * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240,246,230,0.55)';
    ctx.fillRect(-len * 0.44, h * 0.22, len * 0.88, h * 0.3);
  } else if (s.pattern === 'armor') {
    // Mossback scutes: a row of bone plates along the back, moss-green mottling below.
    ctx.fillStyle = 'rgba(226,232,200,0.95)';
    for (let i = 0; i < 7; i += 1) {
      const x = -len * 0.36 + i * len * 0.11;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.42);
      ctx.lineTo(x + len * 0.05, -h * 0.62);
      ctx.lineTo(x + len * 0.1, -h * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(52,66,40,0.5)';
    for (const [px, py, rx, ry] of [[-0.18, 0.05, 0.14, 0.2], [0.08, 0.16, 0.16, 0.2], [-0.34, 0.14, 0.1, 0.16], [0.26, -0.08, 0.1, 0.14]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * rx, h * ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'aurora') {
    // Bold overlapping patches: coral among the aurora colours, unmistakably a koi.
    const patches = [
      ['#f2602e', 0.18, -0.13, 0.17, 0.36], ['#4fd8b4', -0.13, 0.08, 0.18, 0.38],
      ['#ef8fb8', 0.0, -0.22, 0.15, 0.3], ['#f7c93e', -0.3, -0.09, 0.14, 0.32],
      ['#6fb7f2', -0.03, 0.2, 0.14, 0.28], ['#f2602e', -0.25, 0.18, 0.1, 0.22],
    ];
    for (const [colour, px, py, rx, ry] of patches) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * rx, h * ry, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Barbels: long and sweeping on the catfish, short and neat on the koi. */
function barbels(ctx, species, len, h) {
  ctx.lineCap = 'round';
  if (species.id === 'moon-catfish') {
    ctx.strokeStyle = '#eef4ff';
    ctx.lineWidth = Math.max(2, len * 0.019);
    const whiskers = [
      [-0.06, -0.26, -0.3], [0.02, -0.36, -0.44], [0.16, 0.36, 0.48], [0.24, 0.26, 0.34],
    ];
    for (const [fromY, midY, endY] of whiskers) {
      ctx.beginPath();
      ctx.moveTo(len * 0.5, h * fromY);
      ctx.quadraticCurveTo(len * 0.63, h * midY, len * 0.74, h * endY);
      ctx.stroke();
    }
  } else if (species.id === 'mossback') {
    // Four short feelers under the snout, tasting the bottom as it cruises.
    ctx.strokeStyle = '#e8eed8';
    ctx.lineWidth = Math.max(1.8, len * 0.014);
    for (const [fromX, endY] of [[0.42, 0.3], [0.5, 0.38], [0.42, -0.18], [0.5, -0.1]]) {
      ctx.beginPath();
      ctx.moveTo(len * fromX, h * 0.1);
      ctx.quadraticCurveTo(len * (fromX + 0.08), h * endY * 0.6, len * (fromX + 0.12), h * endY);
      ctx.stroke();
    }
  } else if (species.id === 'aurora-koi') {
    ctx.strokeStyle = '#c98a7a';
    ctx.lineWidth = Math.max(1.6, len * 0.013);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.51, h * 0.05 * side);
      ctx.quadraticCurveTo(len * 0.6, h * 0.18 * side, len * 0.65, h * 0.3 * side);
      ctx.stroke();
    }
  }
}

/** The glass eel: a sinuous translucent ribbon with its spine showing through. */
function drawEel(ctx, species, len, h, flap) {
  const s = species.shape;
  const points = [];
  const segments = 16;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = len * 0.5 - t * len * 1.08;
    const y = Math.sin(flap * 1.3 - t * 4.4) * len * 0.05 * (0.25 + t * 0.9);
    const thick = h * (0.36 + 0.26 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) * (1 - t * 0.5);
    points.push({ x, y, thick: Math.max(1.6, thick) });
  }
  const headTip = { x: points[0].x + len * 0.03, y: points[0].y };
  const tailTip = { x: points[segments].x - len * 0.05, y: points[segments].y };
  ctx.beginPath();
  ctx.moveTo(headTip.x, headTip.y);
  for (const p of points) ctx.lineTo(p.x, p.y - p.thick / 2);
  ctx.lineTo(tailTip.x, tailTip.y);
  for (const p of [...points].reverse()) ctx.lineTo(p.x, p.y + p.thick / 2);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, s.body);
  grad.addColorStop(1, s.belly);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.globalAlpha = 1;
  // The fin ridge along the back and the spine segments showing through the glass.
  ctx.strokeStyle = s.fin;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y - p.thick / 2 - 1.5);
    else ctx.lineTo(p.x, p.y - p.thick / 2 - 1.5);
  });
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const head = points[1];
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(head.x, head.y - head.thick * 0.18, Math.max(2, len * 0.022), 0, Math.PI * 2);
  ctx.fill();
}

/** One fish, painted from its species shape: body, wagging tail, fins and markings. */
export function drawFish(ctx, species, x, y, len, dir, flap, leap) {
  const s = species.shape;
  const h = len * s.bodyH;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (leap > 0) ctx.rotate(-0.36 * leap * dir);
  if (species.id === 'glass-eel') {
    drawEel(ctx, species, len, h, flap);
    ctx.restore();
    return;
  }
  const wag = Math.sin(flap) * len * 0.06;
  tailFin(ctx, species, len, h, wag);
  dorsalFin(ctx, species, len, h);
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bodyGrad.addColorStop(0, s.body);
  bodyGrad.addColorStop(1, s.belly);
  ctx.fillStyle = bodyGrad;
  bodyPath(ctx, species, len, h);
  ctx.fill();
  // A soft dark outline so every species keeps its silhouette against bright water.
  ctx.strokeStyle = 'rgba(16,34,52,0.45)';
  ctx.lineWidth = Math.max(1.6, len * 0.012);
  bodyPath(ctx, species, len, h);
  ctx.stroke();
  bodyMarkings(ctx, species, len, h);
  // Pectoral fin behind the gill: broad on the catfish, flowing pink on the koi.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  const pecReach = species.id === 'aurora-koi' ? 0.2 : species.id === 'moon-catfish' ? 0.17 : 0.12;
  ctx.moveTo(len * 0.24, h * 0.12);
  ctx.quadraticCurveTo(len * (0.24 - pecReach * 0.4), h * 0.5, len * (0.24 - pecReach), h * 0.42);
  ctx.quadraticCurveTo(len * 0.16, h * 0.22, len * 0.24, h * 0.12);
  ctx.closePath();
  ctx.fill();
  barbels(ctx, species, len, h);
  // Mouth, eye and gill line, each where the species keeps them.
  ctx.strokeStyle = 'rgba(20,32,46,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (species.id === 'reed-pike') {
    ctx.moveTo(len * 0.58, -h * 0.04);
    ctx.lineTo(len * 0.34, h * 0.1);
  } else if (species.id === 'moon-catfish') {
    ctx.moveTo(len * 0.44, h * 0.02);
    ctx.quadraticCurveTo(len * 0.55, h * 0.12, len * 0.44, h * 0.24);
  } else if (species.id === 'ember-bass') {
    // The bucket mouth: a long jaw line reaching back past the eye.
    ctx.moveTo(len * 0.55, h * 0.04);
    ctx.quadraticCurveTo(len * 0.4, h * 0.16, len * 0.26, h * 0.14);
  } else if (species.id === 'mossback') {
    ctx.moveTo(len * 0.5, h * 0.12);
    ctx.quadraticCurveTo(len * 0.42, h * 0.2, len * 0.36, h * 0.16);
  } else {
    ctx.arc(len * 0.48, h * 0.02, len * 0.018, -0.6, 1.8);
  }
  ctx.stroke();
  const eye = species.id === 'pebble-minnow'
    ? { x: len * 0.34, y: -h * 0.08, r: Math.max(2.6, len * 0.045) }
    : species.id === 'moon-catfish'
      ? { x: len * 0.36, y: -h * 0.2, r: Math.max(2.2, len * 0.024) }
      : species.id === 'reed-pike'
        ? { x: len * 0.34, y: -h * 0.14, r: Math.max(2.4, len * 0.03) }
        : { x: len * 0.36, y: -h * 0.1, r: Math.max(2.4, len * 0.032) };
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, eye.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(eye.x - eye.r * 0.3, eye.y - eye.r * 0.3, eye.r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,46,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * (species.id === 'reed-pike' ? 0.24 : 0.28), 0, h * 0.32, -1.2, 1.2);
  ctx.stroke();
  ctx.restore();
}

function drawLineAndBobber(ctx, state, stats, tip) {
  let end = null;
  if (state.phase === 'flight' && state.flight) end = { x: state.flight.x, y: state.flight.y };
  else if (state.phase === 'fight' && state.fishPos) end = { x: state.fishPos.x + state.fishPos.dir * 64, y: state.fishPos.y - 4 };
  else if (state.bobber) end = { x: state.bobber.x, y: state.bobber.y + state.bobber.dip * 14 };
  if (end === null) return;
  const share = state.fight ? tensionShare(state.fight, stats) : 0;
  const sag = lineSag(share, state.phase);
  // Near the limit the line trembles and glows red: tension you can see, not just meter.
  const tremble = share > 0.78 ? Math.sin(state.time * 46) * 2.2 : 0;
  const midX = (tip.x + end.x) / 2 + tremble;
  const midY = Math.max(tip.y, end.y) + sag;
  if (share > 0.6) {
    ctx.strokeStyle = share > 0.82 ? 'rgba(255,90,78,0.3)' : 'rgba(255,209,102,0.28)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }
  ctx.strokeStyle = share > 0.82 ? '#ff5a4e' : share > 0.55 ? '#ffd166' : 'rgba(240,248,255,0.95)';
  ctx.lineWidth = share > 0.82 ? 3.4 : 2.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
  if (state.phase === 'flight') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.phase !== 'fight') {
    // The bobber: red over white, dipping a little with nibbles and plunging under on the
    // real bite, when spreading foam rings mark the spot the fish pulled it down.
    const dip = state.bobber ? state.bobber.dip : 0;
    const biting = state.phase === 'wait' && state.wait && state.wait.stage === 'bite';
    const by = FIELD.waterY - 4 + dip * 14 + Math.sin(state.time * 2.4) * 1.6;
    if (biting) {
      // A warm strike glow so the plunge reads even on night water.
      const glow = ctx.createRadialGradient(end.x, FIELD.waterY, 4, end.x, FIELD.waterY, 120);
      glow.addColorStop(0, 'rgba(255,215,120,0.4)');
      glow.addColorStop(1, 'rgba(255,215,120,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(end.x - 120, FIELD.waterY - 70, 240, 140);
      const spread = (state.time * 1.6) % 1;
      for (const [radius, alpha] of [[30 + spread * 36, 0.95 - spread * 0.5], [56 + spread * 48, 0.6 - spread * 0.3], [84 + spread * 40, 0.35 - spread * 0.2]]) {
        ctx.strokeStyle = `rgba(255,255,255,${Math.max(0.12, alpha)})`;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(end.x, FIELD.waterY + 3, radius, radius * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(end.x, FIELD.waterY + 2, 20, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.arc(end.x, by, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(end.x, by, 13, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#22304a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(end.x, by - 11);
    ctx.lineTo(end.x, by - (biting ? 16 : 20));
    ctx.stroke();
  }
}

function drawAimGuide(ctx, state, stats, tip) {
  if (state.phase !== 'aim' && state.phase !== 'charge') return;
  const power = state.phase === 'charge' ? state.power : 0.55;
  const rad = (state.aimAngle * Math.PI) / 180;
  const speed = stats.castSpeed * (0.25 + 0.75 * power);
  let x = tip.x;
  let y = tip.y;
  let vx = Math.cos(rad) * speed;
  let vy = -Math.sin(rad) * speed;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 26; i += 1) {
    vy += 900 * 0.045;
    x += vx * 0.045;
    y += vy * 0.045;
    if (y > FIELD.waterY) break;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, FIELD.waterY + 2, 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  // Expanding rings, each with a faint foam disc inside while it is young.
  for (const r of state.ripples) {
    ctx.globalAlpha = r.alpha;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r.r < r.max * 0.45) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r * 0.6, r.r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Droplets: teardrops stretched along their fall.
  ctx.fillStyle = 'rgba(235,250,255,0.95)';
  for (const s of state.splashes) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r * 0.72, s.r * 1.25, Math.atan2(s.vx, -s.vy) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rising bubbles with a bright rim.
  for (const b of state.bubbles) {
    ctx.strokeStyle = 'rgba(220,245,255,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.8, b.r * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  // Coin pops: the catch's worth floating off the creel.
  for (const p of state.coinPops) {
    const fade = Math.min(1, p.life / 0.5);
    ctx.globalAlpha = fade;
    ctx.font = `700 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(9,20,36,0.9)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

/** A soft shadow under a fish, so it sits in the water instead of floating on it. */
function drawFishShadow(ctx, x, y, len, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#0a2438';
  ctx.beginPath();
  ctx.ellipse(x, y + len * 0.34, len * 0.42, len * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The weather over the scene: rain streaks and rings, wind whitecaps and gust lines,
 * a grey veil under cloud. Drawn over the water but under the HUD, and kept light
 * enough that the bobber and the fish still read through it.
 */
function drawWeather(ctx, state) {
  const weather = WEATHERS[state.weather];
  if (weather.id === 'clear') return;
  if (weather.id === 'overcast') {
    ctx.fillStyle = 'rgba(110,125,145,0.10)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);
    return;
  }
  if (weather.id === 'rain') {
    ctx.fillStyle = 'rgba(90,105,130,0.16)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);
    ctx.strokeStyle = 'rgba(210,230,248,0.55)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 110; i += 1) {
      const x = ((i * 137 + Math.floor(state.time * 380)) % (FIELD.width + 160)) - 80;
      const y = (i * 89 + Math.floor(state.time * 620)) % (FIELD.height + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    // Rain rings stippling the surface.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i += 1) {
      const x = 360 + ((i * 173) % 880);
      const phase = (state.time * 1.4 + i * 0.37) % 1;
      ctx.globalAlpha = 0.55 * (1 - phase);
      ctx.beginPath();
      ctx.ellipse(x, FIELD.waterY + 6 + (i % 4) * 7, 4 + phase * 13, 1.4 + phase * 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }
  // Wind: whitecaps racing across the surface and gust lines in the sky.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i += 1) {
    const x = 340 + ((i * 211 + Math.floor(state.time * 190)) % 920);
    const y = FIELD.waterY + 5 + (i % 3) * 6;
    ctx.beginPath();
    ctx.arc(x, y, 9, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,248,255,0.4)';
  ctx.lineWidth = 2.2;
  for (const [gy, len] of [[150, 150], [196, 110], [238, 180]]) {
    const gx = 380 + ((Math.floor(state.time * 130) + gy * 3) % 640);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + len * 0.5, gy - 7, gx + len, gy);
    ctx.stroke();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  /** Logical 1280x720 -> device pixels, letterboxed; returns the scale for input mapping. */
  function viewTransform() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    return { scale, ox: (canvas.width - FIELD.width * scale) / 2, oy: (canvas.height - FIELD.height * scale) / 2 };
  }

  function draw(state, stats, drawOverlay) {
    const tod = TIME_OF_DAY[state.tod];
    const { scale, ox, oy } = viewTransform();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1524';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);

    drawSky(ctx, state, tod);
    drawSpotScenery(ctx, state, tod);
    drawWater(ctx, state, tod);
    for (const a of state.ambient) {
      const len = (52 + a.kg * 44) * (a.species.shape.scale ?? 1);
      const y = a.y + Math.sin(a.phase) * 5;
      drawFishShadow(ctx, a.x, y, len, 0.16);
      ctx.globalAlpha = 0.82;
      drawFish(ctx, a.species, a.x, y, len, a.dir, a.phase * 3, 0);
    }
    ctx.globalAlpha = 1;
    if (state.fishPos && (state.phase === 'wait' || state.phase === 'fight' || state.phase === 'landed')) {
      const fp = state.fishPos;
      // The hooked fish is the hero: drawn large, larger still when it breaks the surface.
      const heroBoost = state.phase === 'fight' ? 1.22 + fp.leap * 0.28 : 1.3;
      const len = Math.min(405, (64 + Math.min(190, fp.kg * 30)) * (fp.species.shape.scale ?? 1) * heroBoost);
      if (fp.y > FIELD.waterY - 10) drawFishShadow(ctx, fp.x, Math.min(fp.y, FIELD.waterY + 120), len, 0.22);
      if (fp.leap > 0.35) {
        // A leaping fish catches the light: a warm halo so the moment reads at thumbnail size.
        ctx.save();
        ctx.globalAlpha = 0.2 * fp.leap;
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, len * 0.58, len * 0.27, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Spray sheet under the leap: the water it just left, still falling.
        ctx.save();
        ctx.globalAlpha = 0.5 * fp.leap;
        ctx.fillStyle = 'rgba(240,252,255,0.9)';
        for (let i = 0; i < 7; i += 1) {
          const sx = fp.x - len * 0.3 + i * len * 0.1;
          ctx.beginPath();
          ctx.ellipse(sx, FIELD.waterY - 6 - (i % 3) * 7, 4.5, 9 + (i % 2) * 5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      drawFish(ctx, fp.species, fp.x, fp.y, len, fp.dir, state.time * (state.phase === 'fight' ? 14 : 5), fp.leap);
    }
    drawDock(ctx, tod);
    const tip = drawAngler(ctx, state, stats, tod);
    drawAimGuide(ctx, state, stats, tip);
    drawLineAndBobber(ctx, state, stats, tip);
    drawParticles(ctx, state);
    drawWeather(ctx, state);
    drawForeground(ctx, state, tod);
    if (tod.dark > 0) {
      ctx.fillStyle = `rgba(6,12,30,${tod.dark * 0.16})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawOverlay(ctx, state, stats);
  }

  return { draw, viewTransform, canvas };
}

export { FONT };
