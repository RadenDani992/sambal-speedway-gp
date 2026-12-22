// Sambal Speedway GP — shared constants for the Volcano Bay circuit.
// Everything is procedural: no images, no fonts, no network requests.

export const SEGMENT_LENGTH = 200;      // world units per road segment
export const RUMBLE_LENGTH = 3;         // segments per colour band
export const ROAD_WIDTH = 2100;         // half-width of the tarmac
export const LANES = 3;
export const CAMERA_HEIGHT = 1050;
export const CAMERA_DEPTH = 0.84;       // 1 / tan(fov/2), fov about 100deg
export const DRAW_DISTANCE = 150;       // segments drawn ahead
export const FOG_DENSITY = 4.2;
export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEGMENT_LENGTH * 34;   // world units per second
export const BOOST_SPEED = MAX_SPEED * 1.38;
export const OFFROAD_LIMIT = MAX_SPEED * 0.34;
export const ACCEL = MAX_SPEED * 0.52;
export const BRAKING = -MAX_SPEED * 1.15;
export const DECEL = -MAX_SPEED * 0.22;
export const OFFROAD_DECEL = -MAX_SPEED * 0.85;
export const CENTRIFUGAL = 0.31;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

// The eight racers. Colours are chosen to read apart at a glance, even
// shrunk into a contact sheet: body, helmet stripe and number plate.
export const RACER_DEFS = [
  { name: 'YOU',   body: '#ffcf3f', trim: '#e23b3b', helmet: '#fff6e0', skill: 1.00 },
  { name: 'KIKO',  body: '#e23b3b', trim: '#ffd23f', helmet: '#e23b3b', skill: 0.985 },
  { name: 'BARA',  body: '#2f7fe0', trim: '#bfe3ff', helmet: '#2f7fe0', skill: 0.975 },
  { name: 'SINTA', body: '#ff7ac2', trim: '#7a2fd0', helmet: '#ff7ac2', skill: 0.965 },
  { name: 'RAKA',  body: '#35c759', trim: '#0d5c2e', helmet: '#35c759', skill: 0.955 },
  { name: 'LILA',  body: '#8b5cf6', trim: '#ffd23f', helmet: '#8b5cf6', skill: 0.945 },
  { name: 'DIMAS', body: '#ff8a2a', trim: '#173a5e', helmet: '#ff8a2a', skill: 0.935 },
  { name: 'TANIA', body: '#18c8c0', trim: '#083b4c', helmet: '#18c8c0', skill: 0.925 },
];

// Road palette: warm sunset tarmac with teal-and-cream kerbs, so the
// track edge is the clearest line in every screenshot.
export const ROAD = {
  light: { road: '#4a4a63', grass: '#2e9e6b', rumble: '#f4ead2', lane: '#ffe9a8' },
  dark:  { road: '#43435a', grass: '#1f7a4a', rumble: '#e23b3b', lane: null },
  start: { road: '#f4f0e6', grass: '#2e9e6b', rumble: '#20222e', lane: '#20222e' },
  finish:{ road: '#20222e', grass: '#27945f', rumble: '#f4f0e6', lane: '#f4f0e6' },
  sand:  { road: '#e8c37a', grass: '#2e9e6b', rumble: '#fff3d6', lane: '#c98f3d' },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, percent = 1) {
  const half = percent / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}
export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds <= 0) return '0:00.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}
