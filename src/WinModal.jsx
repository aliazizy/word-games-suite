import React, { useState, useEffect, useRef } from 'react';
import { generatePuzzleText, getSocialShareUrls, renderPuzzleCanvas, copyToClipboard } from './shareHelper.js';
import { challengeUrl, encodeChallenge, formatTime } from './challenge.js';

export default function WinModal({ round, onNewGame, onClose }) {
  const [name, setName] = useState(() => {
    try { return localStorage.getItem('wordscore_player_name') || ''; } catch { return ''; }
  });
  const [status, setStatus] = useState('');
  const [statusTimer, setStatusTimer] = useState(null);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [friend, setFriend] = useState('');
  const [email, setEmail] = useState('');
  const [emailStatus, setEmailStatus] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [shareConfig, setShareConfig] = useState(null);

  const canvasRef = useRef(null);
  const request = useRef({});
  const duration = round.finishedAt && round.startedAt ? Math.max(0, round.finishedAt - round.startedAt) : 0;

  useEffect(() => {
    fetch('/api/share-config')
      .then(r => (r.ok ? r.json() : { emailEnabled: false }))
      .then(setShareConfig)
      .catch(() => setShareConfig({ emailEnabled: false }));
  }, []);

  const showToast = (message) => {
    setStatus(message);
    if (statusTimer) clearTimeout(statusTimer);
    const timer = setTimeout(() => setStatus(''), 3500);
    setStatusTimer(timer);
  };

  const handleNameChange = (val) => {
    setName(val);
    try { localStorage.setItem('wordscore_player_name', val); } catch {}
  };

  const getFullToken = () => {
    const clues = Array.isArray(round.revealed) ? round.revealed : [];
    return encodeChallenge({
      v: 1,
      word: (round.answer || '').toLowerCase(),
      clues,
      name: name.trim() || 'A friend',
      attempts: Math.max(1, Math.min(10, round.guesses?.length || 1)),
      duration,
      quote: round.quote || null,
      author: round.author || null,
    });
  };

  const handleCopyPuzzle = async () => {
    try {
      const text = generatePuzzleText(round, name.trim() || 'A friend', shareConfig?.publicUrl || window.location.href);
      const ok = await copyToClipboard(text);
      if (ok) {
        showToast('Puzzle copied to clipboard! 📋');
      } else {
        window.prompt('Copy your puzzle result:', text);
        showToast('Puzzle copied! 📋');
      }
    } catch {
      showToast('Could not copy puzzle. Try again.');
    }
  };

  const handleCopyLink = async () => {
    try {
      const token = getFullToken();
      const url = challengeUrl(shareConfig?.publicUrl || window.location.href, token);
      const ok = await copyToClipboard(url);
      if (ok) {
        showToast('Challenge link copied to clipboard! 🔗');
      } else {
        window.prompt('Copy your challenge link:', url);
        showToast('Challenge link ready! 🔗');
      }
    } catch {
      showToast('Could not copy link. Try again.');
    }
  };

  const handleDownloadImage = () => {
    try {
      if (!canvasRef.current) return;
      renderPuzzleCanvas(canvasRef.current, round);
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `wordscore-${round.answer}-solved.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Puzzle image downloaded! 📥');
    } catch (e) {
      showToast('Could not generate image on this device.');
    }
  };

  const handleSocialClick = (platform) => {
    const urls = getSocialShareUrls(round, name.trim() || 'A friend', shareConfig?.publicUrl || window.location.href);
    const targetUrl = urls[platform];
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer,width=640,height=560');
      showToast(`Opening ${platform.charAt(0).toUpperCase() + platform.slice(1)} share window…`);
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setEmailBusy(true);
    setEmailStatus('');
    try {
      const payload = { token: getFullToken(), friendName: friend.trim(), email: email.trim() };
      const signature = JSON.stringify(payload);
      if (request.current.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
      const response = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requestId: request.current.id })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not send challenge email.');
      setEmailStatus(`Challenge email sent to ${friend.trim()}! ✉️`);
      showToast(`Challenge sent to ${friend.trim()}! ✉️`);
    } catch (err) {
      setEmailStatus(err.message);
    } finally {
      setEmailBusy(false);
    }
  };

  // Keyboard navigation: Enter for New Game, Escape for Close
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && !['INPUT', 'BUTTON', 'TEXTAREA'].includes(e.target.tagName)) {
        onNewGame();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNewGame]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <section
        className="win-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="win-modal-title"
      >
        <div className="win-modal-header">
          <h2 id="win-modal-title">You Win! 🏆</h2>
          <button
            type="button"
            className="icon-button close-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="win-stats-badge">
          <span>Word: <strong>{round.answer.toUpperCase()}</strong></span>
          <span>·</span>
          <span>{round.guesses.length} {round.guesses.length === 1 ? 'attempt' : 'attempts'}</span>
          <span>·</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Primary Play Again Button */}
        <div className="win-newgame-container">
          <button
            type="button"
            className="win-newgame-btn"
            onClick={onNewGame}
          >
            NEW GAME
          </button>
          <span className="win-newgame-hint">or press Enter to play again</span>
        </div>

        {/* Toast Status */}
        {status && (
          <div className="win-toast-message" role="status">
            {status}
          </div>
        )}

        {/* Social Share Grid */}
        <div className="win-social-grid">
          <button
            type="button"
            className="social-share-btn btn-twitter"
            onClick={() => handleSocialClick('twitter')}
            aria-label="Share on Twitter / X"
          >
            <svg className="social-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Twitter</span>
          </button>

          <button
            type="button"
            className="social-share-btn btn-facebook"
            onClick={() => handleSocialClick('facebook')}
            aria-label="Share on Facebook"
          >
            <svg className="social-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
            <span>Facebook</span>
          </button>

          <button
            type="button"
            className="social-share-btn btn-whatsapp"
            onClick={() => handleSocialClick('whatsapp')}
            aria-label="Share on WhatsApp"
          >
            <svg className="social-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M17.472 14.382c-.301-.15-1.781-.879-2.057-.98-.276-.1-.477-.15-.678.15-.201.3-.778.98-.954 1.18-.176.2-.352.226-.653.075-.301-.15-1.272-.469-2.423-1.496-.896-.799-1.501-1.786-1.677-2.087-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.176.201-.301.301-.502.1-.2.05-.376-.025-.527-.075-.15-.678-1.635-.93-2.243-.244-.593-.493-.513-.678-.522-.176-.008-.377-.01-.578-.01-.201 0-.527.075-.803.376s-1.054 1.03-1.054 2.511 1.079 2.912 1.23 3.113c.15.201 2.124 3.243 5.145 4.549.719.311 1.281.497 1.719.636.723.23 1.38.197 1.9-.12.58-.352 1.781-7.28 2.032-1.432.251-.703.251-1.305.176-1.432-.075-.127-.276-.202-.577-.352zm-5.467 7.618a9.92 9.92 0 0 1-5.06-1.388l-.363-.215-3.761.986 1.003-3.667-.236-.375a9.923 9.923 0 0 1-1.52-5.312c0-5.495 4.47-9.965 9.969-9.965a9.907 9.907 0 0 1 7.054 2.923 9.906 9.906 0 0 1 2.916 7.042c0 5.495-4.47 9.966-9.969 9.966zm0-18.001c-4.437 0-8.034 3.597-8.034 8.035 0 1.417.37 2.798 1.07 4.013l.167.29-.705 2.576 2.637-.691.28.166a7.999 7.999 0 0 0 3.997 1.066c4.437 0 8.034-3.597 8.034-8.035 0-4.438-3.597-8.035-8.034-8.035z"/>
            </svg>
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            className="social-share-btn btn-reddit"
            onClick={() => handleSocialClick('reddit')}
            aria-label="Share on Reddit"
          >
            <svg className="social-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.688-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.197-2.512-.73a.326.326 0 0 0-.232-.095z"/>
            </svg>
            <span>Reddit</span>
          </button>
        </div>

        {/* Action List Buttons */}
        <div className="win-actions-list">
          <button
            type="button"
            className="win-action-row"
            onClick={handleCopyPuzzle}
          >
            <span className="win-action-icon">📋</span>
            <span className="win-action-label">Copy your puzzle</span>
            <span className="win-action-arrow">↗</span>
          </button>

          <button
            type="button"
            className="win-action-row"
            onClick={handleCopyLink}
          >
            <span className="win-action-icon">🔗</span>
            <span className="win-action-label">Copy link to this word</span>
            <span className="win-action-arrow">↗</span>
          </button>

          <button
            type="button"
            className="win-action-row"
            onClick={handleDownloadImage}
          >
            <span className="win-action-icon">📥</span>
            <span className="win-action-label">Download puzzle image</span>
            <span className="win-action-arrow">↓</span>
          </button>
        </div>

        {/* Optional Challenger Name & Direct Email Invites */}
        <div className="win-customization">
          <div className="win-name-input-wrap">
            <label htmlFor="challenger-name">Your Name (optional):</label>
            <input
              id="challenger-name"
              type="text"
              maxLength={40}
              placeholder="e.g. Alex"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="win-email-toggle-btn"
            onClick={() => setShowEmailForm(v => !v)}
            aria-expanded={showEmailForm}
          >
            {showEmailForm ? 'Hide email invitation ▲' : '✉️ Send via direct email invitation ▼'}
          </button>

          {showEmailForm && (
            <form className="win-email-form" onSubmit={handleSendEmail}>
              <label>Friend’s Name
                <input
                  required
                  maxLength={60}
                  value={friend}
                  onChange={e => { setFriend(e.target.value); setEmailStatus(''); }}
                  placeholder="Friend’s name"
                />
              </label>
              <label>Friend’s Email
                <input
                  required
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={e => { setEmail(e.target.value); setEmailStatus(''); }}
                  placeholder="friend@example.com"
                />
              </label>
              <button
                type="submit"
                className="win-email-send-btn"
                disabled={emailBusy || !shareConfig?.emailEnabled}
              >
                {emailBusy ? 'Sending…' : 'Send challenge email ↗'}
              </button>
              {shareConfig && !shareConfig.emailEnabled && (
                <span className="note">Email sender is disabled or not yet configured.</span>
              )}
              {emailStatus && <p className="win-email-status">{emailStatus}</p>}
            </form>
          )}
        </div>

        {/* Hidden Canvas for High-DPI Image Rendering */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </section>
    </div>
  );
}
