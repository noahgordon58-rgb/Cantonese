# Changelog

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
