// Starfall Survey: the numbers and the six worlds. One place to tune the game.

export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3200;
export const SEED = 20261204;

// Ship handling. Thrust is gentle on purpose, the ship should feel like
// it is gliding, not darting around.
export const SHIP_ACCEL = 300;
export const SHIP_MAX_SPEED = 330;
export const SHIP_DRAG = 0.22;
export const SHIP_RADIUS = 14;

// Fuel: full tank at launch, slow drain while thrusting, a crystal tops
// it back up. The numbers are forgiving, running dry should be rare.
export const FUEL_MAX = 100;
export const FUEL_DRAIN_PER_SECOND = 2.8;
export const FUEL_PER_CRYSTAL = 40;

// Fly this close to a world (edge to ship) and the survey scan fires.
export const SCAN_RANGE = 110;
export const LABEL_RANGE = 520;

// Crystals: how many in the system, how close the ship must get.
export const CRYSTAL_COUNT = 16;
export const CRYSTAL_PICKUP = 34;

// Camera: how fast it catches up with the ship.
export const CAMERA_EASE = 4;

export const PLANETS = [
  {
    id: 'meridian',
    name: 'Meridian',
    x: 700, y: 620, radius: 72,
    color: '#b4502e', dark: '#7a3018', light: '#e07a4a',
    note: 'Wind-carved canyons, no water, old riverbeds.',
    blurb: 'a rust-red desert world',
  },
  {
    id: 'tidepool',
    name: 'Tidepool',
    x: 1560, y: 520, radius: 86,
    color: '#2e6fb0', dark: '#173f6e', light: '#5aa3e0',
    note: 'Shallow seas under a thin sky, microbial mats.',
    blurb: 'a blue ocean world',
  },
  {
    id: 'ember',
    name: 'Ember',
    x: 2450, y: 940, radius: 62,
    color: '#c33d12', dark: '#6e1500', light: '#ff7a2a',
    note: 'Lava flows still warm, sulfur vents on the dark side.',
    blurb: 'a volcanic world',
  },
  {
    id: 'hollow',
    name: 'Hollow',
    x: 3450, y: 720, radius: 132,
    color: '#c9a86a', dark: '#8a6f3e', light: '#ecd096',
    note: 'Storm bands wider than continents, a quiet core.',
    blurb: 'a ringed gas giant',
    ring: true,
  },
  {
    id: 'frost',
    name: 'Frost',
    x: 4150, y: 1850, radius: 66,
    color: '#bcd8e8', dark: '#6f9ab5', light: '#eef7fc',
    note: 'Cryovolcanoes venting, a subsurface sea below the shelf.',
    blurb: 'an ice world',
  },
  {
    id: 'verdant',
    name: 'Verdant',
    x: 950, y: 2450, radius: 92,
    color: '#3f8f4f', dark: '#1f5c2c', light: '#7cc47a',
    note: 'Forests from orbit, the only breathable air here.',
    blurb: 'a green garden world',
    moons: 2,
  },
];

// Small seeded random so the stars and crystals land the same way on
// every load. Same seed, same sky.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
