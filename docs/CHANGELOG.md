# Changelog

## 0.8.2 (20 December 2026)

Noah's requests of 20 Dec.

- **Writing: Hide outline / Show outline.** You can take the outline away at any time and write from memory, then bring it back. The tag switches between Trace and From memory. Turning the outline on in a from-memory card counts as a look, like "Show it written".
- **Reading: multiple choice.** Reading cards take turns. One time you pick the meaning from four, and the next time you read it aloud and check yourself. A word's wrong answers come from meanings of other words you've met, and a sentence's from other phrases you've met. The choice is marked by the app: a right pick counts as "good", a wrong one as "again". Logic in `readingFormat` and `meaningChoices` in `src/writing.js`.
- Browser test: the listening-formats check now waits for syncing to finish before it changes local progress. It was failing because of timing, not because of an app fault.
- Tests: 97 unit tests, 81 browser checks. "Today shows what she heard" still fails, as it does on main.

## 0.8.1 (19 December 2026)

Noah's follow-up on 0.8.0.

- **Writing is free again, marked afterwards.** You write the whole character without interruptions (Undo and Clear are there), then tap Done. Only then does it mark the order. You see your strokes next to the right order, with numbered strokes. Strokes you wrote out of order show in red on both, with a line like "Your stroke 1 is stroke 17". "Watch it written" plays the right order. Strokes that are missing, joined or extra, and strokes drawn backwards, are noted too.
- **"Show it written"** shows the whole character in the box at any time. The word then comes back soon.
- Grading is the same as 0.8.0: one stroke out of order caps the word at "close", two or more at "again", looking first is "again". Marking logic is `markCharacter` in `src/writing.js`.
- **Reading is reading characters.** Only the characters show until you tap Check. Then you see the sound, the meaning, the phrase with the word highlighted, and her recording.
- **Reading starts with single words.** A phrase's reading card shows one of its words (moving through them) until its reading stage reaches 3. After that it shows the whole sentence. In Reading and Writing practice, phrases that haven't been practised yet come shortest first.
- Tests: 95 unit tests, 79 browser checks (one still fails on main too: "Today shows what she heard").

## 0.8.0 (19 December 2026)

Noah's requests of 19 Dec: vocab mistakes, and handwriting.

- **Writing is one word at a time**, one character at a time in a big box with a 米 guide grid. A sentence card asks for one of its words (shown as boxes in the sentence, with its sound and meaning) and moves on to the next word on later reviews. Sentence particles are skipped. Your own notebook words are split the same way.
- **Stroke order is checked**, stroke by stroke (Hanzi Writer 3.7.3, MIT, vendored as `vendor/hanzi-writer.js`). A stroke drawn before its turn is called out: "Wrong order: that's stroke 6. Stroke 1 comes first", with the right stroke flashed. A repeated stroke and a stroke drawn backwards get their own messages. After three misses on one stroke it shows the stroke. "Show me" plays the whole order.
- **Grading:** first time is tracing over the outline, later from memory. One stroke out of order caps the card at "close" (comes back sooner); two or more, or using "Show me", is "again". Too many misses is "again".
- **Stroke data for all 650 characters the app uses** in `vendor/hanzi/` (from hanzi-writer-data, Arphic Public Licence). 23 Cantonese-only characters it lacks (佢 咗 哋 喺 嘅 嚟 冇 啲 ...) are built by joining parts of other characters (`tools/strokes/build.py`): stroke order right, shapes approximate. Any character with no data falls back to free drawing and a self-check.
- **Vocab mistakes fixed.** Sentences were split into words wrongly in 60 places, because Noah's notebook phrases (個鐘, 我諗, 嚟咗, 邊個嘅) were used as words and the split was greedy: 等咗一個鐘頭 was 一|個鐘|頭, 我諗吓 was 我諗|吓, 一齊 was 一|齊, 垃圾 was 垃|圾. Now: fewest words, no orphan characters, notebook phrases not used for splitting, about 80 everyday words added (一齊, 冬天, 埋單, 地鐵站, 快樂 ...). Set phrases (唔好意思, 恭喜發財, 拜拜) are no longer cut up for word-order building. Same rule in the app (`tileSentence`) for her corrected sentences.
- **Word meanings fixed:** a word with two readings now has its own meaning per reading (呢 ne1 in 你呢? was "this"; 行 hong4 in 做邊行 was "walk"). 得, 到, 啲, 咁, 吓 and 住 now cover their after-a-verb uses. Every word tile has a meaning. Meanings start lower case.
- Valerie's "Word meanings to check" uses the same per-reading entries.
- Tests: 91 unit tests (10 new), 77 browser checks (3 new). One browser check ("Today shows what she heard") fails on 0.7.0 too; see KNOWN_ISSUES.

## 0.7.0 (17 December 2026)

Noah's request: the textbook spelling (Jyutping) slowed him down.

