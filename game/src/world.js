// Starfall Survey: the state of one run and how it changes each frame.
// Holds the ship, the planets, the crystals and the discovery log.

import {
  WORLD_WIDTH, WORLD_HEIGHT, SEED, SHIP_ACCEL, SHIP_MAX_SPEED, SHIP_DRAG,
  SHIP_RADIUS, FUEL_MAX, FUEL_DRAIN_PER_SECOND, FUEL_PER_CRYSTAL,
  SCAN_RANGE, CRYSTAL_COUNT, CRYSTAL_PICKUP, PLANETS, mulberry32,
} from './config.js';

export function createWorld() {
  const rand = mulberry32(SEED);
  const state = {
    time: 0,
    fuel: FUEL_MAX,
    crystalsCollected: 0,
    found: [],
    log: [],
    won: false,
    winTime: 0,
    ship: {
      x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      thrusting: false,
      trail: [],
    },
    planets: PLANETS.map((p) => ({ ...p, found: false })),
    crystals: [],
    stars: [],
    nebulae: [],
    events: [],
  };

  // Stars spread over the whole system, a few soft nebula washes for depth.
  for (let i = 0; i < 750; i++) {
    state.stars.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      r: 0.6 + rand() * 1.6,
      twinkle: rand() * Math.PI * 2,
      speed: 0.2 + rand() * 0.8,
    });
  }
  const nebulaColors = ['#2a1a4a', '#0f2a4a', '#3a1a2e', '#123a2e'];
  for (let i = 0; i < 9; i++) {
    state.nebulae.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      r: 380 + rand() * 420,
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  // Crystals scattered with a little jitter, never buried inside a planet.
  let placed = 0;
  let guard = 0;
  while (placed < CRYSTAL_COUNT && guard < 400) {
    guard++;
    const x = 160 + rand() * (WORLD_WIDTH - 320);
    const y = 160 + rand() * (WORLD_HEIGHT - 320);
    const clear = state.planets.every((p) => {
      const dx = x - p.x;
      const dy = y - p.y;
      return Math.hypot(dx, dy) > p.radius + 170;
    });
    if (!clear) continue;
    state.crystals.push({ x, y, spin: rand() * Math.PI * 2, taken: false });
    placed++;
  }
  return state;
}

// One simulation step. input is {up, down, left, right} booleans.
export function updateWorld(state, input, dt) {
  if (dt > 0.05) dt = 0.05;
  const ship = state.ship;
  const thrusting =
    (input.up || input.down || input.left || input.right) && state.fuel > 0;

  if (thrusting) {
    if (input.up) ship.vy -= SHIP_ACCEL * dt;
    if (input.down) ship.vy += SHIP_ACCEL * dt;
    if (input.left) ship.vx -= SHIP_ACCEL * dt;
    if (input.right) ship.vx += SHIP_ACCEL * dt;
    state.fuel = Math.max(0, state.fuel - FUEL_DRAIN_PER_SECOND * dt);
  }
  ship.thrusting = thrusting;

  const drag = Math.exp(-SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Keep the ship inside the system, with a soft bounce at the edge.
  if (ship.x < SHIP_RADIUS) { ship.x = SHIP_RADIUS; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - SHIP_RADIUS) { ship.x = WORLD_WIDTH - SHIP_RADIUS; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP_RADIUS) { ship.y = SHIP_RADIUS; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - SHIP_RADIUS) { ship.y = WORLD_HEIGHT - SHIP_RADIUS; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Point the nose where the ship is going, so the flame reads right.
  if (speed > 24) ship.angle = Math.atan2(ship.vy, ship.vx);

  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();

  state.time += dt;
  scanPlanets(state);
  collectCrystals(state);

  if (!state.won && state.found.length === state.planets.length) {
    state.won = true;
    state.winTime = state.time;
    state.events.push({ type: 'win' });
  }
}

// Fly close to a world and the scan fires: it joins the log.
export function scanPlanets(state) {
  for (const planet of state.planets) {
    if (planet.found) continue;
    const d = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
    if (d < planet.radius + SCAN_RANGE) {
      planet.found = true;
      state.found.push(planet.id);
      state.log.push({ name: planet.name, note: planet.note, at: state.time });
      state.events.push({ type: 'scan', name: planet.name });
    }
  }
}

// Drift into a crystal and it is gone, fuel comes back.
export function collectCrystals(state) {
  for (const crystal of state.crystals) {
    if (crystal.taken) continue;
    const d = Math.hypot(state.ship.x - crystal.x, state.ship.y - crystal.y);
    if (d < CRYSTAL_PICKUP) {
      crystal.taken = true;
      state.crystalsCollected++;
      state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_PER_CRYSTAL);
      state.events.push({ type: 'crystal' });
    }
  }
}

// The nearest world worth naming on screen, if any.
export function nearestPlanet(state) {
  let best = null;
  let bestD = Infinity;
  for (const planet of state.planets) {
    const d = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
    if (d < bestD) { bestD = d; best = planet; }
  }
  return { planet: best, distance: bestD };
}

export function remainingCrystals(state) {
  return state.crystals.filter((c) => !c.taken).length;
}
