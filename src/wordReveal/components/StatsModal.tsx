import React from 'react';
import { GameStats } from '../types';
import { X, Trophy, Target, Clock } from 'lucide-react';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: GameStats;
}

function formatDuration(ms: number | null): string {
  if (!ms || ms <= 0) return '—';
  const totalSecs = Math.floor(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, stats }) => {
  if (!isOpen) return null;

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  return (
    <div
      className="wr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-title"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wr-modal-card">
        {/* Header */}
        <div className="wr-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ padding: '6px', borderRadius: '8px', background: '#fef3c7', color: '#d97706', display: 'flex' }}>
              <Trophy size={18} />
            </div>
            <h2 id="stats-title">
              Game Statistics
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: 'var(--wr-text-faint)', cursor: 'pointer', padding: '4px' }}
            aria-label="Close statistics modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* 4 Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', margin: '16px 0' }}>
          <div style={{ padding: '10px 4px', borderRadius: '12px', background: 'var(--wr-bg-main)', textAlign: 'center', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', color: 'var(--wr-text-main)' }}>
              {stats.gamesPlayed}
            </div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--wr-text-muted)' }}>
              Played
            </div>
          </div>

          <div style={{ padding: '10px 4px', borderRadius: '12px', background: 'var(--wr-bg-main)', textAlign: 'center', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', color: 'var(--wr-primary)' }}>
              {winRate}%
            </div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--wr-text-muted)' }}>
              Win Rate
            </div>
          </div>

          <div style={{ padding: '10px 4px', borderRadius: '12px', background: 'var(--wr-bg-main)', textAlign: 'center', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', color: '#f59e0b' }}>
              {stats.currentStreak}
            </div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--wr-text-muted)' }}>
              Streak
            </div>
          </div>

          <div style={{ padding: '10px 4px', borderRadius: '12px', background: 'var(--wr-bg-main)', textAlign: 'center', border: '1px solid var(--wr-border-main)' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', fontFamily: 'var(--wr-font-heading)', color: '#6366f1' }}>
              {stats.maxStreak}
            </div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--wr-text-muted)' }}>
              Max
            </div>
          </div>
        </div>

        {/* Additional Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '12px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: '10px', background: 'var(--wr-bg-main)', fontSize: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--wr-text-muted)' }}>
              <Clock size={15} />
              Best Solve Time
            </span>
            <span style={{ fontWeight: '800', fontFamily: 'monospace' }}>
              {formatDuration(stats.bestTimeMs)}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: '10px', background: 'var(--wr-bg-main)', fontSize: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--wr-text-muted)' }}>
              <Target size={15} />
              Total Incorrect Word Guesses
            </span>
            <span style={{ fontWeight: '800' }}>
              {stats.totalIncorrectGuesses}
            </span>
          </div>
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', padding: '10px', borderRadius: '12px', border: '1px solid var(--wr-border-main)', background: 'var(--wr-bg-main)', color: 'var(--wr-text-main)', fontWeight: '700', fontSize: '13px', cursor: 'pointer', marginTop: '8px' }}
        >
          Close
        </button>
      </div>
    </div>
  );
};
