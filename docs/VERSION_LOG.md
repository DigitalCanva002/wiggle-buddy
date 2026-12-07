# Wiggle Buddy · Version log

## How to go back
- **Fastest:** open the **Version 1 backup** page (link below). It is a separate, frozen copy that is never edited.
- **Restore the main page to Version 1:** republish `v1_2026-11-27/index.html` to the main Wiggle Buddy page. The main page's own history also keeps Version 1 as version id `1795790419-89be`.
- **Offline copy:** `WiggleBuddy_v1_2026-11-27.zip` holds every Version 1 file: page, part pictures, motions, MP4 library.
- Your saved projects (`.wiggle` files from 💾 Save) open in both versions.

---

## Version 1 — 27 Nov 2026, frozen 20:18 IST
- Main page: Wiggle Buddy, `https://claude.ai/artifact/W5h8YxvRf8egNyUrkRPYS1`, version id `1795790419-89be`
- Backup page (frozen, never edited): "Wiggle Buddy · Version 1 backup (27 Nov 2026)", `https://claude.ai/artifact/2xTvxBjwKcMKAmMtrvAjWd`
- Files: `versions/v1_2026-11-27/` (index.html sha256 starts `de1aa116aa7c800a`)

What Version 1 does:
- 4 steps: Pick → Parts (build) → Skeleton → Animate. Two ways to make a character: 🖍️ My drawing (auto-cut) or 🧩 parts kit.
- Puppet folders with AI sorting, Left/Right labels, ⭐ Extra layers, ⧉ add more pictures from one folder.
- Build tools:
  - Snap and Guide outlines, anatomy presets and learn-from-picture.
  - Layers, undo/redo, delete (removes from the stage only), mirror, upside down.
  - Rotate: slider, ↺15° ↺1° 1°↻ 15°↻, angle box, [ ] keys.
  - Group/ungroup (Ctrl+G), group face, duplicate (Ctrl+D), zoom/pan.
- Skeleton:
  - Shape-aware auto skeleton, 🤖 AI places joints, 👆 tap joints one by one.
  - Rigging bone picker and test bend.
- Animate:
  - Frames, onion skin, smooth curve playback.
  - Scene builder at 24 fps with blended actions, mocap moves.
  - Faces, blink, hands, lip-sync from text.
  - Head turn ±70°, body turn 360° (automatic side/back: not good enough, see below).
