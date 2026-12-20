# Decision log

Newest first. "Noah" = owner decision. "Claude" = routine decision made during development, open to change.

## 17 December 2026 (0.7.0)

- **Noah:** replace textbook Jyutping with his own spelling, chosen sound by sound; he never wants to see the textbook spelling. Same Jyutping letter can sound different to him before different vowels, so spellings are per syllable, not per letter.
- **Claude:** Jyutping stays stored and is what Valerie sees and corrects; tone numbers dropped from his view (the pitch line shows tone); typing accepts his spelling without tones, so typing no longer tests tones (speaking does). Syllables he hasn't seen use rules drawn from his choices. Open to change.

## 17 December 2026 (0.6.0)

- **Noah:** recording should stop by itself when he stops speaking. Her side should show what he'll try to say today, list what he learnt today so she can use it, and let her say whether he used it correctly, feeding back to his side. She shouldn't be asked to check things she already checked.
- **Claude:** silence before stopping: 1.5 s for phrases, 3 s for dialogues and the tone set, 0.7 s for one syllable; tap still stops at once. Her verdicts use the same grading as his own "Did she understand?" (Right = real-life speaking answer, Nearly = close, Not right = Struggling, never lowers progress). "New today" = first meeting with a phrase in a session (intro), not notebook words he already knew. Open to change.

## 17 December 2026 (0.5.0, audit)

- **Noah:** Daily reviews cover listening and speaking only; each phrase is one card that alternates between them. Reading, typing and writing stay as optional practice. Goal: conversational fluency in about 18 months.
- **Noah:** his own words get "Still know it?": yes passes the review instantly, no puts it into normal practice ("some words I have no need to practise").
- **Noah:** tone "close" counts, more slowly; "couldn't hear" isn't graded until the check is tuned on Valerie's real recordings.
- **Noah:** Valerie can write how to fix anything she says isn't natural: word orders, phrases and words.
- **Noah:** move progress storage off localStorage later (before Silver), not now. Slow bars are fine. Computer-voice fallback for phrases she hasn't recorded: price and test first. Valerie plans about 5 minutes of recording a day.
- **Claude:** the card's schedule is the existing speaking state (no data migration). "Close" returns after half the usual gap. First "yes" on a known word jumps to stage 4. Her fix that reuses the same words becomes an accepted order; otherwise it becomes a correction of the sentence. Notebook word 非常大 left as written (it's his own word, correct but formal); Valerie can correct it from her list.

## 17 December 2026 (0.4.0)

- **Noah:** Rework the levels before building the Vocab section. Platinum = about 98% coverage of natural spoken Hong Kong Cantonese. Approved: Copper 400 / Bronze 1,200 / Silver 2,500 / Gold 5,000 / Platinum 9,000 words, plus about 3,050 set phrases and 150 patterns; topic moves t14 to Copper, t17 and t20 to Bronze; new topics; tier bars count against planned tier size. (Alternatives offered: 2,500 at end of Gold; Platinum at 10,000.)
- **Noah:** How courses teach Cantonese is the default baseline; Valerie's corrections always override.
- **Claude:** 2,500 words at end of Silver rather than Gold, because that's roughly where everyday talk passes the 95% listening threshold. 9,000 for 98% is an estimate: no Cantonese coverage study exists; reasoning in LEVEL_PLAN.md.
- **Noah:** build the Vocab section now and merge everything. Spec as agreed: build the sentence with decoys and pinpointed errors; every natural order accepted, unlisted ones saved for Valerie not marked wrong; sentence patterns; say it another way; tap a word; same word, new sentence; guess from context.
- **Claude:** Vocab has its own skill (`vocab`) outside Daily 15, so it adds nothing to the daily review load (an audit thread found Daily 15 already overloaded). An unlisted order counts as "close". Context guesses are logged only. Patterns are open from the start in Vocab. The Vocab tab label is 詞彙 (question for Valerie).
- **Claude:** first Copper batch drawn from HKCanCor frequencies (Cifu not reachable from the build environment yet). Topics already practised stay visible after reordering; seeded known words don't count as practised.

## 16 December 2026 (0.3.0)

