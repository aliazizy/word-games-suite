import React, { useState, useEffect, useRef } from 'react';
import { GameState } from '../types';
import { Keyboard } from './Keyboard';
import { Check, CornerDownLeft, Eye } from 'lucide-react';

interface WordPhaseInputProps {
  state: GameState;
  onGuessWord: (rowIndex: number, word: string) => void;
  onSelectRow: (rowIndex: number) => void;
  onOpenRevealConfirm: () => void;
}

export const WordPhaseInput: React.FC<WordPhaseInputProps> = ({
  state,
  onGuessWord,
  onSelectRow,
  onOpenRevealConfirm,
}) => {
  const [currentInput, setCurrentInput] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedRow = state.selectedRow ?? 0;
  const isSelectedSolved = state.solvedRows.includes(selectedRow);
  const wordsSolvedCount = state.solvedRows.length;

  useEffect(() => {
    setCurrentInput('');
    inputRef.current?.focus();
  }, [selectedRow]);

  const handleKeyPress = (letter: string) => {
    if (currentInput.length < 5) {
      setCurrentInput(prev => (prev + letter).slice(0, 5));
    }
  };

  const handleBackspace = () => {
    setCurrentInput(prev => prev.slice(0, -1));
  };

  const handleSubmit = () => {
    if (isSelectedSolved) return;
    if (currentInput.length < 5) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      return;
    }

    onGuessWord(selectedRow, currentInput);
    setCurrentInput('');
  };

  // Listen for physical keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (/^[A-Za-z]$/.test(e.key)) {
        e.preventDefault();
        handleKeyPress(e.key.toUpperCase());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Phase Banner & Progress Status */}
      <div className="wr-phase-card">
        <div className="wr-phase-header">
          <div className="wr-phase-title">
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            <span>Phase 2: Solve The 5 Words</span>
          </div>

          <div className="wr-phase-counter" style={{ color: 'var(--wr-primary)', fontWeight: '800' }}>
            {wordsSolvedCount} / 5 solved
          </div>
        </div>

        {/* Unsolved Rows Navigation Pills */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', background: 'var(--wr-bg-main)', padding: '6px 10px', borderRadius: '12px' }}>
          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--wr-text-muted)' }}>
            Select Row:
          </span>
          <div style={{ display: 'flex', gap: '4px' }}>
            {[0, 1, 2, 3, 4].map(idx => {
              const solved = state.solvedRows.includes(idx);
              const isSelected = selectedRow === idx;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectRow(idx)}
                  disabled={solved}
                  aria-label={`Select Row ${idx + 1}${solved ? ' (Solved)' : ''}`}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '7px',
                    fontSize: '12px',
                    fontWeight: '900',
                    fontFamily: 'var(--wr-font-heading)',
                    border: 'none',
                    cursor: solved ? 'default' : 'pointer',
                    background: solved ? '#059669' : isSelected ? '#10b981' : 'var(--wr-card-bg)',
                    color: solved || isSelected ? '#ffffff' : 'var(--wr-text-main)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {solved ? <Check size={14} strokeWidth={3} /> : idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Letter Word Input Box */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div className={`wr-word-boxes ${isShaking ? 'animate-wr-shake' : ''}`}>
            {[0, 1, 2, 3, 4].map(charIdx => {
              const char = currentInput[charIdx] || '';
              const isCurrent = currentInput.length === charIdx;

              return (
                <div
                  key={charIdx}
                  onClick={() => inputRef.current?.focus()}
                  className={`wr-input-box ${isCurrent ? 'active' : ''}`}
                >
                  {char}
                </div>
              );
            })}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={currentInput}
            onChange={e => {
              const clean = e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5);
              setCurrentInput(clean);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
            maxLength={5}
            style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }}
            aria-label={`Enter 5-letter guess for Row ${selectedRow + 1}`}
          />

          {/* Submit Action Controls */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={currentInput.length < 5 || isSelectedSolved}
            className="wr-submit-btn"
          >
            <span>Submit Guess for Row {selectedRow + 1}</span>
            <CornerDownLeft size={14} />
          </button>

          {state.incorrectWordGuesses > 0 && (
            <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--wr-text-faint)' }}>
              {state.incorrectWordGuesses} incorrect {state.incorrectWordGuesses === 1 ? 'guess' : 'guesses'} so far
            </span>
          )}
        </div>
      </div>

      {/* On-screen keyboard for mobile input */}
      <Keyboard
        onKeyPress={handleKeyPress}
        onBackspace={handleBackspace}
        onEnter={handleSubmit}
        guessedLetters={state.guessedLetters}
        revealedLetters={state.revealedLetters}
        disabledLetters={[]}
        showSpecialKeys={true}
      />

      {/* Give Up / Reveal Answers Button */}
      <div style={{ marginTop: '4px' }}>
        <button
          type="button"
          onClick={onOpenRevealConfirm}
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--wr-text-faint)',
            fontSize: '11px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Eye size={13} />
          <span>Give up & Reveal Answers</span>
        </button>
      </div>
    </div>
  );
};
