const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ['alphabet.js', 'words.js', 'sentences.js', 'sources.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'), ctx, { filename: f });
}
const A = ctx.window.THULI_ALPHABET, WD = ctx.window.THULI_WORDS,
      SD = ctx.window.THULI_SENTENCES, SRC = ctx.window.THULI_SOURCES;

test('all 247 Tamil letters are present exactly once', () => {
  assert.equal(A.vowels.length, 12);
  assert.equal(A.consonants.length, 18);
  assert.equal(A.combos.length, 216);
  const all = A.vowels.concat(A.consonants, A.combos, [A.aytham]).map(x => x.g);
  assert.equal(all.length, 247);
  assert.equal(new Set(all).size, 247);
});

test('word data is large, unique and grouped into tiny levels', () => {
  assert.ok(WD.items.length >= 100);
  assert.equal(new Set(WD.items.map(w => w.id)).size, WD.items.length);
  assert.equal(new Set(WD.items.map(w => w.ta)).size, WD.items.length);
  assert.ok(WD.coreIds.length >= 50);
  assert.ok(WD.coreIds.every(id => WD.items.some(w => w.id === id && w.core)));
});

test('every sentence uses only introduced words and joins back to its Tamil text', () => {
  const byTa = new Map(WD.items.map(w => [w.ta, w]));
  assert.ok(SD.items.length >= 40);
  for (const s of SD.items) {
    assert.equal(s.tokens.join(' '), s.ta, s.id);
    for (const t of s.tokens) assert.ok(byTa.has(t), s.id + ' has unknown token ' + t);
    assert.deepEqual(s.requires, s.tokens.map(t => byTa.get(t).id), s.id);
    assert.equal(s.roman, s.tokens.map(t => byTa.get(t).roman).join(' '), s.id);
  }
});

test('credits carry working source URLs and a dialect caveat', () => {
  assert.ok(SRC.length >= 3);
  assert.ok(SRC.every(s => /^https:\/\//.test(s.url)));
  assert.ok(SRC.some(s => /Sri Lankan Muslims/.test(s.title)));
});
