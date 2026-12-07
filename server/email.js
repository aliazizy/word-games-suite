import { decodeChallenge, challengeUrl, formatTime } from '../src/challenge.js';
import { newRound } from '../src/game.js';

export function publicUrl(env) {
  try {
    const url = new URL(env.PUBLIC_APP_URL);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.') || /^(localhost|127\.|0\.|192\.168\.|10\.)/.test(url.hostname)) return null;
    return url.origin + url.pathname;
  } catch { return null; }
}

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const quotesData = JSON.parse(readFileSync(join(__dirname, 'data', 'quotes.json'), 'utf8'));

export function parseEnvQuotesFromText(text) {
  const result = {};
  if (!text || typeof text !== 'string') return result;
  const patterns = [
    { len: 5, regex: /(?:^|\n)\s*(?:5[-_]CHAR(?:[-_]WORD)?|FIVE_CHAR_WORD|WORD[-_]5(?:[-_]CHAR)?)\s*=\s*(\{[\s\S]*?\}|"[^"]*"|'[^']*'|`[^`]*`|[^\n]+)/i },
    { len: 6, regex: /(?:^|\n)\s*(?:6[-_]CHAR(?:[-_]WORD)?|SIX_CHAR_WORD|WORD[-_]6(?:[-_]CHAR)?)\s*=\s*(\{[\s\S]*?\}|"[^"]*"|'[^']*'|`[^`]*`|[^\n]+)/i }
  ];
  for (const { len, regex } of patterns) {
    const match = text.match(regex);
    if (match) {
      let raw = match[1].trim();
      if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
        raw = raw.slice(1, -1);
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.word) {
          result[len] = {
            quote: parsed.quote || null,
            author: parsed.author || null,
            word: String(parsed.word).trim().toLowerCase(),
            source: 'env'
          };
        }
      } catch {
        if (/^[a-zA-Z]{5,6}$/.test(raw.trim())) {
          result[len] = {
            quote: null,
            author: null,
            word: raw.trim().toLowerCase(),
            source: 'env'
          };
        }
      }
    }
  }
  return result;
}

export function getEnvQuote(length = 6, env = process.env) {
  const keys5 = ['5-CHAR-WORD', '5_CHAR_WORD', 'FIVE_CHAR_WORD', 'WORD_5_CHAR', 'WORD_5', '5-CHAR', '5_CHAR'];
  const keys6 = ['6-CHAR-WORD', '6_CHAR_WORD', 'SIX_CHAR_WORD', 'WORD_6_CHAR', 'WORD_6', '6-CHAR', '6_CHAR'];
  const targetKeys = length === 5 ? keys5 : keys6;

  if (env && typeof env === 'object') {
    for (const key of targetKeys) {
      const val = env[key];
      if (val) {
        if (typeof val === 'object' && val.word) {
          return {
            quote: val.quote || null,
            author: val.author || null,
            word: String(val.word).trim().toLowerCase(),
            source: 'env'
          };
        }
        if (typeof val === 'string') {
          try {
            const parsed = JSON.parse(val);
            if (parsed && typeof parsed === 'object' && parsed.word) {
              return {
                quote: parsed.quote || null,
                author: parsed.author || null,
                word: String(parsed.word).trim().toLowerCase(),
                source: 'env'
              };
            }
          } catch {
            if (/^[a-zA-Z]{5,6}$/.test(val.trim())) {
              return {
                quote: null,
                author: null,
                word: val.trim().toLowerCase(),
                source: 'env'
              };
            }
          }
        }
      }
    }
  }

  try {
    const envFilePaths = [join(process.cwd(), '.env'), join(__dirname, '..', '.env')];
    for (const envPath of envFilePaths) {
      try {
        const text = readFileSync(envPath, 'utf8');
        const parsedMap = parseEnvQuotesFromText(text);
        if (parsedMap[length] && parsedMap[length].word && parsedMap[length].word.length === length) {
          return parsedMap[length];
        }
      } catch {}
    }
  } catch {}

  return null;
}

export function getRandomQuote(length = 6, previous = '', env = process.env) {
  const envQuote = getEnvQuote(length, env);
  if (envQuote && envQuote.word && envQuote.word.length === length) {
    return envQuote;
  }

  const poolKey = length === 5 ? 'quotes_5_letters' : 'quotes_6_letters';
  const pool = quotesData[poolKey] || quotesData.quotes_6_letters || [];
  if (!pool || pool.length === 0) return null;

  const candidates = pool.filter(item => item.word.toLowerCase() !== previous.toLowerCase());
  const list = candidates.length > 0 ? candidates : pool;
  const selected = list[Math.floor(Math.random() * list.length)];

  return {
    quote: selected.quote,
    author: selected.author,
    word: selected.word.toLowerCase(),
    source: 'quotes-json'
  };
}

