// All canvas drawing: the dusk-dojo stage, both fighters, HUD, and every
// screen (title, round banners, KO, match end). One job: what the eye sees.
import { ARENA, PALETTE, ROUND, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, time) {
  const { width: W, height: H } = VIEW;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, ARENA.floorY + 2);
  // Low sun and glow.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath(); ctx.arc(640, 430, 54, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(640, 430, 110, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Mountains.
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.lineTo(180, 330); ctx.lineTo(330, 460); ctx.lineTo(520, 360);
  ctx.lineTo(700, 470); ctx.lineTo(900, 340); ctx.lineTo(1080, 470); ctx.lineTo(1280, 380);
  ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 520); ctx.lineTo(240, 430); ctx.lineTo(470, 530); ctx.lineTo(760, 440);
  ctx.lineTo(1020, 540); ctx.lineTo(1280, 460); ctx.lineTo(1280, 600); ctx.lineTo(0, 600);
  ctx.closePath(); ctx.fill();
  // Paper lanterns swaying gently.
  for (const lx of [150, 330, 950, 1130]) {
    const sway = Math.sin(time * 0.8 + lx) * 4;
    ctx.strokeStyle = '#1a1024';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + sway, 96); ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath(); ctx.arc(lx + sway, 128, 46, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath(); ctx.ellipse(lx + sway, 128, 20, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a2e10';
    ctx.fillRect(lx + sway - 20, 112, 40, 5);
    ctx.fillRect(lx + sway - 20, 140, 40, 5);
  }
  // Floor.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, ARENA.floorY, W, H - ARENA.floorY);
  ctx.fillStyle = PALETTE.floorTop;
  ctx.fillRect(0, ARENA.floorY, W, 10);
  ctx.fillStyle = PALETTE.floorLine;
  ctx.fillRect(0, ARENA.floorY + 10, W, 3);
  // Floor boards.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 120) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.floorY + 16); ctx.lineTo(x - 24, H); ctx.stroke();
  }
  // Centre emblem.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 668, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 668, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// A fighter, drawn as an original vector character: distinct silhouette and
