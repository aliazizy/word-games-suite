import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPuzzleEmojiGrid, generatePuzzleText, getSocialShareUrls } from './shareHelper.js';

test('getPuzzleEmojiGrid maps scores to colored emoji boxes', () => {
  const answer = 'planet';
  const guesses = [
    { word: 'parrot', score: 210 },
    { word: 'planet', score: 600 }
  ];
  const grid = getPuzzleEmojiGrid(answer, guesses);
  const lines = grid.split('\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[1], '🟩🟩🟩🟩🟩🟩');
  assert.ok(lines[0].includes('🟩'));
});

test('generatePuzzleText generates full formatted text with challenge link', () => {
  const round = {
    answer: 'garden',
    revealed: [0, 3],
    guesses: [
      { word: 'golden', score: 400 },
      { word: 'garden', score: 600 }
    ],
    startedAt: 100000,
    finishedAt: 165000,
    quote: 'To plant a garden is to believe in tomorrow.',
    author: 'Audrey Hepburn'
  };
  const text = generatePuzzleText(round, 'Alex', 'https://wordsgame.azurewebsites.net');
  assert.ok(text.includes('Wordscore · Alex\'s Puzzle'));
  assert.ok(text.includes('Solved in 2 attempts'));
  assert.ok(text.includes('🟩🟩🟩🟩🟩🟩'));
  assert.ok(text.includes('#challenge='));
});

test('getSocialShareUrls creates valid URLs for Twitter, Facebook, WhatsApp, and Reddit', () => {
  const round = {
    answer: 'smile',
    revealed: [0, 2],
    guesses: [{ word: 'smile', score: 500 }],
    startedAt: 1000,
    finishedAt: 5000
  };
  const urls = getSocialShareUrls(round, 'Sam', 'https://wordsgame.azurewebsites.net');
  assert.ok(urls.twitter.startsWith('https://twitter.com/intent/tweet?'));
  assert.ok(urls.facebook.startsWith('https://www.facebook.com/sharer/'));
  assert.ok(urls.whatsapp.startsWith('https://api.whatsapp.com/send?'));
  assert.ok(urls.reddit.startsWith('https://www.reddit.com/submit?'));
});
