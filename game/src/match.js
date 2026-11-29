// The match: rounds, timer, projectiles, hit resolution and the autopilot
// that plays both fighters for screenshot scenes. One job: the RULES.
// Screens: 'intro' (round banner) -> 'fight' -> 'roundEnd' -> 'matchEnd'.
import { ARENA, MOVES, ROUND } from './config.js';
import { makeFighter, stepFighter, attackBox, bodyBox, takeHit } from './fighter.js';
import { makeFx } from './fx.js';
import { makeRandom } from './random.js';

const STEP = 1 / 60;

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function makeMatch(seed = 1) {
  const rng = makeRandom(seed);
  const fx = makeFx(seed + 7);
  const match = {
    screen: 'intro',
    screenTime: 0,
    round: 1,
    timer: ROUND.time,
    fighters: [
      makeFighter('ember', 420, 1),
      makeFighter('gale', 860, -1),
    ],
    projectiles: [],
    winner: null, // fighter index once the match is over
    roundWinner: null,
    endReason: null, // 'KO' | 'TIME'
    time: 0,
    hitsLanded: 0,
    lastHitAt: -99, // match time of the most recent landed hit
  };

  function resetPositions() {
    const [a, b] = match.fighters;
    a.x = 420; a.y = ARENA.floorY; a.vx = 0; a.vy = 0;
    b.x = 860; b.y = ARENA.floorY; b.vx = 0; b.vy = 0;
    a.facing = 1; b.facing = -1;
    a.hp = a.def.hp; b.hp = b.def.hp;
    a.state = 'idle'; b.state = 'idle';
    a.stateTime = 0; b.stateTime = 0;
    a.move = null; b.move = null;
    a.specialCooldown = 0; b.specialCooldown = 0;
    match.projectiles = [];
    match.timer = ROUND.time;
  }

  function faceEachOther() {
    const [a, b] = match.fighters;
    // A fighter mid-attack, mid-stun or down keeps the facing it started with.
    if (!a.busy) a.facing = a.x < b.x ? 1 : -1;
    if (!b.busy) b.facing = b.x < a.x ? 1 : -1;
  }

  function spawnProjectile(owner) {
    const [a, b] = match.fighters;
    const f = owner === 0 ? a : b;
    const dir = f.facing;
    match.projectiles.push({
      owner,
      x: f.x + dir * (f.def.width / 2 + 14),
      y: f.y - f.def.height * 0.62,
      vx: dir * f.def.specialSpeed,
      color: f.def.specialColor,
      move: 'special',
      life: 2.2,
    });
  }

  function resolveAttacks(events) {
    const [a, b] = match.fighters;
    for (const [att, def, index] of [[a, b, 0], [b, a, 1]]) {
      // The special fires its projectile when the move reaches its active frames.
      if (att.state === 'attack' && att.move === 'special'
        && !att.moveHitDone && att.moveTime * 60 >= MOVES.special.startup) {
        att.moveHitDone = true;
        spawnProjectile(index);
        fx.specialCast(att.x + att.facing * 40, att.y - att.def.height * 0.6, att.def.specialColor);
      }
      const box = attackBox(att);
      if (!box) continue;
      const target = bodyBox(def);
      if (!boxesOverlap(box, target)) continue;
      att.moveHitDone = true;
      const blocked = def.blocking && def.grounded && def.facing === -att.facing;
      const hx = def.x - def.facing * 10;
      const hy = def.y - def.def.height * 0.6;
      const result = takeHit(def, box.move, blocked, att.def);
      match.hitsLanded += 1;
      match.lastHitAt = match.time;
      if (blocked) {
        fx.blockSpark(hx, hy, '#bfe9ff');
        events.push('blocked');
      } else {
        fx.hit(hx, hy, att.def.accent, box.move === 'heavy');
        fx.damageText(def.x, def.y - def.def.height - 12, `-${result.damage}`, '#ffffff');
        events.push('hit');
      }
      if (result.ko) {
        fx.koBurst(def.x, def.y - def.def.height / 2, def.def.accent);
        events.push('ko');
        endRound(att === a ? 0 : 1, 'KO');
      }
    }
  }

  function stepProjectiles(dt) {
    const [a, b] = match.fighters;
    for (let i = match.projectiles.length - 1; i >= 0; i--) {
      const p = match.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < ARENA.left - 40 || p.x > ARENA.right + 40) {
        match.projectiles.splice(i, 1);
        continue;
      }
      const target = p.owner === 0 ? b : a;
      if (target.state === 'ko') continue;
      const tb = bodyBox(target);
      if (p.x > tb.x - 6 && p.x < tb.x + tb.w + 6 && p.y > tb.y - 6 && p.y < tb.y + tb.h + 6) {
        const blocked = target.blocking && target.grounded && target.facing === -Math.sign(p.vx);
        const result = takeHit(target, 'special', blocked, match.fighters[p.owner].def);
        match.hitsLanded += 1;
        match.lastHitAt = match.time;
        if (blocked) fx.blockSpark(p.x, p.y, '#bfe9ff');
        else {
          fx.hit(p.x, p.y, target.def.accent, false);
          fx.damageText(target.x, target.y - target.def.height - 12, `-${result.damage}`, '#ffffff');
        }
        match.projectiles.splice(i, 1);
        if (result.ko) {
          fx.koBurst(target.x, target.y - target.def.height / 2, target.def.accent);
          endRound(p.owner, 'KO');
        }
      }
    }
  }

  function endRound(winnerIndex, reason) {
    if (match.screen !== 'fight') return;
    match.screen = 'roundEnd';
    match.screenTime = 0;
    match.roundWinner = winnerIndex;
    match.endReason = reason;
    const winner = match.fighters[winnerIndex];
    winner.roundsWon += 1;
    winner.state = 'win'; winner.stateTime = 0;
    const loser = match.fighters[1 - winnerIndex];
    if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateTime = 0; }
  }

  function step(dt, intents) {
    match.time += dt;
    match.screenTime += dt;
    fx.step(dt);

    if (match.screen === 'intro') {
      if (match.screenTime >= ROUND.introSeconds) {
        match.screen = 'fight';
        match.screenTime = 0;
      }
      return [];
    }
    if (match.screen === 'roundEnd') {
      // Let the KO'd fighter fall and the particles settle.
      for (const f of match.fighters) stepFighter(f, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: 0 }, dt);
      if (match.screenTime >= ROUND.endSeconds) {
        if (match.fighters[match.roundWinner].roundsWon >= ROUND.winsToTake) {
          match.screen = 'matchEnd';
          match.winner = match.roundWinner;
          match.screenTime = 0;
        } else {
          match.round += 1;
          resetPositions();
          match.screen = 'intro';
          match.screenTime = 0;
        }
      }
      return [];
    }
    if (match.screen === 'matchEnd') return [];

    // Fight: hit-stop freezes the simulation (but not the timer display).
    if (fx.hitStop > 0) return [];
    match.timer -= dt;
    faceEachOther();
    const events = [];
    const [a, b] = match.fighters;
    events.push(stepFighter(a, intents[0], dt));
    events.push(stepFighter(b, intents[1], dt));
    // Keep fighters from walking through each other: bodies stay visibly apart.
    const minGap = (a.def.width + b.def.width) / 2 + 34;
    const gap = b.x - a.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= push * dir; b.x += push * dir;
    }
    resolveAttacks(events);
    stepProjectiles(dt);
    // Timeout: the healthier fighter takes the round.
    if (match.timer <= 0 && match.screen === 'fight') {
      match.timer = 0;
      const winnerIndex = a.hp === b.hp ? (a.x < b.x ? 0 : 1) : (a.hp > b.hp ? 0 : 1);
      endRound(winnerIndex, 'TIME');
      events.push('timeout');
    }
    return events.filter(Boolean);
  }

  // ---- autopilot: a simple brain that plays both sides for screenshots ----
  function autopilot(index, passive) {
    const me = match.fighters[index];
    const foe = match.fighters[1 - index];
    const intent = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: 0 };
    if (match.screen !== 'fight' || me.state === 'ko') return intent;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    const r = rng.next();
    if (passive) {
      // A hurried, outmatched player: walks in, almost never blocks or hits.
      if (dist > 120) intent[toward] = true;
      else if (r < 0.06) intent.jab = true;
      return intent;
    }
    if (me.state === 'block' && r < 0.5) { intent.block = true; return intent; }
    if (dist > 320) {
      intent[toward] = true;
      if (r < 0.02) intent.special = true;
      if (r < 0.05) intent.dash = me.facing;
    } else if (dist > 110) {
      intent[toward] = true;
      if (r < 0.08) intent.special = true;
      if (r < 0.04) intent.jump = true;
    } else {
      if (r < 0.12) intent.block = true;
      else if (r < 0.3) intent.jab = true;
      else if (r < 0.42) intent.heavy = true;
      else if (r < 0.46) intent.special = true;
      else if (r < 0.5) intent[away] = true;
      else intent[toward] = true;
    }
    return intent;
  }

  return {
    match, fx,
    resetPositions,
    step,
    // Step the real simulation with both fighters on autopilot.
    autoStep(seconds, passiveSecond) {
      const frames = Math.round(seconds * 60);
      for (let i = 0; i < frames; i++) {
        step(STEP, [autopilot(0, false), autopilot(1, passiveSecond)]);
        if (match.screen === 'matchEnd') break;
      }
    },
    // Step until a predicate on the match is true, or the frame cap hits.
    autoUntil(predicate, maxSeconds, passiveSecond) {
      const frames = Math.round(maxSeconds * 60);
      for (let i = 0; i < frames; i++) {
        step(STEP, [autopilot(0, false), autopilot(1, passiveSecond)]);
        if (predicate(match)) return true;
        if (match.screen === 'matchEnd') return predicate(match);
      }
      return predicate(match);
    },
  };
}
