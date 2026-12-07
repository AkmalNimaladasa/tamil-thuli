const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'audio', 'manifest.json'), 'utf8'));

test('every letter, word and sentence has a real MP3 recording', () => {
  assert.equal(manifest.count, 421);
  assert.equal(manifest.license, 'CC-BY-4.0');
  assert.equal(Object.keys(manifest.files).length, 421);
  for (const [id, rel] of Object.entries(manifest.files)) {
    const file = path.join(root, rel.split('?')[0]);
    assert.ok(fs.existsSync(file), id + ' missing ' + file);
    assert.ok(fs.statSync(file).size > 500, id + ' empty audio');
  }
});

test('audio credits name the CC-BY voice and disclose synthetic speech', () => {
  const text = fs.readFileSync(path.join(root, 'audio', 'CREDITS.md'), 'utf8');
  assert.match(text, /Piper/);
  assert.match(text, /CC BY 4\.0/);
  assert.match(text, /computer-generated/);
});
