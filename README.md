# Wiggle Buddy

A kid-simple, AI-era 2D puppet animation studio that runs in the browser.

Build a puppet from pictures (or draw one), rig it, animate it, light it, film it, add VFX and props, and export an MP4, all in one page. AI models run inside the browser (free, no server):

- **TripoSR** (Stability AI + Tripo AI, MIT): 3D head from one picture (downloaded from Hugging Face on first use)
- **U²-Netp** (Apache-2.0): cut out backgrounds
- **Quick, Draw! MobileViT-small** (Xenova): "what did I draw?" doodle guesser
- **onnxruntime-web** (MIT): runs the models

## Run it locally

Any static web server works, for example:

```
npx serve .
```

## Deploy

Hosted on Vercel as a static site (no build step). `vercel.json` sets cross-origin isolation so the AI models can use several CPU threads.

## Versions

See `docs/VERSION_LOG.md`. Ideas and plans are in `docs/BACKLOG.md`.
