# Design system

*Last updated: 16 December 2026 (0.2.0, warm parchment).* Tokens live at the top of `styles.css`. Artwork lives in `art/`.

## Character

Warm parchment, from Noah's reference mock-up (16 Dec 2026): an old printed page with Hong Kong and Chinese touches. Cream paper, cinnabar red for the main action, jade green for sound (Play, record, your pitch line), gold for trim. Decoration stays at the edges and behind content, never over text. No mascots, confetti or streak flames. Always light: the app does not follow the phone's dark mode.

## Colour

| Token | Value | Use |
|---|---|---|
| `--paper` / `--paper-deep` | #f4e8cf / #ecdcba | Page background (with soft radial light), chips, ghost buttons |
| `--card` / `--field` | #fbf4e4 / #fffaf0 | Cards; inputs, charts, options |
| `--ink` / `--muted` | #2b1d12 / #74604a | Text, secondary text |
| `--line` / `--trim` | #dcc69c / #c9a35b | Borders; gold trim, corners, focus on inputs |
| `--accent` / `--accent-deep` | #b3301e / #8e2214 | Primary buttons, active tab, hero headings; eyebrows and section titles |
| `--jade` / `--jade-deep` / `--jade-soft` | #1f5e3b / #154a2d / #e1e8cf | Play, record, links, toggles on, "your" pitch line, toasts |
| `--her` | #c0392b | Her voice: tone glyphs, her pitch line, recording state |
| Tier colours | copper #b4693e, bronze #8e6b3a, silver #8a939b, gold #c09528, platinum #5b8a97 | Tier chips and bars only |

## Type

- English UI: system sans, 16 px base.
- Headings and prompts: serif (`Iowan Old Style`, Palatino, `Noto Serif`, Georgia). Android shows Noto Serif.
- Chinese body text: `PingFang HK`, `Noto Sans HK`… Large Chinese (phrase cards, lists, her list) uses Song style: `Noto Serif HK`, `Noto Serif CJK TC`, `Songti TC`, falling back to sans. Always `lang="zh-HK"`.
- Jyutping: a small pitch line above each syllable in the "her" colour.

## Components

- **Card**: 14 px radius, line border plus an inner gold hairline, gold fretwork (hui wen) corners.
- **Primary button**: red gradient pill with a gold cloud curl at each end (`art/curl.svg`), 48 px high.
- **Play button** (`btn-round`): jade gradient pill. Small play buttons (`.i-play`) are pale jade.
- **Secondary**: gold outline pill. **Ghost** (Slower, Slowest): parchment pill.
- **Record button**: 88 px jade circle with a gold ring; red while recording, with a level ring.
- **Pitch chart**: on a pale field; her line thick and soft red, yours thin jade, dashed centre line.
- **Tier bar**: 8 px recessed track, fill in tier colour.
- **Tab bar**: parchment with a double gold rule on top; active tab red on pale red.
- **Toast**: jade pill with a gold ring.

## Artwork (`art/`, all SVG, about 9 KB together)

- `landscape.svg`: misty hills and a pagoda, fixed along the bottom of every screen at 60% opacity, behind content.
- `cloud.svg`: gold cloud scroll at the top right of every screen.
- `plum.svg`: plum blossom branch on hero cards and her record card.
- `bamboo.svg`: on her side's hero card.
- `dragon.svg`: red line dragon on the sign-in screen only.
- `corner-*.svg`, `curl.svg`: card corners and button ends.

## Sound (`src/sfx.js`)

Synthesised with Web Audio, pentatonic bell tones, no files. Tap (buttons), good (right or "perfect"), close, complete (session end), tierUp. No sound for a miss. Silent while her recording plays or the mic records; switch off under You. Light vibration on Android where allowed.

## Rules

- No counters ("5 of 12"), streaks or scores visible to the learner. Time progress in a session is a thin bar, not a number.
- Touch targets at least 44 px. Every icon-only button has an `aria-label`. Decoration is CSS-only, so screen readers skip it.
- Motion: short rise-in for exercise cards, bar fills ease in; all disabled with `prefers-reduced-motion`.

## App icon (0.3.1)

Noah's artwork (1254 px square, 粵 speech bubble, bauhinia, skyline, gold border). Files in `icons/`: `icon-192.png` and `icon-512.png` (rounded shape, transparent corners), `icon-maskable-512.png` (whole badge centred on cream, flower tip inside the 40% safe circle), `apple-touch-icon.png` (180 px, cream corners, iOS rounds it), `favicon-48.png`. All are 256-colour PNGs. To regenerate from a new source: crop to the gold border, flood-fill the white background from the corners to alpha, then export the sizes above.
