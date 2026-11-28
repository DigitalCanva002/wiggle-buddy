# Wiggle Buddy: notes for Claude

- Owner: DigitalCanva002 (non-developer; explain in plain words, no jargon).
- Static site, no build step. Everything lives in `index.html` (HTML + CSS + one big script). Helper files in `lib/`, demo puppet in `kit/`, motions in `motions.json`.
- Versioning: one git tag per version (`v8`, `v9`, …). Keep `docs/VERSION_LOG.md` updated with every change. Stay on the current version until the owner says to start a new one.
- AI models run in the browser with onnxruntime-web (`lib/ort/`). Big models load from Hugging Face; small ones are packed as `.wasm` data files in `lib/`.
- `window.WB` exposes debug handles used by the headless browser tests.
- Before shipping a change: syntax-check the script, then test in headless Chrome (load demo kit → build → steps), look at screenshots.
- Next planned work: layout / UI rework (stage and timeline too small), then home-made models trained on free Kaggle GPU. See `docs/BACKLOG.md`.
