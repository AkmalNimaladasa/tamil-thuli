const assert = require('node:assert/strict');
const { test } = require('node:test');

global.window = {};
require('../js/core.js');
const C = global.window.ThuliCore;

test('levelFromXp starts at level 1 and advances on a sqrt curve', () => {
  assert.equal(typeof C.levelFromXp, 'function');
  assert.deepEqual(C.levelFromXp(0), { level: 1, into: 0, nextAt: 40, rank: 'Seed' });
  assert.equal(C.levelFromXp(39).level, 1);
  assert.equal(C.levelFromXp(40).level, 2);
  assert.equal(C.levelFromXp(160).level, 3);
});

test('dayKey uses Sri Lanka calendar day, not the device clock', () => {
  assert.equal(C.dayKey(new Date('2026-12-07T18:20:00Z')), '2026-12-07');
  assert.equal(C.dayKey(new Date('2026-12-07T18:30:00Z')), '2026-12-08');
});

test('touchDay grows a real consecutive-day streak only once per day', () => {
  const s = { streak: 2, lastDay: '2026-12-06', freeze: 1 };
  assert.equal(C.touchDay(s, '2026-12-06').changed, false);
  assert.equal(s.streak, 2);
  assert.equal(C.touchDay(s, '2026-12-07').changed, true);
  assert.equal(s.streak, 3);
});

test('one freeze repairs a single missed day but a longer gap resets', () => {
  const a = { streak: 5, lastDay: '2026-12-05', freeze: 1 };
  C.touchDay(a, '2026-12-07');
  assert.equal(a.streak, 6);
  assert.equal(a.freeze, 0);
  const b = { streak: 5, lastDay: '2026-12-04', freeze: 1 };
  C.touchDay(b, '2026-12-07');
  assert.equal(b.streak, 1);
  assert.equal(b.freeze, 1);
});

test('buildLevels covers every alphabet item in tiny sequential levels', () => {
  const A = {
    vowels: Array.from({ length: 12 }, (_, i) => ({ id: 'v' + i })),
    consonants: Array.from({ length: 18 }, (_, i) => ({ id: 'c' + i })),
    aytham: { id: 'ay' },
    combos: Array.from({ length: 216 }, (_, i) => ({ id: 'm' + i }))
  };
  const levels = C.buildLevels(A);
  assert.equal(levels.length, 70);
  assert.deepEqual(levels.map(l => l.stage), [
    ...Array(6).fill('vowels'),
    ...Array(9).fill('consonants'),
    'aytham',
    ...Array(54).fill('combos')
  ]);
  const ids = levels.flatMap(l => l.items.map(i => i.id));
  assert.equal(new Set(ids).size, 247);
  assert.ok(levels.every(l => l.items.length <= 5));
});

test('backup and restore round-trip unicode progress', () => {
  const code = C.backup({ xp: 7, note: 'தமிழ்' });
  assert.deepEqual(C.restore(code), { xp: 7, note: 'தமிழ்' });
  assert.equal(C.restore('not-a-code'), null);
});

test('recordMastery saves per-item practice so a level can unlock the next', () => {
  assert.equal(typeof C.recordMastery, 'function');
  const store = {};
  C.recordMastery(store, 'u1', false);
  assert.equal(C.mastered(store, 'u1'), false);
  C.recordMastery(store, 'u1', true);
  assert.equal(C.mastered(store, 'u1'), true);
  assert.deepEqual(store.u1, { seen: 2, correct: 1 });
});
