# Architecture

*Last updated: 15 December 2026*

## Overview

```
Phone (PWA)                                    Supabase (free plan)
 index.html + src/*.js  ──── supabase-js ────►  Auth (email + password, 2 users)
 content/syllabus.json (bundled)                Postgres + row-level security
 localStorage: progress, outbox, caches         Storage bucket "recordings" (private)
 Cache Storage: app files, her audio
```

- **No build step.** ES modules served as static files. Only dependency: `@supabase/supabase-js` 2.120.1, vendored as `vendor/supabase.js` (MIT licence alongside). Since 0.8.0 also Hanzi Writer 3.7.3 (`vendor/hanzi-writer.js`, MIT, loaded only when writing) and per-character stroke data in `vendor/hanzi/<char>.json` (Arphic Public Licence, fetched on demand and cached by the service worker), rebuilt with `tools/strokes/build.py`. Writing logic is in `src/writing.js`.
- **Hosting:** any static host. Planned: GitHub Pages (free). All paths are relative so it works from a sub-folder.

## Source layout

| File | Role | Browser APIs? |
|---|---|---|
| `src/app.js` | Boot, sign-in, shell and routes | yes |
| `src/router.js` | Hash router | yes |
| `src/api.js` | Every Supabase call; audio upload/download with offline cache | yes |
| `src/store.js` | App state, local persistence, outbox, sync, bars | yes |
| `src/content.js` | Merges syllabus + her layer + own words into one item model | no (tested in Node) |
| `src/srs.js` | Spaced repetition and mastery maths | no |
| `src/session.js` | Builds Daily 15 / two-minute / targeted sessions | no |
| `src/progress.js` | Tier bars, "you can now" lines | no |
| `src/pitch.js` | YIN pitch tracking, DTW contour comparison | no |
| `src/tones.js` | Jyutping parsing, tone shapes, typed-answer checking and per-syllable diff | no |
| `src/syllables.js` | Finds each syllable in a recording and judges its tone shape and height | no |
| `src/formats.js` | Listening formats by stage; word tiles | no |
| `src/labels.js` | Which form (English / Jyutping / characters) each interface label shows | no |
| `src/labelview.js` | Renders labels; press-and-hold for English | yes |
| `src/pod.js` | Phrase-of-the-day pick | no |
| `src/wordlist.js` | Word list parsing (CSV, TSV, pasted) | no |
| `src/speech.js` | Ties recording + pitch + reference together for tone feedback | yes |
| `src/audio.js` | Microphone, raw capture, playback with pitch-preserving slow-down | yes |
| `src/ui.js` | DOM helpers, Jyutping with tone glyphs, pitch chart, tier bar | yes |
| `src/views/*` | Screens: learner, practice runner, exercises, import, her side | yes |
| `tools/syllabus/` | Python that builds `content/syllabus.json` (`python3 tools/syllabus/build.py <out dir>`). Add content in `content.py`, append only: ids come from position | n/a |

Database (0.3.0): new table `phrase_of_day` (learner_id, day) — members read, the learner writes. Progress `state` JSON gains `lastResult`, `closeRun` and `flagged` (additive; older rows still work).

## Data model (Supabase)

Defined in `supabase/schema.sql` (idempotent; safe to re-run).

- `allowed_members(email, role, display_name)`: the allow list. Not readable through the API.
- `members(user_id, role, display_name)`: filled by a trigger when an allowed email signs up.
- `item_native(item_id, approved, *_override, note, audio_natural, audio_careful, pitch_natural, pitch_careful)`: her layer. Members read; only the native speaker writes.
- `learner_items(id, owner, hanzi, jyutping, english, note, source, retired)`: the learner's own words. Never deleted (no delete policy); retired instead.
- `learner_notes(user_id, item_id, soundalike)`.
- `progress(user_id, item_id, skill, best_stage, state, updated_at)`: one row per item and skill. **A trigger keeps `best_stage` at its highest value ever**, and keeps the newer scheduling state if an older device syncs late. Rows with `item_id` like `_bar:copper` store the highest tier-bar percentage shown (×100).
- `review_log(id, user_id, item_id, skill, result, tone_score, detail, at)`: append-only history (no update/delete policies). Enough to rebuild progress.
- Storage bucket `recordings` (private): members can read; only the native speaker can upload. Every take gets a new path (`t01-001/natural-<time>.webm`), so cached audio never goes stale.

## Ids

Syllabus ids (`t01-005`, `t01-d1`, `t01-tones`) and own-word ids (`w-<time>-<n>`) are permanent. Progress is keyed to them. Never renumber or reuse; retire instead.

## Progress safety (hard requirement)

1. Every answer is written to localStorage first (`cz:v1:<user>:progress`) and queued in an outbox (`…:outbox`).
2. The outbox is sent when online (1.5 s after an answer, on reconnect, on app focus). Sent items are removed only after the server accepts them.
3. On sign-in the app merges server progress with local: highest `best_stage` wins; newer scheduling state wins.
4. The server trigger means no client, old or buggy, can lower `best_stage`.
5. Displayed tier percentages are also held at their high-water mark, locally and on the server.
6. Service-worker caches never hold progress, so app updates cannot touch it.
7. "Download a backup" on the You tab exports everything, including history.

## Audio and tone feedback

- Recording: `MediaRecorder` (webm/opus on Android/Chrome, mp4/AAC on iPhone) for playback, plus raw PCM captured in parallel with a `ScriptProcessorNode` for pitch analysis. This avoids depending on one browser decoding another's compressed format (Chrome could not decode its own MediaRecorder mp4 output in testing).
- Her pitch line is computed on her phone at record time and saved as `pitch_natural` / `pitch_careful` (Hz values, 10 ms frames).
- Pitch tracking: YIN (de Cheveigné & Kawahara, 2002) at ~16 kHz, 40 ms window, 70–500 Hz, octave-jump correction, median smoothing.
- Comparison: each voice in semitones relative to its own centre (a running median over that speaker's recordings once five are known; before that, shape only), resampled to 60 points, dynamic time warping, mean absolute difference. A clearly moving reference with an opposite-direction attempt is always "off".
- Without her recording: the reference is the textbook Chao contour for each syllable's tone (`TONE_SHAPES` in `tones.js`), shorter for checked syllables (-p/-t/-k).

## Operating costs

Free tier only. Supabase free plan limits (database 500 MB, file storage 1 GB, projects pause after a week of no activity) are far above two users' needs; a typical recording is 10–40 KB. If the project pauses, it is resumed from the Supabase dashboard; no data is lost.
