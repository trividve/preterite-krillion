# KRILLION · Pretérito Edition

A pixel-art, [Krillion](https://krillion.io)-style daily-dive game for practising the **Spanish preterite**.
Seven open-ended prompts, 25 seconds each. The rarer your answer, the deeper you sink. Solo or multiplayer, all on static hosting.

Unofficial fan-made practice game; look and feel are recreated from scratch (no code or assets from krillion.io).

## How to play
1. 7 prompts, **25 seconds** each. Type one answer that fits the prompt (many answers are valid).
2. Accents are optional (`hable` is accepted for `hablé`); the game shows the accented form. Whatever is typed when the timer ends is submitted. Wrong or empty = 0 points.
3. After each answer you see the **tier**, points, meters descended, and a note (infinitive, person, why it is irregular / spelled that way).
4. The final screen gives your total, depth and a copyable emoji result line. Solo best score is saved in `localStorage`.

## Prompts
1. Any regular **-ar** verb, **yo** form
2. Any **ellos** form of a regular **-er/-ir** verb
3. Any **yo** form with a spelling change (c→qu, g→gu, z→c, gu→gü)
4. Any **él/ella** form of a stem-changing **-ir** verb (pidió, durmió…)
5. Any **yo** form with an irregular stem (tuve, hice, dije, conduje…)
6. Any **él** or **ellos** form with the **i→y** change (leyó, construyeron…)
7. Any irregular form for **tú / él / nosotros / vosotros / ellos** (ser/ir, dar, ver, tener, hacer, decir, traer…)

## Scoring (classic Krillion ladder, max 700)
| Tier | Points | Depth |
|---|---|---|
| Plankton | 10 | 30 m |
| Too Clever | 15 | 45 m |
| Schooler | 30 | 90 m |
| Rare | 60 | 180 m |
| Deep Cut | 85 | 255 m |
| One in a Krillion | 100 | 300 m |

Tiers are **static and editorial** (how common an answer is for a learner), defined in `data.js`. Every prompt has at least one 100-point answer.

**Too Clever (15)** = valid, but it leans on a loophole: a loanword verb (`chateé`), a prefixed compound of an easy irregular (`obtuve`, `predijo`), or a spelling wrinkle that bends the prompt (`gruñeron`). It scores just above Plankton.
A real preterite form that doesn't fit the current prompt (e.g. `hice` on a regular -ar prompt) scores 0 but the game says so.

The full list of accepted answers per tier is in the in-game **Answer Key** (spoilers!).

## Multiplayer
- Uses **PeerJS** (WebRTC) from a CDN and the free public PeerJS cloud broker. No accounts, secrets or Firebase.
- **Host** creates a room → peer id = `krlpret-` + a 4-letter code. Others **join** by code (or an `?room=CODE` invite link) with a nickname. Up to 12 players. Host starts when ≥2 players are in.
- Everyone gets the same 7 prompts in sync. The host drives start, timer and scoring; players send only their typed answer to the host.
- **Unique-in-the-room bonus:** if your answer is valid and *nobody else in the room typed the same answer*, it moves up **one tier** (Plankton→Too Clever→Schooler→Rare→Deep Cut→One in a Krillion), capped at 100 — so the cap is 100 per prompt either way.
- A leaderboard (with everyone's answers) shows after every prompt; final standings at the end.
- Disconnects: if a player drops, the host stops waiting for them (they stay on the board marked "left"). If the host drops, players get a message and return to the menu.

### Limits
- The public PeerJS broker can be flaky or rate-limited; WebRTC may be blocked on some school/corporate networks (symmetric NAT without TURN). If a room won't connect, try another network or play solo.
- The host is authoritative but it is a client in a browser, so this is for friendly/classroom play, not anti-cheat. The answer key ships in the page.
- Closing the host tab ends the room.
- Solo mode works offline once loaded (the pixel fonts come from Google Fonts and fall back to a system monospace font).

## Files
`index.html` · `style.css` · `app.js` (pixel scene, UI, multiplayer) · `data.js` (prompts, answer key, scoring engine, pure logic) · `test.js` (Node sanity tests: `node test.js`).

Run locally: `python3 -m http.server` and open http://localhost:8000.
