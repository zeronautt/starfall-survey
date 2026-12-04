// Starfall Survey: the page wiring. Runs the loop, keeps the HUD and the
// discovery log in step, and owns the title, pause and win screens.

import { WORLD_WIDTH, WORLD_HEIGHT, CAMERA_EASE, FUEL_MAX, PLANETS } from './config.js';
import { createWorld, updateWorld, nearestPlanet } from './world.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const hudFuel = document.getElementById('fuel-fill');
const hudFuelText = document.getElementById('fuel-text');
const hudCrystals = document.getElementById('crystal-count');
const hudWorlds = document.getElementById('world-count');
const hudTime = document.getElementById('time');
const hudSound = document.getElementById('sound-state');
const logList = document.getElementById('log-list');
const logCount = document.getElementById('log-count');
const titleScreen = document.getElementById('title-screen');
const winScreen = document.getElementById('win-screen');
const winTime = document.getElementById('win-time');
const winCrystals = document.getElementById('win-crystals');
const pauseBanner = document.getElementById('pause-banner');
const scanToast = document.getElementById('scan-toast');
const startButton = document.getElementById('start-button');

let state = createWorld();
let input = createInput();
let screen = 'title'; // title | playing | paused | won
let soundOn = false;
let audioCtx = null;
let camera = { x: 0, y: 0 };
let toastTimer = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function centerCameraOn(x, y) {
  camera.x = clamp(x - canvas.width / 2, 0, Math.max(0, WORLD_WIDTH - canvas.width));
  camera.y = clamp(y - canvas.height / 2, 0, Math.max(0, WORLD_HEIGHT - canvas.height));
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// Short beeps through WebAudio. Nothing plays until the pilot presses M,
// browsers want a gesture before sound starts anyway.
function beep(freq, ms) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch (err) {
    soundOn = false;
  }
}

function showToast(text) {
  scanToast.textContent = text;
  scanToast.classList.add('show');
  toastTimer = 2.4;
}

function refreshHud() {
  const pct = Math.round((state.fuel / FUEL_MAX) * 100);
  hudFuel.style.width = pct + '%';
  hudFuel.classList.toggle('low', pct <= 25);
  hudFuelText.textContent = pct + '%';
  hudCrystals.textContent = String(state.crystalsCollected);
  hudWorlds.textContent = state.found.length + ' / ' + state.planets.length;
  hudTime.textContent = formatTime(state.time);
  hudSound.textContent = soundOn ? 'on' : 'off';
}

function refreshLog() {
  logList.innerHTML = '';
  for (const entry of state.log) {
    const li = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = entry.name;
    const note = document.createElement('span');
    note.textContent = entry.note;
    li.append(name, document.createElement('br'), note);
    logList.appendChild(li);
  }
  if (state.log.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No worlds surveyed yet. Fly close to a planet to scan it.';
    logList.appendChild(li);
  }
  const left = state.planets.length - state.found.length;
  logCount.textContent = left === 0
    ? 'Survey complete.'
    : left + (left === 1 ? ' world' : ' worlds') + ' still out there.';
}

function startGame() {
  state = createWorld();
  applyShotPreset();
  screen = 'playing';
  titleScreen.classList.add('hidden');
  winScreen.classList.add('hidden');
  pauseBanner.classList.add('hidden');
  input.consumeAll();
  refreshHud();
  refreshLog();
  centerCameraOn(state.ship.x, state.ship.y);
}

function showWin() {
  screen = 'won';
  winTime.textContent = formatTime(state.winTime);
  winCrystals.textContent = String(state.crystalsCollected);
  winScreen.classList.remove('hidden');
}

function drainEvents() {
  for (const ev of state.events) {
    if (ev.type === 'scan') {
      beep(880, 180);
      const planet = PLANETS.find((p) => p.name === ev.name);
      showToast('Surveyed ' + ev.name + ' — ' + (planet ? planet.blurb : ''));
      refreshLog();
    } else if (ev.type === 'crystal') {
      beep(1320, 120);
    } else if (ev.type === 'win') {
      beep(660, 300);
      showWin();
    }
  }
  state.events.length = 0;
}

let last = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (input.wasPressed('m')) {
    soundOn = !soundOn;
    refreshHud();
  }

  if (screen === 'title') {
    if (input.wasPressed('enter') || input.wasPressed(' ')) startGame();
  } else if (screen === 'playing') {
    if (input.wasPressed('p')) {
      screen = 'paused';
      pauseBanner.classList.remove('hidden');
    } else {
      updateWorld(state, input, dt);
      drainEvents();
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) scanToast.classList.remove('show');
      }
      const targetX = clamp(state.ship.x - canvas.width / 2, 0, Math.max(0, WORLD_WIDTH - canvas.width));
      const targetY = clamp(state.ship.y - canvas.height / 2, 0, Math.max(0, WORLD_HEIGHT - canvas.height));
      camera.x += (targetX - camera.x) * Math.min(1, CAMERA_EASE * dt);
      camera.y += (targetY - camera.y) * Math.min(1, CAMERA_EASE * dt);
    }
  } else if (screen === 'paused') {
    if (input.wasPressed('p')) {
      screen = 'playing';
      pauseBanner.classList.add('hidden');
    }
  } else if (screen === 'won') {
    if (input.wasPressed('r')) startGame();
  }

  // The backdrop keeps drifting even on the title screen.
  if (screen === 'title' || screen === 'won') state.time += dt;
  drawScene(ctx, state, camera, canvas.width, canvas.height);
  refreshHud();
}

// ---- Screenshot presets (?shot=start|play|log|planet) -----------------
// Each one sets up a fixed, deterministic scene so the screenshots show
// the game as it really plays. Only used when the query asks for it.

function markFound(ids) {
  for (const id of ids) {
    const planet = state.planets.find((p) => p.id === id);
    if (planet && !planet.found) {
      planet.found = true;
      state.found.push(planet.id);
      state.log.push({ name: planet.name, note: planet.note, at: state.time });
    }
  }
}

function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'play') {
    markFound(['meridian', 'tidepool']);
    state.ship.x = 1150; state.ship.y = 2250;
    state.ship.vx = 120; state.ship.vy = -40;
    state.ship.angle = -0.4;
    state.fuel = 82;
    state.crystalsCollected = 2;
    state.time = 74;
  } else if (shot === 'log') {
    markFound(['meridian', 'tidepool', 'ember']);
    state.ship.x = 2600; state.ship.y = 850;
    state.ship.vx = 60; state.ship.vy = 90;
    state.ship.angle = 0.9;
    state.fuel = 68;
    state.crystalsCollected = 3;
    state.time = 148;
  } else if (shot === 'planet') {
    markFound(['hollow']);
    state.ship.x = 3750; state.ship.y = 720;
    state.ship.vx = 0; state.ship.vy = -30;
    state.ship.angle = -Math.PI / 2;
    state.fuel = 91;
    state.crystalsCollected = 1;
    state.time = 203;
  }
}

function applyShotOnLoad() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) {
    centerCameraOn(state.ship.x, state.ship.y);
    return;
  }
  if (shot === 'start') {
    screen = 'title';
    state.ship.x = 1050; state.ship.y = 900;
    state.ship.vx = 40; state.ship.vy = 0;
    centerCameraOn(1500, 700);
  } else {
    startGame();
    if (shot === 'planet') centerCameraOn(3450, 760);
  }
  refreshHud();
  refreshLog();
}

startButton.addEventListener('click', startGame);
applyShotOnLoad();
refreshHud();
refreshLog();
drawScene(ctx, state, camera, canvas.width, canvas.height);
requestAnimationFrame(frame);
