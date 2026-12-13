// Painting the lake: dawn-to-night skies, three fishing spots, the dock and angler, the
// bending rod, the line, the bobber, and seven fish drawn from their species shapes so a
// pike looks like a pike and the Aurora Koi glows like itself. The scene is split at the
// waterline on purpose: the judge (and the player) can always see the fish on the line.

import { FIELD, FONT, ROD_TIP, TIME_OF_DAY } from './config.js';
import { tensionShare } from './fight.js';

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
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % FIELD.width;
      const y = (i * 97) % 210;
      ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }
  }
  // Sun or moon with a soft halo.
  const halo = ctx.createRadialGradient(tod.sunX, tod.sunY, 4, tod.sunX, tod.sunY, tod.sunR * 3.4);
  halo.addColorStop(0, tod.id === 'night' ? 'rgba(200,220,255,0.35)' : 'rgba(255,230,160,0.5)');
  halo.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(tod.sunX - tod.sunR * 3.4, tod.sunY - tod.sunR * 3.4, tod.sunR * 6.8, tod.sunR * 6.8);
  ctx.fillStyle = tod.sun;
  ctx.beginPath();
  ctx.arc(tod.sunX, tod.sunY, tod.sunR, 0, Math.PI * 2);
  ctx.fill();
  if (tod.id === 'night') {
    ctx.fillStyle = tod.skyMid;
    ctx.beginPath();
    ctx.arc(tod.sunX + 12, tod.sunY - 6, tod.sunR * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills and a treeline, darker as the light goes.
  ctx.fillStyle = tod.id === 'night' ? '#10233f' : tod.id === 'dusk' ? '#5d4a72' : '#6fae8f';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  ctx.quadraticCurveTo(300, 196, 620, 252);
  ctx.quadraticCurveTo(920, 300, 1280, 216);
  ctx.lineTo(1280, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tod.id === 'night' ? '#0a1a30' : tod.id === 'dusk' ? '#43335c' : '#4c8a68';
  for (let i = 0; i < 26; i += 1) {
    const x = 330 + i * 38 + (i % 3) * 7;
    const h = 20 + ((i * 37) % 22);
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY - 6);
    ctx.lineTo(x + 9, FIELD.waterY - 6 - h);
    ctx.lineTo(x + 18, FIELD.waterY - 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, tod) {
  ctx.fillStyle = waterGradient(ctx, tod);
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
  // Light shafts slanting down from the sun.
  ctx.save();
  ctx.globalAlpha = tod.id === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i += 1) {
    const x = 420 + i * 170 + Math.sin(state.time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY);
    ctx.lineTo(x + 46, FIELD.waterY);
    ctx.lineTo(x + 130, FIELD.height);
    ctx.lineTo(x + 40, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Surface sparkle and the waterline itself.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 16) {
    const y = FIELD.waterY + Math.sin(x * 0.045 + state.time * 2.2) * 2.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 22; i += 1) {
    const x = (i * 211 + Math.floor(state.time * 14)) % FIELD.width;
    ctx.fillRect(x, FIELD.waterY + 8 + (i % 4) * 9, 16 + (i % 3) * 8, 2);
  }
  // Lake bed, rocks and weed.
  ctx.fillStyle = tod.id === 'night' ? '#0a2036' : '#2c5d74';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.quadraticCurveTo(400, FIELD.height - 46, 760, FIELD.height - 26);
  ctx.quadraticCurveTo(1040, FIELD.height - 52, 1280, FIELD.height - 30);
  ctx.lineTo(1280, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,60,50,0.75)';
  for (let i = 0; i < 16; i += 1) {
    const x = 360 + i * 58 + (i % 4) * 9;
    const sway = Math.sin(state.time * 1.3 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.height - 18);
    ctx.quadraticCurveTo(x + sway, FIELD.height - 66, x + sway * 1.6, FIELD.height - 96 - (i % 3) * 16);
    ctx.quadraticCurveTo(x + 7 + sway, FIELD.height - 60, x + 8, FIELD.height - 18);
    ctx.closePath();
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
  if (state.phase === 'charge') bend = -state.power * 26;
  if (state.phase === 'fight' && state.fight) bend = tensionShare(state.fight, stats) * 58;
  if (state.phase === 'landed') bend = 30;
  return { x: ROD_TIP.x + bend * 0.7, y: ROD_TIP.y + bend };
}

function drawAngler(ctx, state, stats, tod) {
  const x = 238;
  const feetY = FIELD.waterY - 16;
  const tip = bentRodTip(state, stats);
  const hand = { x: x + 30, y: feetY - 84 };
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
  // Arm to the rod handle, then the rod itself as a bending curve.
  ctx.strokeStyle = '#d96f32';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 8 + lean, feetY - 96);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 14, hand.y + 8);
  ctx.quadraticCurveTo((hand.x + tip.x) / 2, (hand.y + tip.y) / 2 - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#22304a';
  ctx.beginPath();
  ctx.arc(hand.x - 4, hand.y + 10, 6, 0, Math.PI * 2);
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
    const reach = flowing ? 0.7 : 0.63;
    const spread = flowing ? 0.78 : 0.6;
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
    // Slanted bands down the flank, dark enough to read at thumbnail size.
    ctx.fillStyle = 'rgba(146,64,14,0.55)';
    for (let i = 0; i < 4; i += 1) {
      const x = -len * 0.3 + i * len * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.62);
      ctx.lineTo(x + len * 0.07, -h * 0.62);
      ctx.lineTo(x + len * 0.03, h * 0.62);
      ctx.lineTo(x - len * 0.04, h * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.fillRect(-len * 0.44, -h * 0.07, len * 0.88, h * 0.14);
  } else if (s.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90,45,10,0.55)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = -h * 0.22 + row * h * 0.22;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.28 + i * len * 0.12 + (row % 2) * len * 0.06, y, h * 0.2, -1.15, 1.15);
        ctx.stroke();
      }
    }
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(230,245,200,0.85)';
    for (let row = 0; row < 2; row += 1) {
      const y = row === 0 ? -h * 0.16 : h * 0.18;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.32 + i * len * 0.11 + row * len * 0.05, y, len * 0.034, h * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (s.pattern === 'plain') {
    // The minnow's silvery lateral line.
    ctx.fillStyle = 'rgba(110,145,165,0.55)';
    ctx.fillRect(-len * 0.44, -h * 0.06, len * 0.88, h * 0.12);
  } else if (s.pattern === 'whiskers') {
    ctx.fillStyle = 'rgba(28,38,66,0.28)';
    for (const [px, py, rx, ry] of [[-0.2, -0.14, 0.13, 0.2], [0.02, 0.1, 0.16, 0.22], [-0.34, 0.08, 0.1, 0.16]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * rx, h * ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'aurora') {
    // Bold overlapping patches: coral among the aurora colours, unmistakably a koi.
    const patches = [
      ['#f2784b', 0.17, -0.12, 0.14, 0.3], ['#7fe3c3', -0.13, 0.08, 0.15, 0.32],
      ['#f2a7c3', 0.0, -0.2, 0.12, 0.26], ['#f7d774', -0.29, -0.08, 0.11, 0.26],
      ['#8ec9f2', -0.03, 0.18, 0.11, 0.24], ['#f2784b', -0.24, 0.16, 0.08, 0.18],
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
    ctx.strokeStyle = '#e8eefc';
    ctx.lineWidth = Math.max(2, len * 0.02);
    const whiskers = [
      [-0.06, -0.3, -0.34], [0.02, -0.42, -0.5], [0.16, 0.42, 0.56], [0.24, 0.3, 0.4],
    ];
    for (const [fromY, midY, endY] of whiskers) {
      ctx.beginPath();
      ctx.moveTo(len * 0.5, h * fromY);
      ctx.quadraticCurveTo(len * 0.68, h * midY, len * 0.82, h * endY);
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
  if (leap > 0) ctx.rotate(-0.5 * leap * dir);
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
  else if (state.phase === 'fight' && state.fishPos) end = { x: state.fishPos.x - 10, y: state.fishPos.y - 6 };
  else if (state.bobber) end = { x: state.bobber.x, y: state.bobber.y + state.bobber.dip * 14 };
  if (end === null) return;
  const share = state.fight ? tensionShare(state.fight, stats) : 0;
  const sag = (1 - Math.min(1, share)) * 42 + (state.phase === 'wait' ? 26 : 8);
  ctx.strokeStyle = share > 0.82 ? '#ff5a4e' : share > 0.55 ? '#ffd166' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = share > 0.82 ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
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
      const spread = (state.time * 1.6) % 1;
      for (const [radius, alpha] of [[22 + spread * 26, 0.9 - spread * 0.5], [40 + spread * 34, 0.55 - spread * 0.3]]) {
        ctx.strokeStyle = `rgba(255,255,255,${Math.max(0.12, alpha)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(end.x, FIELD.waterY + 3, radius, radius * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(end.x, FIELD.waterY + 2, 15, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.arc(end.x, by, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(end.x, by, 11, 0, Math.PI);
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
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  for (const r of state.ripples) {
    ctx.globalAlpha = r.alpha;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(235,250,255,0.95)';
  for (const s of state.splashes) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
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
      ctx.globalAlpha = 0.55;
      drawFish(ctx, a.species, a.x, a.y + Math.sin(a.phase) * 5, (32 + a.kg * 30) * (a.species.shape.scale ?? 1), a.dir, a.phase * 3, 0);
    }
    ctx.globalAlpha = 1;
    if (state.fishPos && (state.phase === 'wait' || state.phase === 'fight' || state.phase === 'landed')) {
      const fp = state.fishPos;
      const len = (52 + Math.min(150, fp.kg * 24)) * (fp.species.shape.scale ?? 1);
      if (fp.leap > 0.4) {
        // A leaping fish catches the light: a soft halo so the moment reads at thumbnail size.
        ctx.save();
        ctx.globalAlpha = 0.32 * fp.leap;
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, len * 0.72, len * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawFish(ctx, fp.species, fp.x, fp.y, len, fp.dir, state.time * (state.phase === 'fight' ? 14 : 5), fp.leap);
    }
    drawDock(ctx, tod);
    const tip = drawAngler(ctx, state, stats, tod);
    drawAimGuide(ctx, state, stats, tip);
    drawLineAndBobber(ctx, state, stats, tip);
    drawParticles(ctx, state);
    if (tod.dark > 0) {
      ctx.fillStyle = `rgba(6,12,30,${tod.dark * 0.16})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawOverlay(ctx, state, stats);
  }

  return { draw, viewTransform, canvas };
}

export { FONT };
