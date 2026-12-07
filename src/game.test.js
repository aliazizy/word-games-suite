import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answers, newRound, scoreGuess, getCellScores, getKeyboardStatuses, getNextRevealedIndices } from './game.js';
test('scores exact matches and misplaced letters', () => {
  assert.equal(scoreGuess('garden','racket'),210);
  assert.equal(scoreGuess('garden','target'),310);
  assert.equal(scoreGuess('garden','garden'),600);
  assert.equal(scoreGuess('brick','price'),300);
});
test('duplicate guesses cannot score the same answer letter twice', () => {
  assert.equal(scoreGuess('plant','tiana'),210);
  assert.equal(scoreGuess('crane','anika'),20);
  assert.equal(scoreGuess('apple','papal'),130);
});
test('getCellScores returns exact per-cell scores summing to total score', () => {
  assert.deepEqual(getCellScores('garden', 'racket'), [10, 100, 0, 0, 100, 0]);
  assert.deepEqual(getCellScores('garden', 'target'), [0, 100, 100, 10, 100, 0]);
  assert.deepEqual(getCellScores('apple', 'papal'), [10, 10, 100, 0, 10]);
  assert.deepEqual(getCellScores('crane', 'anika'), [10, 10, 0, 0, 0]);
  assert.deepEqual(getCellScores('brick', 'brick'), [100, 100, 100, 100, 100]);
});
test('each round reveals zero positions by default and avoids the previous word', () => {
  for (const length of [5,6]) {
    let previous;
    for(let i=0;i<100;i++) {
      const round = newRound(length,previous);
      assert.equal(round.answer.length,length);
      assert.ok(answers[length].includes(round.answer));
      assert.notEqual(round.answer,previous);
      assert.deepEqual(round.revealed, []);
      assert.equal(round.revealed.length, 0);
      assert.deepEqual(round.guesses,[]);
      previous=round.answer;
    }
  }
});

test('rounds can use a custom number of revealed positions including 0', () => {
  for (const length of [5,6]) {
    const round3 = newRound(length, undefined, 3);
    assert.equal(round3.revealed.length, 3);
    assert.equal(new Set(round3.revealed).size, 3);
    assert.ok(round3.revealed.every(index => index>=0 && index<length));

    const round2 = newRound(length, undefined, 2);
    assert.equal(round2.revealed.length, 2);
    assert.equal(new Set(round2.revealed).size, 2);
    assert.ok(round2.revealed.every(index => index>=0 && index<length));

    const round0 = newRound(length, undefined, 0);
    assert.deepEqual(round0.revealed, []);
    assert.equal(round0.revealed.length, 0);
  }
});

test('getKeyboardStatuses marks 0-point letters as eliminated and scored letters as scored', () => {
  // Answer: 'crane'
  // Guess: 'cloth' -> c(100), l(0), o(0), t(0), h(0)
  const statuses1 = getKeyboardStatuses('crane', [{ word: 'cloth' }]);
  assert.equal(statuses1['c'], 'scored');
  assert.equal(statuses1['l'], 'eliminated');
  assert.equal(statuses1['o'], 'eliminated');
  assert.equal(statuses1['t'], 'eliminated');
  assert.equal(statuses1['h'], 'eliminated');
  assert.equal(statuses1['r'], undefined); // not guessed yet

  // Second guess: 'train' -> t(0), r(100), a(100), i(0), n(100)
  const statuses2 = getKeyboardStatuses('crane', [{ word: 'cloth' }, { word: 'train' }]);
  assert.equal(statuses2['c'], 'scored');
  assert.equal(statuses2['r'], 'scored');
  assert.equal(statuses2['a'], 'scored');
  assert.equal(statuses2['n'], 'scored');
  assert.equal(statuses2['t'], 'eliminated');
  assert.equal(statuses2['i'], 'eliminated');
  assert.equal(statuses2['l'], 'eliminated');
  assert.equal(statuses2['o'], 'eliminated');
  assert.equal(statuses2['h'], 'eliminated');

  // Double letter case: answer 'plant', guess 'tiana'
  // t: 10, i: 0, a: 100, n: 10, a: 0 (second a scores 0, but 'a' is in word and scored 100)
  const statusesDuplicate = getKeyboardStatuses('plant', [{ word: 'tiana' }]);
  assert.equal(statusesDuplicate['a'], 'scored'); // Must NOT be eliminated!
  assert.equal(statusesDuplicate['t'], 'scored');
  assert.equal(statusesDuplicate['n'], 'scored');
  assert.equal(statusesDuplicate['i'], 'eliminated');
});

test('getNextRevealedIndices reveals exactly one additional unrevealed index', () => {
  const revealed0 = [];
  const revealed1 = getNextRevealedIndices(6, revealed0);
  assert.equal(revealed1.length, 1);
  assert.ok(revealed1[0] >= 0 && revealed1[0] < 6);

  const revealed2 = getNextRevealedIndices(6, revealed1);
  assert.equal(revealed2.length, 2);
  assert.equal(new Set(revealed2).size, 2);

  // When all are revealed, returns the same set
  const full = [0, 1, 2, 3, 4, 5];
  assert.deepEqual(getNextRevealedIndices(6, full), full);
});
