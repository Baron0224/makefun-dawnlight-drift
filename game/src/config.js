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
  { id: 'dawn', name: 'Dawn', skyTop: '#7fb8dd', skyMid: '#f7c98b', skyLow: '#ffb37d', waterTop: '#3d93b8', waterDeep: '#173f5c', sun: '#fff3b0', sunX: 1010, sunY: 238, sunR: 34, dark: 0 },
  { id: 'noon', name: 'Noon', skyTop: '#4db2ef', skyMid: '#9fd9f7', skyLow: '#d9f4ff', waterTop: '#35a6dd', waterDeep: '#17608c', sun: '#fffbe0', sunX: 880, sunY: 84, sunR: 40, dark: 0 },
  { id: 'dusk', name: 'Dusk', skyTop: '#4a3f78', skyMid: '#b85c68', skyLow: '#f08a4b', waterTop: '#40608e', waterDeep: '#16283f', sun: '#ffb37d', sunX: 1050, sunY: 252, sunR: 38, dark: 0.35 },
  { id: 'night', name: 'Night', skyTop: '#0a1830', skyMid: '#16294d', skyLow: '#24406b', waterTop: '#173d5e', waterDeep: '#081a2c', sun: '#e8f1ff', sunX: 980, sunY: 92, sunR: 26, dark: 0.7 },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', note: 'Warm weeds. Small fish, quick bites.', biteScale: 1.25 },
  { id: 'pier', name: 'Stone Pier', note: 'Deep water off the stones. Pike hunt here.', biteScale: 1.0 },
  { id: 'channel', name: 'Deep Channel', note: 'Cold and dark. Big, shy fish live far out.', biteScale: 0.8 },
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