// colour per fighter, with a readable pose for every state.
export function drawFighter(ctx, f, time) {
  const def = f.def;
  const w = def.width;
  const h = def.height;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + (f.defId === 'gale' ? 2 : 0)) * 2 : 0;
  const top = f.y - h + bob;
  const cx = f.x;
  const dir = f.facing;
  const ko = f.state === 'ko';
  const flash = f.state === 'hitstun';

  ctx.save();
  if (ko) {
    // Down on the floor, flat.
    ctx.translate(cx, ARENA.floorY - 8);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = def.dark;
    roundRect(ctx, -w * 0.85, -16, w * 1.7, 26, 10);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(-w * 0.7, -14, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.arc(-w * 0.7, -14, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (flash) {
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  }

  const lean = f.state === 'walk' ? dir * 6 : f.state === 'dash' ? dir * 12 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const jumpLift = f.state === 'jump' ? 0 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, ARENA.floorY + 6, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx + lean, top + crouch + jumpLift);
  const attacking = f.state === 'attack';
  const punch = attacking && f.move !== 'special';
  const armOut = punch ? 1 : 0;

  // Back leg.
  ctx.fillStyle = def.dark;
  const legSwing = f.state === 'walk' ? Math.sin(time * 10) * 10 : 0;
  ctx.fillRect(-w * 0.32 - 4 + legSwing * 0.4, h * 0.52, 13, h * 0.48);
  // Front leg.
  ctx.fillStyle = def.dark;
  ctx.fillRect(w * 0.1 - 4 - legSwing * 0.4, h * 0.52, 13, h * 0.48);

  // Torso: Ember is broad, Gale is slim.
  ctx.fillStyle = def.skin;
  const torsoW = f.defId === 'ember' ? w * 0.92 : w * 0.72;
  roundRect(ctx, -torsoW / 2, h * 0.18, torsoW, h * 0.38, 10);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-torsoW / 2, h * 0.48, torsoW, 7);
  // Back arm.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-dir * w * 0.42 - 6, h * 0.22, 12, h * 0.3);
  // Front arm: extended while punching.
  ctx.fillStyle = def.skin;
  if (armOut) {
    const reach = f.move === 'heavy' ? 52 : 38;
    ctx.fillRect(dir > 0 ? w * 0.2 : -w * 0.2 - reach, h * 0.24, reach, 13);
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.arc(dir > 0 ? w * 0.2 + reach + 6 : -w * 0.2 - reach - 6, h * 0.3, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    ctx.fillRect(dir > 0 ? w * 0.28 : -w * 0.28 - 26, h * 0.2, 26, 12);
    ctx.fillStyle = def.light;
    ctx.fillRect(dir > 0 ? w * 0.28 + 20 : -w * 0.28 - 20, h * 0.2, 6, 26);
  } else {
    ctx.fillRect(dir > 0 ? w * 0.24 : -w * 0.24 - 12, h * 0.22, 12, h * 0.28);
  }
  // Head.
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(0, h * 0.09, 17, 0, Math.PI * 2); ctx.fill();
  // Ember's flame hair / Gale's scarf and headband.
  if (f.defId === 'ember') {
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-14, h * 0.09);
    ctx.quadraticCurveTo(-20, -h * 0.06, -6, -h * 0.1);
    ctx.quadraticCurveTo(0, -h * 0.2, 8, -h * 0.08);
    ctx.quadraticCurveTo(18, -h * 0.04, 13, h * 0.06);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = def.accent;
    ctx.fillRect(-17, h * 0.02, 34, 6);
    // Scarf trailing behind.
    const flutter = Math.sin(time * 6) * 4;
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.moveTo(-dir * 12, h * 0.14);
    ctx.lineTo(-dir * 34, h * 0.16 + flutter);
    ctx.lineTo(-dir * 30, h * 0.24 + flutter);
    ctx.lineTo(-dir * 10, h * 0.24);
    ctx.closePath(); ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1024';
  ctx.beginPath(); ctx.arc(dir * 7, h * 0.08, 3, 0, Math.PI * 2); ctx.fill();
  // Block guard shimmer.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(191,233,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dir * (w / 2 + 8), h * 0.42, 26, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = p.color;
  const dir = Math.sign(p.vx);
  ctx.beginPath();
  ctx.moveTo(p.x + dir * 22, p.y);
  ctx.lineTo(p.x - dir * 10, p.y - 10);
  ctx.lineTo(p.x - dir * 18, p.y);
  ctx.lineTo(p.x - dir * 10, p.y + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(p.x + dir * 8, p.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#3a1520';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Segment ticks.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10 - 1, y, 2, h);
  // Low-health pulse.
  if (frac < 0.25) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(Date.now() / 120);
    ctx.strokeStyle = '#ff2e2e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
  ctx.restore();
}

export function drawHud(ctx, match) {
  const { width: W } = VIEW;
  const [a, b] = match.fighters;
  ctx.save();
  ctx.fillStyle = PALETTE.hudBack;
  roundRect(ctx, 24, 18, W - 48, 74, 12);
  ctx.fill();
  // Names.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.p1;
  ctx.fillText(`${a.def.name}  ·  ${a.def.title}`, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.p2;
  ctx.fillText(`${b.def.title}  ·  ${b.def.name}`, W - 40, 44);
  // Health bars.
  healthBar(ctx, 40, 52, 480, 22, a.hp / a.def.hp, PALETTE.p1, false);
  healthBar(ctx, W - 520, 52, 480, 22, b.hp / b.def.hp, PALETTE.p2, true);
  // Round pips.
  for (let i = 0; i < ROUND.winsToTake; i++) {
    ctx.fillStyle = i < a.roundsWon ? PALETTE.p1 : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(560 - i * 26, 63, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? PALETTE.p2 : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(720 + i * 26, 63, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = match.timer <= 10 ? '#ff5a4e' : PALETTE.text;
  ctx.fillText(String(Math.ceil(match.timer)), 640, 72);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`ROUND ${match.round}`, 640, 38);
  ctx.restore();
}

export function drawBanner(ctx, lines, sub) {
  const { width: W, height: H } = VIEW;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.fillRect(0, H / 2 - 110, W, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,157,46,0.6)';
  ctx.shadowBlur = 30;
  ctx.fillText(lines, W / 2, H / 2 + 6);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(sub, W / 2, H / 2 + 52);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  const { width: W, height: H } = VIEW;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,18,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.sun;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,122,26,0.7)';
  ctx.shadowBlur = 36;
  ctx.fillText('EMBER CLASH', W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Two fighters. One dojo at dusk. Best of three rounds.', W / 2, 258);
  // Versus line.
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.p1;
  ctx.fillText('EMBER', W / 2 - 190, 330);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('VS', W / 2, 330);
  ctx.fillStyle = PALETTE.p2;
  ctx.fillText('GALE', W / 2 + 190, 330);
  // Controls.
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  const lines = [
    'P1 — A / D move · W jump · S block · F jab · G heavy · H special · double-tap A/D dash',
    'P2 — ← / → move · ↑ jump · ↓ block · , jab · . heavy · / special · double-tap ←/→ dash',
    'Jab is fast and short · Heavy is slow and long · Special throws a bolt across the stage',
    'First to take 2 rounds wins the match · M mute · R rematch',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 420 + i * 32));
  // Blinking prompt.
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER TO FIGHT', W / 2, 600);
  }
  ctx.restore();
}

export function drawMatchEnd(ctx, match) {
  const { width: W, height: H } = VIEW;
  const winner = match.fighters[match.winner];
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,18,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.shadowColor = winner.def.skin;
  ctx.shadowBlur = 34;
  ctx.fillText(`${winner.def.name} WINS!`, W / 2, 300);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${winner.def.title} takes the match ${winner.roundsWon}–${match.fighters[1 - match.winner].roundsWon}.`, W / 2, 352);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Press R for a rematch — same fighters, fresh rounds.', W / 2, 400);
  ctx.restore();
}
