import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WordRevealApp } from '../components/WordRevealApp';
import { createInitialState } from '../gameLogic';

describe('WordRevealApp Component Integration Tests', () => {
  const SAMPLE_WORDS = ['PLANT', 'SHORE', 'BRICK', 'MOUSE', 'CANDY'];

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders initial game board in Phase 1 with 5 hidden rows and virtual keyboard', () => {
    const state = createInitialState(SAMPLE_WORDS);
    render(<WordRevealApp initialStateForTest={state} />);

    // Header brand
    expect(screen.getByRole('heading', { level: 1, name: /WORD REVEAL/i })).toBeInTheDocument();
    expect(screen.getByText(/Phase 1: Letter Guessing/i)).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 5 guesses used/i)).toBeInTheDocument();

    // 5 rows
    expect(screen.getAllByRole('row')).toHaveLength(5);
    // 25 tiles
    expect(screen.getAllByRole('gridcell')).toHaveLength(25);

    // Keyboard keys exist
    expect(screen.getByRole('button', { name: /Letter A/i })).toBeInTheDocument();
  });

  it('handles letter guesses and updates counter and reveals matching letters', async () => {
    const user = userEvent.setup();
    const state = createInitialState(SAMPLE_WORDS);
    render(<WordRevealApp initialStateForTest={state} />);

    // Click letter 'A'
    const btnA = screen.getByRole('button', { name: /Letter A/i });
    await user.click(btnA);

    // Counter updates
    expect(screen.getByText(/1 \/ 5 guesses used/i)).toBeInTheDocument();

    // Matching letters are revealed (PLANT has A, CANDY has A)
    expect(screen.getByLabelText(/Row 1 Letter 3: A/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Row 5 Letter 2: A/i)).toBeInTheDocument();
  });

  it('transitions to Phase 2 after 5 letter guesses', async () => {
    const user = userEvent.setup();
    const state = createInitialState(SAMPLE_WORDS);
    render(<WordRevealApp initialStateForTest={state} />);

    // Guess 5 letters: A, E, S, I, R
    for (const letter of ['A', 'E', 'S', 'I', 'R']) {
      const btn = screen.getByRole('button', { name: new RegExp(`Letter ${letter}`, 'i') });
      await user.click(btn);
    }

    // Now in Phase 2
    expect(screen.getByText(/Phase 2: Solve The 5 Words/i)).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 5 solved/i)).toBeInTheDocument();
  });

  it('allows word guesses in Phase 2 and reveals letters globally on solve', async () => {
    const user = userEvent.setup();
    let state = createInitialState(SAMPLE_WORDS);
    // Fast forward to words phase
    ['A', 'E', 'S', 'I', 'R'].forEach(l => {
      state = { ...state, guessedLetters: [...state.guessedLetters, l] };
    });
    state.phase = 'words';
    state.selectedRow = 3; // MOUSE

    render(<WordRevealApp initialStateForTest={state} />);

    // Submit word MOUSE for Row 4 (index 3)
    const input = screen.getByLabelText(/Enter 5-letter guess for Row 4/i);
    await user.type(input, 'MOUSE');

    const submitBtn = screen.getByRole('button', { name: /Submit Guess for Row 4/i });
    await user.click(submitBtn);

    // Row 4 is now solved!
    expect(screen.getByText(/1 \/ 5 solved/i)).toBeInTheDocument();
    // Letters from MOUSE (M, O, U, S, E) should be revealed globally!
    // SHORE (Row 2) has 'O' revealed
    expect(screen.getByLabelText(/Row 2 Letter 3: O/i)).toBeInTheDocument();
  });

  it('opens and closes How to Play modal', async () => {
    const user = userEvent.setup();
    render(<WordRevealApp />);

    const helpBtns = screen.getAllByRole('button', { name: /How to play/i });
    await user.click(helpBtns[0]);

    expect(screen.getByText(/How to Play Word Reveal/i)).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /Close how to play modal/i });
    await user.click(closeBtn);

    expect(screen.queryByText(/How to Play Word Reveal/i)).not.toBeInTheDocument();
  });

  it('opens and closes Statistics modal', async () => {
    const user = userEvent.setup();
    render(<WordRevealApp />);

    const statsBtn = screen.getByRole('button', { name: /Game statistics/i });
    await user.click(statsBtn);

    expect(screen.getByText(/Game Statistics/i)).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /Close statistics modal/i });
    await user.click(closeBtn);

    expect(screen.queryByText(/Game Statistics/i)).not.toBeInTheDocument();
  });
});
