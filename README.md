# Word Games Suite

Two browser word games in one React application: **Word Reveal**, a five-row deduction puzzle, and **Wordscore Classic**, a single-word scoring game with daily and random modes.

A portfolio project demonstrating frontend state modelling, pure game rules, local persistence, a small Node.js API and automated tests. It does not use an LLM at runtime.

## Screenshots

### Word Reveal

![Word Reveal after the five-letter phase, with matching vowels revealed](docs/images/word-reveal.jpg)

### Wordscore Classic

![Wordscore Classic with a scored guess and the next row ready](docs/images/wordscore.jpg)

Screenshots show the actual local application. No live email service or model credentials were used.

## Quick start

Use Node.js **22.12 or newer**, or Node.js 24, and npm. Run commands from the repository root.

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite may choose another port if that port is occupied. The default screen is Wordscore Classic; choose **Word Reveal 5×5** to switch games.

No API key or `.env` file is required. The development server includes the local game API. Email delivery remains disabled unless explicitly configured.

### Build and serve

```bash
npm run build
npm start
```

Open `http://127.0.0.1:3000`. The Node server serves `dist/` and the game API. It binds to loopback by default. Set `PORT` to change the port, or `HOST` only when deliberately deploying behind suitable infrastructure.

`npm run preview` serves a static preview at the address Vite reports. It does **not** run the Node API: Word Reveal and local Classic modes work, while random Classic rounds fall back to browser-held answers and email delivery is unavailable. Use `npm start` to demonstrate the complete local application.

## Play a two-minute demo

1. Open **Word Reveal 5×5**. Five different five-letter words are hidden in the grid. Columns need not form words.
2. Select five different letters, for example A, E, I, O and U. A hit reveals every matching tile across all rows; a miss still consumes a letter guess. A repeated letter does not use another guess.
3. After five letters the game enters its word-solving phase. Select an unsolved row and enter a five-letter guess. A correct solution reveals its letters throughout the board. Incorrect guesses are counted, but there is no fixed word-guess limit.
4. Refresh the browser: the same puzzle and phase should return. Saved state and statistics belong to this browser and origin.
5. Open **New Game** to select Easy, Medium or Hard. Definition buttons appear in the solving phase when a definition is available.
6. Switch to **Wordscore Classic**. The daily mode uses a six-letter word selected deterministically for the UTC date. It saves progress locally and offers ten guesses.
7. Enter a valid word. An exact-position match scores 100 points; a matching letter elsewhere scores 10; absent letters score zero. Duplicate letters cannot claim the same answer occurrence twice.
8. Try **Random word** to use the local API. Five- and six-letter variants are available. One extra letter hint unlocks after five attempts. The server reveals the answer when the round ends.

Word Reveal includes synthesized sounds, theme controls, statistics and a result summary. Browser autoplay rules may require user interaction before audio starts.

## Architecture

```mermaid
flowchart TD
    UI[React interface] --> Reveal[Word Reveal state and pure rules]
    Reveal --> Storage[Browser localStorage]
    Reveal --> Dictionary[Bundled words and definitions]
    UI --> Classic[Classic scoring and daily puzzle]
    Classic --> Storage
    Classic --> API[Same-origin Node API]
    API --> Rounds[In-memory random rounds]
    API --> Quotes[Original demo clue text]
    API -. optional, disabled by default .-> Email[Resend email service]
```

| Area | Implementation |
| --- | --- |
| Interface | React 19, TypeScript/JavaScript, Tailwind and CSS |
| Build | Vite; dictionary loaded through a virtual module |
| Word Reveal | Immutable transitions for letter, word, win and reveal phases |
| Classic | Duplicate-aware scoring, daily UTC selection and API-backed random rounds |
| Persistence | Validated Word Reveal state and statistics; local daily Classic progress |
| Server | Node HTTP server and middleware; no separate web framework |
| Optional email | Server-held key, request validation, origin check, provider idempotency key and in-memory quotas |
| Tests | Vitest, Testing Library and Node's test runner |

### Important decisions

- Game logic is separate from React components so rules can be tested without driving the interface.
- Word Reveal saves enough state to resume a puzzle and rejects structurally malformed saved state. This is a convenience feature, not tamper-proof scoring.
- Daily Classic puzzles work locally without a server or paid dependency. The trade-off is that the browser holds the answer.
- Random API rounds hold the answer server-side and return a round ID. They expire after 24 hours when requests trigger pruning, and disappear on process restart.
- Network requests for random rounds have a local fallback. A missing server is not an obstacle to trying the games, but fallback mode changes where the answer is stored.
- Challenge tokens are URL-safe encoded JSON. They are neither encrypted nor signed and are not appropriate for competitive results or confidential data.

## Source map

