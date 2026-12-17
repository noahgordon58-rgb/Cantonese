# Testing

*Last updated: 17 December 2026 (0.6.0). Last run: 75 unit tests and 74 browser checks, all passed.*

## Automated

### Unit tests: `npm test` (Node 20+)

48 tests in `tests/logic.test.mjs`, `tests/pitch.test.mjs`, `tests/syllables.test.mjs` and `tests/features.test.mjs`. Last run 16 Dec 2026: **48 passed, 0 failed**.

New in 0.3.0: tier-up at 90%, passed tiers held, interface words outside tier bars; interface topic ids and every label backed by an item; label switching (English → Jyutping → characters, Sign out last); word tiles, tile bank and order check; formats by stage; typed-answer diff (wrong tone, missing tone, missing syllable, casual forms, run-together input); Struggling rules; Recap, New (cap 10, rechecks last, one interface word) and Struggling sessions, also inside a topic; auto-balance; topic-name words waiting for their topic; phrase-of-the-day pick (practised only, time of day, stable per day, recent ones avoided); per-syllable segmentation and judging on synthetic voices (correct phrase all ✓, a level tone said rising, a rising tone said flat, a syllable too high, joined syllables, silence).

Covers: Jyutping parsing; typed-answer checking (exact, tones only, wrong, casual forms); textbook tone contours; scheduler (stage up only when due, best stage never drops, close keeps item for tomorrow); her corrections overriding drafts; skill unlocking; topic unlocking; her recording queue; session building without recordings, with own words, with skill filters, with due reviews and extras; end-on-a-win pick; tier bars (syllabus only, capped, held at high water); "you can now" lines without counters; word list parsing (headers in any order, quoted CSV, tabs, dashes); pitch tracking on synthetic voices (200 Hz and 100 Hz within 3%, silence, rising vs falling, female vs male same shape, textbook tone 2 match); speed (2 s of audio analysed well under 1.5 s on a laptop).

### Browser test: `npm run test:e2e`

`tests/e2e/run.mjs` runs real Chrome (Playwright) at phone size with a **fake microphone** playing a synthetic rising voice, and a **stand-in for Supabase** that mimics its API and the main security rules. Last run 16 Dec 2026: **43 passed, 0 failed** (`CHROME=/usr/bin/google-chrome` or any Chrome path). Screenshots go to `tests/e2e/screens/`.

Checks: wrong password message; her list (43 entries for topic 1); recording natural and clear takes; approval saved; pitch line saved; correction saved as override; done markers; learner sees five bars; listening opens after her recordings; importing a 4-row CSV (3 new words, 1 linked to a syllabus phrase, sound-alike kept); a full Daily 15 (intros, listening, speaking with a real tone verdict); summary has "You can now" and no counters; progress, history and sound-alikes reach the server; progress survives reload; progress restored after wiping the phone's local data; an answer given offline waits and is sent on reconnect; only topic 1 and your words visible; no console errors. New in 0.3.0: a chip per syllable after speaking, tapping one opens its note, playback and retry; phrase of the day said and understood and saved to the server; Struggling focus session; listening tiles and typing on mature phrases; typed-answer diff; a label switching to Jyutping then characters; press-and-hold English; her side showing the phrase of the day and the interface words.

**What this does not prove:** behaviour on real phones, real Supabase rules, real voices, iPhone audio quirks.

## Manual checks still needed (first evening)

1. Run `schema.sql` on Supabase; confirm "Success".
2. Her iPhone: install to home screen, sign in, allow microphone, record and save one phrase. Check it appears in Supabase Storage.
3. Noah's Android: install, sign in, hear her recording (normal and slow), do one speaking exercise and check the chart shows two lines.
4. Sign in as Noah, then try to open her side URL (`#/record/t01-001`): it should send you home.
5. Turn on aeroplane mode, answer two exercises, turn it off, open the You tab: "All progress saved".
6. Download a backup from the You tab and check it opens.
7a. Re-run `schema.sql` (0.6.0): record a phrase and stay quiet, check it stops by itself; do a Daily 15 with a new phrase and check it shows on her side under "New for Noah today"; tap Right on it on her side and check "Valerie heard you" on his Today.
7. Re-run `schema.sql` (0.3.0): then check her side shows his phrase of the day after he taps "I said it".
8. Re-run `schema.sql` (0.4.0): build a sentence in a new order in Vocab; check it appears on her side under "Word orders to check", tap Natural, and check it is then marked right for him.
8. On the real phones: per-syllable chips after speaking, "Yours"/"Hers" part playback, the one-syllable retry, and press-and-hold on a Cantonese label.
9. After a week: compare the app's tone verdicts with her judgement on ten attempts; adjust thresholds in `src/pitch.js`.
