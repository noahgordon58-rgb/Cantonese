# Known issues and limitations

*Last updated: 17 December 2026 (0.5.0)*

## From the 17 Dec audit (open)

- **Progress is kept in localStorage**, rewritten on every answer. Its limit (about 5 MB) will be reached at around Silver size. Move to IndexedDB before Silver content lands (Noah: later). A failed save now shows a warning.
- **Valerie can't record everything** (about 12,000 clips at Platinum; about 5 minutes a day planned). A clearly marked computer voice for unrecorded phrases is being priced and tested.
- **Pacing:** even with one card per phrase, Daily 15 brings in about 3 to 6 new phrases a day (simulated). Written content (about 370 open phrases) runs out after about three months at that pace.
- **Her fix that changes a sentence** doesn't change its recording; she should re-record it.
- **Her characters without Jyutping:** Jyutping is guessed from the syllabus's readings; a character the syllabus doesn't have leaves the old Jyutping in place.


## Not yet verified

- **0.6.0 needs `supabase/schema.sql` run again** (`learnt_items`, `heard_checks`). Until then "New for Noah today" and her verdicts stay on the phone that made them.
- **Auto-stop recording is untested on real phones.** Thresholds are set on synthetic audio. If it cuts him off mid-phrase or waits too long, the silence time is one number per screen (`autoStop` in `src/views/exercises.js` and `native.js`).
- **"New today" starts from 0.6.0:** phrases he met before this version don't appear there.

- **Level coverage figures for Gold and Platinum are estimates.** No published study gives Cantonese coverage figures; Copper and Bronze are measured on HKCanCor, a small late-1990s corpus (about 150,000 words). See LEVEL_PLAN.md.
- **159 new Copper items (t38 to t43) and 6 interface words are drafts** for Valerie. Three carry questions (後尾 tone, 支/枝筆, 傻瓜).
- **Vocab needs `supabase/schema.sql` run again** ('vocab' skill and the `word_orders` table). Until then his Vocab answers and new word orders stay on his phone and Valerie can't see them; they sync once it's run.
- **Vocab word tiles** come from a longest-match split against a 396-word glossary; some splits are a judgement call (好唔好 shows as 好 + 唔好). Glosses and the 18 drafted word-order alternatives need Valerie's check. Sentences with English words, "/" or "..." can't be built. His notebook words aren't in Vocab yet.
- **Tiers can't be completed until their content is written** (bars count against planned size). Copper has 298 of 665 planned items.

- **Not tried on the real phones** (Noah's Android, her iPhone) or against the real Supabase project. The database rules (`schema.sql`) have not been run on Supabase yet; the browser test uses a stand-in that mimics them.
- **Supabase dashboard steps in README** are written from current documentation and memory of the dashboard; menu names may differ slightly.
- **Tone thresholds** (perfect below 1.5 semitones, close below 3.0) are set from synthetic voices. Real voices, background noise and phone microphones will behave differently. Tune after a week of use.

- **Feedback sounds and vibration** have only been checked for errors in headless Chrome, which has no speakers. Their volume and feel on real phones are untested. iPhone does not support vibration, so her side gets sounds only. On iPhone, sounds follow the silent switch.
- **Serif Chinese** (Song style) for large characters uses fonts already on the phone. If a phone has none, it falls back to the normal sans-serif Chinese font.

- **Per-syllable tone feedback is untested on real voices** and only tested on synthetic ones. Syllable boundaries are estimates where syllables run together (m, n, ng, l, j, w or vowel starts); expect some wrong ✗ marks until thresholds are tuned. Judged against textbook tone shapes, not her exact pitch; it can't tell changed tones (變調) apart from mistakes unless her Jyutping records them. Particles are not marked. Pitch only: it can't check consonants or vowels (no paid speech recognition, by budget).
- **"Hear her part"** needs her recording decoded on his phone. If that fails (older format mismatch), the whole recording plays instead.
- **Phrase of the day on her side needs `supabase/schema.sql` run again** (new `phrase_of_day` table). Until then his side works, keeps the day's phrase on his phone, and says it isn't shared yet.
- **Interface words (33)** are drafts awaiting Valerie: especially 撈埋 (lou1 or lou4? natural for "Mix"?) and 生字 (saang1 or sang1?). They appear on her recording list with a Question badge.
- **Labels in Cantonese** use press-and-hold for English. On some Android browsers a long press on a link may still briefly show the browser's own menu.
- **Listening tiles** need one character per syllable; phrases with English loans or "..." patterns fall back to choice or typing.

## Writing and vocab (0.8.0)

- Stroke order follows the hanzi-writer-data set (Make Me a Hanzi), which uses mainland Chinese stroke order. Hong Kong's standard differs for a small number of characters (for example where a vertical comes before a horizontal). Valerie should flag any she writes differently; there is no in-app way to correct a stroke order yet.
- 23 Cantonese-only characters (佢 咗 哋 喺 嘅 嚟 冇 啲 喎 㗎 ...) were built from parts of other characters: the stroke order is right but the outline shapes are approximate (the 口 side can look small). 攰 is the roughest.
- Not tried on a real phone with a finger yet; the stroke matching was tested with drawn medians in the browser test.
- New characters added to the syllabus need `tools/strokes/build.py` run again, or they fall back to free drawing.
- Word meanings are still Claude's drafts until Valerie checks them. 好高興識到你 (Nice to meet you) may be better as 好高興認識你: left for her to judge.
- Noah's notebook has two entries with no characters: "Show" and "Almost" (sound-alike "Zao", possibly 就快 or 就嚟). Ask Noah or Valerie.
- Browser check "Today shows what she heard, with her note" fails on 0.7.0 as well as 0.8.0; not investigated in this release.

## Limitations by design (for now)

- "Were the sounds right?" in speaking is self-marked. The app checks tones only.
- Reading is self-marked. Writing checks each stroke and its order (0.8.0); characters with no stroke data fall back to self-marking.
- Level tones (1, 3, 6) are compared by shape only until the app has heard five recordings from each voice.
- Culture notes from the syllabus are not shown yet: each needs her approval and there is no approval screen for them yet.
- Listening needs her recordings; until then that bar can't move.
- Tier bars move slowly by design: a phrase counts fully only after surviving about a month. Early sessions show small movements.
- Her recording list shows topics in order and opens the next one when the current one is fully recorded and approved.
- Autoplay of her recording at the start of an exercise may be blocked on iPhone; the Play button always works.

## Technical

- Raw audio capture uses `ScriptProcessorNode`, which browsers mark as deprecated but still support everywhere we target. Replace with an `AudioWorklet` if a browser drops it.
- Recordings made in Chrome are webm/opus; on iPhone, mp4/AAC. Her iPhone recordings play on Android. Recordings made in desktop Chrome may not play on an older iPhone (iOS below 17); this only matters if she records from a computer.
- The fake-microphone test loops a 1.8 s clip, so a recording can contain the clip twice; one textbook comparison in the test reads "different" for that reason. Not a bug in the app.
- If Supabase pauses the project after a week of no use, the app shows a sync error until it is resumed in the dashboard. Answers given meanwhile stay safe on the phone.

- `content/starter-words.json` (Noah's notebook words and sound-alikes) is in the public repository, because the app has to load it from GitHub Pages. It holds vocabulary only, no recordings or personal details.
