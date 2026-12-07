import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  isCellRevealed,
  getCellLetter,
  guessLetter,
  guessWord,
  revealAnswers,
  selectRow,
} from '../gameLogic';

describe('Word Reveal Game Logic', () => {
  const SAMPLE_WORDS = ['PLANT', 'SHORE', 'BRICK', 'MOUSE', 'CANDY'];

  // Test 1: Exactly five unique five-letter words are selected.
  it('1. selects exactly five unique five-letter words on initialization', () => {
    const state = createInitialState();
    expect(state.solutionWords).toHaveLength(5);
    const uniqueSet = new Set(state.solutionWords);
    expect(uniqueSet.size).toBe(5);
    state.solutionWords.forEach(word => {
      expect(word).toHaveLength(5);
      expect(word).toMatch(/^[A-Z]{5}$/);
    });
  });

  // Test 2: All 25 tiles are hidden initially.
  it('2. hides all 25 tiles initially', () => {
    const state = createInitialState(SAMPLE_WORDS);
    expect(state.guessedLetters).toHaveLength(0);
    expect(state.revealedLetters).toHaveLength(0);
    expect(state.solvedRows).toHaveLength(0);

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(isCellRevealed(state, r, c)).toBe(false);
        expect(getCellLetter(state, r, c)).toBeNull();
      }
    }
  });

  // Test 3: A letter guess reveals every matching occurrence.
  it('3. reveals every matching occurrence of a guessed letter across all five words', () => {
    // SAMPLE_WORDS: PLANT, SHORE, BRICK, MOUSE, CANDY
    // Letter 'E' appears in SHORE (pos 4) and MOUSE (pos 4)
    // Letter 'A' appears in PLANT (pos 2) and CANDY (pos 1)
    let state = createInitialState(SAMPLE_WORDS);

    const result = guessLetter(state, 'A');
    state = result.state;

    expect(result.result).toBe('revealed');
    expect(result.matchCount).toBe(2);
    expect(state.revealedLetters).toContain('A');

    // Row 0 PLANT -> 'A' at index 2 is revealed
    expect(isCellRevealed(state, 0, 2)).toBe(true);
    expect(getCellLetter(state, 0, 2)).toBe('A');

    // Row 4 CANDY -> 'A' at index 1 is revealed
    expect(isCellRevealed(state, 4, 1)).toBe(true);
    expect(getCellLetter(state, 4, 1)).toBe('A');

    // Non-'A' letters remain hidden
    expect(isCellRevealed(state, 0, 0)).toBe(false); // 'P'
    expect(isCellRevealed(state, 1, 0)).toBe(false); // 'S'
  });

  // Test 4: A wrong letter consumes a guess.
  it('4. consumes a guess when a wrong letter is guessed', () => {
    // Letter 'Z' does not appear in PLANT, SHORE, BRICK, MOUSE, CANDY
    let state = createInitialState(SAMPLE_WORDS);
    const result = guessLetter(state, 'Z');
    state = result.state;

    expect(result.result).toBe('miss');
    expect(result.matchCount).toBe(0);
    expect(state.guessedLetters).toEqual(['Z']);
    expect(state.revealedLetters).not.toContain('Z');

    // All cells remain hidden
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(isCellRevealed(state, r, c)).toBe(false);
      }
    }
  });

  // Test 5: A repeated letter does not consume a guess.
  it('5. does not consume another guess when a repeated letter is guessed', () => {
    let state = createInitialState(SAMPLE_WORDS);

    const res1 = guessLetter(state, 'A');
    state = res1.state;
    expect(state.guessedLetters).toHaveLength(1);

    const res2 = guessLetter(state, 'A');
    expect(res2.result).toBe('already_guessed');
    expect(res2.state.guessedLetters).toHaveLength(1);
    expect(res2.state).toBe(state); // Unchanged state
  });

  // Test 6: Exactly five unique letter guesses are permitted.
  it('6. permits exactly five unique letter guesses', () => {
    let state = createInitialState(SAMPLE_WORDS);
    const guesses = ['A', 'E', 'S', 'I', 'R'];

    guesses.forEach((letter, index) => {
      expect(state.phase).toBe('letters');
      const res = guessLetter(state, letter);
      state = res.state;
      expect(state.guessedLetters).toHaveLength(index + 1);
    });

    expect(state.guessedLetters).toEqual(['A', 'E', 'S', 'I', 'R']);
    expect(state.phase).toBe('words');

    // A 6th letter guess is rejected
    const extraGuess = guessLetter(state, 'T');
    expect(extraGuess.result).toBe('invalid_phase');
  });

  // Test 7: The game transitions to word-solving after the fifth guess.
  it('7. transitions automatically to word-solving after the fifth guess and matches example reveal state', () => {
    let state = createInitialState(SAMPLE_WORDS);
    const guesses = ['A', 'E', 'S', 'I', 'R'];

    guesses.forEach(letter => {
      state = guessLetter(state, letter).state;
    });

    expect(state.phase).toBe('words');
    expect(state.selectedRow).toBe(0);

    // Verify grid matches the example in the prompt:
    // PLANT -> _ _ A _ _
    // SHORE -> S _ _ R E
    // BRICK -> _ R I _ _
    // MOUSE -> _ _ _ S E
    // CANDY -> _ A _ _ _
    const expected = [
      ['_', '_', 'A', '_', '_'],
      ['S', '_', '_', 'R', 'E'],
      ['_', 'R', 'I', '_', '_'],
      ['_', '_', '_', 'S', 'E'],
      ['_', 'A', '_', '_', '_'],
    ];

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const letter = getCellLetter(state, r, c);
        if (expected[r][c] === '_') {
          expect(letter).toBeNull();
        } else {
          expect(letter).toBe(expected[r][c]);
        }
      }
    }
  });

  // Test 8: A correct word guess solves the intended row.
  it('8. solves the intended row when a correct word is guessed', () => {
    let state = createInitialState(SAMPLE_WORDS);
    // Move to words phase
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    // Row 3 is MOUSE (0-indexed: row 3)
    const result = guessWord(state, 3, 'MOUSE');
    state = result.state;

    expect(result.result).toBe('correct');
    expect(state.solvedRows).toContain(3);
  });

  // Test 9: Solving a row reveals its letters globally.
  it('9. reveals all letters of a solved row globally across the entire grid', () => {
    let state = createInitialState(SAMPLE_WORDS);
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    // Guess MOUSE for row 3 (which contains M, O, U, S, E)
    state = guessWord(state, 3, 'MOUSE').state;

    // Now 'O' and 'M' and 'U' should be revealed globally!
    // SHORE (row 1) now has 'O' revealed -> S _ O R E
    // PLANT (row 0) -> _ _ A _ _
    // BRICK (row 2) -> _ R I _ _
    // MOUSE (row 3) -> M O U S E (all revealed)
    // CANDY (row 4) -> _ A _ _ _
    expect(getCellLetter(state, 1, 2)).toBe('O'); // SHORE 'O' at index 2
    expect(getCellLetter(state, 3, 0)).toBe('M');
    expect(getCellLetter(state, 3, 1)).toBe('O');
    expect(getCellLetter(state, 3, 2)).toBe('U');
    expect(getCellLetter(state, 3, 3)).toBe('S');
    expect(getCellLetter(state, 3, 4)).toBe('E');
  });

  // Test 10: An incorrect word guess changes no revealed cells.
  it('10. changes no revealed cells when an incorrect word is guessed', () => {
    let state = createInitialState(SAMPLE_WORDS);
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    const revealedBefore = [...state.revealedLetters];
    const solvedBefore = [...state.solvedRows];
    const incorrectCountBefore = state.incorrectWordGuesses;

    const result = guessWord(state, 0, 'TRACK');
    state = result.state;

    expect(result.result).toBe('incorrect');
    expect(state.incorrectWordGuesses).toBe(incorrectCountBefore + 1);
    expect(state.revealedLetters).toEqual(revealedBefore);
    expect(state.solvedRows).toEqual(solvedBefore);
  });

  // Test 11: The solution never changes during gameplay.
  it('11. preserves the immutable solution words throughout all gameplay actions', () => {
    let state = createInitialState(SAMPLE_WORDS);
    const initialSolutions = [...state.solutionWords];

    // Make various letter guesses
    state = guessLetter(state, 'A').state;
    state = guessLetter(state, 'Z').state;
    state = guessLetter(state, 'E').state;
    state = guessLetter(state, 'I').state;
    state = guessLetter(state, 'O').state;

    expect(state.solutionWords).toEqual(initialSolutions);

    // Make word guesses
    state = guessWord(state, 0, 'WRONG').state;
    state = guessWord(state, 0, 'PLANT').state;

    expect(state.solutionWords).toEqual(initialSolutions);
  });

  // Test 13: Solving all five rows triggers the win screen.
  it('13. transitions phase to "won" and sets finishedAt when all five rows are solved', () => {
    let state = createInitialState(SAMPLE_WORDS);
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    state = guessWord(state, 0, 'PLANT').state;
    expect(state.phase).toBe('words');
    state = guessWord(state, 1, 'SHORE').state;
    expect(state.phase).toBe('words');
    state = guessWord(state, 2, 'BRICK').state;
    expect(state.phase).toBe('words');
    state = guessWord(state, 3, 'MOUSE').state;
    expect(state.phase).toBe('words');
    state = guessWord(state, 4, 'CANDY').state;

    expect(state.phase).toBe('won');
    expect(state.solvedRows).toHaveLength(5);
    expect(state.finishedAt).toBeTypeOf('number');
  });

  // Test 14: Revealing answers ends the game without counting as a win.
  it('14. ends game in "revealed" phase without counting as a win when answers are revealed', () => {
    let state = createInitialState(SAMPLE_WORDS);
    state = guessLetter(state, 'A').state;

    state = revealAnswers(state);
    expect(state.phase).toBe('revealed');
    expect(state.phase).not.toBe('won');
    expect(state.solvedRows).toEqual([0, 1, 2, 3, 4]);

    // All 25 cells are now visible
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(isCellRevealed(state, r, c)).toBe(true);
        expect(getCellLetter(state, r, c)).toBe(SAMPLE_WORDS[r][c]);
      }
    }
  });

  it('allows selecting unsolved rows during Phase 2', () => {
    let state = createInitialState(SAMPLE_WORDS);
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = guessLetter(state, l).state;
    });

    state = selectRow(state, 3);
    expect(state.selectedRow).toBe(3);

    // Solve row 3
    state = guessWord(state, 3, 'MOUSE').state;

    // Cannot select row 3 anymore
    const trySelectSolved = selectRow(state, 3);
    expect(trySelectSolved.selectedRow).not.toBe(3);
  });
});
