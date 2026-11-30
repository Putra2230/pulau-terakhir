// Pulau Terakhir — the simulation. Pure logic, no DOM: the same file runs in
// the browser and in the Node playtests.
//
// LESSONS FROM THE DRAFT (do not repeat):
//  - Every mutable collection (nodes, wolves, structures, toasts) lives on
//    `state` and is only ever read through `state.*`. Never keep a copy in a
//    closure: reset() re-seeds the same state object, so a closed-over array
//    would point at the old, invisible one.
//  - reset() mutates the SAME state object in place (arrays are emptied and
//    refilled, never replaced from the outside's point of view).
//  - Wolf bites never run when dt === 0 (single-step action calls).

import {
  ACT, BERRY, BEST_KEY, BUILD_SCORE, COST, DAY_LENGTH, DAY_SCORE,
  GATHER, GATHER_SCORE, ISLAND, NEEDS, NIGHT_END, NIGHT_START, NODES,
  PLAYER, REPEL_SCORE, STEP, WOLF,
} from './config.js';
import { createRandom } from './random.js';

/** 0 in full daylight, 1 in the deep of the night, ramping at dusk/dawn. */
export function darknessAt(time) {
  if (time < 0.55 || time >= NIGHT_END) return time >= NIGHT_END ? Math.max(0, 1 - (time - NIGHT_END) / 0.03) : 0;
  if (time < NIGHT_START) return (time - 0.55) / (NIGHT_START - 0.55);
  return 1;
}

export function isNight(time) {
  return time >= NIGHT_START && time < NIGHT_END;
}

function insideIsland(x, y, margin) {
  const dx = (x - ISLAND.cx) / (ISLAND.rx - margin);
  const dy = (y - ISLAND.cy) / (ISLAND.ry - margin);
  return dx * dx + dy * dy <= 1;
}

function clampToIsland(p, margin) {
  const dx = (p.x - ISLAND.cx) / (ISLAND.rx - margin);
  const dy = (p.y - ISLAND.cy) / (ISLAND.ry - margin);
  const d2 = dx * dx + dy * dy;
  if (d2 <= 1) return;
  const d = Math.sqrt(d2);
  p.x = ISLAND.cx + (dx / d) * (ISLAND.rx - margin);
  p.y = ISLAND.cy + (dy / d) * (ISLAND.ry - margin);
}

function edgePoint(rng) {
  const a = rng() * Math.PI * 2;
  return {
    x: ISLAND.cx + Math.cos(a) * ISLAND.rx * 0.96,
    y: ISLAND.cy + Math.sin(a) * ISLAND.ry * 0.96,
  };
}

