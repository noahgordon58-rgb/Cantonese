# Decision log

Newest first. "Noah" = owner decision. "Claude" = routine decision made during development, open to change.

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
