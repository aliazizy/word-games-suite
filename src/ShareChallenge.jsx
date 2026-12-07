import React, { useEffect, useState, useRef } from 'react';
import { challengeUrl, encodeChallenge, formatTime } from './challenge';
import { copyToClipboard } from './shareHelper';

export default function ShareChallenge({ round }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [friend, setFriend] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [config, setConfig] = useState(null);
  const request = useRef({});
  const duration = round.finishedAt - round.startedAt;
  useEffect(() => {
    fetch('/api/share-config').then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setConfig).catch(() => setConfig({ emailEnabled: false }));
  }, []);
  function getToken() {
    return encodeChallenge({ v: 1, word: round.answer, clues: round.revealed, name: name.trim() || 'A friend', attempts: round.guesses.length, duration, quote: round.quote, author: round.author });
  }
  async function send(e) {
    e.preventDefault(); setBusy(true); setStatus('');
    try {
      const payload = { token: getToken(), friendName: friend.trim(), email: email.trim() };
      const signature = JSON.stringify(payload);
      if (request.current.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
      const response = await fetch('/api/challenges', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, requestId: request.current.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not send your challenge. Please try again.');
      setStatus(`Challenge sent to ${friend.trim()} at ${email.trim()}.`);
    } catch (err) { setStatus(err.message); }
    finally { setBusy(false); }
  }
  async function copy() {
    try {
      if (!name.trim()) { setStatus('Enter your name first.'); return; }
      const url = challengeUrl(config?.publicUrl || window.location.href, getToken());
      const ok = await copyToClipboard(url);
      if (ok) {
        setStatus(config?.publicUrl ? 'Challenge link copied.' : 'Local preview link copied. It will work for friends once the game has a public website URL.');
      } else {
        window.prompt('Copy challenge link:', url);
        setStatus('Challenge link ready to copy.');
      }
    } catch { setStatus('Could not copy the link. Check clipboard access and try again.'); }
  }
  return <section className="share-section">
    <button className="challenge-button" onClick={() => setOpen(!open)} aria-expanded={open}>Challenge a friend <span>↗</span></button>
    {open && <form className="share-form" onSubmit={send}>
      <h2>Can they beat your score?</h2>
      <p>Same word. Same clues. You solved it in <strong>{round.guesses.length} {round.guesses.length === 1 ? 'attempt' : 'attempts'}</strong> and <strong>{formatTime(duration)}</strong>.</p>
      <label>Your name<input required maxLength={60} value={name} onChange={e => { setName(e.target.value); setStatus(''); }} autoComplete="given-name" placeholder="Your name"/></label>
      <label>Friend’s name<input required maxLength={60} value={friend} onChange={e => { setFriend(e.target.value); setStatus(''); }} autoComplete="off" placeholder="Friend’s name"/></label>
      <label>Friend’s email<input required type="email" maxLength={254} value={email} onChange={e => { setEmail(e.target.value); setStatus(''); }} autoComplete="off" placeholder="friend@example.com"/></label>
      <p className="email-preview">{friend.trim() || 'Your friend'}, {name.trim() || 'your friend'} solved a {round.answer.length}-letter Wordscore puzzle in {round.guesses.length} {round.guesses.length === 1 ? 'attempt' : 'attempts'} and {formatTime(duration)}. Can you beat them?</p>
      <div className="share-actions"><button type="submit" disabled={busy || !config?.emailEnabled}>{busy ? 'Sending…' : 'Send challenge email ↗'}</button><button type="button" onClick={copy}>Copy link</button></div>
      {config && !config.emailEnabled && <p className="note">Email sharing needs a public website URL and an email sender configured by the site owner.</p>}
      <p role="status" className="share-status">{status}</p>
    </form>}
  </section>;
}
