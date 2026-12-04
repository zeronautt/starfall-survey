// Starfall Survey: everything drawn on the canvas. The page chrome
// (HUD, log, title and win screens) lives in the DOM, this file only
// paints the star system itself.

import { WORLD_WIDTH, WORLD_HEIGHT, LABEL_RANGE } from './config.js';

// camera is {x, y} in world coordinates, the top-left of the viewport.
export function drawScene(ctx, state, camera, viewW, viewH) {
  ctx.clearRect(0, 0, viewW, viewH);

  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, '#050914');
  bg.addColorStop(0.6, '#0a0f24');
  bg.addColorStop(1, '#120a24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  drawNebulae(ctx, state, camera);
  drawStars(ctx, state, camera, viewW, viewH);
  drawCrystals(ctx, state, camera);
  for (const planet of state.planets) drawPlanet(ctx, state, planet, camera);
  drawShip(ctx, state, camera);
}

function onScreen(x, y, r, camera, viewW, viewH) {
  return x + r > camera.x - 40 && x - r < camera.x + viewW + 40 &&
    y + r > camera.y - 40 && y - r < camera.y + viewH + 40;
}

function drawNebulae(ctx, state, camera) {
  for (const n of state.nebulae) {
    const sx = n.x - camera.x;
    const sy = n.y - camera.y;
    if (!onScreen(n.x, n.y, n.r, camera, ctx.canvas.width, ctx.canvas.height)) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, state, camera, viewW, viewH) {
  const t = state.time;
  for (const s of state.stars) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCrystals(ctx, state, camera) {
  for (const c of state.crystals) {
    if (c.taken) continue;
    const sx = c.x - camera.x;
    const sy = c.y - camera.y;
    const spin = state.time * 1.6 + c.spin;
    const w = 9 + 3 * Math.sin(spin);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 26);
    glow.addColorStop(0, 'rgba(120, 240, 255, 0.5)');
    glow.addColorStop(1, 'rgba(120, 240, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(spin * 0.4);
    ctx.fillStyle = '#aef4ff';
    ctx.strokeStyle = '#e8fdff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlanet(ctx, state, planet, camera) {
  const sx = planet.x - camera.x;
  const sy = planet.y - camera.y;
  const r = planet.radius;
  if (!onScreen(planet.x, planet.y, r + 90, camera, ctx.canvas.width, ctx.canvas.height)) return;

  if (planet.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(230, 205, 150, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230, 205, 150, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  g.addColorStop(0, planet.light);
  g.addColorStop(0.55, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // A few darker patches so each world reads as terrain, not a flat disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = planet.dark;
  ctx.globalAlpha = 0.35;
  const patches = planetPatchSeeds(planet);
  for (const p of patches) {
    ctx.beginPath();
    ctx.ellipse(sx + p.dx, sy + p.dy, p.rx, p.ry, p.rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(20, 12, 4, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.95, r * 0.28, -0.35, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Verdant's moons ride around it.
  if (planet.moons) {
    for (let i = 0; i < planet.moons; i++) {
      const a = state.time * (0.25 + i * 0.12) + i * 2.4;
      const mx = sx + Math.cos(a) * (r + 52 + i * 26);
      const my = sy + Math.sin(a) * (r + 52 + i * 26) * 0.55;
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath();
      ctx.arc(mx, my, 9 - i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A soft halo on a world already surveyed.
  if (planet.found) {
    ctx.strokeStyle = 'rgba(140, 230, 170, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPlanetLabel(ctx, state, planet, sx, sy);
}

// Fixed patch offsets per planet, from its name, so they never move.
function planetPatchSeeds(planet) {
  let h = 0;
  for (const ch of planet.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < 4; i++) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const a = (h / 4294967296) * Math.PI * 2;
    h = (h * 1664525 + 1013904223) >>> 0;
    const d = (h / 4294967296) * planet.radius * 0.5;
    h = (h * 1664525 + 1013904223) >>> 0;
    const rx = 12 + (h / 4294967296) * planet.radius * 0.45;
    out.push({
      dx: Math.cos(a) * d, dy: Math.sin(a) * d,
      rx, ry: rx * 0.6, rot: a,
    });
  }
  return out;
}

function drawPlanetLabel(ctx, state, planet, sx, sy) {
  const d = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
  if (d > LABEL_RANGE && !planet.found) return;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = planet.name + (planet.found ? '  ✓ surveyed' : '');
  const w = ctx.measureText(label).width + 18;
  const ly = sy - planet.radius - 26;
  ctx.fillStyle = 'rgba(5, 10, 25, 0.72)';
  ctx.beginPath();
  ctx.roundRect(sx - w / 2, ly - 13, w, 24, 7);
  ctx.fill();
  ctx.fillStyle = planet.found ? '#9fe8b4' : '#e8eefc';
  ctx.fillText(label, sx, ly + 4);
}

function drawShip(ctx, state, camera) {
  const ship = state.ship;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;

  // Fading trail behind the ship.
  const trail = ship.trail;
  if (trail.length > 1) {
    for (let i = 1; i < trail.length; i++) {
      const a = (i / trail.length) * 0.45;
      ctx.strokeStyle = `rgba(150, 200, 255, ${a.toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x - camera.x, trail[i - 1].y - camera.y);
      ctx.lineTo(trail[i].x - camera.x, trail[i].y - camera.y);
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Thrust flame, flickering while the engines are on.
  if (ship.thrusting) {
    const flick = 16 + Math.random() * 9;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
    fg.addColorStop(0, '#ffd76a');
    fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick + 12);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }

  // The hull: a slim white triangle with a blue spine.
  ctx.fillStyle = '#eef3ff';
  ctx.strokeStyle = '#7fa8e0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3f7fd0';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
