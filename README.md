# DOUBLETAKE: eight hand-drawn scenes hung twice — once true, once quietly wrong — with a campaign of unlocks and stars, a decaying combo meter, heart-and-clock mistake penalties, score-priced hints, a 2.1× magnifier lens, and a Blitz score-attack mode

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Tiannuryadins/makefun-best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Tiannuryadins/makefun-best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original spot-the-difference game for the [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400) bounty on make.fun. You are the night curator of the Mirror Gallery: eight scenes hang in pairs — the original on the left, a mirror on the right with secret changes — and every difference must be found before the clock runs out. Every picture is drawn in code (canvas vector art, no image files), so the game plays fully offline from its own files.

## The scenes (difficulty ramps 5 → 9 differences, 2:00 → 1:35)

1. **Sunny Cottage Garden** (5) — a smiling sun, chimney smoke, a round window, red apples, one red tulip.
2. **Harbor at Dawn** (6) — lighthouse stripes, a striped sail, a flag, a missing gull, a dock lantern, a crate's star.
3. **The Cozy Bookshop** (6) — a jumping clock, a full moon, a leaning book, a lamp shade, the shop cat, a plant's flower.
4. **Night Market** (7) — moon phase, one blue lantern, flipped awning stripes, oranges-to-grapes, a sign emblem, a missing jar, the market cat.
5. **Mountain Cabin in Snow** (7) — moon, pine star, smoke, a dark window, top hat vs earmuffs, scarf, sled.
6. **Coral Reef** (8) — lead fish, a jellyfish, turtle shell spots, coral colour, a popped bubble, a closed treasure chest, starfish, a hiding clownfish.
7. **Autumn Park** (8) — flock, kite, one green branch, a lit lamp, a bench book, ducks, pumpkin, mushrooms.
8. **The Mirror Gallery** (9, finale) — three paintings that change, a candle out, white roses, a banner emblem, a grandfather clock, the rug diamond, the gallery cat.

Differences are named when found ("Found it! The turtle lost its shell spots."), and the fail screen lists the ones still hiding, so every scene teaches its own secrets.

## The systems

- **Campaign progression** — clear a scene to unlock the next on the gallery map (with live scene thumbnails); earn up to ★★★ per scene (★★★ needs zero mistakes and zero hints), with best score, best time and progress saved locally.
- **Streak combos with a combo meter** — each find pays 1,000 plus 150 per consecutive find; the meter drains in 6 seconds, so fast eyes keep the streak alive. The HUD shows the live streak and what the next find is worth.
- **Mistake penalties** — a wrong click costs 150 points, 5 seconds and one of three hearts, breaks the streak, shakes the gallery and marks a red ✕; lose all hearts or the clock and the scene is lost.
- **Hints at a price** — three per scene (one in Blitz), 200 points each; a pulsing ring marks one remaining difference on **both** pictures.
- **Magnifier lens** — toggle a 2.1× lens (Z) that follows the mouse over either picture for the tiniest late-game changes.
- **Blitz mode** — all eight scenes shuffled, 60 seconds each, one running score with time bonuses, a persistent best and a final rank from Casual Looker to Master of Mirrors.
- **Scene intro cards, accuracy tracking, confetti** — every scene opens with its stakes; the win card reports score, time, accuracy, mistakes and hints; stars pop in one by one under confetti rain.
- **Polished HUD** — found pips that tick off plus a remaining counter, timer bar that turns amber then red with a last-10-seconds tick, hearts, score, toast announcements, particles, floating score text, pause overlay, synthesized WebAudio sounds, mute.

## How to play

`node serve.ts`, then open http://localhost:8080. Click a difference on **either** picture. Buttons (or keys) for Hint (H), Magnifier (Z), Pause (P), Restart (R), Sound (M); Enter continues, Esc pauses. Progress saves in the browser.

## Files

- `game/index.html` — the page; `game/src/main.js` — the whole game (eight procedural canvas scenes with 56 declared differences, campaign/Blitz state, scoring/streak/combo/hearts/hints, magnifier, particles/confetti, synthesized audio, screenshot staging via `?shot=title|play|hard|win`).
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored `vendor/makefun-game.ts`, copied unchanged from the kit).
- `shots.json` — the four screenshot scenes.
- `serve.ts` — a tiny static server for local play (Node 22, standard library only).

No dependencies, no network, no image or audio files: Node.js 22.18+ and a desktop browser are all it needs.
