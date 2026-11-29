// Juice: hit sparks, embers, floating damage text, screen shake and hit-stop.
// One job: everything that makes a landed hit FEEL like a landed hit.
import { makeRandom } from './random.js';

export function makeFx(seed) {
  const rng = makeRandom(seed);
  const particles = [];
  const texts = [];
  let shake = 0;
  let hitStop = 0; // seconds of frozen simulation left
  let flash = 0;

  function burst(x, y, color, count, speed, life, size, gravity) {
    for (let i = 0; i < count; i++) {
      const a = rng.next() * Math.PI * 2;
      const s = speed * (0.4 + rng.next() * 0.8);
      particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.25,
        life: life * (0.6 + rng.next() * 0.6), maxLife: life,
        size: size * (0.6 + rng.next() * 0.8),
        color, gravity: gravity ?? 900,
      });
    }
  }

  return {
    get hitStop() { return hitStop; },
    get shake() { return shake; },
    get flash() { return flash; },

    // A hit landed: sparks, a little freeze, a little shake.
    hit(x, y, color, heavy) {
      burst(x, y, color, heavy ? 22 : 12, heavy ? 520 : 380, 0.45, heavy ? 7 : 5);
      burst(x, y, '#ffffff', heavy ? 8 : 4, 300, 0.25, 4);
      hitStop = Math.max(hitStop, heavy ? 0.09 : 0.05);
      shake = Math.max(shake, heavy ? 9 : 5);
      flash = Math.max(flash, heavy ? 0.12 : 0.06);
    },
    blockSpark(x, y, color) {
      burst(x, y, color, 8, 260, 0.3, 4);
      shake = Math.max(shake, 3);
    },
    specialCast(x, y, color) {
      burst(x, y, color, 10, 200, 0.4, 5);
    },
    koBurst(x, y, color) {
      burst(x, y, color, 46, 640, 0.9, 8);
      burst(x, y, '#ffffff', 18, 420, 0.5, 6);
      hitStop = Math.max(hitStop, 0.22);
      shake = 16;
      flash = 0.3;
    },
    damageText(x, y, text, color) {
      texts.push({ x, y, text, color, life: 0.8, maxLife: 0.8 });
    },
    // Ambient embers drifting up over the stage.
    ember(x, y) {
      particles.push({
        x, y, vx: (rng.next() - 0.5) * 24, vy: -30 - rng.next() * 40,
        life: 1.6 + rng.next(), maxLife: 2.6, size: 2 + rng.next() * 2.5,
        color: rng.next() < 0.5 ? '#ff9d2e' : '#ff5a1a', gravity: -60,
      });
    },
    step(dt) {
      if (hitStop > 0) hitStop -= dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 42);
      if (flash > 0) flash = Math.max(0, flash - dt * 1.4);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.life -= dt;
        t.y -= 46 * dt;
        if (t.life <= 0) texts.splice(i, 1);
      }
    },
    shakeOffset() {
      if (shake <= 0.2) return { x: 0, y: 0 };
      return {
        x: (rng.next() - 0.5) * shake,
        y: (rng.next() - 0.5) * shake * 0.6,
      };
    },
    draw(ctx) {
      for (const p of particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const t of texts) {
        const a = Math.max(0, t.life / t.maxLife);
        ctx.globalAlpha = a;
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
  };
}
