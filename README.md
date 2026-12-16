# Cantonese

An installable web app (PWA) for learning Hong Kong Cantonese as it is really spoken: natural speed, colloquial, taught through a native speaker's own voice.

Version 0.1.0 (15 December 2026). First working version. See `docs/FEATURES.md` for exactly what is built and tested.

There are two sides to the app:

- **Learner (Noah, Android).** Daily 15 mixed review, targeted practice by skill or topic, tone feedback on speaking, your own words with your own sound-alikes, and a tier bar for each skill.
- **Native speaker (iPhone).** A list of phrases to record at natural speed (and clearly, for Copper), approve or correct the wording, and add notes. Her corrections always override the draft content.

No build step, no framework. Plain HTML, CSS and JavaScript modules, plus the Supabase client library (vendored in `vendor/`).

## Setting it up (about 20 minutes)

You need two free accounts: **GitHub** (hosts the app) and **Supabase** (sign-in, progress sync, her recordings). No payment details are needed for either.

### 1. Supabase project

1. Sign up at https://supabase.com and create a new project. Any name; choose the London region (or the closest to you). Save the database password somewhere safe; the app doesn't need it.
2. When the project is ready, open **SQL Editor > New query**.
3. Paste the whole of `supabase/schema.sql`. Near the bottom, replace `LEARNER_EMAIL_HERE`, `NATIVE_EMAIL_HERE` and `HER_NAME_HERE` with the two email addresses you'll sign in with and her name. Press **Run**. It should say "Success. No rows returned".

   **Updating from an earlier version?** Run the whole file again (with your emails filled in): it only adds what is missing and keeps all data. Version 0.3.0 needs this for the phrase of the day to reach her side.
4. Open **Authentication > Users > Add user > Create new user**. Create both accounts with those emails and a password each. Tick **Auto Confirm User**.
5. Open **Authentication > Sign In / Providers** and turn off **Allow new users to sign up**. (Even if you forget, unknown accounts can't see or change anything: the database only lets the two listed emails in.)
6. Open **Project Settings > API Keys** (or the **Connect** button at the top). Copy the **Project URL** and the **publishable key** (older projects call it the `anon` key). Never use the secret / `service_role` key in the app.

### 2. Put your keys in `config.js`

Edit `config.js` and paste the URL and publishable key. These are safe to be public: the database rules in `schema.sql` are what protect the data.

### 3. Host it on GitHub Pages

1. Put this folder in a GitHub repository (Claude can push it for you once your GitHub account is connected).
2. On GitHub: **Settings > Pages > Build and deployment > Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
3. After a minute or two the app is live at `https://<your-username>.github.io/<repo-name>/`.

GitHub Pages on a free account needs the repository to be public. The code and the draft syllabus are then visible to anyone who finds the repository; your recordings, progress and words are not, because they live in Supabase behind sign-in.

### 4. Install it on each phone

- **Android (Chrome):** open the link, sign in, then menu (⋮) > **Add to Home screen** / **Install app**.
- **iPhone (Safari):** open the link, tap **Share > Add to Home Screen**, then open it from the home screen and sign in there (the installed app keeps its own sign-in, separate from Safari). Allow the microphone when asked.

### 5. Day one

- She opens the app and records a few phrases from topic 1. Each one takes about 20 seconds.
- You can start straight away: speaking, typing, reading and writing work without her recordings, with tone feedback against textbook tone shapes. Listening opens as soon as she records.
- Import your existing words under **Words > Add or import words** (paste from a spreadsheet or notes, or pick a CSV file).

## Development

```
npm test            # unit tests (Node 20+): learning logic, pitch tracking, word list parsing
npm run test:e2e    # browser test in Chrome with a fake microphone and a stand-in database
npm run serve       # serve locally on http://localhost:8080
```

To test locally against the real Supabase project, serve over `localhost` (microphone access needs `localhost` or HTTPS).

## Project documents

All in `docs/`: PROJECT_VISION, ROADMAP, FEATURES, ARCHITECTURE, DESIGN_SYSTEM, LEARNING_SYSTEM, DECISION_LOG, CHANGELOG, KNOWN_ISSUES, BRAINSTORM, TESTING. The syllabus source lives in the project's shared files (`syllabus/tools/content.py`); `content/syllabus.json` here is a generated copy.

## Updating safely

Progress is keyed to permanent item ids (`t01-005`, `w-…`). Never renumber or reuse an id; retire content instead of deleting it. When shipping a new version, bump `VERSION` in `sw.js` and the `?v=` strings in `index.html` so phones pick up the new files.
