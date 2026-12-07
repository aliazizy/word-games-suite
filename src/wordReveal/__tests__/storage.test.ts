import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveGameState,
  loadGameState,
  recordGameStats,
} from '../storage';
import { createInitialState, guessLetter, guessWord } from '../gameLogic';

describe('Word Reveal Storage & State Restoration', () => {
  const SAMPLE_WORDS = ['PLANT', 'SHORE', 'BRICK', 'MOUSE', 'CANDY'];

  beforeEach(() => {
    localStorage.clear();
  });

  // Test 12: Refreshing restores the same game.
  it('12. restores the exact game state after save and reload (refresh simulation)', () => {
    let state = createInitialState(SAMPLE_WORDS, 'test-game-123', 100000);
    state = guessLetter(state, 'A').state;
    state = guessLetter(state, 'E').state;

    // Save state (as happens on each action)
    saveGameState(state);

    // Simulate page reload by loading from storage
    const restored = loadGameState();

    expect(restored).not.toBeNull();
    expect(restored?.gameId).toBe('test-game-123');
    expect(restored?.solutionWords).toEqual(SAMPLE_WORDS);
    expect(restored?.guessedLetters).toEqual(['A', 'E']);
    expect(restored?.revealedLetters).toEqual(['A', 'E']);
    expect(restored?.phase).toBe('letters');
    expect(restored?.startedAt).toBe(100000);
  });

  it('rejects corrupted or malformed localStorage data gracefully', () => {
    localStorage.setItem('word_reveal_game_state_v1', 'not valid json');
    expect(loadGameState()).toBeNull();

    localStorage.setItem(
      'word_reveal_game_state_v1',
      JSON.stringify({ solutionWords: ['SHORT'], phase: 'letters' }) // Only 1 word
    );
    expect(loadGameState()).toBeNull();

    localStorage.setItem(
      'word_reveal_game_state_v1',
      JSON.stringify({
        solutionWords: ['APPLE', 'APPLE', 'CANDY', 'PLANT', 'SHORE'], // duplicate words
        phase: 'letters',
      })
    );
    expect(loadGameState()).toBeNull();
  });

  it('correctly tracks game statistics for wins and reveals', () => {
    let state = createInitialState(SAMPLE_WORDS);
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    // Make an incorrect word guess
    state = guessWord(state, 0, 'FLAME').state;

    // Solve all 5 rows
    SAMPLE_WORDS.forEach((word, idx) => {
      state = guessWord(state, idx, word).state;
    });

    expect(state.phase).toBe('won');
    const stats = recordGameStats(state);

    expect(stats.gamesPlayed).toBe(1);
    expect(stats.gamesWon).toBe(1);
    expect(stats.currentStreak).toBe(1);
    expect(stats.maxStreak).toBe(1);
    expect(stats.totalIncorrectGuesses).toBe(1);
    expect(stats.recentHistory).toHaveLength(1);
    expect(stats.recentHistory[0].won).toBe(true);
  });
});
