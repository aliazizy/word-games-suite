import { GameState, GameStats, GameHistoryItem } from './types';
import { validateGameState } from './gameLogic';

export const STORAGE_GAME_KEY = 'word_reveal_game_state_v1';
export const STORAGE_STATS_KEY = 'word_reveal_stats_v1';
export const STORAGE_THEME_KEY = 'word_reveal_theme_preference';

const DEFAULT_STATS: GameStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  currentStreak: 0,
  maxStreak: 0,
  totalIncorrectGuesses: 0,
  bestTimeMs: null,
  recentHistory: [],
};

/**
 * Saves current game state to local storage.
 */
export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_GAME_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save Word Reveal game state:', e);
  }
}

/**
 * Loads and validates active game state from local storage.
 */
export function loadGameState(): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateGameState(parsed);
  } catch (e) {
    console.error('Failed to load Word Reveal game state:', e);
    return null;
  }
}

/**
 * Clears active game state from local storage.
 */
export function clearGameState(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_GAME_KEY);
  } catch (e) {
    console.error('Failed to clear Word Reveal game state:', e);
  }
}

/**
 * Loads player statistics from local storage.
 */
export function loadGameStats(): GameStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = localStorage.getItem(STORAGE_STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw);
    return {
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      gamesWon: Number(parsed.gamesWon) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      maxStreak: Number(parsed.maxStreak) || 0,
      totalIncorrectGuesses: Number(parsed.totalIncorrectGuesses) || 0,
      bestTimeMs: typeof parsed.bestTimeMs === 'number' ? parsed.bestTimeMs : null,
      recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory : [],
    };
  } catch (e) {
    console.error('Failed to load Word Reveal stats:', e);
    return DEFAULT_STATS;
  }
}

/**
 * Records game result in statistics when a game concludes.
 */
export function recordGameStats(state: GameState): GameStats {
  const current = loadGameStats();
  const isWon = state.phase === 'won';
  const durationMs = state.finishedAt && state.startedAt ? Math.max(0, state.finishedAt - state.startedAt) : 0;

  const nextPlayed = current.gamesPlayed + 1;
  const nextWon = isWon ? current.gamesWon + 1 : current.gamesWon;
  const nextStreak = isWon ? current.currentStreak + 1 : 0;
  const nextMaxStreak = Math.max(current.maxStreak, nextStreak);
  const nextIncorrect = current.totalIncorrectGuesses + state.incorrectWordGuesses;

  let nextBestTime = current.bestTimeMs;
  if (isWon && durationMs > 0) {
    if (nextBestTime === null || durationMs < nextBestTime) {
      nextBestTime = durationMs;
    }
  }

  const historyItem: GameHistoryItem = {
    gameId: state.gameId,
    won: isWon,
    timeMs: durationMs,
    incorrectGuesses: state.incorrectWordGuesses,
    date: new Date().toISOString(),
  };

  const nextStats: GameStats = {
    gamesPlayed: nextPlayed,
    gamesWon: nextWon,
    currentStreak: nextStreak,
    maxStreak: nextMaxStreak,
    totalIncorrectGuesses: nextIncorrect,
    bestTimeMs: nextBestTime,
    recentHistory: [historyItem, ...current.recentHistory].slice(0, 20),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(nextStats));
    } catch (e) {
      console.error('Failed to save Word Reveal stats:', e);
    }
  }

  return nextStats;
}