export function prepareEmail(body, env) {
  const challenge = decodeChallenge(body.token);
  if (typeof body.friendName !== 'string' || !body.friendName.trim() || body.friendName.length > 60
    || typeof body.email !== 'string' || body.email.length > 254 || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(body.email)
    || typeof body.requestId !== 'string' || !/^[\w-]{20,64}$/.test(body.requestId)) throw new Error('Enter a valid friend’s name and email address.');
  const base = publicUrl(env);
  if (!base) throw new Error('A public website URL must be configured before sending challenges.');
  const link = challengeUrl(base, body.token);
  return {
    from: env.EMAIL_FROM,
    to: [body.email],
    subject: 'A friend challenged you to Wordscore!',
    text: `Hi ${body.friendName.trim()},\n\n${challenge.name} solved a ${challenge.word.length}-letter Wordscore puzzle in ${challenge.attempts} ${challenge.attempts === 1 ? 'attempt' : 'attempts'} and ${formatTime(challenge.duration)}.\n\nCan you beat them? Play the same word with the same clues:\n${link}\n\nYou have 10 valid guesses. Your timer starts when you accept the challenge.\n\nSent from Wordscore at a friend’s request.`,
  };
}

import { randomUUID } from 'node:crypto';
import { scoreGuess, getCellScores, getKeyboardStatuses } from '../src/game.js';

