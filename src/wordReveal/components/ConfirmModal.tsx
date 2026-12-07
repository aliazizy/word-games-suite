import React, { useState } from 'react';
import { DIFFICULTIES, type Difficulty } from '../wordList';
import { Eye, RotateCcw } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  type: 'restart' | 'reveal';
  onConfirm: () => void;
  onNewGame: (difficulty: Difficulty) => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  type,
  onConfirm,
  onNewGame,
  onCancel,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  if (!isOpen) return null;

  const isRestart = type === 'restart';

  return (
    <div
      className="wr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="wr-modal-card" style={{ maxWidth: '360px', textAlign: 'center' }}>
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px auto',
            background: isRestart ? '#fef3c7' : '#fee2e2',
            color: isRestart ? '#d97706' : '#dc2626',
          }}
        >
          {isRestart ? <RotateCcw size={22} /> : <Eye size={22} />}
        </div>

        <h3 id="confirm-modal-title" style={{ margin: 0, fontSize: '18px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', color: 'var(--wr-text-main)' }}>
          {isRestart ? 'Start a New Game?' : 'Reveal All Answers?'}
        </h3>

        <p style={{ margin: '8px 0 20px 0', fontSize: '12px', color: 'var(--wr-text-muted)', lineHeight: '1.5' }}>
          {isRestart
            ? 'Your active puzzle progress will be cleared and a fresh 5×5 grid will begin.'
            : 'All 5 hidden words will be revealed. This will conclude the game without recording a win.'}
        </p>

        {isRestart && (
          <label style={{ display: 'block', marginBottom: 12, color: 'var(--wr-text-main)', fontSize: 12 }}>
            Difficulty{' '}
            <select value={difficulty} onChange={event => {
              const choice = DIFFICULTIES.find(level => level === event.target.value);
              if (choice) setDifficulty(choice);
            }} style={{ background: 'var(--wr-bg-main)', color: 'inherit', border: '1px solid var(--wr-border-main)', borderRadius: 8, padding: 6 }}>
              {DIFFICULTIES.map(level => <option key={level}>{level}</option>)}
            </select>
          </label>
        )}

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid var(--wr-border-main)', background: 'var(--wr-bg-main)', color: 'var(--wr-text-main)', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={isRestart ? () => onNewGame(difficulty) : onConfirm}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              border: 'none',
              background: isRestart ? '#f59e0b' : '#ef4444',
              color: '#ffffff',
              fontWeight: '800',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            {isRestart ? 'New Game' : 'Reveal Answers'}
          </button>
        </div>
      </div>
    </div>
  );
};
