# Level plan: Copper to Platinum (98% coverage)

*Approved by Noah, 17 December 2026. Shared plan document: https://claude.ai/artifact/6C65VMKxjTgpc5M5LyLER9*

## Levels

| Level | Words (total) | New words | Set phrases (new) | Patterns (new) | Coverage of everyday speech | Basis |
|---|---|---|---|---|---|---|
| Copper | 400 | 400 | 250 | 15 | about 80% | measured |
| Bronze | 1,200 | 800 | 400 | 25 | about 88% | measured |
| Silver | 2,500 | 1,300 | 600 | 35 | about 93 to 95% | partly measured |
| Gold | 5,000 | 2,500 | 800 | 40 | about 97% | estimate |
| Platinum | 9,000 | 4,000 | 1,000 | 35 | about 98% | estimate |

Phrase and pattern numbers are judgement, not research. The tiers in `tools/syllabus/content.py` carry these figures; the app counts tier bars against `plan_items`.

## How Cantonese is taught (baseline; Valerie overrides)

- Pronunciation, romanisation and tones from the start (CUHK course outlines; Durham uses Jyutping from step 1).
- Beginners: greetings, self and family, numbers, money and shopping, time, food, daily routine; grammar 係/喺, 唔, questions, aspect 咗/過/緊/未, classifiers, 有/冇, comparatives, 都 (Durham summary of contents).
- Elementary: jobs, phone, directions and transport, housing, body and doctor, question words, linking clauses.
- Routledge *Colloquial Cantonese* (Bourgerie, Tong and James 2015): 15 units in a similar order.
- CUHK Yale-China full-time programme: about 400 new words per level for three levels, then 500 to 700 per term at Advanced (news, formal speech, social issues). Certificate about 330 hours; Advanced Diploma about 759.
- Common textbooks: Baker and Ho *Complete Cantonese*; *Colloquial Cantonese*; Hung *Talk to Me in Cantonese*; Matthews and Yip grammars (BYU Cantonese Language Association list).

## Coverage research

- English conversation: about 3,000 word families plus proper nouns for over 95%; 6,000 to 7,000 for about 98% (Nation 2006). 95% is a reasonable listening threshold; 98% better (van Zeeland and Schmitt 2012/13).
- Formulaic sequences are about 58.6% of spoken English (Erman and Warren 2000), so items stay phrase-based.
- English CEFR: A2 1,500 to 2,500 words, B1 2,750 to 3,250, C2 4,500 to 5,000 of the top 5,000 (Milton and Alexiou 2009).
- Mandarin HSK 3.0 (2021): 2,245 words at level 3, 5,456 at level 6, 11,092 at levels 7 to 9. Chinese word lists count compounds separately, so counts run higher than English word families.
- **No published study gives Cantonese 95% or 98% coverage figures.** Cifu (Lai, Winterstein and Tang, LREC 2020) has about 51,800 entries but its adult spoken part is only about 330,000 tokens.

## What we measured (HKCanCor, via PyCantonese 5.0)

Names and interjections excluded; variants such as 哩/呢 merged. Ranked on half the conversations, measured on the other half, 20 random splits:

| Most common words known | Coverage |
|---|---|
| 250 | 78% |
| 500 | 84% |
| 1,000 | 88% |
| 2,000 | 91% |
| 3,000 | 93% |
| 4,000 | 94% |

Above about 2,000 words this understates real coverage (half-corpus too small). Ranking on the whole corpus overstates it (95% at about 2,100 words; 98% at about 3,900). Before 0.4.0 the syllabus covered about 360 distinct words; with Noah's notebook words, about 67% of running words. Scripts: project files `syllabus/research/`.

## Building content

- Frequency order (Cifu adult spoken, cross-checked with HKCanCor), filtered for family use; each word inside a natural sentence (`focus_word`), in a topic or the tier's Core words strand.
- Batches of about 200, written ahead of the learner. Valerie checks everything; her version wins.
- Cifu is GPL v3: use it to rank words, don't ship the file.
- HKCanCor is late-1990s speech: Valerie flags dated words.
- Idea, not built: measure Noah's real coverage on transcripts of Valerie's monthly unscripted recordings.

## Sources

- Nation 2006, How large a vocabulary is needed for reading and listening? https://www.wgtn.ac.nz/__data/assets/pdf_file/0018/1626120/2006-How-large-a-vocab.pdf
- van Zeeland and Schmitt replication note: https://www.cambridge.org/core/product/1D217A56A2E0056E67802A6A8360FDDE/core-reader
- Erman and Warren 2000 (as cited): https://www.zurnalai.vu.lt/taikomojikalbotyra/article/download/17505/16674
- Milton and Alexiou: https://www.enl.auth.gr/gala/14th/Papers/English%20papers/Milton&Alexiou.pdf
- HSK: https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi
- Cifu: https://aclanthology.org/2020.lrec-1.375 and https://github.com/gwinterstein/Cifu
- CUHK curriculum: https://www.cuhk.edu.hk/clc/curriculum_can.pdf ; course outline: https://vse.apru.org/wp-content/uploads/2024/10/Course-Outline_CLCC1703.pdf
- Durham: https://www.durham.ac.uk/media/durham-university/research-/research-centres/centre-for-foreign-language-study/Cantonese-Chinese-language-courses-summary-of-contents.pdf
- Routledge Colloquial Cantonese: https://www.routledge.com/Colloquial-Cantonese-The-Complete-Course-for-Beginners/Bourgerie-Tong-James/p/book/9781138958227
- BYU textbook list: https://cantoneselanguageassociation.byu.edu/texts
