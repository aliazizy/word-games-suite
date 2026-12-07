import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeChallenge, decodeChallenge, challengeUrl, formatTime } from './challenge.js';
const data = { v: 1, word: 'garden', clues: [1,4], name: 'Alí 🌱', attempts: 4, duration: 65000, quote: 'A garden is a grand teacher.', author: 'Gertrude Jekyll' };
test('challenge links round-trip the exact puzzle, clues, name and result', () => {
  const token = encodeChallenge(data);
  assert.deepEqual(decodeChallenge(token), data);
  const url = new URL(challengeUrl('https://wordscore.example/?old=yes#old', token));
  assert.equal(url.search, '');
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('challenge'), token);
  assert.equal(formatTime(data.duration), '1m 05s');

  const zeroCluesData = { ...data, clues: [] };
  const zeroToken = encodeChallenge(zeroCluesData);
  assert.deepEqual(decodeChallenge(zeroToken), zeroCluesData);
});
test('malformed and out-of-range challenge data is rejected', () => {
  for (const change of [{word:'foobar1'}, {word:'four'}, {clues:[1,1]}, {clues:[1,6]}, {attempts:11}, {duration:-1}, {duration:Infinity}, {name:''}, {v:2}]) {
    assert.throws(() => encodeChallenge({...data,...change}));
  }
  for (const token of ['%', 'e30', 'x'.repeat(2001)]) assert.throws(() => decodeChallenge(token));
});
