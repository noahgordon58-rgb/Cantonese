# Features

*Last updated: 17 December 2026 (0.6.0).* Status key: **Built and tested** (automated tests pass), **Built, untested on real devices** (works in desktop Chrome tests, not yet tried on the actual phones), **Proposed**.

Nothing has yet been tried on Noah's Android phone, her iPhone or the real Supabase project. Every feature below is therefore at most "built, tested in Chrome with stand-ins".

| Feature | Status | Notes |
|---|---|---|
| Vocab section: build the sentence from English with decoys and pinpointed errors (0.4.0) | Built, unit- and browser-tested | Own tab; `vocab` skill outside Daily 15 |
| Vocab: every natural word order accepted; his new orders saved for her, never marked wrong; her Natural / Not natural (0.4.0) | Built, unit- and browser-tested | Needs schema.sql re-run to share orders |
| Vocab: 9 sentence patterns built with different examples; say it another way; same word, new sentence; guess from context; tap a word (0.4.0) | Built, unit- and browser-tested | Glossary and alternatives are drafts for her |
| Levels as a frequency ladder to 98% coverage; bars count against planned tier size (0.4.0) | Built, unit-tested | See LEVEL_PLAN.md |
| Sign in with email and password; only two allowed accounts | Built, browser-tested with a stand-in server | Allow list and rules in `supabase/schema.sql` are untested against real Supabase |
| Her side: recording list for topic 1 (39 phrases, 3 dialogues, six-tone set) plus the learner's own words | Built, browser-tested | Next topic appears once a topic is fully recorded and approved |
| Her side: natural and clear takes, playback, re-record | Built, browser-tested with a fake microphone | Not tried on iPhone yet |
| His own spelling instead of Jyutping on his side, syllable by syllable, no tone numbers (pitch lines show tone) (0.7.0) | Built, unit- and browser-tested | Valerie still sees Jyutping |
| Her side: approve wording, or correct characters / Jyutping / English, plus a note | Built, browser-tested | Her version overrides the draft everywhere |
| Her pitch line saved with each recording | Built, browser-tested | Measured on her phone from the raw microphone signal |
| Intro card for each new phrase, with your sound-alike | Built, browser-tested | |
| Listening: hear her, choose the meaning; slower and slowest playback (pitch kept) | Built, browser-tested | Opens once she has recorded |
| Listening formats that harden: choose the English → arrange Cantonese word tiles → type it in his own spelling (0.3.0; spelling 0.7.0) | Built, unit- and browser-tested | Tiles need one character per syllable; otherwise choice or typing |
| Speaking: say it from the English, see your pitch line against hers (or textbook tone shapes), then confirm the sounds yourself | Built, browser-tested with synthetic voices | Thresholds not tuned on real voices. "Sounds right" is self-marked |
| Typing: English → his own spelling, checked automatically (typed Jyutping also accepted) | Built, unit-tested | |
| Typing shows exactly which syllable or tone number was wrong (0.3.0) | Built, unit- and browser-tested | |
| Per-syllable tone feedback: ✓/✗ per syllable with a plain note; tap to hear that part (yours and hers) and retry it alone (0.3.0) | Built, tested on synthetic voices only | Syllable boundaries are estimates; particles not marked; untested on real voices |
| Reading: see characters, say it, reveal, self-mark | Built | Opens per phrase once you can say it |
| Writing: one word per card, one character at a time, written freely then marked: order slips in red beside the numbered right order, watch it written, show it written (0.8.0, 0.8.1) | Built, unit- and browser-tested | Not tried on a real phone; mainland stroke order data |
| Daily 15: due reviews weighted to weak items, up to 5 new phrases, ends on a win | Built, unit- and browser-tested | |
| Two-minute mode | Built | Reviews only |
| Practice by skill or by topic | Built | |
| Focus picker: Recap, Mix, New (max 10, each rechecked), Struggling; on Today and topic pages (0.3.0) | Built, unit- and browser-tested | |
| Auto-balance of new phrases against review load, no visible counts (0.3.0) | Built, unit-tested | |
| Recording stops by itself when you stop talking; tap still stops it (0.6.0) | Built, unit- and browser-tested | Untested on real phones and noisy rooms |
| Her side: "Noah will try to say this today" and "New for Noah today" (0.6.0) | Built, browser-tested with a stand-in server | Needs schema.sql re-run |
| Her side: Right / Nearly / Not right on phrases she hears him use, with a note; counts in his practice; "Valerie heard you" on his Today (0.6.0) | Built, browser-tested | Needs schema.sql re-run |
| Phrase of the day for Valerie on both sides (0.3.0) | Built, browser-tested with a stand-in server | Needs `schema.sql` re-run for her side to see it |
| Gradually-Cantonese labels: English → his spelling → characters as each word is learnt; press and hold for English (0.3.0) | Built, unit- and browser-tested | 33 interface words await Valerie's check |
| Tier bar per skill (Copper to Platinum), never drops; tier-up at about 90% (0.3.0) | Built, unit-tested | Counts syllabus phrases only; passed tiers locked in |
| End-of-session "You can now…" lines, no counters | Built, browser-tested | |
| Own words: add one, or import a list (paste or CSV), match to syllabus phrases | Built, browser-tested | Known words start as reviews spread over the coming days |
| Check imported sound-alikes one by one (Yes, or type your own) | Built, browser-tested | |
| Topics: only reached topics visible | Built, browser-tested | |
| Offline use; answers saved on the phone and synced later | Built, browser-tested (offline answer then reconnect) | |
| Progress restored from the server if the phone's data is wiped | Built, browser-tested with a stand-in server | |
| Download a backup of all progress | Built, browser-tested | Fixed in 0.2.0 (it threw an error before) |
| Warm parchment look, always light, with SVG artwork | Built, browser-tested at phone size | See DESIGN_SYSTEM.md. Not yet seen on the real phones |
| Feedback sounds (tap, right, close, session end, tier-up) and Android vibration, with on/off switches under You | Built; switch browser-tested | Sound itself unheard: the test browser has no speakers. Muted during her recordings and the mic |
| Reduced motion, screen-reader labels (Cantonese labels carry hidden English) | Built | Not audited with a screen reader. Dark mode removed in 0.2.0 |
| Culture notes, then-vs-now, speed ladder, request a phrase | Proposed | See ROADMAP.md |
| Daily 15 as one card per phrase, alternating hearing and saying; reading, typing and writing as optional practice (0.5.0) | Built, unit- and browser-tested, simulated over a year | |
| "Still know it?" for notebook words (0.5.0) | Built, unit- and browser-tested | |
| Valerie fixes word orders (how she'd say it + note), word meanings and sentences; her version wins (0.5.0) | Built, unit- and browser-tested with a stand-in server | Needs `schema.sql` re-run for word-order fixes |
| Warning when a save to the phone fails (0.5.0) | Built, not triggered in tests | |
