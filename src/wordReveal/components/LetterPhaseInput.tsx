import React, { useEffect } from 'react';
import { GameState } from '../types';
import { Keyboard } from './Keyboard';
import { countLetterOccurrences } from '../gameLogic';
import { X } from 'lucide-react';

interface LetterPhaseInputProps {
  state: GameState;
  onGuessLetter: (letter: string) => void;
}

export const LetterPhaseInput: React.FC<LetterPhaseInputProps> = ({ state, onGuessLetter }) => {
  const guessesUsed = state.guessedLetters.length;
  const guessesRemaining = state.letterGuessLimit - guessesUsed;

  // Listen for physical keyboard letters
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) {
        e.preventDefault();
        onGuessLetter(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onGuessLetter]);

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Phase Banner & Progress Status */}
      <div className="wr-phase-card">
        <div className="wr-phase-header">
          <div className="wr-phase-title">
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            <span>Phase 1: Letter Guessing</span>
          </div>

          <div className="wr-phase-counter">
            {guessesUsed} / {state.letterGuessLimit} guesses used
          </div>
        </div>

        {/* 5 Guess Slots */}
        <div className="wr-guess-slots">
          {Array.from({ length: state.letterGuessLimit }).map((_, i) => {
            const letter = state.guessedLetters[i];
            const isUsed = i < guessesUsed;
            const isHit = letter ? state.revealedLetters.includes(letter) : false;
            const occurrences = letter ? countLetterOccurrences(state.solutionWords, letter) : 0;

            let slotClass = 'wr-guess-slot';
            if (isUsed) {
              slotClass += isHit ? ' hit' : ' miss';
            }

            return (
              <div key={i} className={slotClass}>
                {letter ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <span>{letter}</span>
                    {isHit ? (
                      <span style={{ fontSize: '9px', background: '#059669', color: '#fff', borderRadius: '9999px', padding: '1px 4px' }}>
                        {occurrences}
                      </span>
                    ) : (
                      <X size={10} color="var(--wr-text-faint)" />
                    )}
                  </div>
                ) : (
                  <span style={{ fontSize: '11px', color: 'var(--wr-text-faint)' }}>#{i + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        <p style={{ margin: 0, textAlign: 'center', fontSize: '12px', color: 'var(--wr-text-muted)' }}>
          {guessesRemaining > 0
            ? `Pick ${guessesRemaining} more letter${guessesRemaining === 1 ? '' : 's'} to reveal matches in the grid`
            : 'Moving to Word Solving Phase...'}
        </p>
      </div>

      {/* Interactive Virtual Keyboard */}
      <Keyboard
        onKeyPress={onGuessLetter}
        guessedLetters={state.guessedLetters}
        revealedLetters={state.revealedLetters}
        disabledLetters={state.guessedLetters}
        disabled={guessesUsed >= state.letterGuessLimit}
        showSpecialKeys={false}
      />
    </div>
  );
};
