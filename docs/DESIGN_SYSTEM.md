# Design system

*Last updated: 15 December 2026.* Tokens live at the top of `styles.css`.

## Character

Warm, calm and bookish rather than gamified. Paper-coloured background, one jade accent, a vermilion for "her voice" (a nod to Hong Kong signage). No mascots, confetti or streak flames.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | #f5efe4 | #15130f | Page background |
| `--card` | #fffdf8 | #1f1c17 | Cards |
| `--ink` | #1f1a14 | #f2ece1 | Text |
| `--muted` | #6b6258 | #a79e91 | Secondary text |
| `--line` | #e4dbcb | #36312a | Borders, dividers |
| `--accent` | #0e6b5c | #3fb29b | Primary actions, "your" pitch line |
| `--her` | #c8432a | #ef7a5f | Her voice: tone glyphs, her pitch line, recording state |
| Tier colours | copper #b4693e, bronze #8e6b3a, silver #8a939b, gold #c09528, platinum #5b8a97 | same | Tier chips and bars only |

## Type

- English UI: system sans (`ui-sans-serif, system-ui…`), 16 px base.
- Headings and prompts: a serif (`Iowan Old Style`, Palatino, Georgia) for a calm, printed feel.
- Chinese: `PingFang HK`, `Noto Sans HK`, `Noto Sans CJK TC`… with `lang="zh-HK"` so phones pick Hong Kong glyph forms.
- Jyutping: each syllable has a small pitch line above it showing its tone (Chao contour), in the "her" colour.

## Components

- **Card**: 18 px radius, 1 px line border, soft shadow in light mode only.
- **Buttons**: pill shape, 48 px minimum height. Primary (filled jade), secondary (outline), ghost (paper fill, for audio), link.
- **Record button**: 88 px circle, turns vermilion while recording, with a ring that grows with your voice level.
- **Pitch chart**: her line thick and soft, yours thin and solid, dashed centre line.
- **Tier bar**: skill name, tier chip in tier colour, bar with a gradient of that tier.
- **Bottom tab bar**: frosted, safe-area aware.

## Rules

- No counters ("5 of 12"), streaks or scores visible to the learner. Time progress in a session is a thin bar, not a number.
- Touch targets at least 44 px. Every icon-only button has an `aria-label`.
- Motion: short rise-in for exercise cards, bar fills ease in; all disabled with `prefers-reduced-motion`.
- Dark mode follows the phone setting.