- **Noah:** Tier-up at about 90% of a tier, not 100%. New phrases and topics never wait for a tier-up.
- **Noah:** Listening mixes formats: multiple choice, put given words in order, type it in full. **Claude:** formats harden with the phrase's listening stage (0–1 choice; 2–3 mostly tiles; 4+ mostly typing), and tiles and typing are in Cantonese, not English.
- **Noah:** Focus picker Recap / Mix / New / Struggling, also inside topics. **Claude:** New capped at 10 with a recheck of each before the end; Daily 15 stays Mix; Recap moves stages only for due items (as before).
- **Noah:** Auto-balance new phrases against review load, with no visible counts. **Claude:** light day (10 or fewer due) = base + 2; heavy day (45 or more) = 1; linear between.
- **Noah:** Phrase of the day for Valerie, with "I said it" and "did she understand?"; she sees it too. **Claude:** "Not quite" flags the phrase for Struggling without dropping its stage (a real-life misunderstanding isn't necessarily a pronunciation miss). Needs a new shared table.
- **Noah:** Gradually-Cantonese interface, switching when each word is learnt, not after a set time. **Claude:** "learnt" = stage 2 (remembered across a day); Sign out needs stage 4 in speaking (Jyutping) and reading (characters). Interface words are excluded from tier bars (like own words) so they don't shift tier sizes. "Retire word" stays in English. One interface word per session.
- **Noah:** Precise feedback per syllable and per typed syllable. **Claude:** no paid speech recognition (free-tier budget), so per-syllable checks use pitch only and are judged against textbook tone shapes.

## 15 December 2026

- **Claude:** Tone feedback uses raw microphone audio, and her pitch line is saved with each recording. Reason: in testing, Chrome could not decode its own mp4 recordings, so cross-phone decoding is unreliable.
- **Claude:** Own words are excluded from tier bars and shown as a separate "Your words" bar. Reason: importing 400 words would otherwise make every bar jump backwards. Noah can overrule.
- **Claude:** Known imported words start as reviews spread at 25 per day.
- **Claude:** Speaking is open for every item from the start, with textbook tone shapes as the reference until she records. Listening waits for her audio. (Follows Noah's point that only listening needs her.)
- **Claude:** Reading opens once an item is spoken; typing once spoken; writing once read.
- **Claude:** Peeking before speaking caps the result at "close".
- **Claude:** Simple stage-based scheduler (intervals 1, 3, 7, 16, 35, 75, 160, 365 days); mastery at stage 5.
- **Claude:** Sign-in by email and password (not magic links), because magic links open in Safari rather than the installed iPhone app.
- **Claude:** No build step or framework; vendored Supabase client only. Keeps it cheap, simple and easy to host anywhere.
- **Claude:** Topics unlock in order once every item in the previous topic is introduced.
- **Noah (via project chat):** He already knows about 400 words with his own sound-alikes; speaking, typing and handwriting should not wait for her recordings.
- **Noah (approved earlier):** Installable web app (PWA); free hosting (GitHub Pages or similar) and free backend (Supabase); two logins; her side records and approves; first-version scope: one topic, listening, speaking with tone feedback, her approval, Daily 15, tier bar per skill.

## 14 December 2026 (from project memory)

- **Noah:** Everyday conversational vocabulary and speaking as soon as possible; niche topics later.
- **Noah:** Her corrections override app content.
- **Noah:** Phone app; reading and writing included but secondary.
- **Noah:** No streaks, no lost progress, no counters. Tiers Copper to Platinum per skill. "What you can now do" line after each session.
- **Noah:** Targeted practice by skill or topic; Daily 15 mixed review weighted to due and weak items; future topics hidden.
- **Noah:** Progress must persist across app updates (hard requirement). Budget: free tiers.
- **Noah:** Engagement ideas vote (see BRAINSTORM.md).
- **Noah (16 Dec 2026):** The app looked too dark. New look follows his "warm parchment" reference (red, jade, gold on cream, with dragon, plum blossom, clouds and pagoda artwork). Always light; no dark theme.
- **Noah (16 Dec 2026):** Wants feedback sounds to make practice more rewarding. Built as soft, short chimes with an off switch; no sound for a miss, nothing that adds pressure (consistent with no streaks or counters).

## 19 Dec 2026: writing one word at a time, stroke order checked (0.8.0)
- Noah: writing a whole sentence in one box doesn't work; write one word at a time, and say when stroke order is wrong because order matters.
- Claude's call: one word per card (cycling through a sentence's words on later reviews) rather than every word of the sentence in one card, so a card stays short. Trace first, then from memory. One order slip caps the card at "close", two at "again". Stroke data from hanzi-writer-data (free, offline, no account); mainland stroke order noted as a limitation for Valerie to check.
- Vocab splitting: fewest words with no orphan characters; notebook phrases no longer used as split words.
- 0.8.1 (Noah, 19 Dec): no live feedback while writing; mark the order afterwards and show the right way; "show it written" available. Reading shows characters only and starts with single words.
- 0.8.2 (Noah, 20 Dec): an outline on/off switch in writing; multiple choice added to reading. Claude chose to alternate the two reading formats rather than replace reading aloud.
