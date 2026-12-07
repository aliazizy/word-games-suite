export type GamePhase = 'letters' | 'words' | 'won' | 'revealed';

export interface WordGuessRecord {
  rowIndex: number;
  guess: string;
  isCorrect: boolean;
  timestamp: number;
}

export interface GameState {
  solutionWords: string[];
  guessedLetters: string[];
  revealedLetters: string[];
  solvedRows: number[];
  selectedRow: number | null;
  phase: GamePhase;
  incorrectWordGuesses: number;
  gameId: string;
  startedAt: number;
  finishedAt: number | null;
  letterGuessLimit: number;
  wordGuessesHistory: WordGuessRecord[];
}

export type LetterGuessResultType =
  | 'revealed'
  | 'miss'
  | 'already_guessed'
  | 'invalid_phase'
  | 'invalid_letter'
  | 'limit_reached';

export interface LetterGuessResult {
  state: GameState;
  result: LetterGuessResultType;
  letter: string;
  matchCount: number;
  message?: string;
}

export type WordGuessResultType =
  | 'correct'
  | 'incorrect'
  | 'already_solved'
  | 'invalid_phase'
  | 'invalid_row'
  | 'invalid_word';

export interface WordGuessResult {
  state: GameState;
  result: WordGuessResultType;
  rowIndex: number;
  guess: string;
  newRevealedCount: number;
  message?: string;
}

export interface GameHistoryItem {
  gameId: string;
  won: boolean;
  timeMs: number;
  incorrectGuesses: number;
  date: string;
}

export interface GameStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  totalIncorrectGuesses: number;
  bestTimeMs: number | null;
  recentHistory: GameHistoryItem[];
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  text: string;
}
