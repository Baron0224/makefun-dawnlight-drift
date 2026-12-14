// Dawnlight Drift: every tuning number, place and colour in one file. The lake is a fixed
// 1280x720 logical scene, split at the waterline: sky, dock and angler above, the underwater
// world below, so a hooked fish is always visible on the line. The renderer scales the scene
// to the window; no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720, waterY: 300, dockEndX: 300 };
export const STEP = 1 / 60;

/** Where the rod tip sits before it bends, and how many pixels make one metre of line. */
export const ROD_TIP = { x: 352, y: 168 };
export const PIXELS_PER_METRE = 27;

/** One fishing day is twelve casts; the clock (and the light) moves with every cast. */
export const CASTS_PER_DAY = 12;

export const TIME_OF_DAY = [
  { id: 'dawn', name: 'Dawn', skyTop: '#5f9fd0', skyMid: '#f9c489', skyLow: '#ff9e66', waterTop: '#2f8fb4', waterDeep: '#123a56', sun: '#fff3b0', sunX: 948, sunY: 232, sunR: 40, dark: 0 },
  { id: 'noon', name: 'Noon', skyTop: '#3ea9ec', skyMid: '#9fd9f7', skyLow: '#d9f4ff', waterTop: '#2ea3da', waterDeep: '#155c88', sun: '#fffbe0', sunX: 880, sunY: 84, sunR: 42, dark: 0 },
  { id: 'dusk', name: 'Dusk', skyTop: '#41346e', skyMid: '#c45a5e', skyLow: '#f58c46', waterTop: '#3c5f8c', waterDeep: '#132740', sun: '#ffb37d', sunX: 1050, sunY: 244, sunR: 42, dark: 0.3 },
  { id: 'night', name: 'Night', skyTop: '#081426', skyMid: '#14284c', skyLow: '#274a78', waterTop: '#1a4468', waterDeep: '#0a2038', sun: '#e8f1ff', sunX: 980, sunY: 92, sunR: 28, dark: 0.55 },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', note: 'Warm weeds. Small fish, quick bites.', biteScale: 1.25 },
  { id: 'pier', name: 'Stone Pier', note: 'Deep water off the stones. Pike hunt here.', biteScale: 1.0 },
  { id: 'channel', name: 'Deep Channel', note: 'Cold and dark. Big, shy fish live far out.', biteScale: 0.8 },
  { id: 'falls', name: 'Falls Pool', note: 'White water and mist. Trout and the old Mossback.', biteScale: 0.9 },
];

/**
 * Weather is a choice with teeth: it shifts which species feed, how fast bites come and
 * how long the strike window stays open. Rain wakes the trout and the Mossback; wind
 * chops the surface so the bobber is harder to read; overcast light makes shy fish bold.
 * The forecast is shown a day ahead, and waiting for a change costs a cast (W).
 */
export const WEATHERS = [
  { id: 'clear', name: 'Clear', biteScale: 1.0, strikeMod: 0, rollWeight: 40 },
  { id: 'overcast', name: 'Overcast', biteScale: 1.15, strikeMod: 0.04, rollWeight: 26 },
  { id: 'rain', name: 'Rain', biteScale: 1.3, strikeMod: 0.06, rollWeight: 20 },
  { id: 'wind', name: 'Wind', biteScale: 0.85, strikeMod: -0.09, rollWeight: 14 },
];

export const CAST = {
  minAngle: 14,
  maxAngle: 72,
  chargeSeconds: 1.0,
  gravity: 900,
  nearZone: 0.38,
  midZone: 0.74,
};

export const BITE = {
  approachMin: 1.2,
  approachMax: 3.4,
  nibbleMin: 1,
  nibbleMax: 3,
  nibbleGapMin: 0.7,
  nibbleGapMax: 1.6,
  nibbleDipSeconds: 0.28,
  strikeWindow: 0.55,
};

export const FIGHT = {
  reelTensionRate: 26,
  tensionDecay: 34,
  driftRate: 0.55,
  slackTensionBelow: 9,
  greenLow: 30,
  greenHigh: 80,
  landDistance: 0.6,
  warnSeconds: 0.45,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const SAVE_KEY = 'dawnlight-drift.save';
