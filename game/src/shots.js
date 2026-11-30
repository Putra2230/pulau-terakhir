// Staged screenshot scenes (?shot=start|day|night|built&seed=1).
// Each scene drives the real simulation forward with a deterministic
// autopilot from the same seed, then the page draws it twice and raises
// window.__shotReady. No input, no randomness beyond the seed.

import { ACT, STEP } from './config.js';

function nearestNode(state) {
  let best = null;
  let bestD = Infinity;
  for (const n of state.nodes) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function autopilot(world, wantShelter) {
  const st = world.state;
  if (st.built.campfire === 0 && st.inv.wood >= 5 && st.inv.stone >= 3) {
    return { move: { x: 0, y: 0 }, gather: false, actions: ACT.campfire };
  }
  if (wantShelter && st.built.campfire > 0 && st.built.shelter === 0
    && st.inv.wood >= 8 && st.inv.stone >= 2) {
    return { move: { x: 0, y: 0 }, gather: false, actions: ACT.shelter };
  }
  const node = nearestNode(st);
  if (!node) return { move: { x: 0, y: 0 }, gather: false, actions: 0 };
  const dx = node.x - st.player.x;
  const dy = node.y - st.player.y;
  const d = Math.hypot(dx, dy);
  if (d < 52) return { move: { x: 0, y: 0 }, gather: true, actions: 0 };
  return { move: { x: dx / d, y: dy / d }, gather: false, actions: 0 };
}

function runSteps(world, seconds, drive) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const cmd = drive ? drive(world) : { move: { x: 0, y: 0 }, gather: false, actions: 0 };
    world.step(STEP, cmd.move, cmd.gather, cmd.actions);
    if (world.state.over) break;
  }
}

function ensureCampfire(world) {
  const st = world.state;
  if (st.built.campfire > 0) return;
  if (st.inv.wood < 5 || st.inv.stone < 3) {
    st.inv.wood = 5;
    st.inv.stone = 3;
  }
  world.step(STEP, { x: 0, y: 0 }, false, ACT.campfire);
}

function ensureShelter(world) {
  const st = world.state;
  if (st.built.shelter > 0) return;
  if (st.inv.wood < 8 || st.inv.stone < 2) {
    st.inv.wood = 8;
    st.inv.stone = 2;
  }
  world.step(STEP, { x: 0, y: 0 }, false, ACT.shelter);
}

/** Stage one named scene. Returns true when the scene is ready to draw. */
export function stageShot(name, world) {
  const st = world.state;
  if (name === 'start') {
    world.reset();
    // Title over a fresh world, 5 seconds of idle daylight.
    runSteps(world, 5, null);
    return true;
  }
  if (name === 'day') {
    world.reset();
    st.screen = 'play';
    runSteps(world, 30, (w) => autopilot(w, false));
    return true;
  }
  if (name === 'night') {
    world.reset();
    st.screen = 'play';
    runSteps(world, 34, (w) => autopilot(w, false));
    st.time = 0.74;
    ensureCampfire(world);
    const fire = st.structures.find((s) => s.type === 'campfire');
    if (fire) {
      const wolf = st.wolves.find((w) => !w.active);
      if (wolf) {
        wolf.active = true;
        wolf.x = fire.x + 150;
        wolf.y = fire.y - 40;
        wolf.scared = 0;
        wolf.cooldown = 0;
      }
      st.player.x = fire.x - 60;
      st.player.y = fire.y + 30;
    }
    runSteps(world, 2, null);
    return true;
  }
  if (name === 'built') {
    world.reset();
    st.screen = 'play';
    runSteps(world, 46, (w) => autopilot(w, true));
    ensureShelter(world);
    st.time = 0.52;
    runSteps(world, 1, null);
    return true;
  }
  return false;
}
