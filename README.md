# Learners Pro — ICSE Class 10

An offline ICSE board-prep app for all 10 subjects. It has no cloud, no account and no tracking. Everything lives in `app/` (about 10.5 MB).

## Run locally
```
cd app && python3 -m http.server 8080   # open http://localhost:8080
```
After the first load, the Service Worker caches the shell. Use **Me → Storage → Download everything** to cache all notes and question banks for full offline use.

## Rebuild / validate
```
python3 tools/build.py
```
This regenerates `app/data/*` from `content-src/`, re-hashes `sw-manifest.json` (a new build id forces clean cache updates), checks every route, icon and question, and fails if the app goes over 30 MB.

## Structure
- `app/index.html` — the shell (CSP `default-src 'self'`, no inline scripts)
- `app/js/core` — store (versioned schema, backup/restore), data, theme, speech, translit, audio
- `app/js/views` — each route is loaded on demand
- `app/js/labs` — 25 subject labs (Maths, Physics, Chemistry, Biology, Geography, History & Civics, English, Hindi, Computer Java)
- `app/js/three` — three.js r160 viewer (pauses when idle, frees GPU memory on exit, quality tiers) and procedural models. Drop `.glb` files into `app/assets/models/` and list them in `models.json` to override.
- `app/js/workers/search.worker.js` — offline fuzzy and Roman→Hindi search

## Packaging
- **Android (Capacitor):** `npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap add android && npx cap sync && npx cap open android` (uses `capacitor.config.json`, webDir `app`).
- **Desktop (Tauri v2):** `cargo install tauri-cli && cargo tauri build` (uses `tauri.conf.json`, frontendDist `../app`). Put the config in `src-tauri/` when you scaffold it.
- **PWA:** any static host. Install it from the browser menu.

## Safety notes
No external requests (CSP enforces this). Heavy work runs in Web Workers. 3D only renders while visible. `navigator.storage.persist()` is requested. **Me → Repair cache** rebuilds the cache if anything gets corrupted.

## v2 — what's new

- **Smart lecture player** (`js/core/player.js`): tap-to-load facade (nothing streams until you tap), privacy-enhanced YouTube embed, "Ask before streaming" data saver, online/offline badges, 0.75×–2× speed, ±10 s, A–B loop, timestamp notes, draggable mini-player, chapter-synced 3-question check, offline-safe Watch later queue, and "Use my file" for your own .mp4/.webm (optionally kept on device in Cache Storage `learner-videos`). With no signal, every clip shows an offline study card.
- **Glossy UI**: liquid-glass cards with subject glow, jelly buttons, candy progress capsules, holographic stickers, Study Buddy mascot with seasonal props, Vibe switch (Glossy Playground / Calm Exam Desk), keyword highlighter sweep, red/amber/green confidence dots that feed the "most marks per hour" queue, scratch-off 50:50 hints, odometer counters, micro-haptics and Web Audio sounds, optional Study Island home view, daily Mystery Revision Capsule.
- **Game Arcade** (`#/games`): one game per subject (Number Ninja, Unit Hunter, Element Pop, Process Path, Crop & Soil Sort, Timeline Dash, Error Spotter, Lit Lightning, शब्द-जोड़ी, Output Oracle) plus two test games (3-minute Boss Round that turns notebook mistakes green, and Ghost Duel vs your best score).
- **Buddy AI Pro** (`#/buddy`): an offline buddy that answers from your notes, quizzes you, plans your day and reviews your mistakes, with a Socratic hints mode. The optional **AI Mix** uses your own free-tier keys for up to 8 OpenAI-compatible providers (Gemini, Groq, OpenRouter, Cloudflare Workers AI, Cohere, SambaNova, NVIDIA NIM, Z.AI) plus a local Ollama. Modes: single, race, compare, blend (a judge model merges the answers) and fallback. Answers are grounded in matching note snippets. Keys stay on the device and are never put in backups.

### Online features are opt-in
Lectures and AI Mix are the only parts that use the internet, and they only connect after you act. The CSP allows only `www.youtube-nocookie.com` (frames), `i.ytimg.com` (thumbnails) and the listed AI API hosts. `script-src` stays `'self'`. Some AI providers block browser calls (CORS). The Capacitor and Tauri builds can route these calls through native HTTP. Free-tier limits and model names change often, and every model name can be edited in setup.
