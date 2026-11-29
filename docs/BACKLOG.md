# Wiggle Buddy — ideas list (discuss after the GitHub/Vercel setup)

1. ✅ Moved to a real web app (28 Nov): GitHub DigitalCanva002/wiggle-buddy + Vercel https://wiggle-buddy.vercel.app. Splitting the code into files can happen during the layout rework.
   - ✅ Kaggle account ready, phone verified, free GPU tested (2 × Tesla T4, 15 GB each).
2. Train our own small models on free Kaggle GPU, run them in the browser:
   a. Auto-split a character picture into puppet parts + joints (first)
   b. Better cartoon skeleton finder (Meta Amateur Drawings dataset)
   c. Cut-out model tuned for cartoons
   d. Doodle guesser for our own prop list
3. Big AI (sketch → painting, picture → 3D head) via the user's own free Kaggle "GPU link".
4. UI / layout rework (user, 28 Nov):
   - the stage/screen area and the frames timeline are too small and hard to understand
   - rework the layouts so a creator can easily switch between sections and work on what they want
   - UI outline first; the code underneath stays, only the layout changes
5. One more new section — user will explain after the layout work.

- Voice track: a 🎤 row in the bottom timeline, under the frames, to add your voiceover and line up mouth moves and actions with it (owner idea, 29 Nov).

## Next (owner choices, 29 Nov)
- Guided wizard for making a character: 1 Add picture(s) → 2 AI cuts + places dots → 3 quick check screen → 4 Animate. Works for one or many characters.
- Animate: ready moves library (walk, run, jump, wave, dance, sit, talk) per character; blocks timeline (drag/stretch moves); characters interact (walk to, look at, hand-shake); voice + lip sync.
- Parts flow: emotions without extra face pictures (reshape the face parts that are there).

## Free AI roadmap (owner OK, 30 Nov) — all run on the user's device, zero cost
1. Voice in + lip sync: record/upload voice, mouth shapes follow it (sound analysis, no big model).
2. Auto subtitles: Whisper base (Apache-2.0, ~75 MB, laptop best) → captions in Hindi/English, placed so they never cover characters.
3. Story moves library: walk, run, sit, bow, fight, bless… from free motion-capture data, fitted to 2D puppets.
4. Free AI voice: Piper voices (MIT; Hindi: pratham, priyamvada, rohan — check each voice's licence) and Kokoro (Apache-2.0, English).
5. Own models trained on free Kaggle GPU: part sorter, cartoon joint finder, Hinglish lip sync.
6. Later / laptop only: background scenes from a description (small image generator), tiny script helper.
