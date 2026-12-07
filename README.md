# Thuli — Learn Tamil, one drop at a time

A free, installable PWA that teaches Tamil in the smallest possible steps. Built for a Muslim Sri Lankan learner: the **shared Tamil script and everyday speech**, with Sri Lankan vocabulary and context. It is not a claim about one family's or region's dialect, and finishing the game does not by itself create fluency — real conversation does.

## Live

GitHub Pages: `https://akmalnimaladasa.github.io/tamil-thuli/`

## What is inside

- **247 letters, no cliff.** 6 vowel-pair levels, 9 consonant-pair levels, 1 aytham level, then 54 syllable levels of four combinations each — 70 tiny levels before any word is unlocked.
- **126 words** in 25 five-word levels. Core words (61) must be mastered before sentences open.
- **48 sentences** in 12 four-sentence levels. Tap the words into order after choosing the meaning.
- **421 bundled MP3 recordings** — one for every letter, word and sentence — with normal and slow playback.
- **Echo practice**: listen, hide the text, repeat out loud, then self-check. No microphone, no scoring of your voice.
- Shukr-style game layer: mascot Thuli, level/XP badge, streaks with one freeze, gems, daily quests, chest, combos, confetti, haptics and synthesised button sounds (lesson audio is separate MP3).
- Offline-friendly: service worker, local progress, backup/restore code, device-Tamil speech where available.
- No accounts, no ads, no paid APIs, no server.

## Run locally

```sh
cd /opt/data/projects/tamil-thuli
python3 -m http.server 8765
# open http://127.0.0.1:8765/
```

## Regenerate data

```sh
python3 tools/gen_data.py   # writes data/*.js and data/*.json
python3 tools/make_icons.py # writes icons/*.png
/opt/hermes/tools/python-3.14.9+202****1021-linux-x64/bin/python tools/build_audio.py  # needs tools/voice/ model
```

## Tests

```sh
node --test tests/*.js
node --check js/core.js && node --check js/app.js && node --check sw.js
python3 tools/gen_data.py
```

## Deploy / update

This is a static GitHub Pages site from `main`. When changing frontend code or CSS, bump `?v=` in `index.html`, the `SHELL` list in `sw.js`, and `const V` in `sw.js` together. Commit, push, and poll the Pages URL; the first build takes about a minute. Installed phones get the new shell on the next open (the app checks `index.html` for its bundle version).

## Credits and limits

See the in-app **Me → Sources & credits** screen and `audio/CREDITS.md`. Alphabet structure follows the Unicode Standard and Tamil Academy's chart. Most Sri Lankan Muslims speak Tamil; spoken varieties differ by region and family. Arwi is a separate Arabic-script tradition and is not taught here. All code, art and exercises are original. Recordings use the CC BY 4.0 Piper Tamil Rasa Female voice by tinisoft (from AI4Bharat Rasa); it is an Indian Tamil synthetic voice, not a native Sri Lankan recording.

No religious claims, hadith or Quranic text are used in the exercises.
