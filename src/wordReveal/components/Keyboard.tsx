import React from 'react';
import { Delete, CornerDownLeft } from 'lucide-react';

interface KeyboardProps {
  onKeyPress: (key: string) => void;
  guessedLetters: string[];
  revealedLetters: string[];
  disabledLetters?: string[];
  disabled?: boolean;
  showSpecialKeys?: boolean;
  onEnter?: () => void;
  onBackspace?: () => void;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

export const Keyboard: React.FC<KeyboardProps> = ({
  onKeyPress,
  guessedLetters,
  revealedLetters,
  disabledLetters = [],
  disabled = false,
  showSpecialKeys = false,
  onEnter,
  onBackspace,
}) => {
  const getKeyStatus = (key: string) => {
    if (revealedLetters.includes(key)) return 'hit';
    if (guessedLetters.includes(key)) return 'miss';
    return 'default';
  };

  return (
    <div className="wr-keyboard" aria-label="Virtual Keyboard">
      {KEYBOARD_ROWS.map((row, rowIdx) => {
        const filteredRow = showSpecialKeys
          ? row
          : row.filter(k => k !== 'ENTER' && k !== 'BACKSPACE');

        return (
          <div key={rowIdx} className="wr-keyboard-row">
            {filteredRow.map(key => {
              const isSpecial = key === 'ENTER' || key === 'BACKSPACE';
              const status = getKeyStatus(key);
              const isDisabled = disabled || (!isSpecial && disabledLetters.includes(key));

              let keyClass = 'wr-key';
              if (isSpecial) keyClass += ' special';
              if (status === 'hit') keyClass += ' hit';
              else if (status === 'miss') keyClass += ' miss';

              const handleClick = () => {
                if (isDisabled) return;
                if (key === 'ENTER') {
                  if (onEnter) onEnter();
                } else if (key === 'BACKSPACE') {
                  if (onBackspace) onBackspace();
                } else {
                  onKeyPress(key);
                }
              };

              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleClick}
                  disabled={isDisabled}
                  aria-label={
                    key === 'ENTER'
                      ? 'Submit word guess'
                      : key === 'BACKSPACE'
                      ? 'Delete last character'
                      : `Letter ${key}`
                  }
                  className={keyClass}
                >
                  {key === 'BACKSPACE' ? (
                    <Delete size={18} />
                  ) : key === 'ENTER' ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      ENTER <CornerDownLeft size={12} />
                    </span>
                  ) : (
                    key
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