export function createApi({ env = process.env, send = fetch, now = Date.now } = {}) {
  const limits = new Map();
  const activeRounds = new Map();
  let daily = { day: 0, count: 0 };
  return async function api(req, res, next) {
    const path = req.url?.split('?')[0];
    if (!path?.startsWith('/api/')) return next();
    const json = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    const time = now();

    // Prune expired rounds (> 24 hours old)
    for (const [id, r] of activeRounds) {
      if (time - (r.createdAt || 0) > 86400000) activeRounds.delete(id);
    }

    if (path === '/api/quote-round' && req.method === 'GET') {
      try {
        const url = new URL(req.url, 'http://localhost');
        const length = Math.min(6, Math.max(5, Number(url.searchParams.get('length')) || 6));
        const rawReveal = url.searchParams.get('revealCount');
        const parsedReveal = rawReveal !== null && !isNaN(Number(rawReveal)) ? Number(rawReveal) : 0;
        const revealCount = Math.min(length - 1, Math.max(0, parsedReveal));
        const previousRound = activeRounds.get(url.searchParams.get('previousRoundId'));
        const previous = previousRound?.answer || (url.searchParams.get('previous') || '').toLowerCase();
        const randomMode = url.searchParams.get('mode') === 'random';

        const quoteResult = getRandomQuote(length, previous, randomMode ? {} : env);
        const word = (quoteResult?.word || (length === 5 ? 'focus' : 'future')).toLowerCase();
        const positions = Array.from({ length }, (_, i) => i);
        for (let i = positions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [positions[i], positions[j]] = [positions[j], positions[i]];
        }
        const revealedIndices = positions.slice(0, Math.min(revealCount, length));
        const revealedLetters = {};
        for (const idx of revealedIndices) {
          revealedLetters[idx] = word[idx];
        }

        const roundId = randomUUID();
        activeRounds.set(roundId, {
          roundId,
          answer: word,
          quote: quoteResult?.quote || null,
          author: quoteResult?.author || null,
          length,
          revealedIndices,
          revealedLetters,
          guesses: [],
          helpCount: 0,
          maxGuesses: 10,
          isOver: false,
          createdAt: time
        });

        // NEVER send the secret answer or quote with the answer to the client!
        return json(200, {
          roundId,
          length,
          revealed: revealedLetters,
          revealedIndices,
          maxGuesses: 10,
          source: quoteResult?.source || 'env'
        });
      } catch {
        const roundId = randomUUID();
        activeRounds.set(roundId, {
          roundId,
          answer: 'future',
          quote: null,
          author: null,
          length: 6,
          revealedIndices: [],
          revealedLetters: {},
          guesses: [],
          helpCount: 0,
          maxGuesses: 10,
          isOver: false,
          createdAt: time
        });
        return json(200, {
          roundId,
          length: 6,
          revealed: {},
          revealedIndices: [],
          maxGuesses: 10,
          source: 'fallback'
        });
      }
    }

    if (path === '/api/guess' && req.method === 'POST') {
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (Buffer.byteLength(raw) > 8192) return json(413, { error: 'Request too large.' });
        }
        const body = JSON.parse(raw);
        const { roundId, word } = body || {};
        if (!roundId || typeof word !== 'string') {
          return json(400, { error: 'roundId and word are required.' });
        }
        const round = activeRounds.get(roundId);
        if (!round) {
          return json(404, { error: 'Round not found. Start a new game.' });
        }
        const cleanWord = word.trim().toLowerCase();
        if (cleanWord.length !== round.length) {
          return json(400, { error: `Guess must be ${round.length} letters.` });
        }

        const score = scoreGuess(round.answer, cleanWord);
        const isWin = cleanWord === round.answer;
        if (!round.guesses.some(g => g.word === cleanWord)) {
          round.guesses.push({ word: cleanWord, score });
        }
        const isOver = isWin || round.guesses.length >= round.maxGuesses;
        if (isOver) round.isOver = true;

        // Reveal any characters the user got in the right position (exact match at index i)
        for (let i = 0; i < round.length; i++) {
          if (cleanWord[i] === round.answer[i]) {
            round.revealedLetters[i] = round.answer[i];
            if (!round.revealedIndices.includes(i)) {
              round.revealedIndices.push(i);
            }
          }
        }

        const keyboardStatuses = getKeyboardStatuses(round.answer, round.guesses);

        return json(200, {
          score,
          isWin,
          isOver,
          revealed: round.revealedLetters,
          revealedIndices: round.revealedIndices,
          keyboardStatuses,
          guesses: round.guesses,
          ...(isOver ? { answer: round.answer, quote: round.quote, author: round.author } : {})
        });
      } catch {
        return json(400, { error: 'Invalid guess request.' });
      }
    }

    if (path === '/api/help' && req.method === 'POST') {
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (Buffer.byteLength(raw) > 8192) return json(413, { error: 'Request too large.' });
        }
        const body = JSON.parse(raw);
        const { roundId } = body || {};
        if (!roundId) return json(400, { error: 'roundId is required.' });
        const round = activeRounds.get(roundId);
        if (!round) return json(404, { error: 'Round not found.' });

        if (round.isOver) return json(400, { error: 'Round is already over.' });
        const requiredAttempts = Math.ceil((round.maxGuesses || 10) / 2);
        if (round.guesses.length < requiredAttempts) {
          return json(400, { error: `Help unlocks after ${requiredAttempts} attempts.` });
        }
        if ((round.helpCount || 0) >= 1) {
          return json(400, { error: 'Maximum help already used (only 1 hint allowed).' });
        }

        const currentSet = new Set(round.revealedIndices);
        const unrevealed = Array.from({ length: round.length }, (_, i) => i).filter(i => !currentSet.has(i));
        if (unrevealed.length === 0) {
          return json(200, {
            revealed: round.revealedLetters,
            revealedIndices: round.revealedIndices,
            helpCount: round.helpCount
          });
        }

        const nextIndex = unrevealed[Math.floor(Math.random() * unrevealed.length)];
        const letter = round.answer[nextIndex];
        round.revealedIndices.push(nextIndex);
        round.revealedLetters[nextIndex] = letter;
        round.helpCount = (round.helpCount || 0) + 1;

        return json(200, {
          revealed: round.revealedLetters,
          revealedIndices: round.revealedIndices,
          helpCount: round.helpCount,
          newlyRevealedIndex: nextIndex,
          newlyRevealedLetter: letter
        });
      } catch {
        return json(400, { error: 'Invalid help request.' });
      }
    }
    const base = publicUrl(env);
    const enabled = !!(base && env.RESEND_API_KEY && env.EMAIL_FROM);
    if (path === '/api/share-config' && req.method === 'GET') return json(200, { emailEnabled: enabled, publicUrl: base });
    if (path !== '/api/challenges') return json(404, { error: 'Not found.' });
    if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
    if (!enabled) return json(503, { error: 'Email sharing is not configured yet. Contact the site owner.' });
    if (req.headers.origin !== new URL(base).origin) return json(403, { error: 'Send challenges from the game website.' });
    if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'JSON required.' });
    for (const [key, value] of limits) if (value.until <= time) limits.delete(key);
    const ip = req.socket.remoteAddress;
    const limit = limits.get(ip) || { count: 0, until: time + 3600000 };
    const day = Math.floor(time / 86400000);
    if (daily.day !== day) daily = { day, count: 0 };
    if (limit.count >= 5 || daily.count >= 100) return json(429, { error: 'Sharing limit reached. Please try again later.' });
    let body;
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 8192) return json(413, { error: 'Request too large.' }); }
      body = JSON.parse(raw);
    } catch { return json(400, { error: 'Invalid request.' }); }
    let email;
    try { email = prepareEmail(body, env); } catch (error) { return json(400, { error: error.message }); }
    limit.count++; limits.set(ip, limit); daily.count++;
    try {
      const result = await send('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': body.requestId },
        body: JSON.stringify(email), signal: AbortSignal.timeout(15000),
      });
      if (!result.ok) return json(502, { error: 'The email service could not send your challenge. Please try again later.' });
      return json(200, { sent: true });
    } catch { return json(502, { error: 'Email delivery could not be confirmed. Please retry; the same request won’t send twice.' }); }
  };
}
