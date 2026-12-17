# Roadmap

*Last updated: 16 December 2026. Items below "Next" are proposals, not approved work.*

## Now: version 0.1 (built 15 Dec 2026)

- Installable web app, two sign-ins (learner, native speaker), Supabase backend on the free plan.
- Her side: record natural and clear takes, approve or correct wording, notes.
- Learner: Daily 15, two-minute mode, practice by skill or topic; listening, speaking with tone feedback, typing, reading, writing; own word list import; tier bars per skill.
- See FEATURES.md for status of each item.

## Done in 0.3.0 (16 Dec 2026)

Tier-up at 90%; listening formats that harden; focus picker; auto-balanced new items; phrase of the day for Valerie; gradually-Cantonese interface; per-syllable tone and typing feedback. See CHANGELOG.md.

## Done in 0.4.0 (17 Dec 2026)

Levels reworked as a frequency ladder to 98% coverage; first batch of 159 Copper core-word items. See LEVEL_PLAN.md.

## Content plan (from 0.4.0)

1. **Copper to 665 items:** about 370 more, mostly set phrases and the rest of Copper's 400 words. Valerie checks Copper first.
2. **Bronze:** write t17, t20, t44 to t48; frequency words 400 to 1,200.
3. Silver, Gold, Platinum in frequency order, batches of about 200, always ahead of where Noah is.
4. Get the Cifu lexicon into the build (GPL v3: used to rank words, not shipped).
5. **Measure real coverage** on Valerie's monthly unscripted recordings once transcribed (idea, not built).

## Next (to do once 0.1 is in use)

1. **Tune tone feedback on real voices**, whole-phrase and per syllable (rules in `src/syllables.js`). Collect a week of attempts (the history table stores the tone distance), compare with her judgement, adjust thresholds in `src/pitch.js`.
2. **Fill in your 400 words** with characters and Jyutping where missing; she checks them.
3. **Culture notes with her approval** (data exists in the syllabus; not shown yet because each needs her OK).
4. **Then-vs-now recordings**: keep one of the learner's takes per phrase per month (voted yes).
5. **Things-I-can-say wall** (voted yes). Phrase of the day shipped in 0.3.0.
6. **Speed ladder and shadowing** using pitch-preserving slow-down (voted yes).
7. **Monthly listening check** with her unscripted chats (voted yes).
8. **Request a phrase**: the learner asks her to record something he heard.

## Later

- Syllabus topics 17 to 37 filled in from outlines (Silver to Platinum), checked against the Cifu frequency lexicon.
- Handwriting with stroke-order checking (currently self-marked).
- Speech recognition for the "sounds right" half of speaking (currently self-marked). Needs research on cost and Cantonese accuracy.
- Multi-household support, if the product goes beyond one family.