- Formats: YouTube 16:9 (1920×1080) and Shorts 9:16 (1080×1920). Saves movies as frame-exact MP4.
- Saving: auto-save (browser storage, or the page's cloud storage with a database backup for pictures), 💾 Save / 📂 Open `.wiggle` project file, 🆕 New, leave-page warning.

Known problems carried into Version 2:
- 360° turn: side and back views are made up from front-only pictures, so they look spoiled. The back is a hair-coloured head shape and a mirrored hoodie front, and the side view is thin.

---

## Version 2 — 27 Nov 2026, published 20:39 IST
- Main page: same link, version id `1795792175-0e01` (labelled "Version 2 · 27 Nov 2026 · turnaround views")
- Files: `versions/v2_2026-11-27/` (frozen copy). `versions/v2_work/` is the working folder for later changes.
- Go back to Version 1: republish `v1_2026-11-27/index.html` to the main page, or open the Version 1 backup page.

### Research (20:30–20:35)
- Pro 2D tools don't invent side/back views. Cartoon Animator's 360 Head Creator uses drawings at 9 head directions and blends between them. Live2D builds "Angle X" turns from extra keyforms drawn by the artist.
- AI multi-view research models (CharacterGen, MV-Adapter, Era3D, SV3D, Zero123++) can make side/back views from one picture, but they need GPU servers and can't run inside the page.
- Practical choice: turnaround-sheet image models (GPT Image / Nano Banana class, via the vidIQ image tool here, or ChatGPT/Gemini/Dreamina/Scenario). Feed them the character picture, then split the sheet into views.
- Test: 1 turnaround sheet made for the demo character with the vidIQ image tool (GPT Image 2.6), cost 22 credits.

### Changes
- New **🔄 Turnaround pictures** in Animate: ¾, Side, ¾ back and Back slots.
  - **📄 Split a sheet** finds each view in a turnaround sheet, removes the white background (including gaps between the legs) and fills the slots.
  - Tap a slot to add or replace one view, **↔** to make it face the other way, **✕** to remove it.
  - **📋 AI prompt** copies a ready prompt for any AI image tool.
- The body turn picks the nearest real view: front = the rigged character, then ¾ / side / ¾ back / back pictures. There is a quick squash at each change (classic 2D turn), and negative angles are mirrored automatically.
- Without turnaround pictures the turn stays gentle: body up to 30°, head plus body up to 40°. No back-of-head ghosting or stretching (the Version 1 problem).
- The demo character now comes with its four AI views, so the full 360° turn works straight away.
- Views are saved everywhere: auto-save (browser and cloud), undo/redo, the 💾 Save project file.
- "v2" badge next to the logo.

### Tests
- Turntable renders at 0/20/45/70/90/135/180/−90/−45: correct view each time. 360° spin exported as MP4 (1920×1080, 129 frames), smooth.
- Regression: cloud save and reload with views (also with picture storage failing), rotation and undo, smooth-curve playback numbers unchanged. No page errors.

---

## Version 3 — 27 Nov 2026, published 21:03 IST, version id `1795793636-350a`
- Main page: same link (labelled "Version 3 · 27 Nov 2026 · built-in 3D turning"). Version 2 kept in `versions/v2_2026-11-27/`, Version 1 in `versions/v1_2026-11-27/` and on the backup page.
- Files: `versions/v3_2026-11-27/` (frozen copy), working folder `versions/v3_work/`.

### Why
- In Version 2 the user's own uploaded face and body still distorted when turned (ears, nose, eyes). Version 2 only added separate view pictures; it didn't rotate the user's own image.
- The user wants it free, open-source and built in (no Tripo or other paid service).

### Research
- Open-source image-to-3D models (TripoSR: MIT license; TRELLIS; Hunyuan3D) need a big GPU and Python, so they can't run inside a web page for a 5-year-old.
- Google's open-source Monster Mash (Apache 2.0) shows the practical way: inflate flat 2D shapes into soft 3D. Implemented from scratch in Wiggle Buddy, no libraries, no downloads.

### Changes
- **Built-in 3D turning (WebGL):**
  - Every part picture is inflated into a 3D shape with a front and a back half: head a dome, body a pillow, arms and legs tubes, nose a bump.
  - The user's own picture is wrapped on the front; the hidden back gets the part's main colour (hair colour for the back of the head).
- **Head parts hug the head:** eyes, brows, glasses, mouth, nose and hair are placed point by point on the head's curved surface, so they turn with it instead of floating.
- **What a turn shows now:** the near ear comes forward, the far ear and eye go behind the head, and the face is never stretched.
- **Turn ranges:**
  - Head turn ±60°.
  - Body turn in 3D up to ±50°; past that the 🔄 Turnaround pictures (Version 2) take over up to 360°, with the squash between views.
- **Fallbacks:**
  - No turnaround pictures: the turn holds at 50°.
  - A browser with no 3D (WebGL): the character just stays facing front, never the old stretched warp.
- At 0° the normal sharp 2D drawing is used, so building and posing look exactly as before.
- Badge "v3".

### Tests
- Head turn at ±15/35/55° and body turn at ±35/60° renders: the face stays sharp.
- MP4 export of a head left/right turn plus a body turn (263 frames, 1920×1080).
- Regression: cloud save and reload, rotation and undo, smooth-curve playback numbers unchanged. No page errors.

---

## Version 4 — 27 Nov 2026, published 21:23 IST, version id `1795794795-6e59`
- Main page: same link (labelled "Version 4 · 27 Nov 2026 · Flat/3D switch, part turns, better back side").
- Files: `versions/v4_2026-11-27/` (frozen), working folder `versions/v4_work/`. Versions 1–3 kept.

### Asked for
1. A button to choose: flat, or 3D.
2. The back side was black: fix it.
3. 3D turning for all parts of the body, not only the head and the whole body.

### Changes
- **🧊 3D / 📄 Flat switch** (step 4, top of the face panel); saved with the project and in undo.
  - **3D:** pictures become soft 3D shapes that really turn (Version 3 engine).
  - **Flat:** stays a flat drawing. Body turn uses the 🔄 Turnaround pictures if any, otherwise a paper-card flip. Head and part turns are off in Flat.
- **Better back side:** the hidden side of every part continues the picture's own colours from just inside its outline (skin near the ears and cheeks, hair on top, hoodie on the body), blended with the part's main colour and lightly shaded. No more flat black blob.
- **🧊 Turn a part** (step 4): Body twist (head and arms twist with the body), Left arm, Right arm, Left leg, Right leg. Each turns up to ±45° around its own middle, on top of the body turn and head turn.
  - Saved per frame and turns smoothly between frames; works in MP4 export.
- Badge "v4".

### Tests
- Head turn ±30/55°, body turn ±45°, body twist 40°, arms ±45°, legs ±45° renders.
- Flat mode at 40/70/−30° (turnaround views) and with the head turn ignored.
- Regression: cloud save and reload, rotation and undo, smooth-curve playback numbers unchanged. No page errors.

---

## Version 5 — 27 Nov 2026, published 21:33 IST, version id `1795795412-e44b`
- Main page: same link (labelled "Version 5 · 27 Nov 2026 · no gaps on turned sides").
- Files: `versions/v5_2026-11-27/` (frozen), working folder `versions/v5_work/`. Versions 1–4 kept.

### Asked for
- On the phone, the side of a turned head and body showed a gap (a jagged crack). Fill it and improve the model.

### Changes
- **No gap:** the front and back halves of each 3D shape are now stitched together along the outline, so they always meet.
- **Finer shapes:** up to 128 steps across each picture (was 80), so edges are smoother.
- **Clean turned sides:**
  - When a part turns, the surface that was the outline (the side wall) is painted with the colour from just inside the outline at that spot: skin at the cheeks and ears, black on hair, teal on the hoodie. This replaces the stretched black outline streaks.
  - The renderer works out which way each bit of surface faces after turning, and adds a dark ink line at the new edge.
- At 0° (no turn) nothing changes: the normal sharp 2D drawing is used.

### Tests
- Before and after renders: body twist ±45° with head ±18° (the phone case), body turn −40°, head 50°, arm 45°. No gaps or cracks.
- Regression: cloud save and reload, rotation and undo, smooth-curve playback numbers unchanged. No page errors.

---

## Version 6 — 27 Nov 2026, published 21:40 IST, version id `1795795844-f444`
- Main page: same link (labelled "Version 6 · 27 Nov 2026 · clean head turns with head drawings").
- Files: `versions/v6_2026-11-27/` (frozen), working folder `versions/v6_work/`. Versions 1–5 kept.

### Why
- The user said the Version 5 turns still looked bad and asked to check online models.
- Honest review of the screenshots: small turns (up to about 20°) look good. Bigger turns of a flat picture show invented sides: blobby head side, lost hair spikes, squeezed face.

### Research
- The best-looking "rotate one drawing" results come from neural networks:
  - Talking Head Anime 3/4: open source, rotates an anime character's head and body from one image.
  - Newer diffusion models: RCM, SpinMeRound, DiffPortrait3D.
- All of them need a big graphics card and Python, so they can't run in a web page or on a phone.
- Pro 2D tools (Cartoon Animator 360 Head, Live2D) do this instead: small turns move the drawing; bigger turns switch to real drawings of that angle.

### Changes
- **3D only for small turns:** head and body up to ±25°, with no invented back halves. On the head, the real ears and hair are kept (no repaint).
- **New 👀 Head views box** (¾, Side, ¾ back, Back):
  - **📄 Split heads** cuts a head turnaround sheet into its views; tap a slot to add one view.
  - **↔** flips a view, **✕** removes it.
  - **📋 AI prompt** copies a head-only turnaround prompt for any AI image tool.
- **Head turn now goes all the way round (±180°):**
  - Up to 25° it is the 3D head (or the flat drawing in 📄 Flat).
  - Past that it switches to the nearest head drawing, in a short 6° swap. The old drawing stays solid until half-way, so there is no see-through ghost.
  - The head drawing sits on the chin point, at the head's size and tilt; the body keeps animating underneath.
- 📄 Flat mode also uses the head views, so a flat character can now turn its head all the way round.
- **Body turn:** 3D up to 25°, then the 🔄 Turnaround pictures.
- **Demo:** head views cut from the existing turnaround sheet (no new AI credits: today's vidIQ use was already over the 50-credit limit).

### Tests
- Head turn renders at 0/15/25/28/31/45/68/90/135/180° and −45/−90° in 3D and in Flat.
- Mixed poses: body twist + head turn, body turn + head, arm turn + head.
- MP4 export of a head turning left, right and all the way round (362 frames).
- Regression: cloud save and reload, rotation and undo, smooth-curve playback numbers unchanged. No page errors.

### Version 6 update — 27 Nov 2026, ~22:15 IST (same version, as the user asked: no new versions until they say)
- User feedback (artifact comment): swapping head pictures isn't turning their own face; they want a better model, and asked for an open-source one.
- Research: **Microsoft TRELLIS** (MIT license) makes a real 3D model (`.glb`) from one picture and can be used free on Hugging Face. **StdGEN** (CVPR 2025, open source) is made for anime and cartoon characters.
- New **🧊 3D model of my character** box (step 4):
  - **🌐 Open TRELLIS**, **🙂 Head .glb** and **🧍 Body .glb**.
  - A built-in `.glb` reader (meshes, node transforms, textures) and renderer with cartoon shading and an ink outline.
- **Head model:** sits exactly on the 2D head (centre, height, head-bone tilt) and turns with 👀 Head turn + 🔄 Body turn, all the way round, as one model (no swapping). The 2D body keeps animating underneath.
- **Body model:** used for body turns (any angle) as one model.
- Tools on each model: **↻** face front (90° steps), **↔** mirror, **− +** head size, **✕** remove.
- Models are saved: browser storage, cloud (database chunks, since asset storage only takes pictures), project file, undo.
- The demo no longer loads the swapping head pictures by default. The 👀 Head views box stays optional.
- Tested with a stand-in head model: placement, turning 0→±180°, outline, save and reload. Regression tests pass.

### Version 6 update — 27 Nov 2026, ~22:25 IST (same version)
- User feedback (artifact comment): when turning, the dark side of the head should be the face's colour.
- **Changes:**
  - The head's turned side is now filled with the face's own skin colour. The app finds the most common skin colour in the head picture; dark outline and hair smears on the lower part of the head are replaced with it.
  - The hair on top stays hair-coloured.
  - On the head, a wider band of the side counts as "side", so the old black streaks are covered.
- Tested: before/after renders (body twist ±45° with head ±18°, head 25°). Regression tests pass.

### Version 6 update — 27 Nov 2026, ~22:30 IST (same version)
- User feedback (artifact comment): "still can improve".
- **Changes:**
  - The turned side of the head is now solid skin colour below the hairline and hair colour above it, with no stretched-picture streaks.
  - The side wall gets a soft roundness shade.
  - Turned edges are solid right to the rim (no ragged white stripes).
  - Cut-out edges are smoother (alpha-to-coverage instead of a hard cut). This applies to the body and arm sides too.
- Tested: before/after renders; regression tests pass.

### Version 6 update — 27 Nov 2026, ~22:40 IST (same version)
- User feedback (artifact comment): "still not good, can be more improved".
- **Found:** a body twist (up to 45°) plus a head turn rotated the head over 60°, which crammed the face to one edge beside a big ball of skin. The head also used the puffy "balloon" shape.
- **Changes:**
  - **Round head shape:** an oval fitted to the face's skin area (from the head picture) gives a real round-head curve, so the face slides round naturally. Ears and hair outside the oval stay close to the surface.
  - **Head total turn** (body turn + body twist + head turn) is kept within the clean ±25° in 3D.
  - **Part turns** (body twist, arms, legs) are kept within ±30°, where they look clean.
- Tested: renders of body twist ±45° with head ±18°, head 25°, arm turn; regression tests pass.

### Version 6 update — 2026-11-28 (live 1795806500-f87e)
- ✨ "Make my 3D head (free · TRELLIS)" button in the 🧊 3D model box: takes a picture of the head, sends it to the open-source TRELLIS Space on Hugging Face (MIT), and loads the returned GLB as the 3D head.
- Optional Hugging Face key field (stored only in this browser) for more free GPU time.
- Clear messages for: waiting, GPU quota used up (shows the wait time), site not reachable (fallback: 🌐 Open TRELLIS + 🙂 Head .glb).
- Added lib/gradio-client.js (@gradio/client 2.8.0, open source).
- Tested: connects to TRELLIS and sends the job; the test machine's free GPU quota was used up, so the full 3D result is not yet verified.

### Version 6 update — 2026-11-28 (live 1795808039-0c56)
- Removed the online TRELLIS button: the artifact page cannot contact other websites (security rule), so it could never work there. (🌐 Open TRELLIS + .glb upload stays.)
- ✨ "Make my 3D head (built in · free)": TripoSR (Stability AI + Tripo AI, MIT) runs inside the browser in a worker (onnxruntime-web, WASM). No server, no daily limits.
  - Model shrunk to 4-bit (MatMulNBits, block 128): 241 MB, quality checked against int8. Stored as 13 .wasm data files (20 MB limit per file, 256 MB per page).
  - Head-only cut-out → TripoSR → surface nets mesh → rounder depth → the user's own sharp picture painted on the front, TripoSR colours on the sides/back → saved as .glb in the project (persists after reload).
  - Tested end to end in headless Chrome: about 95 s per head on a 2-core test machine.

## Version 7 — 2026-11-28 (live 1795810329-36c6) — folder v7_2026-11-28/
Built from Version 6 (V6 stays frozen in v6_2026-11-27/, last live V6 = 1795808039-0c56).
- 👥 Up to 4 characters in one scene. Tabs at the top (➕ to add). Each character has its own puppet folder, parts, skeleton, 3D head, expressions and frames.
- Shared stage: characters stand side by side (auto spread), with ⬅️➡️ position, size, To front / To back, rename, emoji, Remove (tap twice).
- Timeline: 🎬 scenes row + one row of frames per character; columns line up in time. Tap a row/frame to switch character. Play and MP4 export animate all rows together; shorter rows hold their last frame.
- 🖼️ Scenes and backgrounds: ➕ New scene here (from the chosen frame), built-in places or uploaded pictures, Fill / Fit, ✕ to remove a scene. Thumbnails redraw after a change.
- Saving / Open / auto-save keep every character and every background (old V6 projects still open).
- Fix: the red recording dot no longer appears inside exported videos.
- Tested: 4 characters (125/67/66/58 frames), scene change at frame 12, save + reload restores all; MP4 export with 4 characters + scene change.

### Version 7 update — 2026-11-28 (live 1795811900-22a4)
- ✂️ Cut out backgrounds from pictures: U²-Netp (Apache-2.0, 4.6 MB) runs in the browser.
  - "✂️ Cut out all backgrounds" for new pictures that have one; ✂️ on every slot; "Cut out this picture" for a picked file.
  - Editor: 🤖 AI cut, 🪄 Tap a colour (colour-match slider), 🧽 Erase / 🖌️ Bring back brushes, Undo, Start again. The file is replaced in place (every slot using it updates; saved with a new storage key).
- 🖼️ Scenes: 🎨 plain colour background; ✕ deletes an uploaded background picture (scenes using it fall back to Paper).
- 👥 ✕ on every character tab (tap twice: "Remove?") to remove a character at any step.
- Tested: cut-all (corners transparent, subject kept), AI cut in editor, colour cut + erase, colour bg, delete bg, remove character.

### Version 7 update — 2026-11-28 (live 1795812486-ccb7)
- Smooth elbows and knees (🧊 3D mode): near each joint the limb picture bends gradually from the upper bone's angle to the lower bone's (rotation about the rest joint, same field for both pieces) → no corners, steps or gaps. The line drawn across each piece's end fades inside the joint zone so the seam disappears. Debug switch: K.noBend=true turns it off.

### Version 7 update — 2026-11-28 (live 1795814150-a509)
- New step 5 · Lights 💡 (per scene): Normal, Sunny day, Sunset, Night, Room lamp, Spotlight, Storm (lightning flashes), Campfire (flicker). Fine-tune: light direction, shadow strength, shadow length, brightness, cool↔warm, glowing edge (rim light). "Same for all scenes".
  - Each character is drawn on its own layer → real cast shadow from its own shape (skewed along the ground, blurred), light/dark side shading, tint, rim light; then spotlight pools / vignette / lightning over the whole picture.
- New step 6 · Camera 🎥 (per scene): Wide / Medium / Close-up / Very close; Look at Everyone or one character (follows them as they move); Move: Still, Zoom in, Zoom out, Pan left, Pan right, Shake (across the whole scene); Tilt.
- Lights and camera show in steps 5–6, while ▶️ playing, and in the exported movie; posing in step 4 stays clean. Saved with the scenes.
- Fix: warm lights use colour blending (no grey sky); spotlight gives each character its own pool of light.

## Version 7 — FROZEN 2026-11-28 (last live 1795814150-a509) — folder v7_2026-11-28/, zips WiggleBuddy_v7_2026-11-28.zip (full) and _lite.zip

## Version 8 — started 2026-11-28 — working folder v8_work/ (built from Version 7)

### Version 8 — 2026-11-28 — live 1795854482-fd42 (VFX), page is public (user approved updating it)
- New step 7 · VFX ✨ (combined with everything before): effects start at a frame, sit on one character / everyone / the scene, have a length, strength and colour, show as blocks in the VFX panel's mini timeline and as a ✨ row in the main timeline, play in ▶️ Play and in the movie, and are saved with the project.
- 🫠 Body warps on the character pictures (lattice ideas from Loomstage): Squash & stretch, Bulge, Melt, Wave, Twist, Big feeling, Jelly wobble (feet stay planted). Warped pictures also cast warped shadows.
- ✨ Magic: Sparkles, Magic aura, Hearts, Confetti, Smoke puff, Dust.
- 🔥 Weather & fire: Rain, Snow, Falling leaves, Fog, Fire, Embers (weather pre-fills the sky).
- 💥 Action: Impact, Explosion (+ shake), Speed lines (focus lines when on a character), Surprise lines, Screen flash, Camera shake.
- All effects are worked out from time alone, so scrubbing, playing and export match exactly.
- Tested: all 25 effects; combined with night light + camera + 2 characters; MP4 export; save + reload.

### Version 8 update — 2026-11-28 (live 1795854792-0ba0)
- New step 8 · Props 🎒:
  - Held / worn props (right/left hand, head, body, right foot) become rigged puppet layers (Extra slots on the hand/head/spine/leg bone): they move with the skeleton, incl. smooth elbow bending, appear in Puppet folders › Extra, layer: on top of all / in front of the part / behind it.
  - Stage props: stand in the scene, drag them on the stage, size, turn, flip, behind or in front of the characters, show from/to a frame.
  - Motion on their own: Sway, Swing, Bounce, Spin, Float, Wobble (+ Roll, Drive, Fall, Fly for stage props), with speed and amount.
  - Library of 70 emoji props in 7 groups + upload your own (✂️ cut-out works on props). Hide/show held props from a frame on.
  - Saved with the project (held props in each character's kit, stage props + pictures in the project).
- Tested: ball in hand through a wave, crown on head, balloon swinging, tree behind, car driving in front, save + reload.

### Version 8 update — 2026-11-28 (live 1795855407-48ea)
- ✏️ Draw (button in the steps bar, opens a drawing pad over the page, works at any step):
  - Pencil, Marker (see-through), Brush (soft), Eraser, Fill bucket, Move & size (move, scale, turn the whole drawing); 14 colours + any colour; size; Undo / Redo / Clear.
  - 🤖 "Looks like…": a Quick, Draw! doodle model (MobileViT-small, 345 things, 5.9 MB, runs in the browser) guesses after each line; tapping a guess swaps in a neat version (emoji art for ~200 things), Undo brings the drawing back.
  - Use the drawing as: prop in right/left hand or on the head (rigged puppet layer), prop on the stage, scene background, a picture in the Puppet folders, or straight into any puppet slot (draw a character piece by piece).
- Page size now ~265 MB of the 268 MB limit.

### Version 8 — moved to a real web app — 2026-11-28
- Code on GitHub: https://github.com/DigitalCanva002/wiggle-buddy (first upload = Version 8, commit dc18220).
- Live on Vercel (free Hobby): https://wiggle-buddy.vercel.app — every upload to GitHub goes live automatically.
- Big 3D-head model (TripoSR int8) now downloads from Hugging Face on first use and is cached by the browser; project size 23 MB.
- Save / Save movie use normal browser downloads; auto-save uses the browser's own storage.
- Cross-origin isolation is on, so AI models can use several CPU cores.
- Tested on the live site: demo puppet, animate, draw + doodle AI, reload restores the project, no errors.
- The old Claude page (Version 8) stays as a demo; new work happens here.

## Version 8 — layout test (branch `layout`, 28 Nov 2026)
- New studio layout: section buttons in a rail on the left, bigger stage in the middle, settings on the right.
- Timeline dock fixed at the bottom from step 4: play controls, frame counter (frame / total / seconds), speed, save movie, and S/M/L frame sizes.
- Time ruler above the rows (seconds marked), current frame highlighted.
- Folders open by themselves for Parts and Skeleton, hide during animation (🗂️ Folders button brings them back).
- Phone: rail becomes a sliding row on top; dock controls scroll sideways.
- Big-stage mode (laptop/tablet): stage fills the screen; options panel floats over the right side, opens when you tap a section or pick a part, hides when you work on the stage. 📌 Pin keeps it beside the stage. ⚙️ Options tab brings it back.
- Folders float too (📌 Pin to keep them docked). Section buttons can shrink to icons (◀ Smaller). Timeline folds to one row (▾).
- Short screens: smaller section buttons, timeline buttons on one sliding row.
- Phone and upright tablet: app layout. Stage on top, timeline right under it, section buttons as a tab bar at the bottom, options and folders slide up as a bottom sheet (✕ Hide or tap the stage to close). Tablets get bigger frame pictures.
- Rigging and cutting rebuilt:
  - AI dots: RTMPose-s pose model (lib/pose_s.onnx, 22 MB, Apache-2.0, trained with cartoons) places the joints for a full picture. Weak points keep the old guess. Also used by "🤖 AI places joints" and "📏 learn body" in the parts flow (these only worked inside the old Claude page before).
  - AI cut-out: ISNet anime-seg 8-bit (lib/animeseg_int8.onnx, 44 MB, Apache-2.0) removes busy backgrounds and watermarks, for full pictures and part pictures. Falls back to the small U²-Netp.
  - Cutting: thick dark areas (black trousers, dark hair) are no longer treated as outlines; straight cuts at elbows and knees; shoulder cut follows the arm's width; arms across the face don't take the face; stray bits are cleaned up.
  - Moving: arms, legs and head move as solid pieces with round joint caps, so bends stay closed and nothing is left behind.
  - Fixed: pictures with a lot of empty space made the buddy tiny.
- Cut step: clear piece names (Upper arm, Lower arm + hand, Thigh, Lower leg + foot), grouped into "Left side" and "Right side (as you see it)", and name tags drawn on each piece on the stage.
- Fixed: the timeline (frames) was hidden in Animate for one-picture puppets; it now shows below the stage for every puppet.
- Lights, Camera, VFX and Props now work for one-picture puppets too (they were switched off). Held props (hand, head, body, foot) ride on the picture puppet's bones.
- Fixed: in Pick, Parts and Skeleton the folders and options now stay open beside the stage (they were floating and hiding when you touched the stage, which broke dragging parts in). Floating panels start from Animate.
- Emotions (Happy, Sad, Wow, Grr, Sleepy, Silly) now reshape the character's OWN eyes and mouth instead of painting generic cartoon ones on top. The whole eye (white + outline) is one piece and the skin behind eyes/mouth is filled in, so blinking and closed eyes leave nothing behind.
- Smooth bends: each arm (upper arm + forearm + hand) and each leg (thigh + lower leg + foot) of a picture puppet is now one continuous piece on a fine mesh (drawn with WebGL), so elbows and knees bend smoothly with no visible cut. The body is filled in behind the arms, so lifting an arm doesn't leave a hole in the clothes.
- Hands and feet are their own pieces in picture puppets: the hand dot sits on the wrist and the foot dot on the ankle; everything past them becomes Hand / Foot. While posing, drag the small ↻ handle on a hand or foot to turn it (saved in each frame).
- Cut step tools: ✂️ Cut line (draw across a part; past the line becomes the piece you picked, and spill-over on the near side goes back), ➰ Lasso (everything inside the loop becomes the picked piece), ↩️ Undo / ↪️ Redo (also Ctrl+Z / Ctrl+Y).
- Fixed: hands and feet showed twice when turned (the joint cap at the wrist/ankle held a copy of the whole hand/foot); the cap now only covers the limb's thickness.
- AI check-up. 🤖 Sort with AI now goes through the site's own helper (/api/ai → Vercel AI Gateway, Claude Haiku first) instead of the old Claude page. It needs the owner to unlock Vercel's free AI credits once (card check, no charge); until then it says so clearly. Doodle guesser: looks at the drawing 6 ways and averages (umbrella now guessed right), and asks the website AI too when it's on. Checked OK: AI dots, AI places joints, learn body, AI cut-out, 3D head.
- Zero-cost AI (owner decision): removed the Vercel AI Gateway helper. 🤖 Sort with AI now uses Chrome's built-in AI (Gemini Nano, on the user's computer, free) and looks at one picture at a time; without it, the app says so and name-based sorting still works. The Draw pad also asks Chrome's built-in AI when available.
- 30 Nov 2026: all of the above moved to the main link (wiggle-buddy.vercel.app) after the owner's OK.

# Version 10 (started 7 Dec 2026, owner's request; Version 8 frozen = main at a708da4)
Goal: make office-sitcom Shorts like the Scaler "Manager discovered AI" Short. Voice lip sync comes later.
- Alive: characters breathe, sway and blink gently while the background stays still (🌬️ Alive tick box in Animate).
- Gestures: point, shrug, cross arms, panic, think, facepalm, explain, talk, nod, shake head, angry, thumbs up. Choose how long each one lasts.
- Several picture characters in one scene: ➕ now asks "one picture" or "separate part pictures", so a Boss and an IT guy can stand together.
- Picture characters are now saved: auto-save, 💾 Save and 📂 Open keep the picture, its cut and all frames (before, only part-picture characters were saved).
- Text (new step 9): top banner, full-screen cards ("AN HOUR LATER…") and captions. Captions find a free spot so they never cover a character; several lines become captions one after another. Saved with the project and shown in the timeline.
- Sound (new step 10): upload music, voices and effects; 16 free sound effects and 3 free music loops made inside the browser (no downloads, no cost). Sounds play with ▶️ Play and are mixed into the .mp4. Music gets quieter while someone talks. Pick who is talking and their mouth moves while the voice plays (real lip sync comes later).
- Quick cuts (in 🎥 Camera): from any frame, cut to everyone / medium / close-up / very close on one character, or back to the scene camera. Optional 💥 punch-in. Shown in the timeline.
- Fixes: characters are spaced by their real width so they don't stand on each other; blinking eyes on picture puppets are filled with the face's own skin colour (no grey patch from glasses); captions prefer covering clothes over faces in close-ups; thinner timeline rows for effects, cuts, text and sound.
- Tested end to end (7–8 Dec): Shorts 9:16 with two picture characters, 8 gestures, banner, 2 captions, "AN HOUR LATER…" card, music + 4 effects + a voice file, 4 cuts with punch-ins → .mp4 with sound. Part-picture puppets re-tested (effects, movie, reload).
- 🪑 Sitting switch (Animate): legs and hips stay exactly as in the picture; gestures, breathing, talking and blinking still work; no ground shadow. Also for people behind a desk (upper body only). Saved per character.
- 🖼️ Talking photo (step 1): upload one picture with people and background together. The whole picture stays; you drag a box around each face and put dots on the eyes and mouth. Faces blink, talk (from-here/stop-here, or with a voice file), show expressions (happy, wow, angry, sleepy) and the head moves a little. Camera cuts can go to a face; captions keep off faces. Works with text, sound, effects and movie export, and is saved. Faces can also be added on any uploaded scene background next to normal puppets.
