import React from 'react';

interface TileProps {
  letter: string | null;
  isRevealed: boolean;
  isSolvedRow: boolean;
  isSelectedRow: boolean;
  isGameOverRevealed?: boolean;
  rowIndex: number;
  colIndex: number;
}

export const Tile: React.FC<TileProps> = ({
  letter,
  isRevealed,
  isSolvedRow,
  isGameOverRevealed = false,
  rowIndex,
  colIndex,
}) => {
  let tileClass = 'wr-tile';

  if (isSolvedRow) {
    tileClass += ' solved';
  } else if (isRevealed || isGameOverRevealed) {
    tileClass += ' revealed';
  }

  return (
    <div
      className={tileClass}
      role="gridcell"
      aria-label={`Row ${rowIndex + 1} Letter ${colIndex + 1}: ${isRevealed && letter ? letter : 'hidden'}`}
    >
      {isRevealed && letter ? (
        <span className="animate-wr-pop">{letter}</span>
      ) : (
        <span className="wr-tile-dot" aria-hidden="true" />
      )}
    </div>
  );
};
