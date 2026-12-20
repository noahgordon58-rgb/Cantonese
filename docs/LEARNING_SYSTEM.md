# Learning system

*Last updated: 16 December 2026 (0.3.0).* Changes to anything here are methodology changes: agree them with Noah first.

## Skills

Five skills, each tracked separately per item: **listening, speaking, reading, typing, writing**.

| Skill | Opens for an item when | Exercise | Marked by |
|---|---|---|---|
| Listening | she has recorded it | Hear her (normal, slower, slowest; pitch kept). Format hardens with the item's listening stage: 0–1 pick the meaning from four; 2–3 mostly arrange her words as Cantonese tiles (30% still choice); 4+ mostly type it in his spelling (30% tiles, 10% choice). New items and finishers use choice | App |
| Speaking | always | See the English, say it, see your pitch line against hers or the textbook tones, then confirm the sounds | Tones: app. Sounds: self |
| Reading | you have said it once | See the characters, say it, reveal | Self |
| Typing | you have said it once | Type it in his spelling from the English (tones not tested here) | App |
| Reading (0.8.1, 0.8.2) | | Characters only until checked; single words first (one per card) until reading stage 3, then the whole sentence; takes turns between picking the meaning from four and reading aloud | App (choice) / self (aloud) |
| Writing | you have read it once | One word per card, one character at a time; trace first, then from memory; written freely, order marked afterwards | App (order slips cap at "close") |

Reading and writing are secondary to speaking and listening, as decided.

## Results

Each answer is **good**, **close** or **again**.

