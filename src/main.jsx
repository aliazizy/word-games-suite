import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import dictionary from 'virtual:game-dictionary';
import { answers, newRound, fetchRound, scoreGuess, getNextRevealedIndices, getKeyboardStatuses, submitGuessApi, requestHelpApi } from './game';
import './style.css';
import { copyToClipboard } from './shareHelper.js';
import GuessGrid from './GuessGrid';
import { decodeChallenge, formatTime } from './challenge';
import { THEMES, getSavedTheme, getSavedMode, applyTheme, resolveEffectiveMode, initTheme } from './theme';
import { WordRevealApp } from './wordReveal/components/WordRevealApp';

function initialGame() {
  const token = new URLSearchParams(window.location.hash.slice(1)).get('challenge');
  if (token) {
    try {
      const challenge = decodeChallenge(token);
      return { challenge, round: { roundId: null, answer: challenge.word, length: challenge.word.length, revealedLetters: {}, revealedIndices: challenge.clues || [], revealed: challenge.clues || [], guesses: [], startedAt: null, finishedAt: null, quote: challenge.quote || null, author: challenge.author || null, source: 'challenge', keyboardStatuses: {} } };
    } catch (error) { return { error: error.message, round: { ...newRound(6, undefined, 0), startedAt: Date.now(), finishedAt: null } }; }
  }
  return getDailyRound();
}

const validWords = new Set([...dictionary, ...answers[5], ...answers[6]]);

function HighlightedQuote({ quote, word }) {
  if (!quote || !word) return quote;
  const regex = new RegExp(`(\\b${word}\\w*\\b)`, 'gi');
  const parts = quote.split(regex);
  return parts.map((part, i) =>
    part && part.toLowerCase().startsWith(word.toLowerCase()) ? (
      <strong key={i} className="quote-word-highlight">{part}</strong>
    ) : (
      part
    )
  );
}

function ThemeDropdown({ currentTheme, currentMode, onSelectTheme, onClose }) {
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const effective = resolveEffectiveMode(currentMode);

  return (
    <div className="theme-dropdown-menu" ref={dropdownRef} role="menu" aria-label="Color Palette menu">
      <div className="theme-dropdown-title">Choose Theme</div>
      {THEMES.map(theme => {
        const isSelected = currentTheme === theme.id;
        const swatches = effective === 'dark' ? theme.darkSwatches : theme.swatches;
        return (
          <button
            key={theme.id}
            type="button"
            role="menuitemradio"
            aria-checked={isSelected}
            className={`theme-dropdown-item ${isSelected ? 'selected' : ''}`}
            onClick={() => {
              onSelectTheme(theme.id);
              onClose();
            }}
          >
            <div className="theme-preview-dots">
              <span className="theme-preview-dot" style={{ backgroundColor: swatches[0] }} />
              <span className="theme-preview-dot" style={{ backgroundColor: swatches[1] }} />
              <span className="theme-preview-dot" style={{ backgroundColor: swatches[2] }} />
            </div>
            <span>{theme.name}</span>
            {isSelected && <span className="theme-check-icon" aria-hidden="true" style={{ marginLeft: 'auto' }}>✓</span>}
          </button>
        );
      })}
    </div>
  );
}

const DAILY_STORAGE_KEY = 'wordscore:daily:v1';
const DAILY_SETTINGS = { maxGuesses: 10, wordLength: 6, revealCount: 0 };

function getDailyRound() {
  const date = new Date().toISOString().slice(0, 10);
  const day = Math.floor(Date.parse(date) / 86_400_000);
  const pool = answers[DAILY_SETTINGS.wordLength];
  const answer = pool[day % pool.length];
  try {
    const saved = JSON.parse(localStorage.getItem(DAILY_STORAGE_KEY));
    if (saved?.round?.dailyDate === date && saved.round.answer === answer &&
        Array.isArray(saved.round.guesses) && saved.round.guesses.length <= DAILY_SETTINGS.maxGuesses) {
      return saved;
    }
  } catch {
    // The daily puzzle remains playable without browser storage.
  }
  return {
    round: {
      ...newRound(DAILY_SETTINGS.wordLength, ''),
      answer,
      dailyDate: date,
      source: 'daily',
      startedAt: Date.now(),
      finishedAt: null
    },
    helpCount: 0
  };
}

