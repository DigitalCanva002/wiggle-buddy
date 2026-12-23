# Wiggle Buddy: notes for Claude

- Owner: DigitalCanva002 (non-developer; explain in plain words, no jargon).
- Static site, no build step. `index.html` = page layout only; styles in `css/app.css`; the one big script in `js/app.js` (wrapped in one `{ }` block, so it cannot simply be cut into several files: names inside are private to that block). Helper files in `lib/`, demo puppet in `kit/`, motions in `motions.json`.
- Live site: https://wiggle-buddy.vercel.app (Vercel project `wiggle-buddy`, team `digital-canva`, auto-deploys every push to `main`).
- Versioning: tags can't be pushed from Claude's session, so versions are marked in `docs/VERSION_LOG.md` and commit messages ("Version 9: …"). Keep `docs/VERSION_LOG.md` updated with every change. Stay on the current version until the owner says to start a new one.
- ZERO COST rule (owner decision): no paid APIs, servers or AI credits. Every AI runs free on the user's device: onnxruntime-web models, or Chrome's built-in AI (Gemini Nano Prompt API) for picture questions. The old Claude page uses the viewer's own Claude.
- AI models run in the browser with onnxruntime-web (`lib/ort/`). Big models load from Hugging Face; small ones are packed as `.wasm` data files in `lib/`.
- `window.WB` exposes debug handles used by the headless browser tests.
- Before shipping a change: syntax-check the script, then test in headless Chrome (load demo kit → build → steps), look at screenshots.
- Token-saving notes and pending plan: `docs/TOKEN_SAVING.md`. Read only what a task needs; never read all of `index.html` at once.
- Next planned work: layout / UI rework (stage and timeline too small), then home-made models trained on free Kaggle GPU. See `docs/BACKLOG.md`.
