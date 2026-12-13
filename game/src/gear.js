// Rods, lines and lures, and the little shop that sells them. Every tier measurably changes
// the fishing: a better rod casts farther and reels faster, a stronger line tolerates more
// tension before it snaps, a better lure brings bites sooner, widens the strike window and
// tempts the rare fish. Pure numbers and transactions; hud.js draws the shop.

export const RODS = [
  { name: 'Twig Rod', price: 0, castSpeed: 640, reelSpeed: 1.6, note: 'A bent twig and hope.' },
  { name: 'Bamboo Rod', price: 60, castSpeed: 780, reelSpeed: 2.15, note: 'Casts farther, reels faster.' },
  { name: 'Carbon Rod', price: 180, castSpeed: 940, reelSpeed: 2.8, note: 'Reaches the deep channel.' },
];

export const LINES = [
  { name: 'Cotton Line', price: 0, tensionLimit: 100, strainGrace: 0.35, note: 'Snaps if you bully it.' },
  { name: 'Braided Line', price: 50, tensionLimit: 132, strainGrace: 0.6, note: 'Forgives a hard run.' },
  { name: 'Steel Leader', price: 150, tensionLimit: 168, strainGrace: 0.9, note: 'For fish that mean it.' },
];

export const LURES = [
  { name: 'Bread Crumb', price: 0, biteRate: 1.0, strikeBonus: 0, rareBias: 0.15, note: 'The ducks approve.' },
  { name: 'Feather Fly', price: 40, biteRate: 1.35, strikeBonus: 0.15, rareBias: 0.6, note: 'Bites sooner, strike window wider.' },
  { name: 'Glow Shiner', price: 120, biteRate: 1.6, strikeBonus: 0.3, rareBias: 2.2, note: 'The Aurora Koi cannot resist it.' },
];

export const GEAR_KINDS = [
  { kind: 'rod', label: 'Rod', tiers: RODS },
  { kind: 'line', label: 'Line', tiers: LINES },
  { kind: 'lure', label: 'Lure', tiers: LURES },
];

/** The fishing numbers the current gear adds up to. */
export function deriveStats(gear) {
  const rod = RODS[gear.rod];
  const line = LINES[gear.line];
  const lure = LURES[gear.lure];
  return {
    castSpeed: rod.castSpeed,
    reelSpeed: rod.reelSpeed,
    tensionLimit: line.tensionLimit,
    strainGrace: line.strainGrace,
    biteRate: lure.biteRate,
    strikeWindow: 0.55 + lure.strikeBonus,
    rareBias: lure.rareBias,
  };
}

/**
 * The numbers one gear tier changes, written for the shop card: what you own now, and
 * what the next tier would make of it. Depth the player can read before spending.
 */
export function statLine(kind, ownedTier, nextTierOrNull) {
  const fmt = (n) => (Number.isInteger(n) ? `${n}` : n.toFixed(2).replace(/0$/, ''));
  if (kind === 'rod') {
    const now = `Cast ${ownedTier.castSpeed} · Reel ${fmt(ownedTier.reelSpeed)} m/s`;
    return nextTierOrNull ? `${now} → Cast ${nextTierOrNull.castSpeed} · Reel ${fmt(nextTierOrNull.reelSpeed)}` : now;
  }
  if (kind === 'line') {
    const now = `Tension cap ${ownedTier.tensionLimit}`;
    return nextTierOrNull ? `${now} → ${nextTierOrNull.tensionLimit} before it snaps` : now;
  }
  const strike = (t) => (0.55 + t.strikeBonus).toFixed(2);
  const now = `Strike ${strike(ownedTier)}s · Rare ×${fmt(ownedTier.rareBias)}`;
  return nextTierOrNull ? `${now} → Strike ${strike(nextTierOrNull)}s · Rare ×${fmt(nextTierOrNull.rareBias)}` : now;
}

/** The next tier up for one kind of gear, or null when the best is already owned. */
export function nextTier(gear, kind) {
  const entry = GEAR_KINDS.find((g) => g.kind === kind);
  const owned = gear[kind];
  return owned + 1 < entry.tiers.length ? entry.tiers[owned + 1] : null;
}

/**
 * Buy the next tier of `kind` for the wallet in `state` ({ coins, gear }).
 * Returns { ok, reason, bought } and only touches the wallet when the sale goes through.
 */
export function buyGear(state, kind) {
  const tier = nextTier(state.gear, kind);
  if (tier === null) return { ok: false, reason: 'best-owned', bought: null };
  if (state.coins < tier.price) return { ok: false, reason: 'too-dear', bought: null };
  state.coins -= tier.price;
  state.gear[kind] += 1;
  return { ok: true, reason: 'bought', bought: tier };
}

/** Sell every fish in the creel at its logged value; returns the coins gained. */
export function sellCreel(state) {
  let gained = 0;
  for (const fish of state.creel) gained += fish.value;
  state.coins += gained;
  state.creel = [];
  return gained;
}

/** What the creel would fetch right now, without selling it. */
export function creelValue(state) {
  let total = 0;
  for (const fish of state.creel) total += fish.value;
  return total;
}
