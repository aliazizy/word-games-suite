import { describe, it, expect } from 'vitest';
import { WORD_LIST, getRandomSolutionWords, isValid5LetterWord } from '../wordList';

describe('Word Reveal Word List', () => {
  it('contains at least 300 valid 5-letter English words', () => {
    expect(WORD_LIST.length).toBeGreaterThanOrEqual(300);
  });

  it('contains only uppercase, alphabetic 5-letter words with no duplicates', () => {
    const seen = new Set<string>();

    for (const word of WORD_LIST) {
      expect(word).toHaveLength(5);
      expect(word).toMatch(/^[A-Z]{5}$/);
      expect(isValid5LetterWord(word)).toBe(true);
      expect(seen.has(word)).toBe(false);
      seen.add(word);
    }
  });

  it('generates five distinct words on random selection', () => {
    const selection = getRandomSolutionWords(5);
    expect(selection).toHaveLength(5);
    const unique = new Set(selection);
    expect(unique.size).toBe(5);
    selection.forEach(word => {
      expect(WORD_LIST).toContain(word);
    });
  });
});
