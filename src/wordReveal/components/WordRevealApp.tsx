import React, { useState, useEffect, useCallback } from 'react';
import { GameState, ToastMessage, GameStats } from '../types';
import {
  createInitialState,
  guessLetter,
  guessWord,
  selectRow,
  revealAnswers,
} from '../gameLogic';
import {
  saveGameState,
  loadGameState,
  loadGameStats,
  recordGameStats,
  STORAGE_THEME_KEY,
} from '../storage';
import { getRandomSolutionWords, type Difficulty } from '../wordList';
import { soundManager } from '../sound';
import { Header } from './Header';
import { Grid5x5 } from './Grid5x5';
import { LetterPhaseInput } from './LetterPhaseInput';
import { WordPhaseInput } from './WordPhaseInput';
import { Toast } from './Toast';
import { HowToPlayModal } from './HowToPlayModal';
import { StatsModal } from './StatsModal';
import { WinModal } from './WinModal';
import { ConfirmModal } from './ConfirmModal';
import '../wordReveal.css';
import { Trophy, Eye } from 'lucide-react';

interface WordRevealAppProps {
  initialStateForTest?: GameState;
  activeGameTab?: 'wordReveal' | 'wordscore';
  onSelectGameTab?: (tab: 'wordReveal' | 'wordscore') => void;
}

