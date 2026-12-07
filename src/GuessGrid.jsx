import React, { useEffect, useRef, useState } from 'react';
import Keyboard from './Keyboard';

export default function GuessGrid({ length, answer, guesses, statuses, maxGuesses, enabled, solved, error, onGuess, onEdit }) {
  const [draft, setDraft] = useState(() => Array(length).fill(''));
  const cells = useRef([]);
  const activeRow = guesses.length;
  useEffect(() => {
    setDraft(Array(length).fill(''));
    if (enabled) cells.current[0]?.focus();
  }, [activeRow, length, enabled]);

  function update(index, text) {
    const letters = text.toLowerCase().replace(/[^a-z]/g, '');
    if (text && !letters) return;
    const next = [...draft];
    if (!letters) next[index] = '';
    else for (let offset = 0; offset < letters.length && index + offset < length; offset++) next[index + offset] = letters[offset];
    setDraft(next); onEdit();
    if (letters) {
      const target = Math.min(index + letters.length, length - 1);
      cells.current[target]?.focus(); cells.current[target]?.select();
    }
  }
  function keyDown(event, index) {
    if (event.key === 'Backspace' && !draft[index] && index > 0) {
      event.preventDefault();
      const next = [...draft]; next[index - 1] = ''; setDraft(next); onEdit();
      cells.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = index + (event.key === 'ArrowLeft' ? -1 : 1);
      if (next >= 0 && next < length) {
        cells.current[next]?.focus(); cells.current[next]?.select();
      }
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (draft.every(Boolean)) {
        if (!onGuess(draft.join(''))) cells.current[index]?.select();
      }
    }
  }

  function handleVirtualKey(key) {
    if (!enabled || solved) return;

    if (key === 'ENTER') {
      if (draft.every(Boolean)) {
        if (!onGuess(draft.join(''))) {
          cells.current[length - 1]?.select();
        }
      }
      return;
    }

    if (key === 'BACKSPACE') {
      const activeEl = document.activeElement;
      const focusedIdx = cells.current.indexOf(activeEl);

      const next = [...draft];
      if (focusedIdx >= 0 && next[focusedIdx]) {
        next[focusedIdx] = '';
        setDraft(next);
        onEdit();
        cells.current[focusedIdx]?.focus();
      } else if (focusedIdx > 0 && !next[focusedIdx]) {
        next[focusedIdx - 1] = '';
        setDraft(next);
        onEdit();
        cells.current[focusedIdx - 1]?.focus();
      } else {
        let lastFilled = -1;
        for (let i = length - 1; i >= 0; i--) {
          if (next[i]) {
            lastFilled = i;
            break;
          }
        }
        if (lastFilled >= 0) {
          next[lastFilled] = '';
          setDraft(next);
          onEdit();
          cells.current[lastFilled]?.focus();
        }
      }
      return;
    }

    const letter = key.toLowerCase();
    if (!/^[a-z]$/.test(letter)) return;

    const activeEl = document.activeElement;
    const focusedIdx = cells.current.indexOf(activeEl);
    const next = [...draft];

    if (focusedIdx >= 0 && focusedIdx < length) {
      next[focusedIdx] = letter;
      setDraft(next);
      onEdit();
      const target = Math.min(focusedIdx + 1, length - 1);
      cells.current[target]?.focus();
      cells.current[target]?.select();
    } else {
      let firstEmpty = -1;
      for (let i = 0; i < length; i++) {
        if (!next[i]) {
          firstEmpty = i;
          break;
        }
      }
      if (firstEmpty >= 0) {
        next[firstEmpty] = letter;
        setDraft(next);
        onEdit();
        const target = Math.min(firstEmpty + 1, length - 1);
        cells.current[target]?.focus();
        cells.current[target]?.select();
      }
    }
  }

  const visibleRows = solved ? guesses.length : maxGuesses;

  return <div className="guess-grid" aria-label={`${maxGuesses} guesses`}>
    <div className="grid-heading">
      <span>YOUR GUESSES</span>
      <span>POINTS</span>
    </div>
    {Array.from({ length: visibleRows }, (_, row) => {
      const past = guesses[row];
      const active = enabled && row === activeRow;
      const correct = past && ((past.word === answer) || (past.score === 100 * length));
      return <div key={row} className={`guess-row ${active ? 'active-row' : ''} ${past ? 'completed-row' : ''} ${correct ? 'correct-row' : ''} ${active && error ? 'invalid-row' : ''}`} role="group" aria-label={`Guess ${row + 1}`}>
        <span className="row-number">{String(row + 1).padStart(2, '0')}</span>
        <div className="letter-cells" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
          {Array.from({ length }, (_, index) => {
            const letter = past ? past.word[index] : row === activeRow ? draft[index] || '' : '';
            return <div key={index} className="cell-wrapper">
              <input
                ref={active ? element => { cells.current[index] = element; } : undefined}
                aria-label={`Guess ${row + 1}, letter ${index + 1}`}
                aria-invalid={active && !!error}
                aria-describedby={active ? 'grid-note' : undefined}
                disabled={!active}
                value={letter}
                maxLength={1}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                onFocus={e => e.target.select()}
                onChange={e => update(index, e.target.value)}
                onKeyDown={e => keyDown(e, index)}
                onPaste={e => { e.preventDefault(); update(index, e.clipboardData.getData('text')); }}
              />
            </div>;
          })}
        </div>
        <output className="row-points" aria-label={`Guess ${row + 1} points`}>{past ? past.score : '—'}</output>
      </div>;
    })}
    {!solved && <p id="grid-note" className={error ? 'error note' : 'note'} role={error ? 'alert' : undefined}>{error || (enabled ? (draft.every(Boolean) ? 'Press Enter to submit your guess.' : 'Fill a row and press Enter. Invalid words don’t use an attempt.') : 'No active row.')}</p>}
    <Keyboard
      answer={answer}
      guesses={guesses}
      statuses={statuses}
      onKey={handleVirtualKey}
      disabled={!enabled || solved}
    />
  </div>;
}
