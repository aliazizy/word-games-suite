import { getCellScores } from './game.js';
import { formatTime, encodeChallenge, challengeUrl } from './challenge.js';

export async function copyToClipboard(text) {
  if (!text) return false;
  
  // 1. Try modern navigator.clipboard API
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }

  // 2. Fallback: Hidden textarea using document.execCommand
  if (typeof document !== 'undefined' && document.body) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      textarea.setAttribute('readonly', '');
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (successful) return true;
    } catch {}
  }

  return false;
}

export function getPuzzleEmojiGrid(answer, guesses) {
  if (!answer || !guesses || !guesses.length) return '';
  return guesses.map(g => {
    const scores = getCellScores(answer, g.word);
    return scores.map(s => {
      if (s === 100) return '🟩';
      if (s === 10) return '🟨';
      return '⬜';
    }).join('');
  }).join('\n');
}

export function generatePuzzleText(round, name = 'A friend', baseUrl = '') {
  const duration = round.finishedAt && round.startedAt ? round.finishedAt - round.startedAt : 0;
  const timeStr = formatTime(duration);
  const attempts = round.guesses.length;
  const emojis = getPuzzleEmojiGrid(round.answer, round.guesses);

  let link = '';
  try {
    const token = encodeChallenge({
      v: 1,
      word: round.answer,
      clues: round.revealed,
      name: (name && name.trim()) || 'A friend',
      attempts,
      duration,
      quote: round.quote || null,
      author: round.author || null,
    });
    link = challengeUrl(baseUrl || window.location.href, token);
  } catch {}

  const displayName = (name && name.trim()) ? `${name.trim()}'s` : 'My';

  return `Wordscore · ${displayName} Puzzle
Solved in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'} (${timeStr})

${emojis}

Can you beat this score?
Play challenge: ${link}`;
}

export function getSocialShareUrls(round, name = 'A friend', baseUrl = '') {
  const duration = round.finishedAt && round.startedAt ? round.finishedAt - round.startedAt : 0;
  const timeStr = formatTime(duration);
  const attempts = round.guesses.length;

  let link = '';
  try {
    const token = encodeChallenge({
      v: 1,
      word: round.answer,
      clues: round.revealed,
      name: (name && name.trim()) || 'A friend',
      attempts,
      duration,
      quote: round.quote || null,
      author: round.author || null,
    });
    link = challengeUrl(baseUrl || (typeof window !== 'undefined' ? window.location.href : 'https://wordsgame.azurewebsites.net'), token);
  } catch {}

  const text = `I solved Wordscore in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'} (${timeStr})! Can you beat my score? 🧩`;
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(link);

  return {
    link,
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}\n${link}`)}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`
  };
}

export function renderPuzzleCanvas(canvas, round) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 600;
  const height = 680;
  const scale = 2; // high-dpi 2x

  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#1a2b25');
  bgGrad.addColorStop(1, '#0f1a16');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.fill();

  // Subtle border
  ctx.strokeStyle = '#2d4a3f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Logo badge
  ctx.fillStyle = '#294c40';
  ctx.beginPath();
  ctx.roundRect(36, 36, 44, 44, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('w', 44, 69);
  ctx.fillStyle = '#dfbc72';
  ctx.fillText('·', 64, 69);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('wordscore', 92, 60);

  ctx.fillStyle = '#86efac';
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('A LITTLE WORD MYSTERY · YOU WIN! 🏆', 92, 76);

  // Solved banner
  const duration = round.finishedAt && round.startedAt ? round.finishedAt - round.startedAt : 0;
  const timeStr = formatTime(duration);
  const attempts = round.guesses.length;

  ctx.fillStyle = '#23382f';
  ctx.beginPath();
  ctx.roundRect(36, 102, width - 72, 60, 14);
  ctx.fill();

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Solved in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'} · ${timeStr}`, 54, 137);

  // Revealed word tiles
  const word = round.answer.toUpperCase();
  const tileCount = word.length;
  const tileSize = 48;
  const tileGap = 8;
  const totalTileWidth = (tileCount * tileSize) + ((tileCount - 1) * tileGap);
  const startX = (width - totalTileWidth) / 2;
  const startY = 184;

  for (let i = 0; i < tileCount; i++) {
    const x = startX + (i * (tileSize + tileGap));
    ctx.fillStyle = '#d9e8cd';
    ctx.beginPath();
    ctx.roundRect(x, startY, tileSize, tileSize, 8);
    ctx.fill();

    ctx.fillStyle = '#1e382b';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word[i], x + (tileSize / 2), startY + (tileSize / 2));
  }

  // Guesses emoji breakdown
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#6e8c7e';
  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('GUESS PROGRESSION', 36, 264);

  let gridY = 284;
  const maxDisplayGuesses = Math.min(round.guesses.length, 6);
  for (let r = 0; r < maxDisplayGuesses; r++) {
    const guess = round.guesses[r];
    const scores = getCellScores(round.answer, guess.word);

    ctx.fillStyle = '#8ca397';
    ctx.font = '600 12px monospace';
    ctx.fillText(`0${r + 1}`, 36, gridY + 16);

    for (let c = 0; c < scores.length; c++) {
      const cellX = 66 + (c * 26);
      const score = scores[c];
      ctx.fillStyle = score === 100 ? '#4ade80' : score === 10 ? '#facc15' : '#33493f';
      ctx.beginPath();
      ctx.roundRect(cellX, gridY, 20, 20, 4);
      ctx.fill();
    }

    ctx.fillStyle = '#e4ece7';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`${guess.score} pts`, 66 + (scores.length * 26) + 14, gridY + 16);

    gridY += 28;
  }

  if (round.guesses.length > 6) {
    ctx.fillStyle = '#6e8c7e';
    ctx.font = 'italic 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`+ ${round.guesses.length - 6} more guesses`, 36, gridY + 14);
    gridY += 24;
  }

  // Quote if present
  if (round.quote) {
    gridY = Math.max(gridY + 10, 480);
    ctx.fillStyle = '#1c2d26';
    ctx.beginPath();
    ctx.roundRect(36, gridY, width - 72, 110, 14);
    ctx.fill();

    ctx.fillStyle = '#86efac';
    ctx.font = '700 10px system-ui, -apple-system, sans-serif';
    ctx.fillText('✦ INSPIRING QUOTE', 54, gridY + 26);

    ctx.fillStyle = '#e4ece7';
    ctx.font = 'italic 13px Georgia, serif';
    const quoteWords = round.quote.split(' ');
    let line = '';
    let lineY = gridY + 48;
    for (let w = 0; w < quoteWords.length; w++) {
      const testLine = line + quoteWords[w] + ' ';
      if (ctx.measureText(testLine).width > width - 110 && w > 0) {
        ctx.fillText(`“${line}”`, 54, lineY);
        line = quoteWords[w] + ' ';
        lineY += 18;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(`“${line.trim()}”`, 54, lineY);

    if (round.author) {
      ctx.fillStyle = '#8ca397';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`— ${round.author}`, width - 54, gridY + 96);
      ctx.textAlign = 'left';
    }
  }

  // Footer Watermark
  ctx.fillStyle = '#4e6d5e';
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('Play at wordsgame.azurewebsites.net', 36, height - 28);
}
