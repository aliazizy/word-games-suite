import { GameState, LetterGuessResult, WordGuessResult, WordGuessRecord } from './types';
import { getRandomSolutionWords, isValid5LetterWord } from './wordList';

/**
 * Creates the initial game state.
 * @param customSolutionWords Optional fixed 5 words for deterministic testing.
 * @param customId Optional game ID.
 * @param startTime Optional start timestamp.
 */
export function createInitialState(
  customSolutionWords?: string[],
  customId?: string,
  startTime?: number
): GameState {
  let solutionWords: string[];

  if (customSolutionWords && customSolutionWords.length > 0) {
    if (customSolutionWords.length !== 5) {
      throw new Error(`Custom solution words must contain exactly 5 words, received ${customSolutionWords.length}`);
    }
    const upperWords = customSolutionWords.map(w => w.trim().toUpperCase());
    for (const w of upperWords) {
      if (!isValid5LetterWord(w)) {
        throw new Error(`Invalid 5-letter word in custom solution: "${w}"`);
      }
    }
    const uniqueWords = new Set(upperWords);
    if (uniqueWords.size !== 5) {
      throw new Error('Custom solution words must all be distinct');
    }
    solutionWords = upperWords;
  } else {
    solutionWords = getRandomSolutionWords(5);
  }

  return {
    solutionWords,
    guessedLetters: [],
    revealedLetters: [],
    solvedRows: [],
    selectedRow: null,
    phase: 'letters',
    incorrectWordGuesses: 0,
    gameId: customId || `wr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    startedAt: startTime || Date.now(),
    finishedAt: null,
    letterGuessLimit: 5,
    wordGuessesHistory: [],
  };
}

/**
 * Checks if a specific cell at (rowIndex, colIndex) is revealed to the player.
 * A cell is visible if:
 * 1. The game was revealed (give up / reveal answers).
 * 2. Its row is solved.
 * 3. Its letter is included in the shared revealedLetters array.
 */
export function isCellRevealed(state: GameState, rowIndex: number, colIndex: number): boolean {
  if (state.phase === 'revealed') return true;
  if (state.solvedRows.includes(rowIndex)) return true;

  const rowWord = state.solutionWords[rowIndex];
  if (!rowWord) return false;

  const letter = rowWord[colIndex];
  if (!letter) return false;

  return state.revealedLetters.includes(letter);
}

/**
 * Returns the letter to display in a cell, or null if hidden.
 */
export function getCellLetter(state: GameState, rowIndex: number, colIndex: number): string | null {
  if (isCellRevealed(state, rowIndex, colIndex)) {
    const rowWord = state.solutionWords[rowIndex];
    return rowWord ? rowWord[colIndex] : null;
  }
  return null;
}

/**
 * Counts the total number of times a letter appears across all 5 hidden solution words.
 */
export function countLetterOccurrences(solutionWords: string[], letter: string): number {
  const target = letter.toUpperCase();
  let count = 0;
  for (const word of solutionWords) {
    for (let i = 0; i < word.length; i++) {
      if (word[i] === target) {
        count++;
      }
    }
  }
  return count;
}

/**
 * Finds the first unsolved row index.
 */
export function getFirstUnsolvedRow(solvedRows: number[], totalRows = 5, startFrom = 0): number | null {
  for (let offset = 0; offset < totalRows; offset++) {
    const index = (startFrom + offset) % totalRows;
    if (!solvedRows.includes(index)) {
      return index;
    }
  }
  return null;
}

/**
 * Executes a single letter guess during Phase 1.
 */
export function guessLetter(state: GameState, rawLetter: string): LetterGuessResult {
  const letter = (rawLetter || '').trim().toUpperCase();

  if (state.phase !== 'letters') {
    return {
      state,
      result: 'invalid_phase',
      letter,
      matchCount: 0,
      message: 'Letter guessing is only allowed in Phase 1.',
    };
  }

  if (letter.length !== 1 || !/^[A-Z]$/.test(letter)) {
    return {
      state,
      result: 'invalid_letter',
      letter,
      matchCount: 0,
      message: 'Please enter a valid single letter (A–Z).',
    };
  }

  if (state.guessedLetters.includes(letter)) {
    return {
      state,
      result: 'already_guessed',
      letter,
      matchCount: 0,
      message: `You already guessed letter "${letter}". Guess a different letter!`,
    };
  }

  if (state.guessedLetters.length >= state.letterGuessLimit) {
    return {
      state,
      result: 'limit_reached',
      letter,
      matchCount: 0,
      message: 'All 5 letter guesses have already been used.',
    };
  }

  const matchCount = countLetterOccurrences(state.solutionWords, letter);
  const nextGuessedLetters = [...state.guessedLetters, letter];

  const nextRevealedLetters =
    matchCount > 0 && !state.revealedLetters.includes(letter)
      ? [...state.revealedLetters, letter]
      : [...state.revealedLetters];

  const isLastLetterGuess = nextGuessedLetters.length >= state.letterGuessLimit;
  const nextPhase = isLastLetterGuess ? 'words' : 'letters';
  const nextSelectedRow = isLastLetterGuess ? (getFirstUnsolvedRow(state.solvedRows, state.solutionWords.length) ?? 0) : state.selectedRow;

  const nextState: GameState = {
    ...state,
    guessedLetters: nextGuessedLetters,
    revealedLetters: nextRevealedLetters,
    phase: nextPhase,
    selectedRow: nextSelectedRow,
  };

  const message =
    matchCount > 0
      ? `Found ${matchCount} occurrence${matchCount === 1 ? '' : 's'} of "${letter}"!`
      : `Letter "${letter}" does not appear in any word.`;

  return {
    state: nextState,
    result: matchCount > 0 ? 'revealed' : 'miss',
    letter,
    matchCount,
    message,
  };
}

/**
 * Executes a 5-letter word guess for a specific row during Phase 2.
 */
export function guessWord(state: GameState, rowIndex: number, rawGuess: string): WordGuessResult {
  const guess = (rawGuess || '').trim().toUpperCase();

  if (state.phase !== 'words') {
    return {
      state,
      result: 'invalid_phase',
      rowIndex,
      guess,
      newRevealedCount: 0,
      message: 'Word solving is only allowed in Phase 2.',
    };
  }

  if (rowIndex < 0 || rowIndex >= state.solutionWords.length) {
    return {
      state,
      result: 'invalid_row',
      rowIndex,
      guess,
      newRevealedCount: 0,
      message: 'Invalid row selected.',
    };
  }

  if (state.solvedRows.includes(rowIndex)) {
    return {
      state,
      result: 'already_solved',
      rowIndex,
      guess,
      newRevealedCount: 0,
      message: `Row ${rowIndex + 1} is already solved!`,
    };
  }

  if (!isValid5LetterWord(guess)) {
    return {
      state,
      result: 'invalid_word',
      rowIndex,
      guess,
      newRevealedCount: 0,
      message: 'Guess must be a 5-letter English word.',
    };
  }

  const targetWord = state.solutionWords[rowIndex];
  const isCorrect = guess === targetWord;

  if (isCorrect) {
    const nextSolvedRows = [...state.solvedRows, rowIndex];
    
    // Extract all unique letters of the newly solved word
    const solvedWordLetters = Array.from(new Set(targetWord.split('')));
    
    // Calculate which letters are newly revealed
    const newlyAddedLetters = solvedWordLetters.filter(l => !state.revealedLetters.includes(l));
    const nextRevealedLetters = [...state.revealedLetters, ...newlyAddedLetters];

    const isAllSolved = nextSolvedRows.length === state.solutionWords.length;
    const nextPhase = isAllSolved ? 'won' : 'words';
    const nextFinishedAt = isAllSolved ? Date.now() : null;
    const nextSelectedRow = isAllSolved ? null : getFirstUnsolvedRow(nextSolvedRows, state.solutionWords.length, rowIndex + 1);

    const historyRecord: WordGuessRecord = {
      rowIndex,
      guess,
      isCorrect: true,
      timestamp: Date.now(),
    };

    const nextState: GameState = {
      ...state,
      solvedRows: nextSolvedRows,
      revealedLetters: nextRevealedLetters,
      phase: nextPhase,
      finishedAt: nextFinishedAt,
      selectedRow: nextSelectedRow,
      wordGuessesHistory: [...state.wordGuessesHistory, historyRecord],
    };

    const message = isAllSolved
      ? '🎉 Amazing! You solved all 5 words!'
      : `Row ${rowIndex + 1} solved! "${guess}" revealed ${newlyAddedLetters.length} new letter${newlyAddedLetters.length === 1 ? '' : 's'}.`;

    return {
      state: nextState,
      result: 'correct',
      rowIndex,
      guess,
      newRevealedCount: newlyAddedLetters.length,
      message,
    };
  } else {
    const historyRecord: WordGuessRecord = {
      rowIndex,
      guess,
      isCorrect: false,
      timestamp: Date.now(),
    };

    const nextState: GameState = {
      ...state,
      incorrectWordGuesses: state.incorrectWordGuesses + 1,
      wordGuessesHistory: [...state.wordGuessesHistory, historyRecord],
    };

    return {
      state: nextState,
      result: 'incorrect',
      rowIndex,
      guess,
      newRevealedCount: 0,
      message: `"${guess}" is not the word for Row ${rowIndex + 1}. Try again!`,
    };
  }
}

/**
 * Selects an unsolved row for word guessing.
 */
export function selectRow(state: GameState, rowIndex: number): GameState {
  if (state.phase !== 'words') return state;
  if (rowIndex < 0 || rowIndex >= state.solutionWords.length) return state;
  if (state.solvedRows.includes(rowIndex)) return state;

  return {
    ...state,
    selectedRow: rowIndex,
  };
}

/**
 * Reveals all 5 answers, ending the game without awarding a win.
 */
export function revealAnswers(state: GameState): GameState {
  if (state.phase === 'won') return state;

  const allLetters = Array.from(new Set(state.solutionWords.join('').split('')));
  const allRowIndices = state.solutionWords.map((_, i) => i);

  return {
    ...state,
    phase: 'revealed',
    revealedLetters: allLetters,
    solvedRows: allRowIndices,
    selectedRow: null,
    finishedAt: Date.now(),
  };
}

/**
 * Validates untrusted/saved game state from local storage.
 * Returns valid GameState or null if corrupted/invalid.
 */
export function validateGameState(saved: unknown): GameState | null {
  if (!saved || typeof saved !== 'object') return null;

  const s = saved as Partial<GameState>;

  // Check solutionWords
  if (!Array.isArray(s.solutionWords) || s.solutionWords.length !== 5) return null;
  for (const w of s.solutionWords) {
    if (typeof w !== 'string' || w.length !== 5 || !/^[A-Z]{5}$/.test(w)) return null;
  }
  const uniqueSolutions = new Set(s.solutionWords);
  if (uniqueSolutions.size !== 5) return null;

  // Check guessedLetters
  if (!Array.isArray(s.guessedLetters) || s.guessedLetters.length > 5) return null;
  for (const l of s.guessedLetters) {
    if (typeof l !== 'string' || l.length !== 1 || !/^[A-Z]$/.test(l)) return null;
  }

  // Check revealedLetters
  if (!Array.isArray(s.revealedLetters)) return null;
  for (const l of s.revealedLetters) {
    if (typeof l !== 'string' || l.length !== 1 || !/^[A-Z]$/.test(l)) return null;
  }

  // Check solvedRows
  if (!Array.isArray(s.solvedRows)) return null;
  for (const r of s.solvedRows) {
    if (typeof r !== 'number' || r < 0 || r > 4 || !Number.isInteger(r)) return null;
  }

  // Check phase
  const validPhases = ['letters', 'words', 'won', 'revealed'];
  if (!s.phase || !validPhases.includes(s.phase)) return null;

  // Check numbers and identifiers
  if (typeof s.incorrectWordGuesses !== 'number' || s.incorrectWordGuesses < 0) return null;
  if (typeof s.gameId !== 'string' || !s.gameId) return null;
  if (typeof s.startedAt !== 'number' || s.startedAt <= 0) return null;

  return {
    solutionWords: s.solutionWords,
    guessedLetters: s.guessedLetters,
    revealedLetters: s.revealedLetters,
    solvedRows: s.solvedRows,
    selectedRow: typeof s.selectedRow === 'number' && s.selectedRow >= 0 && s.selectedRow <= 4 ? s.selectedRow : null,
    phase: s.phase,
    incorrectWordGuesses: s.incorrectWordGuesses,
    gameId: s.gameId,
    startedAt: s.startedAt,
    finishedAt: typeof s.finishedAt === 'number' ? s.finishedAt : null,
    letterGuessLimit: typeof s.letterGuessLimit === 'number' ? s.letterGuessLimit : 5,
    wordGuessesHistory: Array.isArray(s.wordGuessesHistory) ? s.wordGuessesHistory : [],
  };
}
