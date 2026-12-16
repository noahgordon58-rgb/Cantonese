# Changelog

## 0.3.1 (16 December 2026)

- **New app icon** from Noah's artwork: 粵 in a red speech bubble, bauhinia flower, teal Hong Kong skyline, cream with a gold border. Outer white margin and shadow cropped; corners transparent on the standard icons and filled with cream on the iPhone and Android "maskable" icons. The maskable icon is scaled so 粵 and the flower sit inside Android's safe zone. The skyline is recognisable down to about 48 px and becomes a teal band below that. Favicon is now a PNG (`icons/favicon-48.png`); the old `icons/icon.svg` is removed. How they were made: DESIGN_SYSTEM.md, "App icon".
## 0.3.0 (16 December 2026)

All seven changes Noah approved on 16 Dec.

- **Tier-up at about 90%.** A skill moves to the next tier once about nine in ten of the tier's phrases are mastered (was 100%). The bar shows progress towards that point. Tiers already passed are stored as complete and can never be taken back, even if content is added later.
- **Listening gets harder as a phrase matures.** New or early: hear it, pick the English from four. Middle: put her words in order as Cantonese tiles (characters with Jyutping, plus a decoy). Mature: type what she said in Jyutping. Some mixing within each stage. Session finishers and brand-new phrases stay on the easy format.
- **Focus picker** (Recap, Mix, New, Struggling) on Today and on every topic page, combinable with a skill or a topic. Recap: only phrases already met (stages still move only when due). New: only new phrases, at most 10, each checked again before the session ends, even if time runs out. Struggling: last answer missed or tone "close", or flagged. Daily 15 stays Mix.
- **Auto-balance:** Mix sessions bring in more new phrases on light review days and fewer on heavy ones (never none). No numbers shown.
- **Phrase of the day for Valerie** on Today: one practised phrase a day, suited to the time of day, favouring ones with little real-life use. "I said it", then "Did she understand?". Yes counts as a speaking answer; Not quite puts it in Struggling without lowering anything. Her side shows the same phrase so she can listen out for it. **Needs `supabase/schema.sql` run again** (adds the `phrase_of_day` table); until then it works on his phone only.
- **Gradually-Cantonese interface.** 33 new syllabus items (topic "Words around the app", ids `ui-001` to `ui-033`) plus `t08-007` back the app's labels: skills, tabs, Start, Practise, Continue, Done, the four focus names, every open topic's name, and Sign out. Each label shows English, then Jyutping once its word is learnt (stage 2) for speaking or listening, then characters once learnt for reading. Sign out switches last (stage 4). Press and hold any Cantonese label to see the English. One interface word comes in per session; topic-name words wait until that topic is open. All are marked as questions for Valerie.
- **Syllable-by-syllable tone feedback.** After speaking, a chip per syllable (✓, ✗ or ?), with plain notes such as "sik6: you went up; it should stay low and flat". Tap a syllable to hear just that part of your attempt (and of hers when her recording can be split), and try that syllable again on its own.
- **Typing shows exactly what was wrong:** each syllable marked right, wrong tone number, missing tone number, wrong letters or missing, with a note ("hou2: you typed tone 3; it's tone 2, rising"). Also on the new listening-typing format.
- Syllabus tools moved into the repo (`tools/syllabus/`) so new content is always built, never hand-edited. Syllabus content version 0.2.0. Existing item ids and content unchanged.
- Tests: 48 unit tests (25 new), 43 browser checks (13 new).

## 0.2.1 (16 December 2026)

- Noah's notebook (lessons 1 to 14, 309 words and phrases) is merged into his account automatically on first sign-in: 303 new words, 6 linked to course phrases. Skips anything already there and never overwrites a sound-alike. Words start as reviews, 25 a day, and appear on the "Check your sound-alikes" screen.
- Word import moved to `src/words.js`, shared by the import screen and the merge.

## 0.2.0 (16 December 2026)

- New look: warm parchment, from Noah's reference. Cream paper background, red buttons with gold cloud-scroll ends, green Play and record buttons, fretwork corners on cards, serif headings and Song-style characters for large Chinese text. Hand-drawn SVG artwork: misty hills with a pagoda, a gold cloud, plum blossom, bamboo on her side, and a red dragon on the sign-in screen (about 9 KB in all).
- Always light: the dark theme that followed the phone's setting is gone.
- Feedback sounds (synthesised, no files): a soft tap on buttons, a two-note chime for right or "perfect", a single gentler note for "close", a short run at the end of a session and a fuller one when a skill reaches a new tier. Nothing plays for a miss. Sounds are muted while her recording plays or the mic records, and any chime still ringing fades out when her recording starts. Light vibration on Android. Both can be switched off under You.
- Fix: "Download a backup" under You threw an error instead of downloading.
- Browser test now checks the You screen, the sound switch and the backup download (28 checks).

## 0.1.1 (16 December 2026)

- New "Check your sound-alikes" screen (Words tab): imported words one at a time, confirm the spelling or type your own. Imported words are marked unchecked until then.
- Word lists can carry a Note column; it shows on the check screen and the word's details.
- Listening wrong answers now come from the same topic first.

## 0.1.0 (15 December 2026)

First version.

- Two-sided app: learner and native speaker, with email and password sign-in for two allowed accounts.
- Her side: recording list (topic 1 phrases, dialogues, six-tone set, the learner's own words), natural and clear takes, approve or correct wording, notes; her pitch line saved with each recording.
- Learner: Daily 15, two-minute mode, practice by skill or topic; intro cards with sound-alikes; listening with slow playback; speaking with pitch-line tone feedback; typing with automatic checking; reading and writing with self-marking.
- Own words: add one or import a list (CSV, tab-separated or pasted), linked to syllabus phrases where the characters match.
- Tier bar per skill that never drops; end-of-session "You can now…" lines.
- Offline support, outbox sync, server-side protection against progress ever dropping, append-only answer history, backup download.
- Supabase schema with row-level security.
- 23 unit tests and a 24-check browser test.
