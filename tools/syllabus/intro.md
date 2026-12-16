# Cantonese syllabus, version 0.1 (draft)

*Written 14 December 2026. Status: draft. Nothing here is approved by a native speaker yet.*

Hong Kong Cantonese, traditional characters, Jyutping. Everyday conversation with family first; niche topics much later. This file is the readable version of `syllabus.json`, which the app will load. The recording list for her is `recording_list.csv`.

## How it is organised

- **5 tiers, 37 topics, 282 items.** Copper (≈ pre-A1 to A1), Bronze (≈ A1 to A2), Silver (≈ A2 to B1), Gold (≈ B1 to B2), Platinum (B2 and above). The CEFR mapping is loose: CEFR describes abilities, not Cantonese content, so each topic states its own "can do" lines in plain English. These are what the app shows after a session.
- **Copper and Bronze (topics 1 to 16) are fully written**, with every phrase. Silver, Gold and Platinum (topics 17 to 37) are **outlines**: can-do goals, a real-life scenario and 1 to 7 key phrases each, to be filled in before you reach them.
- **Topic 1 (greetings and "have you eaten?") is the most detailed**: 39 items, 3 short dialogues, tone pairs to drill, culture notes, and casual pronunciation for every item where it differs.
- Each item has: characters, standard Jyutping, casual Hong Kong pronunciation where it differs (n→l, dropped ng), English, literal meaning where useful, a usage note, and a ❓ question for her where I'm not sure it's natural.
- Each item has empty slots for: her corrections (which always override the draft), her recordings, and **your own sound-alike**, which you write after hearing her.

## Why this order

The ordering is my judgement of everyday usefulness for your situation: living with her, meeting her family, then living in Hong Kong. Corpus data supports some of the choices; much of it is plain judgement, and I've said which below.

1. **Chunks before grammar.** Copper teaches whole phrases you can use straight away (食咗飯未呀？, 我走先喇) rather than building sentences from rules. This follows research on formulaic language: much of native speech is made of prefabricated chunks (Wray, 2002, *Formulaic Language and the Lexicon*, Cambridge University Press).
2. **Particles early.** In corpora of spontaneous Hong Kong Cantonese, the most frequent words are function words and sentence-final particles: 係, 啊, 我, 你, 佢, 呢, 嘅, 喇 and 㗎 all appear near the top ([Li, Badrulhisham & Alderete, *Word and sound frequency in Cantonese*](https://www.sfu.ca/~alderete/pubs/liEtal2020_cantfreq.pdf), using HKCanCor and HKCAC). So particles appear from topic 1, and topic 14 makes them explicit.
3. **Vocabulary size targets.** For English, about 6,000 to 7,000 word families are needed to understand 98% of unscripted speech ([Nation, 2006](https://www.wgtn.ac.nz/__data/assets/pdf_file/0018/1626120/2006-How-large-a-vocab.pdf)); see also [Adolphs & Schmitt, 2003](https://dialnet.unirioja.es/metricas/documentos/ARTREV/752394). I found no equivalent study for Cantonese, so treat this only as a sense of scale: Copper and Bronze are about 200 items, and Platinum-level listening needs thousands of words.
4. **Frequency checking for later tiers.** When the Silver to Platinum outlines are filled in, word choice should be checked against [Cifu, a frequency lexicon of Hong Kong Cantonese](https://preview.aclanthology.org/fix_video/2020.lrec-1.375.pdf) (Lai & Winterstein, LREC 2020, about 52,000 entries with Jyutping, open source).
5. **Can-do framing** follows the CEFR approach of describing what a learner can do ([CEFR Companion Volume, Council of Europe](https://rm.coe.int/16809ea0d4)). The can-do lines in this syllabus are my own, written for Cantonese family life; they are not quoted CEFR descriptors.
6. **Judgement calls (no source):** family meal before restaurants; repair phrases ("say that again") in Copper because they let her keep talking to you in Cantonese; wedding topic placed in Silver on difficulty, but it can move earlier if the wedding is soon.

## Accuracy: what has and hasn't been checked

- **Jyutping:** every item was checked character by character against PyCantonese's dictionary data (rime-cantonese). 79 differences came up; I reviewed every one. They are all colloquial readings the dictionary doesn't pick by default (e.g. 平 peng4 "cheap", 袋 doi2 "bag", 喂 wai2 on the phone), particle tones, or the dictionary choosing the wrong reading of a character (行 hong6). I changed nothing as a result, but this is my judgement, not a native check. The full list is in `jyutping_check.txt`.
- **Naturalness:** not verified. Every phrase is a draft until she approves it. 36 items have a specific ❓ question for her; all particle items are flagged because particle tone and length vary between speakers.
- **Culture notes:** all need her approval before the app shows them.

## How the content works in the app

- **Her side:** each item appears as a request: listen to the draft, record it at natural speed (Copper items: also once clearly), and either approve the wording or correct it. Her correction replaces the draft everywhere.
- **Slow playback:** she records only at natural speed; the app slows it down without changing pitch, so the speed ladder and shadowing need no extra recordings.
- **Your side:** once her recording exists, you hear it and write your sound-alike.
- **Monthly listening check:** she records 3 unscripted 1 to 2 minute chats per tier (in the recording list).
- **Dialogues:** she can record all parts, or her family can do their own lines, which would be far better listening practice.
- **Reading and typing:** an item's characters unlock for reading only after you can say it; typing follows reading; handwriting is a separate later track.
- **Progress safety:** every topic and item has a permanent id (`t01-005`). Progress is stored against ids, ids are never reused or renumbered, and removed content is marked retired rather than deleted. This is what keeps your progress intact across app updates.

## What she needs to do first

Record and check **topic 1 only** (39 items, 3 dialogues, the six-tone set): priority 1 rows in `recording_list.csv` for topic t01. That's enough for the first app version. The rest of Copper follows the same way.
