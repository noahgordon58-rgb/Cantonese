# Roadmap

*Last updated: 15 December 2026. Items below "Next" are proposals, not approved work.*

## Now: version 0.1 (built 15 Dec 2026)

- Installable web app, two sign-ins (learner, native speaker), Supabase backend on the free plan.
- Her side: record natural and clear takes, approve or correct wording, notes.
- Learner: Daily 15, two-minute mode, practice by skill or topic; listening, speaking with tone feedback, typing, reading, writing; own word list import; tier bars per skill.
- See FEATURES.md for status of each item.

## Next (to do once 0.1 is in use)

1. **Tune tone feedback on real voices.** Collect a week of attempts (the history table stores the tone distance), compare with her judgement, adjust thresholds in `src/pitch.js`.
2. **Fill in your 400 words** with characters and Jyutping where missing; she checks them.
3. **Culture notes with her approval** (data exists in the syllabus; not shown yet because each needs her OK).
4. **Then-vs-now recordings**: keep one of the learner's takes per phrase per month (voted yes).
5. **Phrase of the day for her** and **things-I-can-say wall** (voted yes).
6. **Speed ladder and shadowing** using pitch-preserving slow-down (voted yes).
7. **Monthly listening check** with her unscripted chats (voted yes).
8. **Request a phrase**: the learner asks her to record something he heard.

## Later

- Syllabus topics 17 to 37 filled in from outlines (Silver to Platinum), checked against the Cifu frequency lexicon.
- Handwriting with stroke-order checking (currently self-marked).
- Speech recognition for the "sounds right" half of speaking (currently self-marked). Needs research on cost and Cantonese accuracy.
- Multi-household support, if the product goes beyond one family.
