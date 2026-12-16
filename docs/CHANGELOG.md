# Changelog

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
