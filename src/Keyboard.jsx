import React from 'react';
import { getKeyboardStatuses } from './game';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['BACKSPACE', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'ENTER']
];

export default function Keyboard({ answer, guesses, statuses: propStatuses, onKey, disabled = false }) {
  const statuses = propStatuses && Object.keys(propStatuses).length > 0 ? propStatuses : getKeyboardStatuses(answer, guesses);

  const handleKeyClick = (key) => {
    if (disabled || !onKey) return;
    onKey(key);
  };

  return (
    <div className="keyboard-container" aria-label="On-screen Keyboard">
      {KEYBOARD_ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className="keyboard-row" role="group" aria-label={`Keyboard row ${rowIndex + 1}`}>
          {row.map((key) => {
            if (key === 'BACKSPACE') {
              return (
                <button
                  key="BACKSPACE"
                  type="button"
                  className="keyboard-key keyboard-key-action keyboard-key-backspace"
                  onClick={() => handleKeyClick('BACKSPACE')}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={disabled}
                  aria-label="Backspace"
                  title="Backspace"
                >
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                    <line x1="18" y1="9" x2="12" y2="15" />
                    <line x1="12" y1="9" x2="18" y2="15" />
                  </svg>
                </button>
              );
            }

            if (key === 'ENTER') {
              return (
                <button
                  key="ENTER"
                  type="button"
                  className="keyboard-key keyboard-key-action keyboard-key-enter"
                  onClick={() => handleKeyClick('ENTER')}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={disabled}
                  aria-label="Enter (submit guess)"
                  title="Enter"
                >
                  Enter
                </button>
              );
            }

            const char = key.toLowerCase();
            const isEliminated = statuses[char] === 'eliminated';
            const statusClass = isEliminated ? 'key-eliminated' : 'key-default';
            const ariaLabel = isEliminated ? `Letter ${key}, 0 points` : `Letter ${key}`;

            return (
              <button
                key={key}
                type="button"
                className={`keyboard-key ${statusClass}`}
                onClick={() => handleKeyClick(key)}
                onMouseDown={(e) => e.preventDefault()}
                disabled={disabled}
                aria-label={ariaLabel}
                data-char={char}
              >
                {key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
