# Features

*Last updated: 16 December 2026.* Status key: **Built and tested** (automated tests pass), **Built, untested on real devices** (works in desktop Chrome tests, not yet tried on the actual phones), **Proposed**.

Nothing has yet been tried on Noah's Android phone, her iPhone or the real Supabase project. Every feature below is therefore at most "built, tested in Chrome with stand-ins".

| Feature | Status | Notes |
|---|---|---|
| Sign in with email and password; only two allowed accounts | Built, browser-tested with a stand-in server | Allow list and rules in `supabase/schema.sql` are untested against real Supabase |
| Her side: recording list for topic 1 (39 phrases, 3 dialogues, six-tone set) plus the learner's own words | Built, browser-tested | Next topic appears once a topic is fully recorded and approved |
| Her side: natural and clear takes, playback, re-record | Built, browser-tested with a fake microphone | Not tried on iPhone yet |
| Her side: approve wording, or correct characters / Jyutping / English, plus a note | Built, browser-tested | Her version overrides the draft everywhere |
| Her pitch line saved with each recording | Built, browser-tested | Measured on her phone from the raw microphone signal |
| Intro card for each new phrase, with your sound-alike | Built, browser-tested | |
| Listening: hear her, choose the meaning; slower and slowest playback (pitch kept) | Built, browser-tested | Opens once she has recorded |
| Speaking: say it from the English, see your pitch line against hers (or textbook tone shapes), then confirm the sounds yourself | Built, browser-tested with synthetic voices | Thresholds not tuned on real voices. "Sounds right" is self-marked |
| Typing: English → Jyutping, checked automatically; right letters but wrong tones counts as "close" | Built, unit-tested | |
| Reading: see characters, say it, reveal, self-mark | Built | Opens per phrase once you can say it |
| Writing: draw from memory on a grid, reveal, self-mark | Built | No stroke checking |
| Daily 15: due reviews weighted to weak items, up to 5 new phrases, ends on a win | Built, unit- and browser-tested | |
| Two-minute mode | Built | Reviews only |
| Practice by skill or by topic | Built | |
| Tier bar per skill (Copper to Platinum), never drops | Built, unit-tested | Counts syllabus phrases only |
| End-of-session "You can now…" lines, no counters | Built, browser-tested | |
| Own words: add one, or import a list (paste or CSV), match to syllabus phrases | Built, browser-tested | Known words start as reviews spread over the coming days |
| Check imported sound-alikes one by one (Yes, or type your own) | Built, browser-tested | |
| Topics: only reached topics visible | Built, browser-tested | |
| Offline use; answers saved on the phone and synced later | Built, browser-tested (offline answer then reconnect) | |
| Progress restored from the server if the phone's data is wiped | Built, browser-tested with a stand-in server | |
| Download a backup of all progress | Built, browser-tested | Fixed in 0.2.0 (it threw an error before) |
| Warm parchment look, always light, with SVG artwork | Built, browser-tested at phone size | See DESIGN_SYSTEM.md. Not yet seen on the real phones |
| Feedback sounds (tap, right, close, session end, tier-up) and Android vibration, with on/off switches under You | Built; switch browser-tested | Sound itself unheard: the test browser has no speakers. Muted during her recordings and the mic |
| Dark mode, reduced motion, screen-reader labels | Built | Not audited with a screen reader |
| Culture notes, phrase of the day, then-vs-now, speed ladder, request a phrase | Proposed | See ROADMAP.md |
