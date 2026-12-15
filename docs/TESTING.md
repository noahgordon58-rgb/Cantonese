# Testing

*Last updated: 15 December 2026*

## Automated

### Unit tests: `npm test` (Node 20+)

23 tests in `tests/logic.test.mjs` and `tests/pitch.test.mjs`. Last run 15 Dec 2026: **23 passed, 0 failed**.

Covers: Jyutping parsing; typed-answer checking (exact, tones only, wrong, casual forms); textbook tone contours; scheduler (stage up only when due, best stage never drops, close keeps item for tomorrow); her corrections overriding drafts; skill unlocking; topic unlocking; her recording queue; session building without recordings, with own words, with skill filters, with due reviews and extras; end-on-a-win pick; tier bars (syllabus only, capped, held at high water); "you can now" lines without counters; word list parsing (headers in any order, quoted CSV, tabs, dashes); pitch tracking on synthetic voices (200 Hz and 100 Hz within 3%, silence, rising vs falling, female vs male same shape, textbook tone 2 match); speed (2 s of audio analysed well under 1.5 s on a laptop).

### Browser test: `npm run test:e2e`

`tests/e2e/run.mjs` runs real Chrome (Playwright) at phone size with a **fake microphone** playing a synthetic rising voice, and a **stand-in for Supabase** that mimics its API and the main security rules. Last run 15 Dec 2026: **24 passed, 0 failed**. Screenshots go to `tests/e2e/screens/`.

Checks: wrong password message; her list (43 entries for topic 1); recording natural and clear takes; approval saved; pitch line saved; correction saved as override; done markers; learner sees five bars; listening opens after her recordings; importing a 4-row CSV (3 new words, 1 linked to a syllabus phrase, sound-alike kept); a full Daily 15 (intros, listening, speaking with a real tone verdict); summary has "You can now" and no counters; progress, history and sound-alikes reach the server; progress survives reload; progress restored after wiping the phone's local data; an answer given offline waits and is sent on reconnect; only topic 1 and your words visible; no console errors.

**What this does not prove:** behaviour on real phones, real Supabase rules, real voices, iPhone audio quirks.

## Manual checks still needed (first evening)

1. Run `schema.sql` on Supabase; confirm "Success".
2. Her iPhone: install to home screen, sign in, allow microphone, record and save one phrase. Check it appears in Supabase Storage.
3. Noah's Android: install, sign in, hear her recording (normal and slow), do one speaking exercise and check the chart shows two lines.
4. Sign in as Noah, then try to open her side URL (`#/record/t01-001`): it should send you home.
5. Turn on aeroplane mode, answer two exercises, turn it off, open the You tab: "All progress saved".
6. Download a backup from the You tab and check it opens.
7. After a week: compare the app's tone verdicts with her judgement on ten attempts; adjust thresholds in `src/pitch.js`.
