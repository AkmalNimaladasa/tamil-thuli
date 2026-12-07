// Pure, testable core for Thuli. No DOM access here.
(function (root) {
  'use strict';
  const C = {};
  const RANKS = ['Seed', 'Sprout', 'Sapling', 'Blossom', 'Tree', 'Banyan'];

  C.rankFor = function (level) {
    if (level <= 2) return RANKS[0];
    if (level <= 5) return RANKS[1];
    if (level <= 9) return RANKS[2];
    if (level <= 14) return RANKS[3];
    if (level <= 20) return RANKS[4];
    return RANKS[5];
  };

  // XP curve: level n starts at 40*(n-1)^2 XP, so early levels arrive quickly.
  C.levelFromXp = function (xp) {
    const x = Math.max(0, Number(xp) || 0);
    const level = Math.floor(Math.sqrt(x / 40)) + 1;
    const floor = 40 * (level - 1) * (level - 1);
    return { level, into: x - floor, nextAt: 40 * level * level, rank: C.rankFor(level) };
  };

  // Always the Sri Lanka calendar day. The device clock may disagree with SL time.
  C.dayKey = function (date) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return null;
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(d);
    } catch (_) {
      return d.toISOString().slice(0, 10);
    }
  };

  function parseDay(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key || ''))) return null;
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }

  // One freeze repairs exactly one missed day. Longer gaps reset honestly.
  C.touchDay = function (state, today) {
    const t = parseDay(today);
    const p = parseDay(state.lastDay);
    if (t === null || (p !== null && p === t)) return { changed: false, streak: state.streak || 0 };
    if (p !== null) {
      const diff = Math.round((t - p) / 86400000);
      if (diff === 1) state.streak = (state.streak || 0) + 1;
      else if (diff === 2 && state.freeze > 0) { state.freeze -= 1; state.streak = (state.streak || 0) + 1; }
      else state.streak = 1;
    } else state.streak = 1;
    state.lastDay = today;
    return { changed: true, streak: state.streak };
  };

  // 70 tiny alphabet levels: 6 vowel pairs, 9 consonant pairs, 1 aytham,
  // then 54 combination levels of four syllables each. 247 glyphs, no cliff.
  C.buildLevels = function (A) {
    const levels = [];
    for (let i = 0; i < 6; i++) levels.push({ id: 'v' + (i + 1), stage: 'vowels', items: A.vowels.slice(i * 2, i * 2 + 2) });
    for (let i = 0; i < 9; i++) levels.push({ id: 'c' + (i + 1), stage: 'consonants', items: A.consonants.slice(i * 2, i * 2 + 2) });
    levels.push({ id: 'ay', stage: 'aytham', items: [A.aytham] });
    for (let c = 0; c < 18; c++) {
      for (let s = 0; s < 3; s++) {
        const at = c * 12 + s * 4;
        levels.push({ id: 'm' + (c + 1) + '-' + (s + 1), stage: 'combos', items: A.combos.slice(at, at + 4) });
      }
    }
    return levels.filter(l => l.items.length && l.items.every(Boolean));
  };

  C.mergeState = function (saved, defaults) {
    const out = JSON.parse(JSON.stringify(defaults));
    if (!saved || typeof saved !== 'object') return out;
    Object.keys(saved).forEach(k => {
      if (out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]) && typeof saved[k] === 'object' && saved[k] && !Array.isArray(saved[k])) {
        out[k] = Object.assign({}, out[k], saved[k]);
      } else if (saved[k] !== undefined) out[k] = saved[k];
    });
    return out;
  };

  C.seededHash = function (str) {
    let h = 2166136261;
    for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  C.pickSeeded = function (arr, seed, n) {
    const copy = arr.slice();
    let h = C.seededHash(seed);
    for (let i = copy.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i + 1); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy.slice(0, n);
  };

  C.recordMastery = function (store, id, ok) {
    const e = store[id] || { seen: 0, correct: 0 };
    e.seen = (e.seen || 0) + 1;
    if (ok) e.correct = (e.correct || 0) + 1;
    store[id] = e;
    return e;
  };
  C.mastered = function (stats, id) { return !!(stats && stats[id] && stats[id].correct >= 1); };
  C.masteryCount = function (stats, ids) { return ids.filter(id => C.mastered(stats, id)).length; };

  function toB64(str) {
    if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(str)));
    return Buffer.from(str, 'utf8').toString('base64');
  }
  function fromB64(code) {
    if (typeof atob === 'function') return decodeURIComponent(escape(atob(code)));
    return Buffer.from(code, 'base64').toString('utf8');
  }
  C.backup = function (state) { return 'THULI1:' + toB64(JSON.stringify(state)); };
  C.restore = function (code) {
    try {
      if (typeof code !== 'string' || code.indexOf('THULI1:') !== 0) return null;
      const obj = JSON.parse(fromB64(code.slice(7)));
      return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
    } catch (_) { return null; }
  };

  root.ThuliCore = C;
})(typeof window !== 'undefined' ? window : globalThis);
