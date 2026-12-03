// LETTERFORGE — the round itself: rack, timer, chain, riddles, scoring.
// Pure logic, no DOM: render.js paints whatever this holds, shots.js drives
// it with an autopilot, and main.js ticks it once a frame.

import {
  GOLDEN_LETTER_POINTS,
  LEADERBOARD_SIZE,
  LEVEL_UP_SECONDS,
  MAX_CHAIN,
  MAX_LEVEL,
  MAX_WORD,
  MIN_WORD,
  PERFECT_FORGE_POINTS,
  PERFECT_FORGE_SECONDS,
  POINTS_PER_LEVEL,
  RACK_SIZE,
  RARE_LETTERS,
  RARE_LEVEL,
  RIDDLE_EVERY_SECONDS,
  RIDDLE_LIFETIME_SECONDS,
  RIDDLE_POINTS,
  RIDDLE_SECONDS,
  START_SECONDS,
  WILD_AT_SECONDS_LEFT,
  WORD_BASE,
  LETTER_BAG,
} from './config.js';
import { RIDDLES, WORDS, WORD_SET } from './words.js';

const VOWELS = 'AEIOU';
const RARE_SET = 'JQXZ';
const WILD = '★';

/** Points for a word of `length` at chain multiplier `mult`, before bonuses. */
export function wordPoints(length, mult) {
  return length * length * WORD_BASE * mult;
}

/** Grade for a final score, shown on the game-over screen. */
export function gradeFor(score) {
  if (score >= 1500) return 'S';
  if (score >= 1000) return 'A';
  if (score >= 600) return 'B';
  if (score >= 300) return 'C';
  return 'D';
}

/** Can `word` be built from these rack letters (a wild ★ stands for any)? */
export function buildableFrom(word, letters) {
  const pool = letters.slice();
  for (const ch of word) {
    const at = pool.indexOf(ch);
    if (at !== -1) {
      pool.splice(at, 1);
      continue;
    }
    const wild = pool.indexOf(WILD);
    if (wild !== -1) {
      pool.splice(wild, 1);
      continue;
    }
    return false;
  }
  return true;
}

/** The best words a rack can still build, longest first (for "words missed"). */
export function bestBuildable(letters, found, limit) {
  const out = [];
  for (const word of WORDS) {
    if (found.has(word)) continue;
    if (buildableFrom(word, letters)) out.push(word);
  }
  out.sort((a, b) => b.length - a.length || a.localeCompare(b));
  return out.slice(0, limit);
}

