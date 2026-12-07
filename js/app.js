/* Thuli — learn Tamil, one drop at a time. Plain script, no build step. */
(function () {
  'use strict';
  const C = window.ThuliCore;
  const A = window.THULI_ALPHABET;
  const WD = window.THULI_WORDS;
  const SD = window.THULI_SENTENCES;
  const SRC = window.THULI_SOURCES || [];
  const AUD = window.THULI_AUDIO || { files: {} };
  const VERSION = '6';
  const KEY = 'thuli.v1';

  const LETTER_LEVELS = C.buildLevels(A);
  const WORDS = WD.items, SENTS = SD.items;
  function chunk(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; }
  const WORD_LEVELS = chunk(WORDS, 5).map((items, i) => ({ id: 'wg' + (i + 1), items, stage: 'words' }));
  const SENT_LEVELS = chunk(SENTS, 4).map((items, i) => ({ id: 'sg' + (i + 1), items, stage: 'sentences' }));
  const ALL_LEVELS = LETTER_LEVELS.concat(WORD_LEVELS, SENT_LEVELS);
  const CORE_TARGET = SD.coreTarget || 49;
  const TEXT_BY_ID = {};
  LETTER_LEVELS.forEach(l => l.items.forEach(it => { TEXT_BY_ID[it.id] = it.g; }));
  WORDS.forEach(w => { TEXT_BY_ID[w.id] = w.ta; });
  SENTS.forEach(s => { TEXT_BY_ID[s.id] = s.ta; });

  function defaults() {
    return {
      xp: 0, gems: 20, streak: 0, lastDay: null, freeze: 1,
      letters: {}, words: {}, sentences: {},
      daily: { day: null, m: { lessons: 0, xp: 0, review: 0 }, claims: [], chest: false },
      stats: { lessons: 0, correct: 0, wrong: 0 },
      theme: 'auto', sound: true, speech: true,
      accessory: 'none', owned: ['none'], seenIntro: false,
      echo: { letters: 0, words: 0, sentences: 0, good: 0, again: 0 }
    };
  }

  let ST;
  try { ST = C.mergeState(JSON.parse(localStorage.getItem(KEY) || 'null'), defaults()); }
  catch (_) { ST = defaults(); }
  let lesson = null, letterStage = 'vowels', audioCtx = null, audioEl = null, echo = null;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = () => C.dayKey(new Date());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (_) {} };

  function newDay() {
    const d = day();
    if (ST.daily.day !== d) ST.daily = { day: d, m: { lessons: 0, xp: 0, review: 0 }, claims: [], chest: false };
    save();
  }
  newDay();

  // ---------- icons and mascot (no emoji: they render as tofu on some phones) ----------
  const I = {
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4-3 5-2 9-2-1-3-3-3-5C4 9 4 14 7 18c2 3 7 4 10 0 4-5 1-10-5-16Z"/></svg>',
    gem: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 8 7-8 13L4 9l8-7Zm0 3L7 9l5 9 5-9-5-4Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7l-2-2-8 8-3-3-2 2Z"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3V11Z"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h7a3 3 0 0 1 3 3v15a3 3 0 0 0-3-3H4V3Zm16 0h-3a3 3 0 0 0-3 3v15a3 3 0 0 1 3-3h3V3Z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v14H8l-5 4V3Zm4 5v2h10V8H7Zm0 4v2h7v-2H7Z"/></svg>',
    me: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm-8 19c0-4 4-7 8-7s8 3 8 7H4Z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 3 14 9L7 21V3Z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V7a5 5 0 0 1 10 0v2h2v12H5V9h2Zm2 0h6V7a3 3 0 0 0-6 0v2Z"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3V9Zm12-2a7 7 0 0 1 0 10V7Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4 6 12l8 8-2 2-9-9 9-9 2 2Z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9h20v3H2V9Zm2 4h16v9H4v-9Zm8-11c3 0 4 4 1 5-2-2-1-5-1-5Zm-2 0c-3 0-4 4-1 5 2-2 1-5 1-5Z"/></svg>'
  };

  function mascot(mood, size, acc) {
    size = size || 56;
    const eyes = mood === 'sad'
      ? '<path d="M44 51q5-4 10 0M66 51q5-4 10 0" stroke="#28305c" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : mood === 'wow'
        ? '<circle cx="49" cy="51" r="5" fill="#28305c"/><circle cx="71" cy="51" r="5" fill="#28305c"/>'
        : '<path d="M44 50q5-5 10 0M66 50q5-5 10 0" stroke="#28305c" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const mouth = mood === 'sad'
      ? '<path d="M52 69q8-7 16 0" stroke="#28305c" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : mood === 'wow'
        ? '<circle cx="60" cy="68" r="6" fill="#28305c"/>'
        : '<path d="M50 65q10 12 20 0" stroke="#28305c" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const hat = acc === 'crown'
      ? '<path d="M40 28 47 14l8 10 9-13 7 17H40Z" fill="#ffd35c" stroke="#b47300" stroke-width="2"/>'
      : acc === 'leaf' ? '<path d="M60 25C48 12 48 4 60 3c11 3 11 12 0 22Z" fill="#4bd6c3"/>' : '';
    const party = mood === 'party' ? '<path d="M20 20l5-8M96 24l8-6M18 62l-9 3M100 58l9 4" stroke="#ffd35c" stroke-width="3" stroke-linecap="round"/>' : '';
    return '<svg class="msc msc-' + mood + '" width="' + size + '" height="' + size + '" viewBox="-8 -12 136 136" aria-hidden="true">' +
      '<ellipse cx="60" cy="111" rx="30" ry="6" fill="rgba(0,0,0,.18)"/>' + party + hat +
      '<path d="M60 27c22 0 35 18 35 41 0 23-15 39-35 39S25 91 25 68c0-23 13-41 35-41Z" fill="#ffce5c" stroke="#9a6700" stroke-width="2.5"/>' +
      '<path d="M27 78q33 17 66 0" stroke="#1aa795" stroke-width="7" fill="none"/>' +
      eyes + mouth + '<circle cx="34" cy="63" r="5" fill="#ff9b7a" opacity=".6"/><circle cx="86" cy="63" r="5" fill="#ff9b7a" opacity=".6"/>' +
      '</svg>';
  }

  // ---------- progress and unlocks ----------
  function done(id, store) { const lv = ALL_LEVELS.find(l => l.id === id); return !!lv && lv.items.every(it => C.mastered(store, it.id)); }
  function countDone(levels, store) { return levels.filter(l => done(l.id, store)).length; }
  function progress() {
    const l = countDone(LETTER_LEVELS, ST.letters), w = countDone(WORD_LEVELS, ST.words), s = countDone(SENT_LEVELS, ST.sentences);
    const core = C.masteryCount(ST.words, WD.coreIds);
    return { l, w, s, core, lettersDone: l === LETTER_LEVELS.length, wordsDone: w === WORD_LEVELS.length, sentencesDone: s === SENT_LEVELS.length };
  }
  function storeFor(kind) { return kind === 'letter' ? ST.letters : kind === 'word' ? ST.words : ST.sentences; }
  function kindOf(lv) { return LETTER_LEVELS.indexOf(lv) >= 0 ? 'letter' : WORD_LEVELS.indexOf(lv) >= 0 ? 'word' : 'sentence'; }
  function levelLocked(lv) {
    const p = progress();
    if (LETTER_LEVELS.indexOf(lv) >= 0) {
      const i = LETTER_LEVELS.indexOf(lv);
      return i > 0 && !done(LETTER_LEVELS[i - 1].id, ST.letters);
    }
    if (WORD_LEVELS.indexOf(lv) >= 0) return !p.lettersDone;
    const i = SENT_LEVELS.indexOf(lv);
    return p.core < CORE_TARGET || (i > 0 && !done(SENT_LEVELS[i - 1].id, ST.sentences));
  }
  function nextLesson() {
    const p = progress();
    if (!p.lettersDone) return LETTER_LEVELS.find(l => !done(l.id, ST.letters));
    if (!p.wordsDone) return WORD_LEVELS.find(l => !done(l.id, ST.words));
    if (!p.sentencesDone) return SENT_LEVELS.find(l => !done(l.id, ST.sentences));
    return SENT_LEVELS[SENT_LEVELS.length - 1];
  }

  // ---------- chrome ----------
  function hud() {
    const L = C.levelFromXp(ST.xp);
    const pct = Math.round(L.into / Math.max(1, L.nextAt) * 100);
    return '<div class="hud">' +
      '<button class="pill pill-lv" data-go="#/me" aria-label="Level ' + L.level + ', ' + L.rank + '"><b>Lv ' + L.level + '</b><small>' + L.rank + '</small><i class="xpg"><i style="width:' + pct + '%"></i></i></button>' +
      '<button class="pill" data-go="#/me" aria-label="Streak ' + ST.streak + ' days">' + I.flame + '<b>' + ST.streak + '</b><small>days</small></button>' +
      '<button class="pill" data-go="#/me" aria-label="Gems ' + ST.gems + '">' + I.gem + '<b>' + ST.gems + '</b><small>gems</small></button>' +
      '</div>';
  }
  function nav(active) {
    const tabs = [['home', 'Home', I.home, '#/home'], ['letters', 'Letters', I.book, '#/letters'], ['words', 'Words', I.gem, '#/words'], ['talk', 'Talk', I.chat, '#/talk'], ['me', 'Me', I.me, '#/me']];
    return '<nav class="nav" aria-label="Main">' + tabs.map(t =>
      '<button class="nav-b' + (active === t[0] ? ' on' : '') + '" data-go="' + t[3] + '" aria-current="' + (active === t[0] ? 'page' : 'false') + '">' + t[2] + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
  }
  function shell(active, inner) { return '<div class="screen">' + hud() + '<main class="main">' + inner + '</main>' + nav(active) + '</div>'; }

  function toast(msg, ms) {
    const box = $('#toasts'); if (!box) return;
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, ms || 2400);
  }
  function tone(freq, dur, type, vol) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq; g.gain.value = vol || .05;
      o.connect(g); g.connect(audioCtx.destination); o.start();
      g.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime + dur); o.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }
  function sfx(kind) {
    if (!ST.sound) return;
    if (kind === 'right') { tone(660, .12, 'sine', .06); setTimeout(() => tone(880, .18, 'sine', .05), 90); }
    else if (kind === 'wrong') tone(220, .22, 'triangle', .05);
    else if (kind === 'level') { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .18, 'sine', .05), i * 110)); }
    else if (kind === 'tap') tone(480, .05, 'sine', .025);
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {} }
  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    for (let i = 0; i < 28; i++) { const s = document.createElement('i'); s.style.left = (Math.random() * 100) + '%'; s.style.delay = (Math.random() * .3) + 's'; s.style.background = ['#ffce5c', '#4bd6c3', '#ff7a66', '#fff6e5'][i % 4]; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 1800);
  }
  function speak(text) {
    if (!ST.speech || !('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices().filter(v => /^ta/i.test(v.lang));
    if (!voices.length) { toast('No Tamil voice on this device — text only.'); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voices[0].lang; u.rate = .78; u.pitch = 1.02; u.voice = voices[0];
      speechSynthesis.speak(u);
    } catch (_) {}
  }
  function stopAudio() { try { if (audioEl) { audioEl.pause(); audioEl.currentTime = 0; } } catch (_) {} }
  function playAudio(id, rate) {
    stopAudio();
    const url = AUD.files && AUD.files[id];
    if (!url) { speak(TEXT_BY_ID[id] || id); return; }
    try {
      audioEl = new Audio(url); audioEl.playbackRate = rate || 1;
      audioEl.play().catch(() => speak(TEXT_BY_ID[id] || id));
    } catch (_) { speak(TEXT_BY_ID[id] || id); }
  }
  async function cacheAudio() {
    const files = Object.values(AUD.files || {});
    if (!files.length) { toast('Audio files are still being built.'); return; }
    if (!('caches' in window)) { toast('Offline caching is not supported here.'); return; }
    const cache = await caches.open('thuli-v' + VERSION + '-audio');
    const btn = $('[data-act="cache-audio"]');
    for (let i = 0; i < files.length; i++) {
      try { await cache.add(files[i]); } catch (_) {}
      if (btn && i % 50 === 0) btn.textContent = 'Caching ' + i + '/' + files.length;
    }
    if (btn) btn.textContent = 'All ' + files.length + ' clips cached offline';
    toast('All audio works offline now.');
  }

  // ---------- screens ----------
  function homeHTML() {
    const p = progress();
    const greet = ['One drop at a time.', 'Small steps, real Tamil.', 'Your Tamil is growing.', 'A little every day.'][C.seededHash(day()) % 4];
    const stages = [
      ['Letters', p.l, LETTER_LEVELS.length, '#/letters'],
      ['Words', p.w, WORD_LEVELS.length, '#/words'],
      ['Sentences', p.s, SENT_LEVELS.length, '#/talk']
    ];
    const nx = nextLesson();
    const quests = questHTML();
    return shell('home',
      '<div class="hero">' +
        '<button class="hero-msc" data-act="mascot" aria-label="Say hello to Thuli">' + mascot('happy', 96, ST.accessory) + '</button>' +
        '<div class="hero-txt"><small>தமிழ் · Tamil</small><h1>' + greet + '</h1><p>Start with every letter. Then words. Then sentences — tiny lessons all the way.</p></div>' +
      '</div>' +
      '<div class="card stage-card"><div class="card-top"><b>Your path</b><small>' + p.l + '/' + LETTER_LEVELS.length + ' letter levels</small></div>' +
        stages.map(s => '<button class="stage-row" data-go="' + s[3] + '"><span>' + s[0] + '</span><i class="bar"><i style="width:' + Math.round(s[1] / s[2] * 100) + '%"></i></i><b>' + s[1] + '/' + s[2] + '</b></button>').join('') +
      '</div>' +
      '<button class="big-cta" data-go="#/lesson/' + nx.id + '">' + I.play + '<span>Continue: ' + esc(levelTitle(nx)) + '</span><em>+ XP</em></button>' +
      '<div class="echo-strip"><span>Listen & repeat</span><button data-act="echo-open" data-v="letters">Letters</button><button data-act="echo-open" data-v="words">Words</button><button data-act="echo-open" data-v="sentences">Talk</button></div>' +
      '<div class="card quest-card"><div class="card-top"><b>Today’s quests</b><small>' + day() + '</small></div>' + quests + '</div>' +
      '<div class="soft-note">Progress stays on this device. Recordings cache after first play. <button class="link" data-go="#/me">Me</button>.</div>'
    );
  }
  function levelTitle(lv) {
    if (lv.stage === 'vowels') return 'Vowel pair: ' + lv.items.map(i => i.g).join(' ');
    if (lv.stage === 'consonants') return 'Consonant pair: ' + lv.items.map(i => i.g).join(' ');
    if (lv.stage === 'combos') return 'Syllables: ' + lv.items.map(i => i.g).join(' ');
    if (lv.stage === 'aytham') return 'The rare letter ஃ';
    if (lv.stage === 'words') return 'Words: ' + lv.items.slice(0, 2).map(i => i.ta).join(', ') + '…';
    return 'Sentences: ' + lv.items[0].en;
  }
  function questDefs() {
    return [
      { id: 'lesson', label: 'Finish one lesson', m: 'lessons', goal: 1, gem: 12 },
      { id: 'xp', label: 'Earn 30 XP today', m: 'xp', goal: 30, gem: 12 },
      { id: 'review', label: 'Fix 3 misses', m: 'review', goal: 3, gem: 12 }
    ];
  }
  function questHTML() {
    const qs = questDefs();
    return qs.map(q => {
      const got = Math.min(ST.daily.m[q.m] || 0, q.goal), claimed = ST.daily.claims.indexOf(q.id) >= 0;
      return '<div class="quest"><span class="quest-t">' + esc(q.label) + '</span><span class="quest-n">' + got + '/' + q.goal + '</span>' +
        (claimed ? '<span class="done-tag">' + I.check + ' Done</span>' : got >= q.goal ? '<button class="mini-btn" data-act="claim" data-id="' + q.id + '">Claim ' + q.gem + ' ' + I.gem + '</button>' : '<span class="mini-off">+' + q.gem + ' ' + I.gem + '</span>') + '</div>';
    }).join('') + (ST.daily.claims.length >= 3
      ? (ST.daily.chest ? '<div class="chest done">Chest opened — see you tomorrow!</div>' : '<button class="chest" data-act="chest">' + I.gift + ' Open today’s chest · +30 gems</button>')
      : '<div class="chest-hint">All 3 quests open a chest.</div>');
  }

  function lettersHTML(stage) {
    const stages = [['vowels', '12 vowels'], ['consonants', '18 consonants'], ['combos', '216 syllables'], ['aytham', 'ஃ']];
    if (!stages.some(s => s[0] === stage)) stage = 'vowels';
    letterStage = stage;
    const list = LETTER_LEVELS.filter(l => l.stage === stage);
    const doneN = list.filter(l => done(l.id, ST.letters)).length;
    return shell('letters',
      '<div class="page-head"><div><small>Step 1 of 3</small><h1>The alphabet</h1><p>2–4 letters per level. No rushing.</p></div>' + mascot('idle', 62, ST.accessory) + '</div>' +
      '<div class="seg">' + stages.map(s => '<button class="' + (s[0] === stage ? 'on' : '') + '" data-go="#/letters/' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
      '<div class="card-top sub"><b>' + stage.replace(/^./, c => c.toUpperCase()) + '</b><small>' + doneN + '/' + list.length + ' levels</small></div>' +
      '<div class="path">' + list.map((lv, i) => {
        const locked = levelLocked(lv), complete = done(lv.id, ST.letters);
        return '<button class="node ' + (complete ? 'done' : locked ? 'locked' : 'next') + '" data-go="' + (locked ? '#' : '#/lesson/' + lv.id) + '" aria-label="' + esc(levelTitle(lv)) + '">' +
          '<span class="glyphs">' + lv.items.map(it => esc(it.g)).join(' ') + '</span>' +
          '<span class="node-meta">' + (complete ? I.check + ' done' : locked ? I.lock + ' locked' : I.play + ' start') + '</span>' +
          (!complete && !locked ? '<i class="here">YOU ARE HERE</i>' : '') + '</button>';
      }).join('') + '</div>'
    );
  }

  function wordsHTML() {
    const p = progress();
    return shell('words',
      '<div class="page-head"><div><small>Step 2 of 3 · opens after all 70 letter levels</small><h1>Words</h1><p>Five words at a time. Learn, hear, tap.</p></div>' + mascot('happy', 62, ST.accessory) + '</div>' +
      '<div class="card gate"><div class="card-top"><b>' + (p.lettersDone ? 'Alphabet complete — words are open' : 'Finish the alphabet first') + '</b><small>' + p.l + '/' + LETTER_LEVELS.length + '</small></div><i class="bar"><i style="width:' + Math.round(p.l / LETTER_LEVELS.length * 100) + '%"></i></i></div>' +
      '<div class="path two">' + WORD_LEVELS.map((lv, i) => {
        const complete = done(lv.id, ST.words), locked = levelLocked(lv), core = i < 13;
        return '<button class="node ' + (complete ? 'done' : locked ? 'locked' : 'next') + '" data-go="' + (locked ? '#' : '#/lesson/' + lv.id) + '">' +
          '<span class="glyphs small">' + lv.items.map(it => esc(it.ta)).join(' · ') + '</span>' +
          '<span class="node-meta">' + (core ? 'CORE · ' : 'EXTRA · ') + (complete ? I.check + ' done' : locked ? I.lock + ' locked' : I.play + ' start') + '</span></button>';
      }).join('') + '</div>'
    );
  }

  function talkHTML() {
    const p = progress();
    return shell('talk',
      '<div class="page-head"><div><small>Step 3 of 3 · opens after core words</small><h1>Talk</h1><p>Four short sentences per level. Tap the words in order.</p></div>' + mascot('wow', 62, ST.accessory) + '</div>' +
      '<div class="card gate"><div class="card-top"><b>Core words mastered</b><small>' + p.core + '/' + CORE_TARGET + '</small></div><i class="bar"><i style="width:' + Math.min(100, Math.round(p.core / CORE_TARGET * 100)) + '%"></i></i>' +
        (p.core < CORE_TARGET ? '<div class="soft-note">Learn any ' + (CORE_TARGET - p.core) + ' more core words to unlock sentences.</div>' : '<div class="soft-note">Sentences are open. Keep words fresh with reviews.</div>') + '</div>' +
      '<div class="path">' + SENT_LEVELS.map((lv, i) => {
        const complete = done(lv.id, ST.sentences), locked = levelLocked(lv);
        return '<button class="node wide ' + (complete ? 'done' : locked ? 'locked' : 'next') + '" data-go="' + (locked ? '#' : '#/lesson/' + lv.id) + '">' +
          '<span class="glyphs small">' + esc(lv.items[0].ta) + '…</span><span class="node-meta">' + esc(lv.items[0].en) + ' · ' + (complete ? I.check + ' done' : locked ? I.lock + ' locked' : I.play + ' start') + '</span></button>';
      }).join('') + '</div>'
    );
  }

  function meHTML() {
    const p = progress(), L = C.levelFromXp(ST.xp);
    const code = C.backup(ST);
    return shell('me',
      '<div class="page-head"><div><small>Your space</small><h1>Me</h1><p>Everything is stored on this device.</p></div>' + mascot('idle', 68, ST.accessory) + '</div>' +
      '<div class="card stats"><div><b>' + ST.xp + '</b><small>XP · Lv ' + L.level + ' ' + L.rank + '</small></div><div><b>' + ST.streak + '</b><small>day streak</small></div><div><b>' + ST.stats.lessons + '</b><small>lessons</small></div></div>' +
      '<div class="card"><div class="card-top"><b>Sound & voice</b><small>Device voice may not sound Sri Lankan</small></div>' +
        '<div class="row"><span>Button sounds</span><button class="toggle ' + (ST.sound ? 'on' : '') + '" data-act="sound">' + (ST.sound ? 'On' : 'Off') + '</button></div>' +
        '<div class="row"><span>Tamil speak button</span><button class="toggle ' + (ST.speech ? 'on' : '') + '" data-act="speech">' + (ST.speech ? 'On' : 'Off') + '</button></div>' +
        '<button class="mini-btn wide" data-act="cache-audio">Cache all ' + AUD.count + ' recordings offline</button>' +
      '</div>' +
      '<div class="card"><div class="card-top"><b>Look</b><small>Follows your phone by default</small></div><div class="seg">' +
        ['auto', 'light', 'dark'].map(t => '<button class="' + (ST.theme === t ? 'on' : '') + '" data-act="theme" data-v="' + t + '">' + t + '</button>').join('') + '</div>' +
        '<div class="row"><span>Thuli’s hat</span><button class="mini-btn" data-act="hat">' + (ST.accessory === 'none' ? 'Put on leaf · 10 gems' : ST.accessory === 'leaf' ? 'Leaf on — tap for crown' : 'Crown on — tap to remove') + '</button></div>' +
      '</div>' +
      '<div class="card"><div class="card-top"><b>Move your progress</b><small>Phone ↔ computer</small></div>' +
        '<textarea id="backupCode" rows="3" spellcheck="false" placeholder="Paste a THULI1 code here">' + esc(code) + '</textarea>' +
        '<div class="btn-row"><button class="mini-btn" data-act="copy">Copy code</button><button class="mini-btn" data-act="restore">Restore</button></div>' +
      '</div>' +
      '<div class="card"><div class="card-top"><b>What this app teaches</b><small>Shared Tamil, with Sri Lankan context</small></div>' +
        '<p class="fine">Most Sri Lankan Muslims speak Tamil. Speech differs by family and region; this app uses widely shared written Tamil and common Sri Lankan words. Arwi is a separate Arabic-script tradition, not the Tamil script taught here. Completing the game does not by itself make you fluent — real conversation does.</p>' +
        '<button class="link" data-go="#/credits">Sources & credits</button></div>' +
      '<button class="danger" data-act="reset">Reset all progress</button>'
    );
  }

  function creditsHTML() {
    return shell('me', '<div class="page-head"><div><small>References</small><h1>Sources</h1></div><button class="icon-btn" data-go="#/me" aria-label="Back">' + I.back + '</button></div>' +
      '<div class="card">' + SRC.map(s => '<div class="src"><b>' + esc(s.title) + '</b><p>' + esc(s.note) + '</p><a href="' + esc(s.url) + '" target="_blank" rel="noopener">Open source ↗</a></div>').join('') +
      '<p class="fine">All game art, code and exercises are original. The bundled voice is synthetic: Piper Tamil Rasa Female by tinisoft, CC BY 4.0, from AI4Bharat Rasa. It is an Indian Tamil voice, not a native Sri Lankan recording. Tamil words are everyday vocabulary; pronunciations and spellings follow widely shared written Tamil.</p></div>');
  }

  // ---------- listen / repeat / self-check (no microphone) ----------
  const ECHO_STAGES = [['letters', 'Letters'], ['words', 'Words'], ['sentences', 'Talk']];
  function echoList(stage) {
    if (stage === 'words') return WORDS;
    if (stage === 'sentences') return SENTS;
    return LETTER_LEVELS.reduce((out, lv) => out.concat(lv.items), []);
  }
  function makeEcho(stage) {
    const list = echoList(stage), start = (ST.echo[stage] || 0) % list.length, items = [];
    for (let i = 0; i < Math.min(10, list.length); i++) items.push(list[(start + i) % list.length]);
    return { stage: stage, items: items, idx: 0, phase: 'show', good: 0, again: 0 };
  }
  function echoMeta(it, stage) {
    if (stage === 'letters') return {
      main: it.g, clue: it.con ? 'Build: ' + it.conG + ' + ' + it.vowelG + ' · ' + it.roman : 'Sound: ' + (it.sound || it.roman),
      sub: it.roman, example: it.example ? it.example + ' · ' + it.exEn : ''
    };
    return { main: it.ta, clue: 'Means: ' + it.en, sub: it.roman, example: it.note || '' };
  }
  function echoHTML(stage) {
    if (!ECHO_STAGES.some(s => s[0] === stage)) stage = 'letters';
    if (!echo || echo.stage !== stage) echo = makeEcho(stage);
    const tabs = '<div class="seg">' + ECHO_STAGES.map(s =>
      '<button class="' + (s[0] === stage ? 'on' : '') + '" data-act="echo-open" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>';
    if (echo.phase === 'done') {
      return shell('home',
        '<div class="page-head"><div><small>Listen & repeat</small><h1>Round done</h1><p>No mic — you checked yourself.</p></div>' + mascot('party', 70, ST.accessory) + '</div>' + tabs +
        '<div class="card finish"><b class="echo-big">' + echo.good + ' said well</b><p>' + echo.again + ' to hear again</p>' +
          '<div class="btn-row"><button class="mini-btn" data-act="echo-more">Another 10</button><button class="mini-btn" data-go="#/home">Home</button></div></div>');
    }
    const it = echo.items[echo.idx], m = echoMeta(it, stage), hidden = echo.phase === 'hide';
    const main = hidden ? '<div class="echo-hidden">••••</div>' : '<div class="echo-main">' + esc(m.main) + '</div>';
    const clue = echo.phase === 'check' ? '<p class="ex">' + esc(m.example) + '</p>' : '<p class="echo-clue">' + esc(m.clue) + '</p>';
    let buttons = '';
    if (echo.phase === 'show') buttons = '<div class="btn-row"><button class="mini-btn" data-act="echo-play" data-id="' + it.id + '">Play</button><button class="mini-btn" data-act="echo-play" data-id="' + it.id + '" data-rate="0.72">Slow</button></div><button class="big-cta in-card" data-act="echo-hide">' + I.play + '<span>Hide text & repeat</span></button>';
    else if (hidden) buttons = '<div class="btn-row"><button class="mini-btn" data-act="echo-play" data-id="' + it.id + '">Play again</button><button class="mini-btn" data-act="echo-play" data-id="' + it.id + '" data-rate="0.72">Slow</button></div><button class="big-cta in-card" data-act="echo-show">' + I.play + '<span>Show to check</span></button>';
    else buttons = '<div class="btn-row"><button class="mini-btn" data-act="echo-play" data-id="' + it.id + '">Play once more</button></div><div class="btn-row"><button class="mini-btn good" data-act="echo-good">I said it right</button><button class="mini-btn" data-act="echo-again">Again</button></div>';
    return shell('home',
      '<div class="page-head"><div><small>Step ' + (echo.idx + 1) + '/' + echo.items.length + '</small><h1>Echo practice</h1><p>Listen, say it out loud, then check yourself. No mic.</p></div>' + mascot('wow', 62, ST.accessory) + '</div>' + tabs +
      '<div class="card echo-card"><div class="card-top"><b>' + (hidden ? 'Say it now' : echo.phase === 'check' ? 'Did it match?' : 'Listen first') + '</b><small>' + (echo.good + echo.again) + ' done</small></div>' +
        main + '<div class="say">' + esc(m.sub) + '</div>' + clue + buttons + '</div>' +
      '<div class="soft-note">' + AUD.count + ' recordings bundled · Synthetic Tamil voice · <button class="link" data-go="#/credits">credits</button></div>');
  }
  function echoAdvance(again) {
    const it = echo.items[echo.idx];
    if (again) { echo.again++; ST.echo.again++; echo.items.push(it); }
    else { echo.good++; ST.echo.good++; ST.daily.m.review = (ST.daily.m.review || 0) + 1; }
    echo.idx++;
    if (echo.idx >= echo.items.length) {
      ST.echo[echo.stage] = ((ST.echo[echo.stage] || 0) + 10) % echoList(echo.stage).length;
      echo.phase = 'done';
    } else { echo.phase = 'show'; }
    save(); render();
    if (echo.phase === 'show') setTimeout(() => playAudio(echo.items[echo.idx].id), 160);
  }

  // ---------- lesson engine ----------
  function findLevel(id) { return ALL_LEVELS.find(l => l.id === id); }
  function pick3(universe, excludeId, seed) {
    const pool = universe.filter(x => x.id !== excludeId);
    return C.pickSeeded(pool, seed, 3);
  }
  function label(item, kind, mode) {
    if (kind === 'letter') return mode === 'roman' ? item.roman : item.g;
    if (kind === 'word') return mode === 'en' ? item.en : item.ta;
    return item.ta;
  }
  function prepareQuiz(cur, kind) {
    const it = cur.item, seed = it.id + ':' + ST.stats.correct + ':' + (cur.tries || 0);
    let universe, mode, prompt;
    if (kind === 'letter') {
      const combo = !!it.con;
      universe = combo ? A.combos : A.vowels.concat(A.consonants).concat([A.aytham]);
      mode = (cur.tries || 0) % 2 === 0 ? 'glyph' : 'roman';
      prompt = combo
        ? (mode === 'glyph' ? 'Which syllable is ' + it.conG + ' + ' + it.vowelG + ' ?' : 'Which sound is this syllable?')
        : (mode === 'glyph' ? 'Which letter says “' + it.roman + '”?' : 'What sound is this letter?');
    } else if (kind === 'word') {
      universe = WORDS; mode = (cur.tries || 0) % 2 === 0 ? 'word' : 'en';
      prompt = mode === 'word' ? 'Which word means “' + it.en + '”?' : 'What does ' + it.ta + ' mean?';
    } else {
      universe = SENTS; mode = 'word'; prompt = 'Which sentence means “' + it.en + '”?';
    }
    const right = { item: it, correct: true, label: label(it, kind, kind === 'letter' ? (mode === 'roman' ? 'roman' : 'glyph') : kind === 'word' ? (mode === 'en' ? 'en' : 'word') : 'word') };
    if (kind === 'letter' && mode === 'roman' && !it.con) right.label = it.roman;
    let wrongs = pick3(universe, it.id, seed).map(x => ({ item: x, correct: false, label: label(x, kind, kind === 'letter' ? (mode === 'roman' ? 'roman' : 'glyph') : kind === 'word' ? (mode === 'en' ? 'en' : 'word') : 'word') }));
    wrongs = wrongs.filter(x => x.label !== right.label);
    const opts = [right].concat(wrongs).slice(0, 4);
    let h = C.seededHash(seed + ':shuffle');
    for (let i = opts.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    cur.options = opts; cur.answer = opts.indexOf(right); cur.prompt = prompt; cur.mode = mode;
  }

  function startLesson(id) {
    const lv = findLevel(id); if (!lv) { go('#/home'); return; }
    if (levelLocked(lv)) { toast('Finish the earlier levels first.'); go('#/home'); return; }
    const kind = kindOf(lv);
    lesson = {
      lv: lv, kind: kind,
      queue: lv.items.map(it => ({ item: it, phase: 'teach', tries: 0 })),
      cur: null, combo: 0, correct: 0, wrong: 0,
      firstClear: !done(lv.id, storeFor(kind)), requeued: {}, feedback: null, done: false
    };
    stepLesson();
  }
  function stepLesson() {
    if (!lesson.queue.length) { finishLesson(); return; }
    lesson.cur = lesson.queue.shift(); lesson.feedback = null;
    if (lesson.cur.phase !== 'quiz') lesson.cur.phase = 'teach';
    render();
  }
  function audioRow(id, kind) {
    const stage = kind === 'letter' ? 'letters' : kind === 'word' ? 'words' : 'sentences';
    return '<div class="audio-row"><button class="speak" data-act="play" data-id="' + id + '">' + I.sound + ' Play</button>' +
      '<button class="speak" data-act="play" data-id="' + id + '" data-rate="0.72">Slow</button>' +
      '<button class="link" data-act="echo-open" data-v="' + stage + '">Echo drill</button></div>';
  }
  function teachCard(cur) {
    const it = cur.item, k = lesson.kind;
    if (k === 'letter') {
      const sub = it.con ? it.conG + ' + ' + it.vowelG + ' = ' + it.roman : (it.sound || it.roman);
      return '<div class="teach big-letter">' + esc(it.g) + '</div><div class="say">' + esc(it.roman) + '</div><p>' + esc(sub) + '</p>' +
        (it.example ? '<p class="ex">' + esc(it.example) + ' · ' + esc(it.exEn) + '</p>' : '') + audioRow(it.id, k);
    }
    if (k === 'word') {
      return '<div class="teach big-word">' + esc(it.ta) + '</div><div class="say">' + esc(it.roman) + '</div><p>' + esc(it.en) + '</p>' +
        '<p class="ex">' + esc(it.note) + '</p>' + audioRow(it.id, k);
    }
    return '<div class="teach big-sentence">' + esc(it.ta) + '</div><div class="say">' + esc(it.roman) + '</div><p>' + esc(it.en) + '</p>' +
      '<p class="ex">' + esc(it.note) + '</p>' + audioRow(it.id, k);
  }
  function quizCard(cur) {
    const qcur = cur;
    if (!qcur.options) prepareQuiz(qcur, lesson.kind);
    const head = qcur.mode === 'roman' && lesson.kind === 'letter' && !qcur.item.con ? '<div class="quiz-glyph">' + esc(qcur.item.g) + '</div>' : '';
    return head + '<h2>' + esc(qcur.prompt) + '</h2><div class="opts">' + qcur.options.map((o, i) =>
      '<button class="opt' + (lesson.feedback && i === lesson.cur.answer ? ' right' : '') + '" data-opt="' + i + '"><b>' + esc(o.label) + '</b></button>').join('') + '</div>';
  }
  function buildCard(cur) {
    const it = cur.item, chosen = cur.buildOrder || [];
    return '<h2>Put the words in order</h2><p class="ex">' + esc(it.en) + '</p>' +
      '<div class="slots">' + (chosen.length ? chosen.map(i => '<span class="slot on">' + esc(it.tokens[i]) + '</span>').join('') : '<span class="slot empty">tap below</span>') + '</div>' +
      '<div class="tokens">' + it.tokens.map((t, i) => chosen.indexOf(i) >= 0 ? '<span class="token used">' + esc(t) + '</span>' : '<button class="token" data-token="' + i + '">' + esc(t) + '</button>').join('') + '</div>';
  }
  function feedbackHTML() {
    const f = lesson.feedback; if (!f) return '';
    return '<div class="feedback ' + (f.ok ? 'ok' : 'no') + '">' + mascot(f.ok ? 'happy' : 'sad', 60, ST.accessory) +
      '<div><b>' + esc(f.msg) + '</b><small>' + (f.ok ? '+4 XP' : 'Try again — it comes back later.') + '</small></div>' +
      '<button class="mini-btn" data-act="next">Next</button></div>';
  }
  function lessonHTML() {
    const lv = lesson.lv, cur = lesson.cur, total = lv.items.length;
    const answered = lesson.correct + lesson.wrong;
    if (lesson.done) {
      const acc = Math.round(lesson.correct / Math.max(1, lesson.correct + lesson.wrong) * 100);
      return shell('lesson',
        '<div class="finish">' + mascot('party', 132, ST.accessory) + '<h1>Lesson complete!</h1><p>' + esc(levelTitle(lv)) + '</p>' +
          '<div class="finish-stats"><div><b>+' + (lesson.firstClear ? 19 : 4) + '</b><small>XP</small></div><div><b>' + acc + '%</b><small>accuracy</small></div><div><b>' + lesson.correct + '</b><small>right</small></div></div>' +
          '<button class="big-cta" data-act="finish-go">' + I.play + '<span>Continue</span></button></div>');
    }
    return shell('lesson',
      '<div class="lesson-head"><button class="icon-btn" data-go="#/home" aria-label="Back">' + I.back + '</button><div class="grow"><small>' + esc(lv.stage) + ' · ' + answered + '/' + total + '</small><b>' + esc(levelTitle(lv)) + '</b></div>' +
        '<span class="combo">' + (lesson.combo >= 2 ? '×' + lesson.combo + ' combo' : '') + '</span></div>' +
      '<div class="card qcard">' + mascot(lesson.feedback && !lesson.feedback.ok ? 'sad' : cur.phase === 'teach' ? 'idle' : 'wow', 52, ST.accessory) +
        '<div class="qbody">' + (cur.phase === 'teach' ? teachCard(cur) : cur.phase === 'quiz' ? quizCard(cur) : buildCard(cur)) +
          (cur.phase === 'teach' ? '<button class="big-cta in-card" data-act="got-it">' + I.play + '<span>Got it — test me</span></button>' : '') +
        '</div></div>' + feedbackHTML() +
      '<div class="soft-note">Wrong answers come back later. No hearts to lose.</div>');
  }

  function addXp(n) {
    ST.xp += n; ST.daily.m.xp = (ST.daily.m.xp || 0) + n;
    const before = C.levelFromXp(ST.xp - n).level, after = C.levelFromXp(ST.xp).level;
    if (after > before) { sfx('level'); confetti(); toast('Level ' + after + ' — ' + afterRank(after) + '!'); }
  }
  function afterRank(l) { return C.levelFromXp(40 * (l - 1) * (l - 1)).rank; }
  function award(cur, ok) {
    C.recordMastery(storeFor(lesson.kind), cur.item.id, ok);
    if (ok) {
      ST.stats.correct++; lesson.correct++; lesson.combo++; addXp(4);
      if (lesson.requeued[cur.item.id]) { delete lesson.requeued[cur.item.id]; ST.daily.m.review = (ST.daily.m.review || 0) + 1; }
      if (lesson.correct % 3 === 0) { ST.gems++; toast('+1 gem'); }
      if ([3, 5, 8, 12].indexOf(lesson.combo) >= 0) { toast('×' + lesson.combo + ' combo!'); confetti(); }
      sfx('right'); buzz(18);
    } else {
      ST.stats.wrong++; lesson.wrong++; lesson.combo = 0;
      lesson.requeued[cur.item.id] = true;
      lesson.queue.push({ item: cur.item, phase: 'teach', tries: (cur.tries || 0) + 1 });
      sfx('wrong'); buzz(30);
    }
    save();
  }
  function answer(i) {
    if (lesson.feedback || lesson.cur.phase !== 'quiz') return;
    const o = lesson.cur.options[i]; if (!o) return;
    const ok = !!o.correct;
    if (ok && lesson.kind === 'sentence' && lesson.cur.item.tokens.length > 1 && !lesson.cur.built) {
      lesson.cur.phase = 'build'; lesson.cur.buildOrder = []; render(); return;
    }
    award(lesson.cur, ok);
    if (ok && lesson.kind === 'sentence') lesson.cur.built = true;
    lesson.feedback = { ok: ok, msg: ok ? 'Nice — that’s right!' : 'Not quite. Watch and try again.' };
    render(); if (ok) confetti();
  }
  function tokenTap(i) {
    const cur = lesson.cur; if (cur.phase !== 'build' || lesson.feedback) return;
    cur.buildOrder = cur.buildOrder || [];
    if (cur.buildOrder.indexOf(i) >= 0) return;
    cur.buildOrder.push(i); sfx('tap');
    if (cur.buildOrder.length === cur.item.tokens.length) {
      const got = cur.buildOrder.map(n => cur.item.tokens[n]).join(' ');
      if (got === cur.item.tokens.join(' ')) {
        cur.built = true; lesson.feedback = { ok: true, msg: 'Sentence built!' }; award(cur, true); render(); confetti();
      } else {
        cur.buildOrder = []; toast('Almost — tap the words in the order of the English.'); sfx('wrong'); render();
      }
    } else render();
  }
  function finishLesson() {
    const first = lesson.firstClear;
    if (first) { addXp(15); ST.gems += 5; }
    C.touchDay(ST, day());
    ST.stats.lessons++; ST.daily.m.lessons = (ST.daily.m.lessons || 0) + 1;
    lesson.done = true; save(); render();
  }

  // ---------- actions ----------
  function applyTheme() {
    const t = ST.theme === 'auto' ? (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : ST.theme;
    document.documentElement.setAttribute('data-theme', t);
  }
  if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (ST.theme === 'auto') applyTheme(); }); } catch (_) {} }

  function claim(id) {
    const q = questDefs().find(x => x.id === id); if (!q || ST.daily.claims.indexOf(id) >= 0) return;
    if ((ST.daily.m[q.m] || 0) < q.goal) return;
    ST.daily.claims.push(id); ST.gems += q.gem; save(); toast('+' + q.gem + ' gems'); sfx('right'); confetti(); render();
  }
  function openChest() {
    if (ST.daily.claims.length < 3 || ST.daily.chest) return;
    ST.daily.chest = true; ST.gems += 30; addXp(20); save(); sfx('level'); confetti(); toast('Chest: +30 gems, +20 XP'); render();
  }
  function handleAct(btn) {
    const a = btn.dataset.act;
    if (a === 'mascot') { sfx('tap'); buzz(12); toast(['நல்லது!', 'Keep going!', 'One more drop?', 'You can do this.'][Math.floor(Math.random() * 4)]); const m = $('.hero-msc .msc'); if (m) { m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); } return; }
    if (a === 'claim') return claim(btn.dataset.id);
    if (a === 'chest') return openChest();
    if (a === 'speak') return speak(btn.dataset.t);
    if (a === 'play') return playAudio(btn.dataset.id, parseFloat(btn.dataset.rate || '1'));
    if (a === 'echo-open') { stopAudio(); echo = makeEcho(btn.dataset.v); sfx('tap'); go('#/echo/' + btn.dataset.v); setTimeout(() => playAudio(echo.items[0].id), 200); return; }
    if (a === 'echo-play') return playAudio(btn.dataset.id, parseFloat(btn.dataset.rate || '1'));
    if (a === 'echo-hide') { echo.phase = 'hide'; render(); playAudio(echo.items[echo.idx].id); return; }
    if (a === 'echo-show') { echo.phase = 'check'; sfx('tap'); render(); return; }
    if (a === 'echo-good') { sfx('right'); buzz(18); return echoAdvance(false); }
    if (a === 'echo-again') { sfx('wrong'); return echoAdvance(true); }
    if (a === 'echo-more') { echo = makeEcho(echo.stage); render(); setTimeout(() => playAudio(echo.items[0].id), 160); return; }
    if (a === 'cache-audio') { cacheAudio(); return; }
    if (a === 'got-it') { sfx('tap'); lesson.cur.phase = 'quiz'; render(); return; }
    if (a === 'next') { sfx('tap'); stepLesson(); return; }
    if (a === 'finish-go') { const nx = nextLesson(); go(nx ? '#/lesson/' + nx.id : '#/home'); return; }
    if (a === 'sound' || a === 'speech') { ST[a] = !ST[a]; save(); sfx('tap'); render(); return; }
    if (a === 'theme') { ST.theme = btn.dataset.v; applyTheme(); save(); sfx('tap'); render(); return; }
    if (a === 'hat') {
      if (ST.owned.indexOf('crown') < 0) {
        if (ST.accessory === 'leaf') { ST.accessory = 'crown'; ST.owned.push('crown'); toast('Crown unlocked!'); }
        else if (ST.gems >= 10) { ST.gems -= 10; ST.accessory = 'leaf'; ST.owned.push('leaf'); toast('Leaf hat on!'); }
        else toast('You need 10 gems for a hat.');
      } else ST.accessory = ST.accessory === 'crown' ? 'none' : 'crown';
      save(); sfx('tap'); render(); return;
    }
    if (a === 'copy') { const t = $('#backupCode'); if (t) { t.select(); try { navigator.clipboard.writeText(t.value); } catch (_) {} toast('Code selected — copy it.'); } return; }
    if (a === 'restore') {
      const t = $('#backupCode'), code = t && t.value.trim();
      const obj = code && C.restore(code);
      if (!obj) { toast('That code is not valid.'); return; }
      if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again to replace'; return; }
      ST = C.mergeState(obj, defaults()); save(); newDay(); applyTheme(); toast('Progress restored.'); go('#/home'); return;
    }
    if (a === 'reset') {
      if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again — this deletes progress'; return; }
      ST = defaults(); save(); applyTheme(); toast('Progress reset.'); go('#/home'); return;
    }
  }

  // ---------- router ----------
  function route() { const raw = location.hash.replace(/^#\/?/, '') || 'home'; const p = raw.split('/'); return { path: p[0], arg: p[1] }; }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function render() {
    const r = route(); let html;
    if (r.path === 'lesson') html = lessonHTML();
    else if (r.path === 'echo') html = echoHTML(r.arg);
    else if (r.path === 'letters') html = lettersHTML(r.arg);
    else if (r.path === 'words') html = wordsHTML();
    else if (r.path === 'talk') html = talkHTML();
    else if (r.path === 'me') html = meHTML();
    else if (r.path === 'credits') html = creditsHTML();
    else { html = homeHTML(); }
    const old = $('#app'), fresh = document.createElement('div'); fresh.id = 'app'; fresh.innerHTML = html; old.replaceWith(fresh);
    fresh.onclick = e => {
      const btn = e.target.closest('[data-act],[data-go],[data-opt],[data-token]'); if (!btn) return;
      if (btn.dataset.opt !== undefined) { answer(+btn.dataset.opt); return; }
      if (btn.dataset.token !== undefined) { tokenTap(+btn.dataset.token); return; }
      if (btn.dataset.act) { handleAct(btn); return; }
      if (btn.dataset.go) { sfx('tap'); go(btn.dataset.go); }
    };
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => {
    const r = route();
    if (r.path === 'lesson' && (!lesson || lesson.lv.id !== r.arg)) startLesson(r.arg);
    if (r.path === 'echo' && (!echo || echo.stage !== r.arg)) echo = makeEcho(r.arg || 'letters');
    render();
  });

  async function checkUpdate() {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].indexOf(document.activeElement.tagName) >= 0) return;
    try {
      const res = await fetch('index.html', { cache: 'no-store' });
      const txt = await res.text();
      if (txt.indexOf('js/app.js?v=' + VERSION) < 0) location.reload();
    } catch (_) {}
  }

  applyTheme();
  const bootRoute = route();
  if (bootRoute.path === 'lesson') startLesson(bootRoute.arg); else render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  setTimeout(checkUpdate, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
})();
