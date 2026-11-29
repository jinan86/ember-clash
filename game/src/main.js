// Ember Clash — wiring: the fixed-step loop, screens, sound triggers and the
// deterministic screenshot mode (?shot=start|play|special|end&seed=N).
// One job: run the match and draw it, sixty steps a second.
import { VIEW } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeMatch } from './match.js';
import { drawStage, drawFighter, drawProjectile, drawHud, drawBanner, drawTitle, drawMatchEnd } from './render.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const input = makeInput();
const audio = makeAudio();
const game = { screen: 'title', api: makeMatch(seed) };
game.match = game.api.match;

let muted = false;
let emberClock = 0;

function startMatch() {
  game.api = makeMatch(seed);
  game.match = game.api.match;
  game.screen = 'match';
  audio.unlock();
  audio.bell();
}

function playEvents(events) {
  for (const e of events) {
    if (e === 'jab' || e === 'heavy') audio.whiff();
    else if (e === 'special') audio.special();
    else if (e === 'jump') audio.jump();
    else if (e === 'dash') audio.dash();
    else if (e === 'hit') audio.hit();
    else if (e === 'blocked') audio.block();
    else if (e === 'ko') audio.ko();
    else if (e === 'timeout') audio.bell();
  }
}

// Mute (M) and rematch (R) live outside the per-player intents.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') muted = audio.toggleMute();
  if (event.code === 'KeyR' && game.screen === 'match' && game.match.screen === 'matchEnd') startMatch();
  if ((event.code === 'Enter' || event.code === 'Space') && game.screen === 'title') startMatch();
});
canvas.addEventListener('pointerdown', () => {
  if (game.screen === 'title') startMatch();
});

function render(time) {
  const { match, fx } = game.api;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const shake = fx.shakeOffset();
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, time);
  for (const f of match.fighters) drawFighter(ctx, f, time);
  for (const p of match.projectiles) drawProjectile(ctx, p);
  fx.draw(ctx);
  ctx.restore();
  if (game.screen === 'match') {
    drawHud(ctx, match);
    if (match.screen === 'intro') drawBanner(ctx, `ROUND ${match.round}`, 'First to take 2 rounds wins');
    else if (match.screen === 'roundEnd') {
      const winner = match.fighters[match.roundWinner];
      const text = match.endReason === 'KO' ? 'K.O.!' : 'TIME UP!';
      drawBanner(ctx, text, `${winner.def.name} takes round ${match.round}`);
    } else if (match.screen === 'matchEnd') drawMatchEnd(ctx, match);
  }
  if (game.screen === 'title') {
    drawTitle(ctx, time);
  }
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fx.flash * 0.55})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Status line for screen readers.
  const status = document.getElementById('status');
  if (status) {
    const [a, b] = match.fighters;
    status.textContent = game.screen === 'title'
      ? 'Ember Clash title screen. Press Enter to fight.'
      : `${a.def.name} ${a.hp} health, ${b.def.name} ${b.hp} health, round ${match.round}, ${Math.ceil(match.timer)} seconds left.`;
  }
}

function stepFrame(time) {
  const intents = input.poll();
  if (game.screen === 'match') {
    if (game.match.screen === 'intro' && game.match.screenTime === 0) {
      // The bell already rang on start; play the round cue once per round.
      audio.round();
    }
    const events = game.api.step(STEP, [intents.p1, intents.p2]);
    playEvents(events);
    emberClock += STEP;
    if (emberClock > 0.14) {
      emberClock = 0;
      game.api.fx.ember(80 + Math.random() * 1120, 690);
    }
  }
}

// Debug hook for automated playtests (read-only state, no gameplay effect).
window.__ember = {
  get screen() { return game.screen; },
  get match() { return game.match; },
  start: startMatch,
};

if (shot) {
  // Deterministic screenshot mode: no animation loop, one rendered frame.
  applyShot(game, shot, seed);
  game.screen = 'match';
  // Let the ambient embers drift in before the frame is taken.
  for (let i = 0; i < 24; i++) game.api.fx.ember(80 + (i * 47) % 1120, 640 + (i % 5) * 10);
  game.api.fx.step(0.9);
  render(2.5);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      acc -= STEP;
      guard += 1;
      stepFrame(now / 1000);
    }
    if (guard === 5) acc = 0;
    render(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
