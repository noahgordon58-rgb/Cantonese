# Learning system

*Last updated: 15 December 2026.* Changes to anything here are methodology changes: agree them with Noah first.

## Skills

Five skills, each tracked separately per item: **listening, speaking, reading, typing, writing**.

| Skill | Opens for an item when | Exercise | Marked by |
|---|---|---|---|
| Listening | she has recorded it | Hear her (normal, slower, slowest; pitch kept), pick the meaning from four | App |
| Speaking | always | See the English, say it, see your pitch line against hers or the textbook tones, then confirm the sounds | Tones: app. Sounds: self |
| Reading | you have said it once | See the characters, say it, reveal | Self |
| Typing | you have said it once | Type the Jyutping from the English | App |
| Writing | you have read it once | Write from memory on a grid, reveal | Self |

Reading and writing are secondary to speaking and listening, as decided.

## Results

Each answer is **good**, **close** or **again**.

- **Speaking:** sounds right and tones match → good. Sounds right but tones off or drifting → **close** (Noah's idea, refined: accepted, with a pitch-line hint, kept in review until the tone is right). Sounds wrong → again. If you tapped "Show me first", the best result is close.
- **Typing:** exact (with tones) → good; right letters, wrong tones → close; otherwise again. Casual forms (lei5 for nei5) and her corrections are accepted.

## Scheduling

Stages 0–8 with review intervals of 0, 1, 3, 7, 16, 35, 75, 160 and 365 days (`src/srs.js`).

- **good** when due → up one stage. Practising early never moves an item up, so cramming can't inflate progress.
- **close** → same stage, back tomorrow.
- **again** → down two stages, may come back later in the same session (once).

This is a deliberately simple Leitner-style scheduler. It is easy to reason about and to rebuild from the history table. A more adaptive model (e.g. FSRS) could replace it later using the same history.

## Progress

- Each item and skill keeps its **best stage ever**; it never goes down.
- An item counts fully once its best stage reaches 5 (survived a gap of about a month). Mastery = best stage ÷ 5, capped at 1.
- **Tier bar per skill:** the share of the current tier's syllabus phrases mastered in that skill. Copper has 129 phrases, Bronze 73, Silver 46, Gold 26, Platinum 8 (outlines included). When a tier reaches 100%, the bar moves to the next tier.
- Your own words are not in the tier bars (otherwise importing 400 words would shrink every bar). They have their own "Your words" bar on the Topics tab. *Decision taken by Claude on 15 Dec; open for Noah to change.*
- Every displayed percentage is held at its high-water mark, so it never drops even if content is added.
- After each session: up to three plain-English lines ("You can now say …", "You can now catch … when she says it") built from items that reached stage 1 in that session. If none, the topic's next can-do goal.

## Daily 15

`src/session.js`.

1. Due reviews across all open topics and your own words, most urgent first (overdue relative to interval, past misses, early stages).
2. Up to 5 new syllabus phrases, each as an intro card then its exercises, spaced between reviews.
3. If little is due, extra practice on the weakest items (does not move stages up).
4. No same item twice in a row where avoidable.
5. Stops at 15 minutes, then one strong item to **end on a win**.

Two-minute mode: reviews only, 2 minutes. Targeted practice: one skill or one topic, 15 minutes.

## Topics

Topics unlock in order: the next one opens when every item in the current one has been introduced. Only reached topics are visible. Outline topics (17–37) never unlock until they are written in full.

## Your own words

Imported words you already know start as speaking reviews (stage 0), spread at 25 per day so they don't all fall due at once. A word whose characters match a syllabus phrase is linked to that phrase (your sound-alike is kept) instead of being duplicated.

## Tone feedback: what it can and can't do

- It compares the **shape and height of your pitch** over the whole phrase with hers. It cannot tell whether the consonants and vowels were right; you mark that yourself.
- Level tones (1, 3, 6) differ only in height. Until the app has heard five of your attempts and five of her recordings, it compares shapes only, so it can't yet tell 3 from 6.
- Thresholds (1.5 and 3.0 semitones) were set on synthetic test voices and have **not been tuned on real voices**. Expect to adjust them after the first week.