export function createWorld(random, seed = 1) {
  const state = {
    seed,
    screen: 'title',
    time: 0,
    day: 1,
    health: 100,
    hunger: 100,
    score: 0,
    best: 0,
    over: false,
    player: { x: ISLAND.cx, y: ISLAND.cy, dirX: 0, dirY: 1, swing: 0, invuln: 0 },
    inv: { wood: 0, stone: 0, berry: 2 },
    built: { campfire: 0, shelter: 0 },
    gathered: { wood: 0, stone: 0, berry: 0, total: 0 },
    repelled: 0,
    nodes: [],
    wolves: [],
    structures: [],
    toasts: [],
    decor: [],
    gather: { node: null, progress: 0 },
    howledTonight: false,
  };
  try {
    if (typeof localStorage !== 'undefined') {
      state.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    }
  } catch {
    state.best = 0;
  }

  function seedState(rng) {
    // Refill the SAME arrays so nothing holding state.* goes stale.
    state.nodes.length = 0;
    state.structures.length = 0;
    state.toasts.length = 0;
    state.decor.length = 0;
    state.wolves.length = 0;

    const place = () => {
      for (let tries = 0; tries < 60; tries += 1) {
        const x = ISLAND.cx + (rng() * 2 - 1) * ISLAND.rx * 0.88;
        const y = ISLAND.cy + (rng() * 2 - 1) * ISLAND.ry * 0.88;
        if (insideIsland(x, y, 46)) return { x, y };
      }
      return { x: ISLAND.cx, y: ISLAND.cy };
    };
    for (let i = 0; i < NODES.trees; i += 1) {
      const p = place();
      state.nodes.push({ kind: 'tree', x: p.x, y: p.y, alive: true, regrow: 0, phase: rng() * 6.28 });
    }
    for (let i = 0; i < NODES.rocks; i += 1) {
      const p = place();
      state.nodes.push({ kind: 'rock', x: p.x, y: p.y, alive: true, regrow: 0, phase: rng() * 6.28 });
    }
    for (let i = 0; i < NODES.bushes; i += 1) {
      const p = place();
      state.nodes.push({ kind: 'bush', x: p.x, y: p.y, alive: true, regrow: 0, phase: rng() * 6.28 });
    }
    for (let i = 0; i < 26; i += 1) {
      const p = place();
      state.decor.push({ kind: 'flower', x: p.x, y: p.y, hue: rng() });
    }
    for (let i = 0; i < 30; i += 1) {
      const p = place();
      state.decor.push({ kind: 'pebble', x: p.x, y: p.y, hue: rng() });
    }
    // Wolf pool: allocated once, activated at night, never recreated.
    for (let i = 0; i < WOLF.maxAlive; i += 1) {
      state.wolves.push({ active: false, x: -100, y: -100, scared: 0, cooldown: 0, phase: rng() * 6.28 });
    }

    state.screen = 'title';
    state.time = 0;
    state.day = 1;
    state.health = 100;
    state.hunger = 100;
    state.score = 0;
    state.over = false;
    state.player.x = ISLAND.cx;
    state.player.y = ISLAND.cy + 40;
    state.player.dirX = 0;
    state.player.dirY = 1;
    state.player.swing = 0;
    state.player.invuln = 0;
    state.inv.wood = 0;
    state.inv.stone = 0;
    state.inv.berry = 2;
    state.built.campfire = 0;
    state.built.shelter = 0;
    state.gathered.wood = 0;
    state.gathered.stone = 0;
    state.gathered.berry = 0;
    state.gathered.total = 0;
    state.repelled = 0;
    state.gather.node = null;
    state.gather.progress = 0;
    state.howledTonight = false;
  }

  function toast(text) {
    state.toasts.push({ text, t: 0 });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function nearestNode(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const n of state.nodes) {
      if (!n.alive) continue;
      const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function nearStructure(type, range) {
    for (const s of state.structures) {
      if (s.type !== type) continue;
      if (Math.hypot(s.x - state.player.x, s.y - state.player.y) < range) return s;
    }
    return null;
  }

  function tryBuild(type, cost) {
    if (state.inv.wood < cost.wood || state.inv.stone < cost.stone) {
      toast('Bahan kurang!');
      return false;
    }
    state.inv.wood -= cost.wood;
    state.inv.stone -= cost.stone;
    const px = state.player.x + state.player.dirX * 48;
    const py = state.player.y + state.player.dirY * 48;
    const spot = { x: px, y: py };
    clampToIsland(spot, 30);
    state.structures.push({ type, x: spot.x, y: spot.y, flicker: 0 });
    state.built[type] += 1;
    state.score += BUILD_SCORE;
    toast(type === 'campfire' ? 'Api unggun menyala!' : 'Shelter selesai dibangun!');
    return true;
  }

  function step(dt, move, gather, actions) {
    const events = [];
    if (state.over) return events;

    // --- clock ---
    if (dt > 0) {
      state.time += dt / DAY_LENGTH;
      if (state.time >= 1) {
        state.time -= 1;
        state.day += 1;
        state.score += DAY_SCORE;
        state.howledTonight = false;
        toast(`Hari ${state.day} — kamu bertahan! +${DAY_SCORE}`);
        events.push('day');
      }
    }

    // --- movement ---
    if (move && (move.x !== 0 || move.y !== 0)) {
      const len = Math.hypot(move.x, move.y) || 1;
      state.player.x += (move.x / len) * PLAYER.speed * dt;
      state.player.y += (move.y / len) * PLAYER.speed * dt;
      state.player.dirX = move.x / len;
      state.player.dirY = move.y / len;
      clampToIsland(state.player, 24);
    }
    if (state.player.swing > 0) state.player.swing -= dt;
    if (state.player.invuln > 0) state.player.invuln -= dt;

    // --- needs ---
    if (dt > 0) {
      state.hunger = Math.max(0, state.hunger - NEEDS.hungerDrain * dt);
      if (state.hunger <= 0) {
        state.health -= NEEDS.starveDamage * dt;
      } else if (state.hunger > NEEDS.wellFedAbove) {
        state.health = Math.min(100, state.health + NEEDS.wellFedHeal * dt);
      }
      const resting = nearStructure('campfire', 110) || nearStructure('shelter', 90);
      if (resting && state.hunger > 0) {
        state.health = Math.min(100, state.health + NEEDS.restHeal * dt);
      }
    }

    // --- gather (hold E near a node) ---
    const node = nearestNode(GATHER.range);
    if (gather && node && dt > 0) {
      if (state.gather.node !== node) {
        state.gather.node = node;
        state.gather.progress = 0;
      }
      state.gather.progress += dt / GATHER.time;
      if (state.gather.progress >= 1) {
        node.alive = false;
        node.regrow = GATHER.regrow;
        state.gather.node = null;
        state.gather.progress = 0;
        const yieldOf = node.kind === 'tree' ? GATHER.treeYield
          : node.kind === 'rock' ? GATHER.rockYield : GATHER.bushYield;
        for (const [key, amount] of Object.entries(yieldOf)) {
          state.inv[key] += amount;
          state.gathered[key] += amount;
          state.gathered.total += amount;
        }
        state.score += GATHER_SCORE;
        toast(node.kind === 'tree' ? '+2 kayu' : node.kind === 'rock' ? '+2 batu' : '+3 berry');
        events.push('gather');
      }
    } else {
      state.gather.node = null;
      state.gather.progress = 0;
    }

    // --- node regrow ---
    if (dt > 0) {
      for (const n of state.nodes) {
        if (!n.alive) {
          n.regrow -= dt;
          if (n.regrow <= 0) n.alive = true;
        }
      }
    }

    // --- discrete actions (one-shot bits) ---
    if (actions & ACT.swing) {
      state.player.swing = 0.28;
      events.push('swing');
      for (const w of state.wolves) {
        if (!w.active) continue;
        const dx = w.x - state.player.x;
        const dy = w.y - state.player.y;
        const d = Math.hypot(dx, dy);
        if (d < WOLF.swingRange && d > 0.01) {
          w.x += (dx / d) * WOLF.knockback;
          w.y += (dy / d) * WOLF.knockback;
          clampToIsland(w, 10);
          w.scared = WOLF.scaredTime;
          state.repelled += 1;
          state.score += REPEL_SCORE;
          toast('Serigala kabur ketakutan!');
          events.push('repel');
        }
      }
    }
    if (actions & ACT.eat) {
      if (state.inv.berry > 0 && state.hunger < 100) {
        state.inv.berry -= 1;
        state.hunger = Math.min(100, state.hunger + BERRY.hunger);
        state.health = Math.min(100, state.health + BERRY.health);
        toast('Makan berry, lapar berkurang.');
        events.push('eat');
      }
    }
    if (actions & ACT.campfire) {
      if (tryBuild('campfire', COST.campfire)) events.push('build');
    }
    if (actions & ACT.shelter) {
      if (tryBuild('shelter', COST.shelter)) events.push('build');
    }

    // --- wolves ---
    const night = isNight(state.time);
    if (!night) {
      for (const w of state.wolves) w.active = false;
    } else {
      const want = Math.min(WOLF.baseCount + (state.day - 1) * WOLF.perDay, WOLF.maxAlive);
      let active = 0;
      for (const w of state.wolves) if (w.active) active += 1;
      if (active < want) {
        for (const w of state.wolves) {
          if (active >= want) break;
          if (w.active) continue;
          const p = edgePoint(createRandom((state.day * 7919 + active * 131 + 17) | 0));
          w.x = p.x;
          w.y = p.y;
          w.active = true;
          w.scared = 0;
          w.cooldown = 0;
          active += 1;
          if (!state.howledTonight) {
            state.howledTonight = true;
            events.push('howl');
            toast('Lolongan serigala... malam tiba!');
          }
        }
      }
    }
    if (dt > 0) {
      for (const w of state.wolves) {
        if (!w.active) continue;
        if (w.cooldown > 0) w.cooldown -= dt;
        if (w.scared > 0) w.scared -= dt;
        // Wolves fear fire: if a campfire is close to the WOLF, it flees.
        let nearFire = null;
        for (const s of state.structures) {
          if (s.type !== 'campfire') continue;
          if (Math.hypot(s.x - w.x, s.y - w.y) < WOLF.fearFireRange) { nearFire = s; break; }
        }
        const dx = state.player.x - w.x;
        const dy = state.player.y - w.y;
        const d = Math.hypot(dx, dy) || 1;
        let mx;
        let my;
        if (w.scared > 0 || nearFire) {
          // Flee: away from the player, or away from the fire.
          const fx = nearFire ? w.x - nearFire.x : dx;
          const fy = nearFire ? w.y - nearFire.y : dy;
          const fl = Math.hypot(fx, fy) || 1;
          mx = fx / fl;
          my = fy / fl;
        } else {
          mx = dx / d;
          my = dy / d;
        }
        w.x += mx * WOLF.speed * dt;
        w.y += my * WOLF.speed * dt;
        clampToIsland(w, 8);
        // Bite: never while dt === 0, never while scared or near fire.
        if (!nearFire && w.scared <= 0 && w.cooldown <= 0 && state.player.invuln <= 0 && d < WOLF.biteRange) {
          state.health -= WOLF.bite;
          state.player.invuln = PLAYER.invulnerable;
          w.cooldown = WOLF.biteCooldown;
          events.push('hurt');
        }
      }
    }

    // --- toasts ---
    if (dt > 0) {
      for (const t of state.toasts) t.t += dt;
      while (state.toasts.length > 0 && state.toasts[0].t > 3.2) state.toasts.shift();
    }

    // --- game over ---
    if (state.health <= 0) {
      state.health = 0;
      state.over = true;
      state.screen = 'over';
      if (state.score > state.best) {
        state.best = state.score;
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem(BEST_KEY, String(state.best));
        } catch { /* storage unavailable */ }
      }
      events.push('over');
    }
    return events;
  }

  function reset() {
    // Re-seed the SAME state object (arrays refilled in place above).
    seedState(createRandom(state.seed));
  }

  seedState(random);
  return { state, step, reset, darknessAt, isNight };
}

// Re-export for the Node tests, which import STEP from config.
export { STEP };
