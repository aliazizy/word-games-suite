import React, { useEffect, useState } from 'react';
import { GameState } from '../types';
import confetti from 'canvas-confetti';
import { Trophy, Share2, RotateCcw, Check, CheckCircle2 } from 'lucide-react';

interface WinModalProps {
  isOpen: boolean;
  state: GameState;
  onNewGame: () => void;
  onClose: () => void;
}

function formatTime(ms: number): string {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const WinModal: React.FC<WinModalProps> = ({ isOpen, state, onNewGame, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#34d399', '#f59e0b', '#6366f1'],
        });
      } catch {
        // ignore
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const durationMs =
    state.finishedAt && state.startedAt ? state.finishedAt - state.startedAt : 0;

  const handleShare = async () => {
    const timeFormatted = formatTime(durationMs);
    const text = `🎉 Word Reveal 5×5 Solved!\n\n⏱ Time: ${timeFormatted}\n❌ Incorrect Guesses: ${state.incorrectWordGuesses}\n🔤 Letter Guesses: ${state.guessedLetters.join(', ')}\n\n🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩\n\nPlay at: ${window.location.href}`;

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // fallback
    }
  };

  return (
    <div
      className="wr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-modal-title"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wr-modal-card" style={{ textAlign: 'center' }}>
        {/* Trophy Animation */}
        <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto', boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)' }}>
          <Trophy size={28} />
        </div>

        <h2 id="win-modal-title" style={{ margin: 0, fontSize: '22px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)' }}>
          Brilliant Solving!
        </h2>
        <p style={{ margin: '4px 0 16px 0', fontSize: '12px', fontWeight: '700', color: 'var(--wr-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          All 5 Words Discovered
        </p>

        {/* 5 Solved Words Display */}
        <div style={{ padding: '12px', borderRadius: '16px', background: 'var(--wr-bg-main)', border: '1px solid var(--wr-border-main)', marginBottom: '16px' }}>
          <div style={{ fontSize: '10px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--wr-text-faint)', marginBottom: '8px' }}>
            The Solution Words
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {state.solutionWords.map((word, idx) => (
              <div
                key={idx}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px', borderRadius: '10px', background: 'var(--wr-row-solved-bg)', border: '1px solid var(--wr-row-solved-border)', color: 'var(--wr-primary)', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', fontSize: '15px', letterSpacing: '1px' }}
              >
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--wr-text-muted)', fontFamily: 'var(--wr-font-sans)' }}>Row {idx + 1}</span>
                <span>{word}</span>
                <Check size={16} />
              </div>
            ))}
          </div>
        </div>

        {/* Performance Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--wr-bg-main)', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '10px', color: 'var(--wr-text-muted)', fontWeight: '700' }}>Solve Time</div>
            <div style={{ fontSize: '13px', fontWeight: '900', fontFamily: 'monospace', marginTop: '2px' }}>
              {formatTime(durationMs)}
            </div>
          </div>

          <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--wr-bg-main)', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '10px', color: 'var(--wr-text-muted)', fontWeight: '700' }}>Wrong Words</div>
            <div style={{ fontSize: '13px', fontWeight: '900', marginTop: '2px' }}>
              {state.incorrectWordGuesses}
            </div>
          </div>

          <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--wr-bg-main)', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '10px', color: 'var(--wr-text-muted)', fontWeight: '700' }}>Letters Used</div>
            <div style={{ fontSize: '13px', fontWeight: '900', marginTop: '2px' }}>
              {state.guessedLetters.length}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={handleShare}
            className="wr-submit-btn"
          >
            {copied ? (
              <>
                <CheckCircle2 size={16} />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Share2 size={16} />
                <span>Share Victory Result</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNewGame}
            style={{ width: '100%', padding: '10px', borderRadius: '12px', border: '1px solid var(--wr-border-main)', background: 'var(--wr-bg-main)', color: 'var(--wr-text-main)', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <RotateCcw size={15} />
            <span>Play Next Puzzle</span>
          </button>
        </div>
      </div>
    </div>
  );
};
