// Pulau Terakhir — boot, game loop, input wiring, sound, and the
// window.__pulau handle the playtests drive.

import { ACT, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { draw, BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const world = createWorld(createRandom(seed), seed);
const state = world.state;
const input = createInput(canvas);

// --- sound: tiny WebAudio blips, created on the first gesture ---
let audio = null;
function ensureAudio() {
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio = null;
    }
  }
  if (audio && audio.state === 'suspended') void audio.resume();
  return audio;
}
function blip(freq, dur, type, gain, slideTo) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
function sound(event) {
  if (event === 'gather') blip(880, 0.09, 'triangle', 0.14);
  else if (event === 'build') { blip(523, 0.12, 'triangle', 0.14); setTimeout(() => blip(784, 0.16, 'triangle', 0.14), 90); }
  else if (event === 'eat') blip(660, 0.1, 'sine', 0.12);
  else if (event === 'hurt') blip(160, 0.25, 'sawtooth', 0.16, 90);
  else if (event === 'howl') blip(420, 0.9, 'sine', 0.1, 190);
  else if (event === 'swing') blip(300, 0.08, 'square', 0.06, 180);
  else if (event === 'repel') blip(990, 0.14, 'triangle', 0.13);
  else if (event === 'day') { blip(523, 0.15, 'sine', 0.12); setTimeout(() => blip(659, 0.2, 'sine', 0.12), 120); }
  else if (event === 'over') blip(220, 0.7, 'sawtooth', 0.12, 70);
}

// --- playtest / debug handle ---
window.__pulau = {
  snapshot() {
    return {
      screen: state.screen,
      px: Math.round(state.player.x),
      py: Math.round(state.player.y),
      health: state.health,
      hunger: state.hunger,
      score: state.score,
      day: state.day,
      time: state.time,
      inv: { ...state.inv },
      built: { ...state.built },
      gathered: { ...state.gathered },
      wolves: state.wolves.filter((w) => w.active).length,
      structures: state.structures.length,
      over: state.over,
      best: state.best,
      repelled: state.repelled,
    };
  },
  nearestGatherable() {
    let best = null;
    let bestD = Infinity;
    for (const n of state.nodes) {
      if (!n.alive) continue;
      const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best ? { x: Math.round(best.x), y: Math.round(best.y), kind: best.kind } : null;
  },
  debugSetTime(t) { state.time = t; },
  debugSetHealth(h) { state.health = h; },
  debugSetHunger(h) { state.hunger = h; },
  debugGrant(g) {
    if (g.wood) state.inv.wood += g.wood;
    if (g.stone) state.inv.stone += g.stone;
    if (g.berry) state.inv.berry += g.berry;
  },
};

// --- screenshot scenes: stage, draw twice, signal readiness, stop ---
if (shotName) {
  if (stageShot(shotName, world)) {
    const t = performance.now() / 1000;
    draw(ctx, state, t);
    draw(ctx, state, t + 0.05);
    window.__shotReady = true;
  }
} else {
  // --- live game loop ---
  let clickTarget = null;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const t = now / 1000;

    // Discrete keys.
    if (input.pressed('Enter')) {
      ensureAudio();
      if (state.screen === 'title' || state.screen === 'over') {
        world.reset();
        state.screen = 'play';
        clickTarget = null;
      }
    }
    if (input.pressed('KeyP')) {
      if (state.screen === 'play') state.screen = 'paused';
      else if (state.screen === 'paused') state.screen = 'play';
    }

    // Pointer: HUD buttons first, otherwise click-to-move.
    const click = input.takeClick();
    if (click && state.screen === 'play') {
      ensureAudio();
      let onButton = false;
      for (const b of BUTTONS) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          onButton = true;
          const bit = b.id === 'campfire' ? ACT.campfire : b.id === 'shelter' ? ACT.shelter : ACT.eat;
          const events = world.step(STEP, { x: 0, y: 0 }, false, bit);
          for (const e of events) sound(e);
          break;
        }
      }
      if (!onButton) clickTarget = click;
    }

    if (state.screen === 'play') {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        let move = input.moveVector();
        if (move.x === 0 && move.y === 0 && clickTarget) {
          const dx = clickTarget.x - state.player.x;
          const dy = clickTarget.y - state.player.y;
          const d = Math.hypot(dx, dy);
          if (d < 12) clickTarget = null;
          else move = { x: dx / d, y: dy / d };
        }
        let actions = 0;
        if (input.pressed('Space')) actions |= ACT.swing;
        if (input.pressed('KeyF')) actions |= ACT.eat;
        if (input.pressed('Digit1')) actions |= ACT.campfire;
        if (input.pressed('Digit2')) actions |= ACT.shelter;
        const events = world.step(STEP, move, input.held('KeyE'), actions);
        for (const e of events) sound(e);
        acc -= STEP;
        n += 1;
      }
      if (n === 5) acc = 0;
    }
    input.endFrame();
    draw(ctx, state, t);
  }
  requestAnimationFrame(frame);
}
