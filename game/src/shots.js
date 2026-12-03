// The screenshot scenes behind ?shot=howto|play|riddle|end. Each one plays
// the real rules forward from a fresh world with a fixed seed, steered by a
// simple autopilot (find the longest word the rack can build, preferring one
// that keeps the chain alive), so the frame is what a real round looks like
// and the same seed always gives the same frame.

import { WORDS } from './words.js';
import { buildableFrom } from './world.js';

/** The longest word this rack can build; chain starters first, then longest. */
function autopilotWord(state, preferChain) {
  const letters = state.rack.map((t) => (t.wild ? '★' : t.ch));
  let best = null;
  for (const word of WORDS) {
    if (state.foundSet.has(word)) continue;
    if (!buildableFrom(word, letters)) continue;
    const chains = preferChain && state.lastWord !== '' && word[0] === state.lastWord[state.lastWord.length - 1];
    const score = word.length * 10 + (chains ? 100 : 0);
    if (best === null || score > best.score) best = { word, score };
  }
  return best === null ? null : best.word;
}

/** Type a word onto the rack through the world's own input, then forge it. */
function playWord(world, word) {
  for (const ch of word) {
    if (!world.typeLetter(ch)) {
      world.clearCurrent();
      return false;
    }
  }
  const result = world.submit();
  if (!result.ok) world.clearCurrent();
  return result.ok;
}

/**
 * Drive `world` to the named scene and return the screen to show, the
 * leaderboard to paint and whether the round set a new best.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.start();
  if (name === 'howto') {
    state.screen = 'title';
    return { screen: 'title', board: world.readBoard(), isNewBest: false };
  }

  // Play a real round forward: forge words until the score passes the mark
  // (or the rack runs dry), ticking the clock as a player would.
  const target = name === 'end' ? 900 : 520;
  let guard = 0;
  while (state.score < target && guard < 400) {
    guard += 1;
    const word = autopilotWord(state, true);
    if (word === null) break;
    if (!playWord(world, word)) break;
    world.tick(1.5);
    if (state.screen !== 'play') break;
  }

  if (name === 'riddle') {
    // Keep playing until a riddle card is on the table, then stop: the rack
    // still holds the answer's letters, so the frame is honest.
    guard = 0;
    while (state.riddle === null && guard < 400) {
      guard += 1;
      world.tick(1);
      if (state.screen !== 'play') break;
    }
    state.timeLeft = 34;
    return { screen: 'play', board: world.readBoard(), isNewBest: false };
  }

  if (name === 'end') {
    // Run the clock out with the autopilot still forging, as a real round ends.
    guard = 0;
    while (state.screen === 'play' && guard < 2000) {
      guard += 1;
      const word = autopilotWord(state, true);
      if (word !== null) playWord(world, word);
      world.tick(1);
    }
    if (state.screen === 'play') world.finish();
    return { screen: 'over', board: world.saveBoard(), isNewBest: true };
  }

  // The plain play scene: a round in full swing.
  state.timeLeft = 38;
  return { screen: 'play', board: world.readBoard(), isNewBest: false };
}