export const WordRevealApp: React.FC<WordRevealAppProps> = ({
  initialStateForTest,
  activeGameTab = 'wordReveal',
  onSelectGameTab,
}) => {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (initialStateForTest) return initialStateForTest;
    const saved = loadGameState();
    if (saved) return saved;
    return createInitialState(getRandomSolutionWords(5, 'Easy'));
  });

  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.getMuted());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved) return saved === 'dark';

    }
    return false;
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isWinModalOpen, setIsWinModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'restart' | 'reveal';
  }>({ isOpen: false, type: 'restart' });

  const [stats, setStats] = useState<GameStats>(() => loadGameStats());

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    setToast({
      id: `${Date.now()}_${Math.random()}`,
      text,
      type,
    });
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem(STORAGE_THEME_KEY, 'dark');
      } catch {
        // ignore
      }
    } else {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem(STORAGE_THEME_KEY, 'light');
      } catch {
        // ignore
      }
    }
  }, [isDarkMode]);

  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    if (gameState.phase === 'won') {
      soundManager.playGameWon();
      const updatedStats = recordGameStats(gameState);
      setStats(updatedStats);
      setIsWinModalOpen(true);
    }
  }, [gameState.phase]);

  const handleStartNewGame = useCallback((difficulty: Difficulty) => {
    soundManager.playClick();
    const newState = createInitialState(getRandomSolutionWords(5, difficulty));
    setGameState(newState);
    saveGameState(newState);
    setIsWinModalOpen(false);
    setConfirmModal({ isOpen: false, type: 'restart' });
    showToast('New 5×5 game started! Guess 5 letters.', 'info');
  }, [showToast]);

  const handleGuessLetter = useCallback(
    (letter: string) => {
      const outcome = guessLetter(gameState, letter);
      setGameState(outcome.state);

      if (outcome.result === 'revealed') {
        soundManager.playLetterHit();
        showToast(outcome.message || `Letter "${letter}" found!`, 'success');
      } else if (outcome.result === 'miss') {
        soundManager.playLetterMiss();
        showToast(outcome.message || `No "${letter}" in the puzzle.`, 'info');
      } else if (outcome.result === 'already_guessed') {
        soundManager.playWarning();
        showToast(outcome.message || `Letter "${letter}" already guessed!`, 'warning');
      } else if (outcome.result === 'invalid_letter' || outcome.result === 'invalid_phase') {
        soundManager.playWarning();
        if (outcome.message) showToast(outcome.message, 'warning');
      }
    },
    [gameState, showToast]
  );

  const handleGuessWord = useCallback(
    (rowIndex: number, word: string) => {
      const outcome = guessWord(gameState, rowIndex, word);
      setGameState(outcome.state);

      if (outcome.result === 'correct') {
        soundManager.playRowSolved();
        showToast(outcome.message || `Row ${rowIndex + 1} solved!`, 'success');
      } else if (outcome.result === 'incorrect') {
        soundManager.playWordIncorrect();
        showToast(outcome.message || `"${word}" is incorrect for Row ${rowIndex + 1}.`, 'error');
      } else if (outcome.result === 'already_solved') {
        soundManager.playWarning();
        showToast(`Row ${rowIndex + 1} is already solved!`, 'info');
      } else if (outcome.result === 'invalid_word') {
        soundManager.playWarning();
        showToast(outcome.message || 'Please enter a valid 5-letter word.', 'warning');
      }
    },
    [gameState, showToast]
  );

  const handleSelectRow = useCallback(
    (rowIndex: number) => {
      soundManager.playClick();
      setGameState(prev => selectRow(prev, rowIndex));
    },
    []
  );

  const handleRevealAll = useCallback(() => {
    soundManager.playClick();
    const revealedState = revealAnswers(gameState);
    setGameState(revealedState);
    const updatedStats = recordGameStats(revealedState);
    setStats(updatedStats);
    setConfirmModal({ isOpen: false, type: 'reveal' });
    showToast('All answers revealed. Better luck next time!', 'info');
  }, [gameState, showToast]);

  const toggleMute = () => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  };

  const toggleTheme = () => {
    setIsDarkMode(prev => !prev);
  };

  return (
    <div className="word-reveal-app">
      {/* Toast notifications */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Header */}
      <Header
        isMuted={isMuted}
        isDarkMode={isDarkMode}
        onToggleMute={toggleMute}
        onToggleTheme={toggleTheme}
        onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onRestartClick={() => setConfirmModal({ isOpen: true, type: 'restart' })}
        activeGameTab={activeGameTab}
        onSelectGameTab={onSelectGameTab}
      />

      {/* Main Game Container */}
      <main className="wr-main">
        {/* Title Box */}
        <div className="wr-title-box">
          <h2>Word Reveal Puzzle</h2>
          <p>
            {gameState.phase === 'letters'
              ? 'Phase 1: Choose 5 letters to uncover matching tiles across all 5 rows.'
              : gameState.phase === 'words'
              ? 'Phase 2: Solve the 5 hidden words. Solved letters will reveal globally!'
              : gameState.phase === 'won'
              ? '🎉 Victory! All 5 rows solved!'
              : 'Game Concluded (Solutions Revealed).'}
          </p>
        </div>

        {/* 5x5 Grid */}
        <Grid5x5 key={gameState.gameId} state={gameState} onSelectRow={handleSelectRow} />

        {/* Phase-specific Input Area */}
        <div style={{ width: '100%' }}>
          {gameState.phase === 'letters' && (
            <LetterPhaseInput state={gameState} onGuessLetter={handleGuessLetter} />
          )}

          {gameState.phase === 'words' && (
            <WordPhaseInput
              state={gameState}
              onGuessWord={handleGuessWord}
              onSelectRow={handleSelectRow}
              onOpenRevealConfirm={() => setConfirmModal({ isOpen: true, type: 'reveal' })}
            />
          )}

          {gameState.phase === 'won' && (
            <div className="wr-phase-card" style={{ textAlign: 'center', borderColor: '#10b981', background: 'var(--wr-row-selected-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--wr-primary)', fontWeight: '900', fontSize: '18px' }}>
                <Trophy size={20} />
                <span>You Won the Puzzle!</span>
              </div>
              <p style={{ margin: '4px 0 12px 0', fontSize: '12px', color: 'var(--wr-primary)' }}>
                Solved with {gameState.incorrectWordGuesses} wrong word {gameState.incorrectWordGuesses === 1 ? 'guess' : 'guesses'}.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsWinModalOpen(true)}
                  style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid var(--wr-border-main)', background: 'var(--wr-card-bg)', color: 'var(--wr-text-main)', fontWeight: '800', fontSize: '12px', cursor: 'pointer' }}
                >
                  View Summary & Share
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmModal({ isOpen: true, type: 'restart' })}
                  style={{ padding: '8px 14px', borderRadius: '10px', border: 'none', background: 'var(--wr-primary)', color: '#fff', fontWeight: '800', fontSize: '12px', cursor: 'pointer' }}
                >
                  Play Again
                </button>
              </div>
            </div>
          )}

          {gameState.phase === 'revealed' && (
            <div className="wr-phase-card" style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontWeight: '800', fontSize: '14px', color: 'var(--wr-text-main)' }}>
                <Eye size={16} color="#f59e0b" />
                <span>All 5 Solution Words Revealed</span>
              </div>
              <p style={{ margin: '4px 0 12px 0', fontSize: '12px', color: 'var(--wr-text-muted)' }}>
                Take a look at the answers above, then try another mystery!
              </p>
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: true, type: 'restart' })}
                style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: 'var(--wr-primary)', color: '#fff', fontWeight: '800', fontSize: '12px', cursor: 'pointer' }}
              >
                Play Fresh Game
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="wr-footer">
        <div className="wr-footer-inner">
          <span>WORD REVEAL · 5×5 MYSTERY WORD PUZZLE</span>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setIsHowToPlayOpen(true)}
              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '11px' }}
            >
              How to play
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => setIsStatsOpen(true)}
              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '11px' }}
            >
              Stats
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        stats={stats}
      />

      <WinModal
        isOpen={isWinModalOpen}
        state={gameState}
        onNewGame={() => setConfirmModal({ isOpen: true, type: 'restart' })}
        onClose={() => setIsWinModalOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        type={confirmModal.type}
        onConfirm={handleRevealAll}
        onNewGame={handleStartNewGame}
        onCancel={() => setConfirmModal({ isOpen: false, type: 'restart' })}
      />
    </div>
  );
};