- **Speaking:** sounds right and tones match → good. Sounds right but tones off or drifting → **close** (Noah's idea, refined: accepted, with a pitch-line hint, kept in review until the tone is right). Sounds wrong → again. If you tapped "Show me first", the best result is close.
- **Typing** (and listening-typing): exact (with tones) → good; right letters, wrong tones → close; otherwise again. Casual forms (lei5 for nei5) and her corrections are accepted. The answer is then shown syllable by syllable: right, wrong tone number, missing tone number, wrong letters, or missing.
- **Listening tiles:** right order → good; otherwise again.

## Scheduling

Stages 0–8 with review intervals of 0, 1, 3, 7, 16, 35, 75, 160 and 365 days (`src/srs.js`).

- **good** when due → up one stage. Practising early never moves an item up, so cramming can't inflate progress.
- **close** → same stage, back tomorrow.
- **again** → down two stages, may come back later in the same session (once).

This is a deliberately simple Leitner-style scheduler. It is easy to reason about and to rebuild from the history table. A more adaptive model (e.g. FSRS) could replace it later using the same history.

## Progress

- Each item and skill keeps its **best stage ever**; it never goes down.
- An item counts fully once its best stage reaches 5 (survived a gap of about a month). Mastery = best stage ÷ 5, capped at 1.
- **Tier bar per skill:** progress towards tier-up, where tier-up = about **90%** of the tier's planned items mastered in that skill (bar = share mastered ÷ 0.9, capped at 100%). The share is counted against the tier's **planned size** (`plan_items` in the syllabus), not the items written so far, so new content never lowers a bar (0.4.0). Once a tier is passed it is stored as complete and never comes back. Interface words (below) are not counted.

## Levels (0.4.0, approved by Noah 17 Dec 2026)

Each level is a step on a word-frequency ladder. Coverage = share of running words in everyday spontaneous Hong Kong conversation that the learner knows. Full reasoning and sources: LEVEL_PLAN.md.

| Level | Words by the end | Planned items (words + phrases + patterns) | Coverage | Basis |
|---|---|---|---|---|
| Copper | 400 | 665 | about 80% | measured (HKCanCor) |
| Bronze | 1,200 | 1,225 | about 88% | measured (HKCanCor) |
| Silver | 2,500 | 1,935 | about 93 to 95% | partly measured |
| Gold | 5,000 | 3,340 | about 97% | estimate |
| Platinum | 9,000 | 5,035 | about 98% | estimate |

Written so far (0.4.0): Copper 298 items, Bronze 72, Silver 37, Gold 26, Platinum 8. New content is chosen in frequency order (HKCanCor now, Cifu once available), each word inside a natural sentence, placed in a topic or the tier's Core words strand, and checked by Valerie, whose version always wins over textbooks and frequency lists. Notebook words that exactly match a syllabus item are credited to it on import.
- Your own words are not in the tier bars (otherwise importing 400 words would shrink every bar). They have their own "Your words" bar on the Topics tab. *Decision taken by Claude on 15 Dec; open for Noah to change.*
- Every displayed percentage is held at its high-water mark, so it never drops even if content is added.
- After each session: up to three plain-English lines ("You can now say …", "You can now catch … when she says it") built from items that reached stage 1 in that session. If none, the topic's next can-do goal.

## Vocab section (0.4.0)

A separate section, approved by Noah on 17 Dec, for word order and vocabulary in context. Code: `src/vocab.js` (logic), `src/views/vocab.js` (screens).

- **Sentences:** any phrase already met in a main skill, plus the nine sentence patterns (topic t62), which are open from the start. At most five new sentences a session, one of them a pattern.
- **Build the sentence:** English shown; word tiles (split by longest match against the glossary, `tools/syllabus/vocab.py`, mirrored in `src/content.js`) plus one decoy (two for five or more tiles). Result: right = good; an unlisted order of exactly the right words = close (saved for Valerie, never wrong); a decoy or a missing word = again, with each tile marked against the nearest right order.
- **Accepted orders:** the usual order, drafted alternatives (count until she rejects them) and his orders she approves. Her judgements live in `word_orders`.
- **Patterns:** progress is per pattern; each review picks a different example sentence.
- **Say it another way** (reviews only, about half the time, for sentences with a second wording); **same word, new sentence** (up to two a session, a sentence already met that shares a word); **guess from context** (up to two, a sentence not yet met with exactly one unknown word and that not a particle; logged only).
- **Scheduling:** the same stages and intervals as everything else, under the skill `vocab`. Not part of Daily 15 or its review load. Its own level bar (same tier sizes) on the Vocab page.
- If she corrects a sentence's wording, it is re-split into tiles and her version is the one right order.

## Daily 15

**0.5.0 (Noah, 17 Dec): one card per phrase.** Each phrase has one review card. Its schedule is the phrase's speaking state. Each time it's due it takes turns: hear it (if Valerie has recorded it), then say it, then hear it. A right answer lifts the bar of the skill used to the card's stage. Reading, typing and writing are optional practice on their own schedules ("Practise one thing") and never appear in Daily 15. Words he already knew (notebook words, and syllabus phrases linked to them) come up as "Still know it?": yes passes (first yes jumps to stage 4), no moves it into normal practice for good. Quick checks don't count towards the review load that slows new phrases. "Close" moves a card up with half the usual gap; "couldn't hear" isn't graded.


`src/session.js`.

1. Due reviews across all open topics and your own words, most urgent first (overdue relative to interval, past misses, early stages).
2. Up to 5 new syllabus phrases, each as an intro card then its exercises, spaced between reviews.
3. If little is due, extra practice on the weakest items (does not move stages up).
4. No same item twice in a row where avoidable.
5. Stops at 15 minutes, then one strong item to **end on a win**.

Two-minute mode: reviews only, 2 minutes. Targeted practice: one skill or one topic, 15 minutes.

### Auto-balance (Mix)

The number of new phrases follows the review load: 10 or fewer due → base + 2 (7 in Daily 15); 45 or more due → 1; in between, linear. Never zero, so new material never stalls. No count is ever shown.

### Focus

| Focus | What it includes | Notes |
|---|---|---|
| Recap | Only items already met (and your own words) | Practising before due never moves a stage, so it can't inflate bars |
| Mix (default) | Due reviews, auto-balanced new items, extras | Daily 15 is always Mix |
| New | Only new items, at most 10 | Each item's exercises spaced apart; every new item checked again at the end, even if time is up |
| Struggling | Items whose last answer was a miss or a tone "close", or flagged (e.g. she didn't understand the phrase of the day) | Answering right clears it. Older answers without a recorded last result count if a miss left the item below its best |

Focus combines with a skill (Today) or a topic (topic page).

## Phrase of the day

One phrase a day to say to Valerie for real (`src/pod.js`). Picked once a day, then fixed so she sees the same one. Candidates: phrases with speaking learnt at least once. Scored up for suiting the hour (good morning only before 11, meal phrases near meal times, good night after 7 pm), for being marked a good phrase-of-the-day candidate in the syllabus, and for little use; anything used in the last fortnight is pushed down. "She understood" counts as a speaking answer (moves up only if due). "Not quite" flags it for Struggling without lowering its stage.

## Gradually-Cantonese interface

Each interface label is a syllabus item (topic `ui`, plus `t08-007` 屋企人 for the family topic). Label shows English → his spelling once best stage ≥ 2 in speaking or listening → characters once best stage ≥ 2 in reading. Sign out needs stage 4 in speaking, then in reading. Press and hold for English. One interface word is introduced per session (when at least two new items are due in); words for topic names wait until that topic is open. The words are drafts until Valerie checks them.

## Topics

Topics unlock in the syllabus learning order (`TOPIC_ORDER`): the next one opens when every item in the current one has been introduced. Only reached topics are visible, plus any topic already practised in (so reordering never hides a topic in progress). Outline topics never unlock until they are written in full.

## Your own words

Imported words you already know start as speaking reviews (stage 0), spread at 25 per day so they don't all fall due at once. A word whose characters match a syllabus phrase is linked to that phrase (your sound-alike is kept) instead of being duplicated.

## Tone feedback: what it can and can't do

- It compares the **shape and height of your pitch** over the whole phrase with hers. It cannot tell whether the consonants and vowels were right; you mark that yourself.
- Level tones (1, 3, 6) differ only in height. Until the app has heard five of your attempts and five of her recordings, it compares shapes only, so it can't yet tell 3 from 6.
- Thresholds (1.5 and 3.0 semitones) were set on synthetic test voices and have **not been tuned on real voices**. Expect to adjust them after the first week.

### Per syllable (0.3.0, `src/syllables.js`)

1. **Finding syllables:** voiceless consonants leave gaps in the pitch line. If the gaps split it into exactly as many voiced stretches as syllables, each stretch is a syllable. Otherwise the pitch line is aligned to the textbook tone pattern (dynamic time warping) and boundaries snap to any gap within 80 ms. Syllables starting with m, n, ng, l, j, w or a vowel run together, so those boundaries are estimates.
2. **Judging each syllable** against its textbook tone shape (her Jyutping if she corrected it): rising tones must rise (tone 2 by 1.5+ semitones, tone 5 by 0.6+, but tone 5 not by more than 4.5); level tones mustn't rise more than 2 (tones 3 and 6 mustn't fall more than 2.5; tone 1 may fall, as many speakers say it 53); tone 4 mustn't rise more than 1. Height: each syllable's level relative to the rest of the phrase must be within 2.6 semitones of where its tone sits relative to the rest; a single syllable is judged for height only once the app knows your usual pitch.
3. A final sentence particle (aa3, laa1, ge3, wo3…) is not marked: its pitch moves with mood.
4. These numbers are guesses checked only on synthetic voices.
