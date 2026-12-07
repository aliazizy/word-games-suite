export const answers = {
  5: 'apple beach bread brick chair cloud crane cream dance dream drink earth field flame floor focus fruit glass grape grass green heart honey house juice lemon light magic metal money mouse music night ocean paint paper party peace piano place plain plant plate point power queen quiet radio river round score shape sheep shirt shoes sleep smile snake snow storm sugar table thing tiger toast today touch train truck water whale wheat white woman world'.split(' ').filter(w => w.length === 5),
  6: 'animal banana basket beauty bottle branch bridge butter button camera candle carrot castle chance cheese cherry circle coffee cookie cotton course desert dinner doctor dollar dragon drawer dreamer family farmer father finger flower forest friend frozen future garden gentle ground guitar hammer handle health helmet island jacket jungle kitten ladder laptop lawyer lesson letter little market master memory mirror monkey mother muffin museum napkin nature needle number orange palace parcel parent pencil people pepper person pillow planet player pocket police potato purple rabbit racket reason recipe record repair ribbon rocket school screen search season secret shadow silver sister soccer spider spirit spring square stairs street strong summer sunset system target tennis ticket timber tomato tongue travel turtle valley velvet village window winter wonder yellow'.split(' ').filter(w => w.length === 6),
};

export function scoreGuess(answer, guess) {
  answer = answer.toLowerCase(); guess = guess.toLowerCase();
  let score = 0;
  const remaining = {};
  for (let i = 0; i < answer.length; i++) {
    if (answer[i] === guess[i]) score += 100;
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] !== answer[i] && remaining[guess[i]] > 0) {
      score += 10; remaining[guess[i]]--;
    }
  }
  return score;
}

export function getCellScores(answer, guess) {
  if (!answer || !guess) return [];
  answer = answer.toLowerCase();
  guess = guess.toLowerCase();
  const scores = Array(guess.length).fill(0);
  const remaining = {};
  for (let i = 0; i < answer.length; i++) {
    if (answer[i] === guess[i]) scores[i] = 100;
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (scores[i] !== 100 && remaining[guess[i]] > 0) {
      scores[i] = 10;
      remaining[guess[i]]--;
    }
  }
  return scores;
}

export function getKeyboardStatuses(answer, guesses) {
  const statuses = {};
  if (!answer || !guesses || !Array.isArray(guesses)) return statuses;
  const lowerAnswer = answer.toLowerCase();

  for (const g of guesses) {
    if (!g || !g.word) continue;
    const guessWord = g.word.toLowerCase();
    const cellScores = getCellScores(lowerAnswer, guessWord);
    for (let i = 0; i < guessWord.length; i++) {
      const char = guessWord[i];
      const score = cellScores[i];
      if (score > 0) {
        statuses[char] = 'scored';
      } else if (statuses[char] !== 'scored') {
        statuses[char] = 'eliminated';
      }
    }
  }
  return statuses;
}

export function getNextRevealedIndices(length, currentRevealed = []) {
  const currentSet = new Set(currentRevealed);
  const unrevealed = Array.from({ length }, (_, i) => i).filter(i => !currentSet.has(i));
  if (unrevealed.length === 0) return [...currentRevealed];
  const next = unrevealed[Math.floor(Math.random() * unrevealed.length)];
  return [...currentRevealed, next];
}

export function maskQuoteWord(quote, answer) {
  if (!quote || !answer) return quote;
  const mask = '• '.repeat(answer.length).trim();
  return quote.replace(new RegExp(`\\b${answer}(s|ed|ing|d|es)?\\b`, 'gi'), () => `[${mask}]`);
}

export function newRound(length, previous, revealCount = 0) {
  const pool = answers[length].filter(w => w !== previous);
  const answer = pool[Math.floor(Math.random() * pool.length)];
  const positions = Array.from({ length }, (_, i) => i);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const count = Math.max(0, Math.min(revealCount, length));
  const revealedIndices = positions.slice(0, count);
  const revealedLetters = {};
  for (const idx of revealedIndices) {
    revealedLetters[idx] = answer[idx];
  }
  return {
    roundId: 'local-' + Math.random().toString(36).slice(2, 9),
    length,
    answer,
    revealedLetters,
    revealedIndices,
    revealed: revealedIndices,
    guesses: [],
    quote: null,
    author: null,
    source: 'curated',
    keyboardStatuses: {}
  };
}

export async function fetchRound(length, previous, revealCount = 0, previousRoundId) {
  try {
    const params = new URLSearchParams({ length: String(length), revealCount: String(revealCount) });
    params.set('mode', 'random');
    if (previousRoundId) params.set('previousRoundId', previousRoundId);
    if (previous) params.set('previous', previous);
    const res = await fetch(`/api/quote-round?${params}`);
    if (res.ok) {
      const data = await res.json();
      if (data.roundId && typeof data.length === 'number') {
        const revealedIndices = Array.isArray(data.revealedIndices) ? data.revealedIndices : [];
        const revealedLetters = data.revealed || {};
        return {
          roundId: data.roundId,
          length: data.length,
          answer: data.answer || '', // Server never sends answer during active game!
          revealedLetters,
          revealedIndices,
          revealed: revealedIndices,
          guesses: [],
          quote: data.quote || null,
          author: data.author || null,
          source: data.source || 'env',
          keyboardStatuses: {}
        };
      }
    }
  } catch {
    // Fallback on network/offline
  }
  return newRound(length, previous, revealCount);
}

export async function submitGuessApi(roundId, word) {
  try {
    const res = await fetch('/api/guess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roundId, word })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {}
  return null;
}

export async function requestHelpApi(roundId) {
  try {
    const res = await fetch('/api/help', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roundId })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {}
  return null;
}