```text
src/main.jsx                       Classic interface and game switcher
src/game.js                        Classic scoring, word pools and API client
src/challenge.js                   Challenge validation and token encoding
src/theme.js                       Classic palette and mode handling
src/wordReveal/gameLogic.ts        Word Reveal transitions and saved-state validation
src/wordReveal/storage.ts          Browser persistence and statistics
src/wordReveal/wordList.ts         Word selection and difficulty pools
src/wordReveal/dictionary.json     Definitions, themes and difficulty labels
src/wordReveal/components/         Word Reveal board, input, dialogs and keyboard
server/index.js                    Static files and local API host
server/email.js                    Random rounds, guessing, hints and optional email
server/data/quotes.json            Small original demo clue collection
```

## Local API

| Method and path | Purpose |
| --- | --- |
| `GET /api/quote-round` | Create a random round. Parameters include `length`, `revealCount` and `previousRoundId`; `mode=random` bypasses configured fixed words. |
| `POST /api/guess` | Score `{ "roundId": "...", "word": "garden" }`. |
| `POST /api/help` | Request the single hint using `{ "roundId": "..." }`, after enough guesses. |
| `GET /api/share-config` | Report whether optional email sharing is configured. |
| `POST /api/challenges` | Validate and send a challenge through the optional email provider. |

The game API is unauthenticated. Do not treat possession of a round ID as authorization or operate this unchanged as a public competitive service.

## Optional email configuration

Ordinary local play needs none of these settings. Copy `.env.example` to `.env` only if testing email with your own service account and verified sender.

| Variable | Purpose |
| --- | --- |
| `PUBLIC_APP_URL` | Public HTTPS game URL, required by email validation. A localhost URL is deliberately rejected for email links. |
| `RESEND_API_KEY` | Server-only email provider credential. Leave empty for offline demos. |
| `EMAIL_FROM` | Verified sender identity for the email provider. |
| `PORT` | Node server port; defaults to 3000. |
| `HOST` | Node listen address; defaults to 127.0.0.1. |

Never prefix server credentials with `VITE_`, commit `.env`, or include secrets in a browser bundle. This application has no runtime Gemini integration and requires no Gemini key.

The backend supports optional fixed-word configuration through `FIVE_CHAR_WORD` and `SIX_CHAR_WORD`, as a word or JSON containing `word`, `quote` and `author`. These are local demonstration controls. Do not place personal information in clue text or challenge URLs.

Email requests have a 15-second provider timeout, an 8 KiB body limit, five requests per client address per hour and a 100-request daily instance limit. These are process-local controls, reset on restart, and require deployment-specific proxy handling. The current Classic UI primarily offers copyable invitations/results; do not assume a complete email form is exposed in every screen.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

The release preparation verified **45 existing tests: 26 Vitest tests and 19 Node tests**. Coverage includes phase transitions, shared reveals, duplicate guesses, score calculation, saved state, UI interactions, challenge validation and mocked email responses. The email provider is mocked; no email was sent.

The GitHub Actions workflow runs type checks, tests and a build on Node.js 22 and 24. The workflow runs on pushes and pull requests; its latest results are available in the repository Actions tab.

Browser checks verified a scored Classic guess, switching games, the five-letter transition into Word Reveal's solving phase, and progress restoration after refresh. Screenshots are from those checks.

The production build warns about a JavaScript chunk larger than 500 kB; the bundled English dictionary contributes to this. Code splitting and lazy dictionary loading are potential improvements. Minor third-party `use client` directives are ignored by Vite during bundling.

## Limits and further work

- This is a local demonstration, without accounts, durable server storage, shared-session recovery, cross-device sync or an authoritative leaderboard.
- Client-side answers and challenge links can be inspected or modified. There is no anti-cheat guarantee.
- Server random rounds use instance memory. Public operation would need rate limits on game endpoints, capacity bounds, stronger server-side rule enforcement and session controls.
- Frontend dictionary checks are not a complete server-side validation boundary. Post-completion guess handling and invalid API inputs need additional hardening before public hosting.
- Existing tests do not provide full browser automation coverage for Classic daily rollover, storage failures or every sharing path. Keyboard labels and responsive layout are implemented; no formal accessibility audit has been performed.
- Definitions and difficulty labels are bundled data, not generated or independently fact-checked at runtime. The author has confirmed ownership of the included code and definition content.
- Random server rounds use a deliberately small original demo clue set. They are not intended as a daily editorial puzzle service.

## Attribution and release status

This candidate was prepared from the author's existing Word Games working project as a separate copy. Local uncommitted changes present at preparation time are included; it is not a claim to reproduce an upstream release. Original source files and Git history were not modified.

The bundled Classic dictionary comes from the MIT-licensed `an-array-of-english-words` package. React, Vite, Lucide, Tailwind, canvas-confetti and testing packages remain subject to their respective licenses; retain their notices when distributing dependencies. Read [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Released publicly with the author’s authorization under the [MIT License](LICENSE). Ownership of the code and bundled definitions was confirmed by the author. No third-party quotations from the original server corpus are included in this candidate; they have been replaced by original demonstration text.
