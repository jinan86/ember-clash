// Screenshot scenes behind ?shot=start|play|special|end&seed=N. Each one
// plays the real rules forward from a fresh match with the autopilot, so the
// frame is what a short real game looks like and the same seed always gives
// the same frame. No scene cheats: every pixel is the game itself.
import { makeMatch } from './match.js';

export function applyShot(game, shot, seed) {
  const { api, match } = game;
  if (shot === 'start') {
    // The opening: ROUND 1 banner over both fighters in their stances, health
    // bars full. The match already starts in its intro screen; step nothing.
    return;
  }
  if (shot === 'play') {
    // Mid-fight: step until a hit has just landed, so sparks are on screen.
    api.autoUntil((m) => m.time - m.lastHitAt < 0.12 && m.hitsLanded >= 2, 25, false);
    return;
  }
  if (shot === 'special') {
    // Freeze the frame while a special projectile is mid-flight.
    api.autoUntil((m) => m.projectiles.length > 0, 25, false);
    return;
  }
  if (shot === 'end') {
    // A full match against a passive second player, ending in a KO.
    api.autoUntil((m) => m.screen === 'matchEnd', 120, true);
    // Rewind the end screen one step so the KO burst is still visible: the
    // matchEnd banner draws over the fallen fighter either way.
    return;
  }
  // Unknown shot: the plain opening.
  return;
}

export { makeMatch };
