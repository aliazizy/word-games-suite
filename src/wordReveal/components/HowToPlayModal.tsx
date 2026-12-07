import React from 'react';
import { X, HelpCircle } from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="wr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wr-modal-card">
        {/* Header */}
        <div className="wr-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ padding: '6px', borderRadius: '8px', background: 'var(--wr-primary-light)', color: 'var(--wr-primary)', display: 'flex' }}>
              <HelpCircle size={18} />
            </div>
            <h2 id="how-to-play-title">
              How to Play Word Reveal
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: 'var(--wr-text-faint)', cursor: 'pointer', padding: '4px' }}
            aria-label="Close how to play modal"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 0', display: 'grid', gap: '10px', fontSize: '13px', lineHeight: '1.6', color: 'var(--wr-text-muted)' }}>
          <p>Find the five hidden words. Each row has a different five-letter word. Use <strong>New Game</strong> to choose Easy, Medium, or Hard.</p>
          <h3 style={{ color: 'var(--wr-text-main)' }}>1. Guess five different letters</h3>
          <p>Use the on-screen keyboard or type a letter. If it appears in any of the five words, every copy lights up in its correct spot. A letter that misses still uses a guess. Repeating a letter uses no extra guess.</p>
          <h3 style={{ color: 'var(--wr-text-main)' }}>2. Solve the rows in any order</h3>
          <p>After your fifth letter guess, select any unsolved row, enter a five-letter word, and submit it. You can keep guessing words until you solve the row. Wrong word guesses are counted in your result.</p>
          <p>Tap the <strong>ⓘ</strong> beside a row to see its definition and theme when available. A correct word reveals all of its letters wherever they appear on the board. For example, solving MOUSE reveals any hidden M, O, U, S, and E tiles in the other rows.</p>
          <h3 style={{ color: 'var(--wr-text-main)' }}>3. Finish the puzzle</h3>
          <p>Submit the correct word for all five rows to win, even if some rows are already fully visible. <strong>Reveal Answers</strong> shows the solutions and ends the game without a win.</p>
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="wr-submit-btn"
        >
          Let's Play!
        </button>
      </div>
    </div>
  );
};