- **Noah's own spelling replaces Jyutping on his side, everywhere:** phrase cards, Daily 15, topics, Vocab tiles and word breakdowns, his word list, Cantonese interface labels, and the per-syllable tone notes. No tone numbers: the pitch line above each syllable shows the tone. There is no switch back, at his request.
- **The spelling is his, syllable by syllable** (`src/spelling.js`, 334 syllables): 190 chosen by him in a spelling tool on 17 Dec, the rest from his notebook or from the patterns in his choices (c → ts, z → z, n → l, starting ng dropped, aai → ie...). Syllables added later are spelt by the same patterns. Change any spelling by editing the list; nothing per user is stored, so no progress moves.
- **Typing exercises** take his spelling, with any spacing and no tones. Typed Jyutping still counts. The diff shows which syllable was wrong, in his spelling. Tones are judged when speaking, not typing.
- **Valerie's side is unchanged:** she still sees and corrects Jyutping, which stays the stored form for tone checks and her corrections.
- Tests: 81 unit tests (6 new), 74 browser checks.

## 0.5.0 (17 December 2026)## 0.6.0 (17 December 2026)

Noah's requests of 17 Dec: recording, and Valerie's side.

- **Recording stops by itself** about 1.5 seconds after you stop talking (Daily 15, her recordings, the one-syllable retry at 0.7 s). Tapping still stops it straight away. Dialogues and the six-tone set wait 3 seconds, since pauses are part of them. If nothing is said it gives up after 7 seconds (10 for dialogues). It learns the room's background noise as it goes, so it should cope with a TV on; untested on real phones. Logic in `src/silence.js`.
- **Her side: "Noah will try to say this to you today"** leads her page, with a reminder not to prompt him. Her page now checks for updates every 2 minutes while open, so a phrase he picks after she opened the app still appears.
- **Her side: "New for Noah today"** lists every phrase he met for the first time today (and yesterday's, folded away), so she can use them with him at home. His app records the day he first meets each phrase.
- **Her verdict feeds his practice.** On today's phrase and every new phrase she can tap Right, Nearly or Not right, with an optional note. On his phone: Right counts as a real-life speaking answer, Nearly as "close" (back a bit sooner), Not right puts it in Struggling without lowering anything. The same rules as his own "Did she understand?" for the phrase of the day. Each verdict counts once, even across two phones; if he already answered "Did she understand?" himself, her Right isn't counted twice. His Today page gets a "Valerie heard you" card with her verdicts and notes from the last week.
- **She isn't asked to check things twice:**
  - A phrase she has approved but not yet recorded now says "Record only" on her list, and its page no longer asks "Is this how you would say it?" (a "Change it" link stays).
  - His notebook words that are also course phrases (11 of them) no longer appear separately on her list; her recording and approval of the course phrase count for both.
  - "Word meanings to check" skips a word she has already approved as a phrase of its own (e.g. 睇, 聽).
- **Needs `supabase/schema.sql` run again** (new `learnt_items` and `heard_checks` tables). Until then everything works on each phone and waits to be shared.
- No stored progress is changed or reset.
- Tests: 75 unit tests (7 new), 74 browser checks (12 new).


Fixes from the full app audit, approved by Noah on 17 Dec.

- **Daily reviews are one card per phrase** that takes turns between hearing it (once Valerie has recorded it) and saying it. Before, each phrase became up to five separate review cards (listening, speaking, reading, typing, writing), so reviews piled up and auto-balance cut new phrases to about one a day. A year-long simulation with the real session code gave 31 phrases met in the first month before and about 136 now. The card's schedule is the phrase's speaking state; a right answer lifts the bar of the skill actually used to the card's stage, and leaves the other skill's bar alone.
- **Reading, typing and writing are optional practice** under "Practise one thing", on their own schedules. They never add to Daily 15 and never introduce new phrases. Their bars still fill.
- **"Still know it?" for words he already knew.** Notebook words, and syllabus phrases linked to them, come up as a quick check instead of a lesson. Yes passes straight away (the first yes jumps to stage 4, next check in about 16 days). No puts the word into normal practice from then on: it's shown again and practised later in the session. Quick checks don't slow new phrases.
- **Tone check:** "close" now moves a phrase up, more slowly (back after half the usual gap) and it stays in Struggling until the tone is right. "Couldn't hear you" and practice without a microphone are no longer graded: history only, the card stays due.
- **Valerie can fix things, and her version wins:**
  - **Word orders:** "Not natural" now asks how she'd say it, with an optional note. If her version uses the same words, it becomes an accepted order for that sentence. If it uses other words, it becomes her correction of the sentence itself. He sees her fix and note when he builds the rejected order.
  - **Word meanings:** a new "Word meanings to check" card (Right / Fix with a note). Her meaning and note show when he taps a word.
  - **Sentences and his notebook words:** as before, from her recording list (characters, Jyutping, English, note). New: if she gives characters without Jyutping, the Jyutping is read from the syllabus's own word readings so it always matches; pattern example sentences can be corrected too.
- **Smaller fixes:** the "Say it" prompt no longer shows a usage note before you answer (107 notes contained the answer's characters); the note shows after. Pop-up messages moved to the top so they don't cover the level card. Vocab brings in fewer new sentences when many reviews are waiting (5, then 3, then 1). Practising a pattern in Vocab no longer opens the patterns topic early. A failed save to the phone now shows a red warning instead of failing silently.
- **Needs `supabase/schema.sql` run again** (word orders gain `fix_text`, `note` and a 'native' source). Until then her word-order fixes wait on her phone.
- No stored progress is changed or reset. Existing speaking states become the cards; existing reading, typing and writing progress carries on in optional practice; all bars keep their high-water marks.
- Tests: 68 unit tests (5 new, 4 rewritten), 62 browser checks (6 new; the reload check now compares what was learnt instead of a rounded bar).

## 0.4.0 (17 December 2026)

Level rework, approved by Noah on 17 Dec. Plan and sources: LEVEL_PLAN.md.

- **Levels are now a word-frequency ladder towards 98% coverage.** Cumulative words: Copper 400, Bronze 1,200, Silver 2,500, Gold 5,000, Platinum 9,000, plus about 3,050 set phrases and 150 sentence patterns in all. Each tier in the syllabus now records its planned size, coverage target and the basis for that figure.
- **Tier bars count against the planned tier size** (or the items written, if more). Writing new content for a tier can no longer make its bar drop or stall at its old high-water mark. A consequence: no tier can be completed before its content is written.
- **Topic moves** (ids unchanged, progress unaffected): Sentence particles (t14) to Copper; Talking about what happened (t17) and Home and chores (t20) to Bronze.
- **Six new Copper topics, 159 items**, from the most frequent words in real Hong Kong conversation (HKCanCor) that the course and Noah's notebook didn't yet cover: Little words that hold talk together (t38), Counting words (t39), Asking anything (t40), Everyday doing words (t41), When things happen (t42), Describing things (t43). Each word is taught inside a short sentence; items carry a new `focus_word` field naming the headword. Six interface words (ui-034 to ui-039) name the new topics. All are drafts for Valerie.
- **New learning order:** the new topics sit between the existing Copper topics (Asking anything after Keeping a conversation going, and so on). Order now comes from `TOPIC_ORDER` in `tools/syllabus/content_core.py`.
- **A topic you've practised in never disappears** if a reordered syllabus puts a new topic before it. Words seeded as already known from the notebook import don't reveal later topics.
- **18 new outline topics** (t44 to t61) mark where Bronze to Platinum content will go: clothes, the body, hobbies, colours and sizes, renting, travel, money, food in depth, news, feelings, technology, idioms, written Chinese read aloud, Hong Kong history and culture, and a Core words strand per tier.
- **New Vocab section** (its own tab), approved by Noah on 17 Dec:
  - **Build the sentence:** the English is shown; tap Cantonese word tiles (characters and Jyutping) into order. One or two decoy words are mixed in. After checking, each tile is marked right, wrong place, or "doesn't belong", and anything missing is named.
  - **Every natural word order counts.** Each sentence carries its accepted orders: the usual one plus drafted alternatives (18 so far). An order he builds that isn't listed is **saved for Valerie and never marked wrong** (it counts as "close": back tomorrow, no stage lost). Other right orders are shown after each answer.
  - **Valerie's side** gets a "Word orders to check" card: course-suggested alternatives and his new orders, each with Natural / Not natural. Her yes makes it right for him; her no removes it.
  - **Sentence patterns** (new Copper topic t62, 9 patterns, 24 example sentences): 咗…未, 有冇 + verb, verb + 先, topic first, time before the verb, 比, verb + 得, verb + 緊, verb + 過. Each comes back with a different example sentence each time. Open from the start in Vocab.
  - **Say it another way** (9 sentences with a second wording), **same word, new sentence**, **guess from context** (a sentence with exactly one word you haven't met; logged, no progress change), and **tap a word** on every answer screen for its meaning and up to three other sentences using it (a 396-word glossary, drafts for Valerie).
  - Own spaced-repetition state per sentence under a new skill, `vocab`, with its own level bar on the Vocab page. It is kept out of Daily 15 and the five skill bars, so it adds nothing to the daily review load.
  - **Needs `supabase/schema.sql` run again** (adds 'vocab' to the progress table and a `word_orders` table). Until then Vocab answers and word orders wait on the phone and sync afterwards; nothing else is held up.
- Syllabus content version 0.3.0: 491 items, 63 topics; items carry `tiles`, `orders`, `focus_word`, and where relevant `examples` and `other_ways`; a top-level `glossary`. Coverage scripts in the project files (`syllabus/research/`).
- Tests: 63 unit tests (15 new, 3 updated), 56 browser checks (13 new).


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
