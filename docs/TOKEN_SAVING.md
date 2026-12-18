# Saving Claude usage on Wiggle Buddy (notes from 18 Dec 2026)

Why sessions use up tokens fast:
1. `index.html` is about 464 KB (around 120,000 tokens). Even a small fix means reading big parts of it.
2. Many connectors are switched on (vidIQ, ElevenLabs, Vercel, Canva, OpusClip, Zoho CRM, Zoho Mail, Google Drive/Docs/Sheets/Slides, AWS) and about 60 skills. Their list goes with every message, even unused: roughly 20,000-30,000 tokens (estimate).
3. `docs/VERSION_LOG.md` is about 30 KB and is updated on every change.

Unused video tools do NOT spend vidIQ or ElevenLabs credits. They only add to Claude usage by being listed.

Plan (pending the owner's yes):
- [ ] Split `index.html` into smaller files (layout, styles, timeline, builder, AI models). Same site, much cheaper edits.
- [ ] Move old Version Log entries to `docs/VERSION_LOG_ARCHIVE.md`, keep recent ones in the main log.

Owner's own steps:
- claude.ai > Settings > Connectors: switch off connectors not needed for Wiggle Buddy (keep GitHub, maybe Vercel). Switch them back on for video work.
- Type `/plugin` in Claude Code and disable the AWS and video-skill plugins for this project.
- New session per task, `/compact` when a session gets long, `/model` for a cheaper model on small fixes.
- Ask for one specific thing at a time.
