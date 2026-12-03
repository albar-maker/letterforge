// LETTERFORGE — boot and the one loop. The world ticks once a frame while
// the round runs; the renderer repaints what is there. Screens: title,
// play, paused, over.
//
// ?seed=N fixes the rack, the golden letters and the riddles. ?shot=howto,
// ?shot=play, ?shot=riddle or ?shot=end stages that scene instead of running
// the loop and sets window.__shotReady for a screenshot.

import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const world = createWorld(createRandom(seed));
const renderer = createRenderer();
const audio = createAudio();

const muteButton = document.getElementById('mute');
const pauseButton = document.getElementById('pause');
const startButton = document.getElementById('start');
const againButton = document.getElementById('again');
const resumeButton = document.getElementById('resume');
const quitButton = document.getElementById('quit');
const forgeButton = document.getElementById('forge');
const shuffleButton = document.getElementById('shuffle');
const clearButton = document.getElementById('clear');

function syncMute() {
  muteButton.textContent = audio.isMuted() ? '🔇 Sound off' : '🔊 Sound on';
}

function togglePause() {
  const screen = world.state.screen;
  if (screen === 'play') world.state.screen = 'paused';
  else if (screen === 'paused') world.state.screen = 'play';
}

function runShot(name) {
  const scene = stageShot(name, world);
  if (scene.screen === 'over') renderer.renderOver(world.state, scene.board, scene.isNewBest);
  renderer.draw(world.state, { onTap: () => {} });
  requestAnimationFrame(() => {
    if (scene.screen === 'over') renderer.renderOver(world.state, scene.board, scene.isNewBest);
    renderer.draw(world.state, { onTap: () => {} });
    window.__shotReady = true;
  });
}

function runGame() {
  let best = world.readBest();
  let lastTickSecond = -1;
  let last = performance.now();

  function endGame() {
    const isNewBest = world.state.score > best;
    if (isNewBest) {
      best = world.state.score;
      world.saveBest();
    }
    const board = world.saveBoard();
    renderer.renderOver(world.state, board, isNewBest);
    audio.over();
  }

  function startGame() {
    audio.unlock();
    world.start();
    last = performance.now();
    lastTickSecond = -1;
    audio.forge();
  }

  function submitCurrent() {
    if (world.state.screen !== 'play') return;
    const result = world.submit();
    if (result.ok) {
      if (result.perfect) audio.perfect();
      else if (result.riddleSolved) audio.riddle();
      else if (result.leveled) audio.level();
      else audio.forge();
    } else {
      audio.error();
    }
  }

  createInput({
    onLetter(ch) {
      if (world.state.screen !== 'play') return;
      audio.unlock();
      if (world.typeLetter(ch)) audio.tile();
    },
    onBackspace() {
      if (world.state.screen !== 'play') return;
      const current = world.state.current;
      if (current.length > 0) {
        current.pop();
        audio.click();
      }
    },
    onConfirm() {
      audio.unlock();
      const screen = world.state.screen;
      if (screen === 'title' || screen === 'over') startGame();
      else if (screen === 'paused') world.state.screen = 'play';
      else submitCurrent();
    },
    onEscape() {
      togglePause();
    },
    onSpace() {
      const screen = world.state.screen;
      if (screen === 'title' || screen === 'over') startGame();
    },
  });

  muteButton.addEventListener('click', () => {
    audio.unlock();
    audio.toggleMute();
    syncMute();
  });
  pauseButton.addEventListener('click', () => {
    audio.unlock();
    togglePause();
  });
  startButton.addEventListener('click', startGame);
  againButton.addEventListener('click', startGame);
  resumeButton.addEventListener('click', () => {
    world.state.screen = 'play';
  });
  quitButton.addEventListener('click', () => {
    world.state.screen = 'title';
    world.reset();
  });
  forgeButton.addEventListener('click', submitCurrent);
  shuffleButton.addEventListener('click', () => {
    if (world.state.screen !== 'play') return;
    world.shuffleRack();
    audio.click();
  });
  clearButton.addEventListener('click', () => {
    world.clearCurrent();
    audio.click();
  });

  syncMute();
  document.getElementById('best').textContent = String(best);

  // Leaving the tab pauses a running round rather than letting time run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.screen === 'play') world.state.screen = 'paused';
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (world.state.screen === 'play') {
      const event = world.tick(dt);
      const second = Math.ceil(world.state.timeLeft);
      if (second !== lastTickSecond) {
        lastTickSecond = second;
        if (second <= 5 && second > 0) audio.tick();
      }
      if (event === 'over') endGame();
    }
    renderer.draw(world.state, {
      onTap(index) {
        if (world.state.screen !== 'play') return;
        audio.unlock();
        if (world.tapTile(index)) audio.tile();
      },
    });
    document.getElementById('best').textContent = String(Math.max(best, world.state.score));
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
