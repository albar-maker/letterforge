// LETTERFORGE — paints the world into the DOM. The page holds one static
// skeleton (index.html); this file only writes text, classes and lists into
// it, so a repaint is cheap and the screenshots read exactly what a player
// sees. Screens: title (how to play), play, paused, over.

import { MAX_WORD, MIN_WORD } from './config.js';

const $ = (id) => document.getElementById(id);

export function createRenderer() {
  const els = {
    score: $('score'),
    best: $('best'),
    level: $('level'),
    timeText: $('time-text'),
    timeFill: $('time-fill'),
    chain: $('chain'),
    chainMult: $('chain-mult'),
    riddle: $('riddle'),
    riddleClue: $('riddle-clue'),
    riddleTime: $('riddle-time'),
    word: $('word'),
    wordHint: $('word-hint'),
    rack: $('rack'),
    found: $('found'),
    foundCount: $('found-count'),
    message: $('message'),
    statWords: $('stat-words'),
    statBest: $('stat-best'),
    statAcc: $('stat-acc'),
    title: $('screen-title'),
    paused: $('screen-paused'),
    over: $('screen-over'),
    finalScore: $('final-score'),
    finalGrade: $('final-grade'),
    finalWords: $('final-words'),
    finalBest: $('final-best'),
    finalChain: $('final-chain'),
    finalAcc: $('final-acc'),
    missed: $('missed'),
    board: $('board'),
    newBest: $('new-best'),
    status: $('status'),
  };

  let lastScreen = '';
  let lastRackKey = '';

  function show(screen) {
    els.title.classList.toggle('hidden', screen !== 'title');
    els.paused.classList.toggle('hidden', screen !== 'paused');
    els.over.classList.toggle('hidden', screen !== 'over');
    lastScreen = screen;
  }

  function renderRack(state, onTap) {
    const key = state.rack.map((t) => `${t.ch}${t.golden ? 'g' : ''}${t.wild ? 'w' : ''}${t.used ? 'u' : ''}`).join('|')
      + '#' + state.current.join(',');
    if (key === lastRackKey) return;
    lastRackKey = key;
    els.rack.innerHTML = '';
    state.rack.forEach((tile, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tile'
        + (tile.golden ? ' golden' : '')
        + (tile.wild ? ' wild' : '')
        + (tile.used ? ' used' : '')
        + (state.current.some((e) => e.i === i) ? ' picked' : '');
      button.textContent = tile.wild ? '★' : tile.ch;
      button.setAttribute('aria-label', tile.wild ? 'Wild tile, any letter' : `Letter ${tile.ch}${tile.golden ? ', golden, double points' : ''}`);
      button.disabled = tile.used || state.screen !== 'play';
      button.addEventListener('click', () => onTap(i));
      els.rack.appendChild(button);
    });
  }

  function renderFound(state) {
    if (els.found.dataset.count === String(state.found.length)) return;
    els.found.dataset.count = String(state.found.length);
    els.found.innerHTML = '';
    for (const entry of state.found.slice(0, 14)) {
      const li = document.createElement('li');
      const word = document.createElement('b');
      word.textContent = entry.word;
      const pts = document.createElement('span');
      pts.textContent = `+${entry.points}${entry.chain > 1 ? `  ×${Math.min(entry.chain, 5)}` : ''}`;
      li.append(word, pts);
      els.found.appendChild(li);
    }
    els.foundCount.textContent = String(state.found.length);
  }

  function renderBoard(board) {
    els.board.innerHTML = '';
    if (board.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No rounds yet — be the first name on this board!';
      els.board.appendChild(li);
      return;
    }
    board.forEach((row, i) => {
      const li = document.createElement('li');
      const rank = document.createElement('b');
      rank.textContent = `#${i + 1}`;
      const score = document.createElement('span');
      score.textContent = `${row.score} pts · ${row.words} words · best ${row.best}`;
      const date = document.createElement('span');
      date.className = 'dim';
      date.textContent = row.date;
      li.append(rank, score, date);
      els.board.appendChild(li);
    });
  }

  function renderOver(state, board, isNewBest) {
    els.finalScore.textContent = String(state.score);
    els.finalGrade.textContent = state.grade;
    els.finalGrade.className = `grade grade-${state.grade}`;
    els.finalWords.textContent = String(state.found.length);
    els.finalBest.textContent = state.bestWord || '—';
    els.finalChain.textContent = `×${Math.min(Math.max(state.bestChain, 1), 5)}`;
    els.finalAcc.textContent = state.attempts === 0 ? '—' : `${Math.round((100 * state.hits) / state.attempts)}%`;
    els.newBest.classList.toggle('hidden', !isNewBest);
    els.missed.innerHTML = '';
    if (state.missed.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Nothing missed — you squeezed the rack dry!';
      els.missed.appendChild(li);
    } else {
      for (const word of state.missed) {
        const li = document.createElement('li');
        li.textContent = word;
        els.missed.appendChild(li);
      }
    }
    renderBoard(board);
  }

  function draw(state, callbacks) {
    if (state.screen !== lastScreen) show(state.screen);
    els.score.textContent = String(state.score);
    els.level.textContent = String(state.level);
    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    els.timeText.textContent = `${seconds}s`;
    els.timeFill.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / 60) * 100))}%`;
    els.timeFill.classList.toggle('low', state.timeLeft <= 10);
    const chained = state.chain > 0;
    els.chain.textContent = chained
      ? `Chain: ${state.lastWord} → next word starts with ${state.chainLetter}`
      : 'Chain: forge a word, then start the next with its last letter!';
    els.chainMult.textContent = chained ? `×${Math.min(state.chain, 5)}` : '×1';
    els.chainMult.classList.toggle('hot', state.chain >= 3);

    if (state.riddle) {
      els.riddle.classList.remove('hidden');
      els.riddleClue.textContent = state.riddle.clue;
      els.riddleTime.textContent = `${Math.ceil(state.riddle.left)}s`;
    } else {
      els.riddle.classList.add('hidden');
    }

    const word = state.current.map((e) => e.ch).join('');
    els.word.textContent = word || '—';
    els.word.classList.toggle('empty', word === '');
    const slots = '·'.repeat(Math.max(0, MAX_WORD - word.length));
    els.wordHint.textContent = word.length < MIN_WORD
      ? `Type or tap letters — ${MIN_WORD} to ${MAX_WORD} letters ${slots}`
      : `Enter to forge ${slots}`;
    els.wordHint.classList.toggle('ready', word.length >= MIN_WORD);

    renderRack(state, callbacks.onTap);
    renderFound(state);

    els.message.textContent = state.message.text;
    els.message.className = `message ${state.message.kind}`;
    els.statWords.textContent = String(state.found.length);
    els.statBest.textContent = state.bestWord || '—';
    els.statAcc.textContent = state.attempts === 0 ? '—' : `${Math.round((100 * state.hits) / state.attempts)}%`;
    els.status.textContent = state.screen === 'play'
      ? `Score ${state.score}, ${seconds} seconds left, ${state.found.length} words forged.`
      : state.screen;
  }

  return { draw, renderOver, show };
}
