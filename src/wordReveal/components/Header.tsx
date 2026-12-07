import React from 'react';
import {
  HelpCircle,
  BarChart2,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  RotateCcw,
} from 'lucide-react';

interface HeaderProps {
  isMuted: boolean;
  isDarkMode: boolean;
  onToggleMute: () => void;
  onToggleTheme: () => void;
  onOpenHowToPlay: () => void;
  onOpenStats: () => void;
  onRestartClick: () => void;
  activeGameTab?: 'wordReveal' | 'wordscore';
  onSelectGameTab?: (tab: 'wordReveal' | 'wordscore') => void;
}

export const Header: React.FC<HeaderProps> = ({
  isMuted,
  isDarkMode,
  onToggleMute,
  onToggleTheme,
  onOpenHowToPlay,
  onOpenStats,
  onRestartClick,
  activeGameTab = 'wordReveal',
  onSelectGameTab,
}) => {
  return (
    <header className="wr-header">
      <div className="wr-header-inner">
        {/* Brand & Mode Switcher */}
        <div className="wr-brand-group">
          <div className="wr-logo-box">5</div>
          <div className="wr-brand-text">
            <h1>
              WORD REVEAL
              <span className="wr-badge-5x5">5×5</span>
            </h1>
          </div>

          {/* Game Switcher Tabs */}
          {onSelectGameTab && (
            <div style={{ display: 'flex', gap: '4px', background: 'var(--wr-border-main)', padding: '3px', borderRadius: '10px' }}>
              <button
                type="button"
                onClick={() => onSelectGameTab('wordReveal')}
                style={{
                  border: 'none',
                  padding: '4px 10px',
                  borderRadius: '7px',
                  fontSize: '11px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  background: activeGameTab === 'wordReveal' ? 'var(--wr-card-bg)' : 'transparent',
                  color: activeGameTab === 'wordReveal' ? 'var(--wr-primary)' : 'var(--wr-text-muted)',
                }}
              >
                Word Reveal 5×5
              </button>
              <button
                type="button"
                onClick={() => onSelectGameTab('wordscore')}
                style={{
                  border: 'none',
                  padding: '4px 10px',
                  borderRadius: '7px',
                  fontSize: '11px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  background: activeGameTab === 'wordscore' ? 'var(--wr-card-bg)' : 'transparent',
                  color: activeGameTab === 'wordscore' ? 'var(--wr-primary)' : 'var(--wr-text-muted)',
                }}
              >
                Wordscore Classic
              </button>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="wr-header-actions">
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="wr-icon-btn"
            title="How to play"
            aria-label="How to play"
          >
            <HelpCircle size={18} />
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="wr-icon-btn"
            title="Statistics"
            aria-label="Game statistics"
          >
            <BarChart2 size={18} />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="wr-icon-btn"
            title={isMuted ? 'Unmute audio' : 'Mute audio'}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? <VolumeX size={18} color="var(--wr-text-faint)" /> : <Volume2 size={18} color="var(--wr-primary)" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="wr-icon-btn"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} color="#6366f1" />}
          </button>

          <button
            type="button"
            onClick={onRestartClick}
            className="wr-new-game-btn"
            title="New Game"
            aria-label="New Game"
          >
            <RotateCcw size={14} />
            <span>New Game</span>
          </button>
        </div>
      </div>
    </header>
  );
};