function WordscoreApp({ onSelectGameTab, activeGameTab }) {
  const [initial] = useState(initialGame);
  const [settings, setSettings] = useState(initial.round.dailyDate ? DAILY_SETTINGS : { maxGuesses: 10, wordLength: initial.round.length || initial.round.answer?.length || 6, revealCount: (initial.round.revealedIndices || initial.round.revealed || []).length });
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  
  const [currentTheme, setCurrentTheme] = useState(() => getSavedTheme());
  const [currentMode, setCurrentMode] = useState(() => getSavedMode());

  const [round, setRound] = useState(initial.round);
  const [challenge, setChallenge] = useState(initial.challenge || null);
  const [linkError, setLinkError] = useState(initial.error || '');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const initialized = initTheme();
    setCurrentTheme(initialized.theme);
    setCurrentMode(initialized.mode);
  }, []);

  useEffect(() => {
    if (!round.startedAt || round.finishedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [round.startedAt, round.finishedAt]);

  const [error, setError] = useState('');
  const [rules, setRules] = useState(false);
  const [helpCount, setHelpCount] = useState(initial.helpCount ?? 0);
  const lastRandomRound = useRef(null);
  const length = settings.wordLength;
  const won = round.guesses.some(g => (round.answer && g.word === round.answer) || g.score === 100 * length);
  const over = won || round.guesses.length >= settings.maxGuesses || (!!round.dailyDate && !!round.finishedAt);
  const latest = round.guesses.at(-1);

  useEffect(() => {
    if (!round.dailyDate) return;
    try {
      const saved = JSON.parse(localStorage.getItem(DAILY_STORAGE_KEY));
      if (saved?.round?.dailyDate > round.dailyDate) return;
      if (saved?.round?.dailyDate === round.dailyDate && saved.round.finishedAt) {
        if (saved.round.finishedAt !== round.finishedAt) {
          setRound(saved.round);
          setHelpCount(saved.helpCount);
        }
        return;
      }
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({ round, helpCount }));
    } catch {
      // Keep progress in memory when storage is unavailable.
    }
  }, [round, helpCount]);

  function openDailyRound() {
    const daily = getDailyRound();
    setSettings(DAILY_SETTINGS);
    setChallenge(null);
    setLinkError('');
    setError('');
    setShareStatus('');
    setHelpCount(daily.helpCount);
    setRound(daily.round);
    setNow(Date.now());
  }

  async function shareClassic() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = 'wordscore';
    const message = round.dailyDate
      ? `Wordscore Daily · ${round.dailyDate} · ${won ? round.guesses.length : 'X'}/${settings.maxGuesses}\n${url}`
      : `I challenge you to a round of Wordscore Classic!\n${url}`;
    setShareStatus(await copyToClipboard(message)
      ? (round.dailyDate ? 'Daily result copied.' : 'Challenge invitation copied.')
      : 'Could not copy. Please try again.');
  }

  async function reset(nextSettings = settings) {
    setSettings(nextSettings);
    setLoading(true);
    setChallenge(null);
    setLinkError('');
    setError('');
    setHelpCount(0);
    setShareStatus('');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    try {
      const previous = lastRandomRound.current;
      const freshRound = await fetchRound(nextSettings.wordLength, previous?.answer || '', nextSettings.revealCount, previous?.roundId);
      lastRandomRound.current = freshRound;
      setRound({ ...freshRound, startedAt: Date.now(), finishedAt: null });
    } catch {
      setRound({ ...newRound(nextSettings.wordLength, round.answer || '', nextSettings.revealCount), startedAt: Date.now(), finishedAt: null });
    } finally {
      setNow(Date.now());
      setLoading(false);
    }
  }

  function handleSelectTheme(themeId) {
    setCurrentTheme(themeId);
    applyTheme(themeId, currentMode);
  }

  function handleToggleMode() {
    const effective = resolveEffectiveMode(currentMode);
    const nextMode = effective === 'dark' ? 'light' : 'dark';
    setCurrentMode(nextMode);
    applyTheme(currentTheme, nextMode);
  }

  async function submit(word) {
    if (over || !round.startedAt) return false;
    if (!new RegExp(`^[a-z]{${length}}$`).test(word)) return setError(`Enter a ${length}-letter English word. No attempt counted.`);
    if (!validWords.has(word) && (!round.answer || word !== round.answer.toLowerCase())) return setError('Word not found. Try another word — no attempt counted.');
    if (round.guesses.some(g => g.word === word)) return setError('Already guessed. Try a new word — no attempt counted.');
    
    // Check if we have an active server round
    if (round.roundId && !round.roundId.startsWith('local-')) {
      try {
        const res = await submitGuessApi(round.roundId, word);
        if (res && typeof res.score === 'number') {
          const isWin = !!res.isWin;
          const isOver = !!res.isOver;

          setRound(r => ({
            ...r,
            answer: res.answer || r.answer || '',
            quote: res.quote !== undefined ? res.quote : r.quote,
            author: res.author !== undefined ? res.author : r.author,
            finishedAt: isOver ? Date.now() : null,
            guesses: res.guesses || [...r.guesses, { word, score: res.score }],
            revealedLetters: res.revealed || r.revealedLetters || {},
            revealedIndices: res.revealedIndices || r.revealedIndices || [],
            revealed: res.revealedIndices || r.revealed || [],
            keyboardStatuses: res.keyboardStatuses || r.keyboardStatuses || {}
          }));
          setError('');
          return true;
        }
      } catch {}
    }

    // Local fallback if offline or local round
    const score = round.answer ? scoreGuess(round.answer, word) : 0;
    const isWin = round.answer ? word === round.answer : false;
    const isOver = isWin || round.guesses.length === settings.maxGuesses - 1;

    setRound(r => {
      const updatedGuesses = [...r.guesses, { word, score }];
      const updatedRevealedLetters = { ...(r.revealedLetters || {}) };
      const updatedRevealedIndices = [...(r.revealedIndices || r.revealed || [])];
      if (r.answer) {
        for (let i = 0; i < length; i++) {
          if (word[i] === r.answer[i]) {
            updatedRevealedLetters[i] = r.answer[i];
            if (!updatedRevealedIndices.includes(i)) {
              updatedRevealedIndices.push(i);
            }
          }
        }
      }
      return {
        ...r,
        finishedAt: isOver ? Date.now() : null,
        guesses: updatedGuesses,
        revealedLetters: updatedRevealedLetters,
        revealedIndices: updatedRevealedIndices,
        revealed: updatedRevealedIndices,
        keyboardStatuses: r.answer ? getKeyboardStatuses(r.answer, updatedGuesses) : r.keyboardStatuses
      };
    });
    
    setError('');
    return true;
  }

  // Help Feature: after half tries (e.g. 5 attempts out of 10), user can reveal 1 correct letter as help
  const requiredHelpAttempts = Math.ceil((settings.maxGuesses || 10) / 2);
  const MAX_HELP_REVEALS = 1;
  const currentRevealedCount = (round.revealedIndices || round.revealed || []).length;
  const remainingPositionsCount = length - currentRevealedCount;
  const remainingHelpAllowed = (helpCount < MAX_HELP_REVEALS && remainingPositionsCount > 0) ? 1 : 0;
  const canShowHelp = !over && !!round.startedAt && round.guesses.length >= requiredHelpAttempts && remainingHelpAllowed > 0;

  async function handleUseHelp() {
    if (!canShowHelp) return;

    if (round.roundId && !round.roundId.startsWith('local-')) {
      try {
        const res = await requestHelpApi(round.roundId);
        if (res && res.revealed) {
          setRound(r => ({
            ...r,
            revealedLetters: res.revealed || r.revealedLetters,
            revealedIndices: res.revealedIndices || r.revealedIndices,
            revealed: res.revealedIndices || r.revealed
          }));
          setHelpCount(res.helpCount || (helpCount + 1));
          return;
        }
      } catch {}
    }

    if (round.answer) {
      const nextRevealed = getNextRevealedIndices(length, round.revealedIndices || round.revealed || []);
      const newIdx = nextRevealed[nextRevealed.length - 1];
      setRound(r => ({
        ...r,
        revealedIndices: nextRevealed,
        revealed: nextRevealed,
        revealedLetters: {
          ...(r.revealedLetters || {}),
          [newIdx]: r.answer[newIdx]
        }
      }));
      setHelpCount(c => c + 1);
    }
  }

  const effectiveMode = resolveEffectiveMode(currentMode);

  return (
    <div className="shell">
      <header>
        <a className="brand" href="./">
          <span className="brand-mark">w<span>·</span></span>wordscore<span className="brand-dot">.</span>
        </a>
        <span className="header-kicker">A LITTLE WORD MYSTERY</span>
        <div className="header-actions">
          {loading && <div className="loading-indicator"><span className="spinner"/><span>Loading quote…</span></div>}
          
          {onSelectGameTab && (
            <button
              type="button"
              className="game-switch-pill"
              onClick={() => onSelectGameTab('wordReveal')}
              style={{
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                border: '1px solid var(--border-main)',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title="Play 5x5 Word Reveal Game"
            >
              <span>🧩 Word Reveal 5×5</span>
              <span style={{ fontSize: '9px', background: 'var(--primary)', color: '#fff', padding: '1px 5px', borderRadius: '4px' }}>NEW</span>
            </button>
          )}
          
          {/* Quick Light / Dark Mode Toggle */}
          <button
            type="button"
            className="icon-button mode-toggle-btn"
            onClick={handleToggleMode}
            aria-label={`Switch to ${effectiveMode === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${effectiveMode === 'dark' ? 'light' : 'dark'} mode`}
          >
            {effectiveMode === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Quick Theme Palette Selector */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-button theme-picker-btn"
              onClick={() => setThemeDropdownOpen(open => !open)}
              aria-label="Select theme palette"
              title="Select theme palette"
              aria-expanded={themeDropdownOpen}
            >
              🎨
            </button>
            {themeDropdownOpen && (
              <ThemeDropdown
                currentTheme={currentTheme}
                currentMode={currentMode}
                onSelectTheme={handleSelectTheme}
                onClose={() => setThemeDropdownOpen(false)}
              />
            )}
          </div>

          <div className="switch" role="group" aria-label="Number of characters">
            {[5, 6].map(wordLength => (
              <button
                key={wordLength}
                type="button"
                aria-pressed={settings.wordLength === wordLength}
                className={settings.wordLength === wordLength ? 'selected' : ''}
                disabled={loading || (!!challenge && !over) || !!round.dailyDate}
                onClick={() => {
                  if (settings.wordLength === wordLength) return;
                  reset({ ...settings, wordLength, revealCount: Math.min(settings.revealCount, wordLength - 1) });
                }}
              >
                {wordLength} letters
              </button>
            ))}
          </div>

          <button
            type="button"
            className="how"
            onClick={() => setRules(!rules)}
            aria-expanded={rules}
          >
            <span className="question">?</span> How to play
          </button>
        </div>
      </header>

      <main>
        <div className="intro">
          <h1>Small clues.<br/>Big <em>aha.</em></h1>
        </div>

        <div className="switch" role="group" aria-label="Classic game mode">
          <button type="button" className={!round.dailyDate ? 'selected' : ''} aria-pressed={!round.dailyDate}
            disabled={loading} onClick={() => { if (round.dailyDate) reset(); }}>
            Random word
          </button>
          <button type="button" className={round.dailyDate ? 'selected' : ''} aria-pressed={!!round.dailyDate}
            disabled={loading} onClick={openDailyRound}>
            Word of the day
          </button>
        </div>

        <section className="scoring" aria-label="Scoring rules">
          <div><strong>100<span>pts</span></strong><p>Right letter, right place</p></div>
          <div><strong>10<span>pts</span></strong><p>Right letter, wrong place</p></div>
          <div><strong>0<span>pts</span></strong><p>Not in the word</p></div>
        </section>

        {linkError && <div className="challenge-banner" role="alert">{linkError}</div>}
        {challenge && (
          <section className="challenge-banner">
            <span className="eyebrow">A FRIENDLY CHALLENGE</span>
            <h2>{challenge.name} challenges you!</h2>
            <p>They solved this word in <strong>{challenge.attempts} {challenge.attempts === 1 ? 'attempt' : 'attempts'}</strong> and <strong>{formatTime(challenge.duration)}</strong>. You get the same clues.</p>
            {!round.startedAt && (
              <button type="button" onClick={() => { setNow(Date.now()); setRound(r => ({ ...r, startedAt: Date.now() })); }}>
                Accept challenge & start timer ↗
              </button>
            )}
            {won && (
              <p>You: {round.guesses.length} attempts · {formatTime(round.finishedAt - round.startedAt)}<br/>{challenge.name}: {challenge.attempts} attempts · {formatTime(challenge.duration)}</p>
            )}
          </section>
        )}

        {rules && (
          <section className="rules">
            <h2>Follow the score</h2>
            <h3>Choose a puzzle</h3>
            <p><strong>Random word.</strong> Choose 5 or 6 letters at the top. You can start a new round whenever you like. Invite a friend copies a challenge message and the website link.</p>
            <p><strong>Word of the day.</strong> Everyone gets the same six-letter word for the UTC date. Your progress is saved in this browser. After a win or loss, you can view and share your result. The next puzzle opens at midnight UTC.</p>
            <h3>Make a guess</h3>
            <p>Use your keyboard or the keys on screen. Fill the row and press Enter to submit. You have {settings.maxGuesses} valid guesses in this round. Invalid words and repeated guesses don’t use an attempt.</p>
            <h3>Read your clues</h3>
            <ul>
              <li><strong>100 points</strong> for a correct letter in the right spot. It appears in the hidden word above.</li>
              <li><strong>10 points</strong> for a correct letter in a different spot.</li>
              <li><strong>0 points</strong> when a letter has no match left. Each copy of a letter in the answer can score only once, and exact matches count first.</li>
            </ul>
            <p>Greyed-out keyboard letters are ruled out. They don’t appear in the hidden word.</p>
            <p>After {requiredHelpAttempts} valid guesses, you can use <strong>Help</strong> once to reveal one hidden letter. Guess the whole word before your attempts run out to win.</p>
            <p>Only a total score is shown. Invalid and repeated words don’t use an attempt. Changing settings starts a new round.</p>
            <button type="button" onClick={() => setRules(false)}>Got it</button>
          </section>
        )}

        <section className="game" aria-label="Word guessing game">
          <div className="game-top">
            <span className="eyebrow">THE HIDDEN WORD</span>
            <span className="settings-summary">{settings.maxGuesses} guesses · {settings.revealCount} revealed · {settings.wordLength} letters</span>
          </div>

          <div className="tiles">
            {Array.from({ length }, (_, i) => {
              const revealedLetter = round.revealedLetters?.[i];
              const finalLetter = over && round.answer ? round.answer[i] : null;
              const letter = revealedLetter || finalLetter;
              const isRevealed = !!letter;

              return (
                <div
                  key={i}
                  className={`tile ${isRevealed ? 'revealed' : ''} ${won ? 'won' : ''}`}
                  aria-label={isRevealed ? `Letter ${i + 1}: ${letter}` : `Letter ${i + 1}: hidden`}
                >
                  {isRevealed ? letter.toUpperCase() : <span className="blank"/>}
                </div>
              );
            })}
          </div>

          {/* Help Feature: Appears after half the attempts, user can reveal 1 letter */}
          {canShowHelp && (
            <div className="help-card" role="region" aria-label="Help feature available">
              <div className="help-card-inner">
                <div className="help-card-info">
                  <span className="help-card-badge">💡 HELP AVAILABLE</span>
                  <p className="help-card-desc">
                    Need a hand? Reveal 1 correct letter to help solve the word.
                  </p>
                </div>
                <button
                  type="button"
                  className="help-action-button"
                  onClick={handleUseHelp}
                  aria-label="Use Help: Reveal 1 letter hint"
                >
                  <span className="help-btn-icon" aria-hidden="true">✦</span> Reveal 1 letter
                </button>
              </div>
            </div>
          )}

          <div className="hint">
            <span>✦</span> {currentRevealedCount > 0
              ? `${currentRevealedCount} ${currentRevealedCount === 1 ? 'letter' : 'letters'} revealed.`
              : (!over && round.guesses.length < requiredHelpAttempts)
                ? `Help unlocks after ${requiredHelpAttempts} attempts (${requiredHelpAttempts - round.guesses.length} more ${requiredHelpAttempts - round.guesses.length === 1 ? 'attempt' : 'attempts'} needed)`
                : 'No starting letters revealed.'}
          </div>

          <div className="timer" aria-label="Elapsed time">
            ◷ {formatTime(round.startedAt ? Math.max(0, (round.finishedAt || now) - round.startedAt) : 0)}
          </div>

          <div className="progress-label">
            <span>{over ? 'ROUND COMPLETE' : `GUESS ${round.guesses.length + 1} OF ${settings.maxGuesses}`}</span>
            <span>{settings.maxGuesses - round.guesses.length} attempts left</span>
          </div>

          <div className="progress" aria-hidden="true">
            {Array.from({ length: settings.maxGuesses }, (_, i) => (
              <span className={i < round.guesses.length ? 'used' : ''} key={i}/>
            ))}
          </div>

          <div aria-live="polite" className="result">
            {over ? (
              <>
                <h2>{won ? 'That’s the word!' : 'A good mystery, solved.'}</h2>
                <p>{won ? `${latest.score} points. Solved in ${round.guesses.length} ${round.guesses.length === 1 ? 'attempt' : 'attempts'} and ${formatTime(round.finishedAt - round.startedAt)}.` : (round.answer ? `The word was ${round.answer.toUpperCase()}.` : 'Round ended.')}</p>
              </>
            ) : latest ? (
              <p><strong>{latest.score}</strong> points. Enter your next guess.</p>
            ) : (
              <p>Your first guess is where it begins.</p>
            )}
          </div>

          {over && round.quote && (
            <div className="quote-banner quote-revealed" aria-label="Quote of the day">
              <div className="quote-header">
                <span className="quote-badge">{won ? '✦ THE INSPIRING QUOTE' : '✦ QUOTE OF THE DAY'}</span>
              </div>
              <blockquote className="quote-text">
                “<HighlightedQuote quote={round.quote} word={round.answer} />”
              </blockquote>
              {round.author && <cite className="quote-author">— {round.author}</cite>}
            </div>
          )}

          <GuessGrid
            key={`${round.startedAt}-${length}`}
            length={length}
            answer={round.answer}
            maxGuesses={settings.maxGuesses}
            guesses={round.guesses}
            statuses={round.keyboardStatuses}
            enabled={!over && !!round.startedAt}
            solved={won}
            error={error}
            onGuess={submit}
            onEdit={() => setError('')}
          />

          {over && round.dailyDate && (
            <p role="status">Daily puzzle completed. The next word is available at midnight UTC.</p>
          )}
          {over && (
            <button type="button" className="play-again" onClick={() => reset()} disabled={loading}>
              {loading ? 'Loading new quote…' : round.dailyDate ? 'Play a regular round ↗' : 'Play another round ↗'}
            </button>
          )}
        </section>

        {(!round.dailyDate || over) && (
          <div className="share-section">
            <button type="button" className="challenge-button" onClick={shareClassic}>
              {round.dailyDate ? 'Share daily result' : 'Invite a friend'}
            </button>
            {shareStatus && <p role="status">{shareStatus}</p>}
          </div>
        )}

        <footer>
          {round.dailyDate
            ? <span>Word of the day · {round.dailyDate} · Midnight UTC</span>
            : <span>COMMON WORDS. UNCOMMON SATISFACTION.</span>}
          {!round.dailyDate && <button type="button" onClick={() => reset()} disabled={loading}>{loading ? 'Loading…' : 'New round ↻'}</button>}
        </footer>
      </main>
    </div>
  );
}

export function App() {
  const getTabFromHash = () => {
    if (typeof window === 'undefined') return 'wordscore';
    const hash = window.location.hash;
    return (['#word-reveal', '#wordReveal'].includes(hash)) ? 'wordReveal' : 'wordscore';
  };

  const [activeTab, setActiveTab] = useState(getTabFromHash);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveTab(getTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'wordReveal') {
      window.location.hash = '#word-reveal';
    } else {
      window.location.hash = '#wordscore';
    }
  };

  if (activeTab === 'wordReveal') {
    return <WordRevealApp activeGameTab="wordReveal" onSelectGameTab={handleSelectTab} />;
  }

  return <WordscoreApp activeGameTab="wordscore" onSelectGameTab={handleSelectTab} />;
}

createRoot(document.getElementById('root')).render(<App/>);