export function createWorld(random) {
  const state = {
    screen: 'title',
    score: 0,
    level: 1,
    chain: 0,
    chainLetter: '',
    lastWord: '',
    timeLeft: START_SECONDS,
    elapsed: 0,
    rack: [],
    current: [],
    found: [],
    foundSet: new Set(),
    attempts: 0,
    hits: 0,
    bestWord: '',
    bestChain: 0,
    perfects: 0,
    riddlesSolved: 0,
    riddle: null,
    riddleUsed: new Set(),
    nextRiddleAt: RIDDLE_EVERY_SECONDS,
    wildGiven: false,
    message: { text: 'Forge your first word!', kind: 'info' },
    messageAt: 0,
    grade: 'D',
    missed: [],
    over: false,
  };

  /** One fresh letter from the bag; rare letters join at higher levels, but a
   * rack never holds more than two of them, so it can never go dead. */
  function drawLetter(letters) {
    const bag = state.level >= RARE_LEVEL ? LETTER_BAG + RARE_LETTERS : LETTER_BAG;
    let ch = bag[random.int(bag.length)];
    const rares = letters.filter((c) => RARE_SET.includes(c)).length;
    if (rares >= 2 && RARE_SET.includes(ch)) {
      const common = 'AAAAAAAAAEEEEEEEEEIIIIOOOOUUUUHHHLLLNNNRRRSSSSTTT';
      ch = common[random.int(common.length)];
    }
    // ...and never more than four vowels on a rack: a vowel glut is dead too.
    const vowels = letters.filter((c) => VOWELS.includes(c)).length;
    if (vowels >= 4 && VOWELS.includes(ch)) {
      const cons = 'BCDFGHJKLMNPRSTVWXYZ';
      ch = cons[random.int(cons.length)];
    }
    return ch;
  }

  /** A rack is never left dead: if no word in the book can be built from it,
   * swap the rarest tile for a fresh letter until one can (a few tries at
   * most — the book is wide and the rack is seven letters). `protect` names
   * letters that must stay put, such as a live riddle's answer. */
  function ensurePlayable(protect = '') {
    const need = {};
    for (const ch of protect) need[ch] = (need[ch] || 0) + 1;
    let guard = 0;
    while (bestBuildable(rackLetters(), state.foundSet, 1).length === 0 && guard < 12) {
      guard += 1;
      const have = {};
      for (const t of state.rack) have[t.ch] = (have[t.ch] || 0) + 1;
      const candidates = state.rack
        .map((t, i) => i)
        .filter((i) => !state.rack[i].wild && !state.rack[i].golden
          && (have[state.rack[i].ch] || 0) > (need[state.rack[i].ch] || 0))
        // Rarest consonant first; vowels last, so a fix never eats a vowel.
        .sort((a, b) => {
          const score = (t) => (RARE_SET.includes(t.ch) ? 0 : VOWELS.includes(t.ch) ? 2 : 1);
          return score(state.rack[a]) - score(state.rack[b]);
        });
      if (candidates.length === 0) return;
      // A vowel glut is fixed by swapping a vowel for a consonant; anything
      // else by swapping the rarest tile for a fresh letter.
      const rackVowels = state.rack.filter((t) => !t.wild && VOWELS.includes(t.ch)).length;
      let at;
      if (rackVowels >= 4) {
        const vowelTiles = candidates.filter((i) => VOWELS.includes(state.rack[i].ch));
        at = vowelTiles.length > 0 ? vowelTiles[0] : candidates[0];
        const cons = 'BCDFGHJKLMNPRSTVWXYZ';
        state.rack[at].ch = cons[random.int(cons.length)];
      } else {
        at = candidates[0];
        state.rack[at].ch = drawLetter(state.rack.map((t) => t.ch));
      }
      state.rack[at].used = false;
    }
  }

  /** Deal a fresh rack: 7 letters, always at least two vowels, one golden. */
  function dealRack() {
    const letters = [];
    for (let i = 0; i < RACK_SIZE; i += 1) letters.push(drawLetter(letters));
    let vowels = letters.filter((ch) => VOWELS.includes(ch)).length;
    let guard = 0;
    while (vowels < 2 && guard < 20) {
      const at = random.int(RACK_SIZE);
      if (!VOWELS.includes(letters[at])) {
        letters[at] = VOWELS[random.int(VOWELS.length)];
        vowels += 1;
      }
      guard += 1;
    }
    state.rack = letters.map((ch) => ({ ch, golden: false, wild: false, used: false }));
    state.rack[random.int(RACK_SIZE)].golden = true;
    ensurePlayable();
  }

  /** Replace every consumed tile with a fresh letter; keep one golden tile
   * and always at least two vowels, so the rack can never go dead. */
  function refillRack() {
    for (const tile of state.rack) {
      if (tile.used) {
        tile.ch = drawLetter(state.rack.map((t) => t.ch));
        tile.golden = false;
        tile.wild = false;
        tile.used = false;
      }
    }
    let vowels = state.rack.filter((t) => !t.wild && VOWELS.includes(t.ch)).length;
    let guard = 0;
    while (vowels < 2 && guard < 20) {
      const at = random.int(RACK_SIZE);
      const tile = state.rack[at];
      if (!tile.wild && !VOWELS.includes(tile.ch) && !tile.golden) {
        tile.ch = VOWELS[random.int(VOWELS.length)];
        vowels += 1;
      }
      guard += 1;
    }
    if (!state.rack.some((t) => t.golden)) {
      state.rack[random.int(RACK_SIZE)].golden = true;
    }
    ensurePlayable();
  }

  /** The letters currently on the rack, as plain characters. */
  function rackLetters() {
    return state.rack.map((t) => (t.wild ? WILD : t.ch));
  }

  /** Make sure the rack can build `answer`, swapping in missing letters.
   * Only a surplus tile is ever swapped out — a letter the answer still
   * needs is never the victim, or the swap would unbuild the answer it
   * was meant to make possible. */
  function ensureBuildable(answer) {
    const letters = rackLetters();
    const need = {};
    for (const ch of answer) need[ch] = (need[ch] || 0) + 1;
    const have = {};
    for (const ch of letters) {
      if (ch === WILD) continue;
      have[ch] = (have[ch] || 0) + 1;
    }
    // A wild tile already covers one missing letter, whichever it is.
    let wildLeft = letters.filter((c) => c === WILD).length;
    const missing = [];
    for (const [ch, n] of Object.entries(need)) {
      const short = n - (have[ch] || 0);
      if (short <= 0) continue;
      const covered = Math.min(short, wildLeft);
      wildLeft -= covered;
      for (let i = 0; i < short - covered; i += 1) missing.push(ch);
    }
    if (missing.length === 0) return;
    for (const ch of missing) {
      // Surplus tiles first (consonants before vowels, so vowels survive);
      // as a last resort any tile that is not wild or currently picked.
      const surplus = state.rack
        .map((t, i) => i)
        .filter((i) => {
          const t = state.rack[i];
          if (t.wild || state.current.some((e) => e.i === i)) return false;
          return (have[t.ch] || 0) > (need[t.ch] || 0);
        })
        .sort((a, b) => {
          const score = (t) => (VOWELS.includes(t.ch) ? 1 : 0);
          return score(state.rack[a]) - score(state.rack[b]);
        });
      let at = surplus.find((i) => VOWELS.includes(ch) || !VOWELS.includes(state.rack[i].ch))
        ?? surplus[0];
      if (at === undefined) {
        const fallback = state.rack
          .map((t, i) => i)
          .filter((i) => !state.rack[i].wild && !state.current.some((e) => e.i === i));
        at = fallback[0];
      }
      if (at === undefined) return;
      have[state.rack[at].ch] = (have[state.rack[at].ch] || 0) - 1;
      state.rack[at] = { ch, golden: false, wild: false, used: false };
      have[ch] = (have[ch] || 0) + 1;
    }
  }

  /** Deal a riddle card the player has not seen yet this round. */
  function spawnRiddle() {
    const fresh = RIDDLES.filter((r) => !state.riddleUsed.has(r.answer));
    const pick = fresh.length > 0 ? fresh[random.int(fresh.length)] : RIDDLES[random.int(RIDDLES.length)];
    state.riddleUsed.add(pick.answer);
    ensureBuildable(pick.answer);
    state.riddle = { clue: pick.clue, answer: pick.answer, left: RIDDLE_LIFETIME_SECONDS };
    ensurePlayable(pick.answer);
    state.message = { text: 'A riddle card appears — solve it for bonus time!', kind: 'riddle' };
    state.messageAt = state.elapsed;
    return true;
  }

  function levelUp() {
    const level = Math.min(MAX_LEVEL, Math.floor(state.score / POINTS_PER_LEVEL) + 1);
    if (level > state.level) {
      state.level = level;
      state.timeLeft += LEVEL_UP_SECONDS;
      state.message = { text: `Level ${level}! +${LEVEL_UP_SECONDS}s — rarer letters join the forge.`, kind: 'level' };
      state.messageAt = state.elapsed;
      return true;
    }
    return false;
  }

  function setMessage(text, kind) {
    state.message = { text, kind };
    state.messageAt = state.elapsed;
  }

  function reset() {
    state.screen = 'title';
    state.score = 0;
    state.level = 1;
    state.chain = 0;
    state.chainLetter = '';
    state.lastWord = '';
    state.timeLeft = START_SECONDS;
    state.elapsed = 0;
    state.current = [];
    state.found = [];
    state.foundSet = new Set();
    state.attempts = 0;
    state.hits = 0;
    state.bestWord = '';
    state.bestChain = 0;
    state.perfects = 0;
    state.riddlesSolved = 0;
    state.riddle = null;
    state.riddleUsed = new Set();
    state.nextRiddleAt = RIDDLE_EVERY_SECONDS;
    state.wildGiven = false;
    state.over = false;
    state.grade = 'D';
    state.missed = [];
    dealRack();
    setMessage('Forge your first word!', 'info');
  }

  function start() {
    reset();
    state.screen = 'play';
  }

  /** The word the player has tapped or typed so far, from the rack. */
  function currentWord() {
    return state.current.map((e) => e.ch).join('');
  }

  /** Resolve a pattern holding unresolved wild ★ tiles against the wordbook:
   * the first word (the book is sorted) that fits the pattern, or null. */
  function resolveWild(pattern) {
    if (!pattern.includes(WILD)) return pattern;
    for (const word of WORDS) {
      if (word.length !== pattern.length) continue;
      let fits = true;
      for (let i = 0; i < word.length; i += 1) {
        if (pattern[i] !== WILD && pattern[i] !== word[i]) {
          fits = false;
          break;
        }
      }
      if (fits) return word;
    }
    return null;
  }

  /** Tap a rack tile: add its letter, or take it back off if already picked.
   * A wild ★ tapped on its own stays unresolved ('★') until the forge
   * resolves it against the wordbook; a typed letter names what it stands for. */
  function tapTile(index) {
    if (state.screen !== 'play') return false;
    const at = state.current.findIndex((e) => e.i === index);
    if (at !== -1) {
      state.current.splice(at, 1);
      return true;
    }
    if (state.current.length >= MAX_WORD) return false;
    if (state.rack[index].used) return false;
    state.current.push({ i: index, ch: state.rack[index].wild ? WILD : state.rack[index].ch });
    return true;
  }

  /** Type a letter: pick the first free rack tile holding it (or the wild,
   * which then stands for exactly the letter typed). */
  function typeLetter(ch) {
    if (state.screen !== 'play') return false;
    if (state.current.length >= MAX_WORD) return false;
    const letters = rackLetters();
    for (let i = 0; i < letters.length; i += 1) {
      if (state.current.some((e) => e.i === i) || state.rack[i].used) continue;
      if (letters[i] === ch) {
        state.current.push({ i, ch });
        return true;
      }
    }
    for (let i = 0; i < letters.length; i += 1) {
      if (state.current.some((e) => e.i === i) || state.rack[i].used) continue;
      if (letters[i] === WILD) {
        state.current.push({ i, ch });
        return true;
      }
    }
    return false;
  }

  function clearCurrent() {
    state.current = [];
  }

  function shuffleRack() {
    state.rack = random.shuffle(state.rack);
    state.current = [];
    return true;
  }

  /** Forge the current word. Returns what happened, for sound and feedback. */
  function submit() {
    const pattern = currentWord();
    state.attempts += 1;
    if (pattern.length < MIN_WORD) {
      setMessage(`Too short — words need at least ${MIN_WORD} letters.`, 'bad');
      return { ok: false, reason: 'short' };
    }
    const word = resolveWild(pattern);
    if (word === null || !WORD_SET.has(word)) {
      setMessage(`"${pattern}" is not in the wordbook. Try another!`, 'bad');
      return { ok: false, reason: 'unknown' };
    }
    if (state.foundSet.has(word)) {
      setMessage(`"${word}" is already forged — find a fresh one!`, 'bad');
      return { ok: false, reason: 'repeat' };
    }
    const letters = rackLetters();
    if (!buildableFrom(word, letters)) {
      setMessage(`Those letters are not on your rack.`, 'bad');
      return { ok: false, reason: 'rack' };
    }

    const chained = state.lastWord !== '' && word[0] === state.lastWord[state.lastWord.length - 1];
    state.chain = chained ? state.chain + 1 : 1;
    state.bestChain = Math.max(state.bestChain, state.chain);
    const mult = Math.min(state.chain, MAX_CHAIN);
    let points = wordPoints(word.length, mult);
    const goldenUsed = state.current.filter((e) => state.rack[e.i].golden).length;
    points += goldenUsed * GOLDEN_LETTER_POINTS;
    const perfect = state.current.length === RACK_SIZE;
    if (perfect) {
      points += PERFECT_FORGE_POINTS;
      state.timeLeft += PERFECT_FORGE_SECONDS;
      state.perfects += 1;
    }
    const riddleSolved = state.riddle !== null && word === state.riddle.answer;
    if (riddleSolved) {
      points += RIDDLE_POINTS;
      state.timeLeft += RIDDLE_SECONDS;
      state.riddlesSolved += 1;
      state.riddle = null;
    }

    state.score += points;
    state.hits += 1;
    state.foundSet.add(word);
    state.found.unshift({ word, points, chain: state.chain });
    if (word.length > state.bestWord.length) state.bestWord = word;
    state.lastWord = word;
    state.chainLetter = word[word.length - 1];
    for (const e of state.current) state.rack[e.i].used = true;
    state.current = [];
    refillRack();
    const leveled = levelUp();
    if (riddleSolved) {
      setMessage(`Riddle solved! +${RIDDLE_POINTS} and +${RIDDLE_SECONDS}s.`, 'riddle');
    } else if (perfect) {
      setMessage(`PERFECT FORGE! All 7 tiles — +${PERFECT_FORGE_POINTS} and +${PERFECT_FORGE_SECONDS}s!`, 'perfect');
    } else if (chained && mult > 1) {
      setMessage(`"${word}" forged — chain ×${mult}! +${points}`, 'good');
    } else if (!leveled) {
      setMessage(`"${word}" forged! +${points}`, 'good');
    }
    return { ok: true, word, points, chain: state.chain, mult, perfect, riddleSolved, leveled };
  }

  /** Advance the clock; spawn and expire riddles; end the round at zero. */
  function tick(dt) {
    if (state.screen !== 'play') return null;
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (!state.wildGiven && state.timeLeft <= WILD_AT_SECONDS_LEFT) {
      state.wildGiven = true;
      // The wild replaces a consonant when one is free, never a vowel.
      const plain = state.rack.map((t, i) => i).filter((i) => !state.rack[i].golden);
      plain.sort((a, b) => {
        const score = (t) => (VOWELS.includes(t.ch) ? 1 : 0);
        return score(state.rack[a]) - score(state.rack[b]);
      });
      const at = plain.length > 0 ? plain[0] : random.int(RACK_SIZE);
      state.rack[at] = { ch: WILD, golden: false, wild: true, used: false };
      setMessage('A wild ★ tile joins the rack — it stands for any letter!', 'wild');
    }
    if (state.elapsed >= state.nextRiddleAt && state.riddle === null) {
      spawnRiddle();
      state.nextRiddleAt = state.elapsed + RIDDLE_EVERY_SECONDS;
    }
    if (state.riddle !== null) {
      state.riddle.left -= dt;
      if (state.riddle.left <= 0) {
        state.riddle = null;
        state.nextRiddleAt = state.elapsed + RIDDLE_EVERY_SECONDS;
        setMessage('The riddle faded away unanswered.', 'info');
      } else if (!buildableFrom(state.riddle.answer, rackLetters())) {
        // Forging other words can eat the answer's letters: the card then
        // fades honestly instead of promising an impossible answer.
        state.riddle = null;
        state.nextRiddleAt = state.elapsed + RIDDLE_EVERY_SECONDS;
        setMessage('The riddle faded — its letters were forged away.', 'info');
      }
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finish();
      return 'over';
    }
    return null;
  }

  function finish() {
    state.screen = 'over';
    state.over = true;
    state.grade = gradeFor(state.score);
    state.missed = bestBuildable(rackLetters(), state.foundSet, 5);
  }

  /** The local leaderboard (best 5 rounds, this browser only). */
  function readBoard() {
    try {
      const raw = window.localStorage.getItem('letterforge.board');
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function saveBoard() {
    try {
      const board = readBoard();
      board.push({
        score: state.score,
        words: state.found.length,
        best: state.bestWord,
        date: new Date().toISOString().slice(0, 10),
      });
      board.sort((a, b) => b.score - a.score);
      window.localStorage.setItem('letterforge.board', JSON.stringify(board.slice(0, LEADERBOARD_SIZE)));
      return board.slice(0, LEADERBOARD_SIZE);
    } catch {
      return [];
    }
  }

  function readBest() {
    try {
      return Number.parseInt(window.localStorage.getItem('letterforge.best') ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest() {
    try {
      window.localStorage.setItem('letterforge.best', String(state.score));
    } catch {
      // Storage can be off: the best score then lasts this visit only.
    }
  }

  reset();

  return {
    state,
    reset,
    start,
    tapTile,
    typeLetter,
    clearCurrent,
    shuffleRack,
    submit,
    tick,
    finish,
    currentWord,
    rackLetters,
    buildableFrom,
    readBoard,
    saveBoard,
    readBest,
    saveBest,
  };
}
