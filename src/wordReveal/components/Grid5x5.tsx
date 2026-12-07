import React, { useState } from 'react';
import { definitionsByWord } from '../wordList';
import { GameState } from '../types';
import { getCellLetter, isCellRevealed } from '../gameLogic';
import { Tile } from './Tile';
import { Check, Info } from 'lucide-react';

interface Grid5x5Props {
  state: GameState;
  onSelectRow?: (rowIndex: number) => void;
}

export const Grid5x5: React.FC<Grid5x5Props> = ({ state, onSelectRow }) => {
  const [definitionRow, setDefinitionRow] = useState<number | null>(null);
  return (
    <div
      className="wr-grid"
      role="grid"
      aria-label="5 by 5 Word Reveal Grid"
    >
      {state.solutionWords.map((word, rowIndex) => {
        const definitionUnlocked = new Set(state.guessedLetters).size >= 5;
        const definitionOpen = definitionUnlocked && definitionRow === rowIndex;
        const entry = definitionsByWord.get(word);
        const maskAnswer = (text: string) => text.replace(new RegExp(word, 'gi'), '•••••');
        const isSolved = state.solvedRows.includes(rowIndex);
        const isSelected = state.phase === 'words' && state.selectedRow === rowIndex;
        const isRevealedPhase = state.phase === 'revealed';
        const isSelectable = state.phase === 'words' && !isSolved;

        let rowClass = 'wr-row';
        if (isSolved) rowClass += ' solved';
        else if (isSelected) rowClass += ' selected';
        else if (isSelectable) rowClass += ' selectable';

        return (
          <div
            key={rowIndex}
            role="row"
            aria-selected={isSelected}
            onClick={() => {
              if (isSelectable && onSelectRow) {
                onSelectRow(rowIndex);
              }
            }}
            className={rowClass}
          >
            {/* Row Number Badge */}
            <div
              className="wr-row-badge"
              aria-label={`Row ${rowIndex + 1}${isSolved ? ' (Solved)' : isSelected ? ' (Selected)' : ''}`}
            >
              {isSolved ? <Check size={14} strokeWidth={3} /> : rowIndex + 1}
            </div>

            {/* 5 Letter Tiles */}
            <div className="wr-row-cells">
              {[0, 1, 2, 3, 4].map(colIndex => {
                const letter = getCellLetter(state, rowIndex, colIndex);
                const cellRevealed = isCellRevealed(state, rowIndex, colIndex);

                return (
                  <Tile
                    key={colIndex}
                    rowIndex={rowIndex}
                    colIndex={colIndex}
                    letter={letter}
                    isRevealed={cellRevealed}
                    isSolvedRow={isSolved}
                    isSelectedRow={isSelected}
                    isGameOverRevealed={isRevealedPhase}
                  />
                );
              })}
            </div>
            {definitionUnlocked && (
              <div style={{ position: 'relative' }} onClick={event => event.stopPropagation()}>
                <button type="button" className="wr-row-badge"
                  style={{ border: 0, cursor: 'pointer' }}
                  aria-label={`Definition for row ${rowIndex + 1}`}
                  aria-expanded={definitionOpen}
                  onClick={() => setDefinitionRow(definitionOpen ? null : rowIndex)}>
                  <Info size={15} />
                </button>
                {definitionOpen && (
                  <div style={{
                    position: 'absolute', zIndex: 5, right: 0, top: 'calc(100% + 4px)',
                    width: 'min(240px, 65vw)', padding: 10, borderRadius: 10,
                    border: '1px solid var(--wr-border-main)', background: 'var(--wr-card-bg)',
                    color: 'var(--wr-text-main)', fontSize: 12, cursor: 'default',
                  }}>
                    <strong>Definition</strong>
                    <div>{entry ? maskAnswer(entry.definition) : 'Definition unavailable for this puzzle.'}</div>
                    {entry && <small>{maskAnswer(entry.theme)}</small>}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
