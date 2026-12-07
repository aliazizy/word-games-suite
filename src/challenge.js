import { answers } from './game.js';

export function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

export function validateChallenge(data) {
  if (!data || data.v !== 1
    || typeof data.word !== 'string' || !/^[a-z]{5,6}$/.test(data.word.toLowerCase())
    || (!answers[data.word.length]?.includes(data.word.toLowerCase()) && !/^[a-z]{5,6}$/.test(data.word.toLowerCase()))
    || !Array.isArray(data.clues) || data.clues.length < 0 || data.clues.length >= data.word.length || new Set(data.clues).size !== data.clues.length
    || !data.clues.every(i => Number.isInteger(i) && i >= 0 && i < data.word.length)
    || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 60
    || !Number.isInteger(data.attempts) || data.attempts < 1 || data.attempts > 10
    || !Number.isSafeInteger(data.duration) || data.duration < 0 || data.duration > 31536000000) {
    throw new Error('This challenge link is invalid. Start a new round instead.');
  }
  const result = { v: 1, word: data.word.toLowerCase(), clues: data.clues, name: data.name.trim(), attempts: data.attempts, duration: data.duration };
  if (typeof data.quote === 'string' && data.quote.trim().length <= 500) result.quote = data.quote.trim();
  if (typeof data.author === 'string' && data.author.trim().length <= 100) result.author = data.author.trim();
  return result;
}

export function encodeChallenge(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(validateChallenge(data)));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function decodeChallenge(token) {
  if (!token || token.length > 2000 || !/^[\w-]+$/.test(token)) throw new Error('This challenge link is invalid. Start a new round instead.');
  try {
    const bytes = Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
    return validateChallenge(JSON.parse(new TextDecoder().decode(bytes)));
  } catch { throw new Error('This challenge link is invalid. Start a new round instead.'); }
}

export function challengeUrl(base, token) {
  const url = new URL(base);
  url.search = ''; url.hash = `challenge=${token}`;
  return url.href;
}
