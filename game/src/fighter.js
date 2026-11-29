// One fighter: position, velocity, state machine and its attack hitboxes.
// One job: what a fighter IS and how it moves and hits. The match decides
// when a hit lands; this file decides whether a fighter CAN act.
import { ARENA, FIGHTERS, MOVES } from './config.js';

const STEP = 1 / 60;

export function makeFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    defId, def,
    x, y: ARENA.floorY, vx: 0, vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: def.hp,
    state: 'idle', // idle | walk | jump | dash | attack | block | hitstun | blockstun | ko | win
    stateTime: 0,
    move: null, // active move key when state === 'attack'
    moveTime: 0, // seconds into the current move
    moveHitDone: false,
    specialCooldown: 0,
    dashTime: 0,
    dashDir: 0,
    airborne: false,
    roundsWon: 0,
    // True while the move's active frames are running and it has not hit yet.
    get attacking() {
      return this.state === 'attack' && this.move !== null;
    },
    get blocking() {
      return this.state === 'block';
    },
    get busy() {
      return this.state === 'attack' || this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'ko' || this.state === 'dash';
    },
    get grounded() {
      return this.y >= ARENA.floorY;
    },
  };
}

function startAttack(f, key) {
  const move = MOVES[key];
  f.state = 'attack';
  f.stateTime = 0;
  f.move = key;
  f.moveTime = 0;
  f.moveHitDone = false;
  f.vx = 0;
  if (key === 'special') f.specialCooldown = move.cooldown;
  return move;
}

// Read one frame of intent and move the fighter. Returns an event string
// ('jab' | 'heavy' | 'special' | 'jump' | 'dash' | null) for sound.
export function stepFighter(f, intent, dt) {
  f.stateTime += dt;
  if (f.specialCooldown > 0) f.specialCooldown -= dt;

  if (f.state === 'ko' || f.state === 'win') {
    f.vx = 0;
    applyPhysics(f, dt);
    return null;
  }

  if (f.state === 'hitstun' || f.state === 'blockstun') {
    const stun = f.state === 'hitstun' ? 0.32 : 0.14;
    applyPhysics(f, dt);
    if (f.stateTime >= stun) { f.state = 'idle'; f.stateTime = 0; }
    return null;
  }

  if (f.state === 'attack') {
    const move = MOVES[f.move];
    f.moveTime += dt;
    const total = (move.startup + move.active + move.recover) / 60;
    applyPhysics(f, dt);
    if (f.moveTime >= total) {
      f.state = 'idle'; f.stateTime = 0; f.move = null;
    }
    return null;
  }

  if (f.state === 'dash') {
    f.dashTime -= dt;
    f.vx = f.dashDir * f.def.dash;
    applyPhysics(f, dt);
    if (f.dashTime <= 0) { f.state = 'idle'; f.stateTime = 0; f.vx = 0; }
    return null;
  }

  // Idle / walk / jump / block: free to act.
  if (intent.dash !== 0 && f.grounded) {
    f.state = 'dash'; f.stateTime = 0;
    f.dashTime = 0.16; f.dashDir = intent.dash;
    return 'dash';
  }
  if (intent.jab && f.grounded) { startAttack(f, 'jab'); return 'jab'; }
  if (intent.heavy && f.grounded) { startAttack(f, 'heavy'); return 'heavy'; }
  if (intent.special && f.grounded && f.specialCooldown <= 0) { startAttack(f, 'special'); return 'special'; }
  if (intent.jump && f.grounded) {
    f.vy = -f.def.jump;
    f.state = 'jump'; f.stateTime = 0;
    return 'jump';
  }
  if (intent.block && f.grounded) {
    f.state = 'block'; f.stateTime = 0; f.vx = 0;
    applyPhysics(f, dt);
    return null;
  }

  // Walking (ground only; the air keeps its own state).
  let dir = 0;
  if (intent.left) dir -= 1;
  if (intent.right) dir += 1;
  f.vx = dir * f.def.walk;
  if (f.grounded) {
    if (dir !== 0) { f.state = 'walk'; }
    else if (f.state !== 'block') { f.state = 'idle'; }
    if (f.state === 'block' && !intent.block) { f.state = 'idle'; f.stateTime = 0; }
  }
  applyPhysics(f, dt);
  return null;
}

function applyPhysics(f, dt) {
  if (!f.grounded || f.vy < 0) {
    f.vy += ARENA.gravity * dt;
    f.y += f.vy * dt;
    if (f.y >= ARENA.floorY) {
      f.y = ARENA.floorY; f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
    }
  }
  f.x += f.vx * dt;
  const half = f.def.width / 2;
  if (f.x < ARENA.left + half) f.x = ARENA.left + half;
  if (f.x > ARENA.right - half) f.x = ARENA.right - half;
  // Friction on the ground when not walking.
  if (f.grounded && f.state !== 'walk' && f.state !== 'dash') f.vx *= 0.7;
}

// The fighter's body box (for being hit), in arena coordinates.
export function bodyBox(f) {
  const w = f.def.width;
  const h = f.def.height * (f.state === 'block' ? 0.82 : 1);
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

// The active attack's hit box, or null when no attack is in its active frames.
export function attackBox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  const move = MOVES[f.move];
  const t = f.moveTime * 60;
  if (t < move.startup || t >= move.startup + move.active || f.moveHitDone) return null;
  if (f.move === 'special') return null; // special is a projectile, not a fist
  const reach = move.range;
  const front = f.x + (f.facing * f.def.width) / 2;
  return {
    x: f.facing === 1 ? front : front - reach,
    y: f.y - f.def.height * 0.72,
    w: reach,
    h: 34,
    move: f.move,
  };
}

// Put a fighter into hitstun from a landed hit. `attackerDef` is the attacker's
// fighter definition: damage comes from who threw the move, not who took it.
// Returns the damage actually taken.
export function takeHit(f, moveKey, blocked, attackerDef) {
  const move = MOVES[moveKey];
  const base = moveKey === 'jab' ? attackerDef.jabDamage
    : moveKey === 'heavy' ? attackerDef.heavyDamage : attackerDef.specialDamage;
  if (blocked) {
    f.hp = Math.max(0, f.hp - 1); // chip damage only
    f.state = 'blockstun'; f.stateTime = 0;
    f.vx = f.facing * -140;
    return { damage: 1, blocked: true, ko: f.hp <= 0 };
  }
  f.hp = Math.max(0, f.hp - base);
  f.vx = f.facing * -move.knock;
  if (f.hp <= 0) {
    f.state = 'ko'; f.stateTime = 0; f.vy = -420;
  } else {
    f.state = 'hitstun'; f.stateTime = 0;
  }
  return { damage: base, blocked: false, ko: f.hp <= 0 };
}

export { STEP };
