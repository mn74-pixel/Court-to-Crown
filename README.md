# Ghost Court

A 3D rhythm basketball game in English and Spanish. Take ten shots on the beat against a rival's ghost. Every basket adds a layer to a trap, reggaeton or funk track, and the match ends as a music video you can save and share. A challenge link sends your ghost, and your track, to a friend.

Plain HTML, CSS and JavaScript with no build step. To run it locally:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening index.html directly also works with manual face fitting. Automatic fitting needs the local web server.

## Road to the final

Select **Cup** and hit **Shoot around**. Tap as the white ring meets the gold band. The first six attempts are worth two points and the last four are beyond the arc. A series always has ten slots. You can wait for the next beat.

| Round | Venue | Advance |
|---|---|---|
| Tryouts | The Yard | Make at least three shots |
| Club qualifier | Club gym | Beat Sol (7 GC) |
| Quarterfinal | City court | Beat Nico (11 GC) |
| Semifinal | Metro arena | Beat Nova (15 GC) |
| Final | Crown arena | Beat Ace (21 GC) |

Tap the venue beside the round name to preview all five courts, see the bracket or replay any unlocked round. The other bracket results are fictional. You can retry ties and losses. A new cup resets the bracket and keeps training and history. **Quick duel** allows a choice of difficulty or a challenge from a friend.

**Stats** shows individual shooting results. FG is makes/attempts, 2P and 3P split the shots, and percentages use actual attempts. Expired slots count as zero in the duel and break the streak. They do not enter the FG% denominator. PTS is the basketball score. GC is the game score with bonuses. The shot chart groups the two attempts at each spot.

## Player and training

Choose a nickname, number, club, position and playing style in **Player**. A daily training entry replaces that day’s totals. Ask a coach to confirm before saving. Every ten made shots give one daily boost level (5 extra milliseconds of tolerance on either side of the beat), up to five levels until local midnight.

| Drill | Daily cap | Rating |
|---|---:|---|
| Made shots | 50 | Shooting |
| Dribbles | 100 | Ball handling |
| Sprints | 10 | Speed |
| Rope jumps | 100 | Vertical jump |
| Completed passes | 50 | Passing |

Partial sessions accumulate. Each full cap earns one point, up to five per skill over the last 30 logged days. These are game limits, not workout prescriptions.

## Team shooting duel

Finish ten attempts and tap **Player code**. In **Teams** a coach can paste five different GC1 player codes, assign positions, select a club and choose an offense. **Build team A** creates a GC5 code. Paste another lineup into Team B and choose **Watch club duel**. **Load example lineups** fills both sides for a quick test.

This is a position-by-position shooting contest. Each player takes two attempts. C and PF open inside, SF shoots from midrange, SG and PG finish beyond the arc. Pick and roll favors the bigs, five-out favors the guards and motion offense distributes the advantage evenly. Skills, position fit, the opposing lineup and both saved seeds modify timing. Each role adds a musical layer. The same two codes always give the same result. No accounts, online matchmaking, payment or live verification.

## Photo face

Choose Add your face (or Change photo), then choose a front-facing photo. Photo is the default. Check the preview and select Use photo, then Done. Use Adjust manually to drag and zoom if needed. To save a stylised face instead, select Cartoon and Use cartoon. Remove my face clears both the current face and any saved drawing.

## Privacy

- No accounts, chat or analytics.
- The optional photo is processed on the device. The photo is never uploaded or saved. The local photo face lasts until reload or removal. Any previously saved cartoon remains available after reload. Only an explicitly confirmed cartoon is saved in the browser.
- A challenge link holds the nickname, built player, practice boost and ten shot timings. It never holds a photo or drawing. Local replay shows the selected face. Saved videos use the built player without any custom face.
- Anton and Barlow are bundled locally under the SIL Open Font License. Font files, audio synthesis and face assets need no external service.
- The player card, up to 30 confirmed training days, the last 50 individual series, cup progress and the latest player code stay in browser storage for this site. Clearing site data removes them. Team lineups stay in the current page only.
- Codes contain a nickname, build, role, club, style, skills and shot timing. Only share a code with the intended coach or opponent. A code is a replay, not proof of identity. Coach confirmation is a local checkbox.

## Scoring

- A basket counts 2, or 3 from behind the arc (shots 7 to 10).
- A perfect tap is a clean swish: +1. Any other basket touches the rim or board first.
- From the fourth basket in a row: +1 each.
- The tenth ball is gold: its basket counts double (3 becomes 6). The best possible score is 44.
- Links v1 to v3 are played without the gold ball, so the score their sender saw stays true. New links are v4.

## Checks

From this directory with Node.js installed, run the three independent checks.

    node tests/challenges.js
    node tests/league.js
    node tests/ball.js

They cover legacy scoring, ten-player round trips, 1,000 seeded lineup pairs and 2,160 simulated flights.

## Mobile

The web app uses touch input, responsive controls, local assets, safe-area insets and a pause when hidden. For a phone, serve this folder from a trusted web origin. Keep the same origin for saved progress. File previews and embedded browsers can restrict WebGL, uploads, downloads and sharing.

An iOS release still needs a native project, device testing, privacy review, accessibility checks and store preparation. No purchases are implemented. The optional GitHub Pages workflow is manually triggered after Pages is configured. It stages runtime files only.

## Files

- `league.js` implements cup opponents, stats, training and roster replays.
- `hub.js` and `club.css` implement the bilingual menus, reports and team screens.
- `arena.js` builds the five venues procedurally.

- `index.html`: rules, screens, texts, video recording
- `world.js`: 3D court, players, cameras
- `ball.js`: ball physics: rim, board, net and floor. The tap decides the score; this file finds a real flight that ends the same way
- `beat.js`: the music engine (all sounds are synthesised, no samples)
- `three.min.js`: three.js r149, MIT (`three-LICENSE.txt`)
- `face/draw-face.js`: finds every face in a photo, fits the oval to one of them, levels and crops the head
- `face/portrait.js`, `face/mimic.js`: head boundaries and expressions, from FaceKit in SlingToon
- `face/byhand.js`: fallback without the face finder, the player aims with an oval
- `face/toon.js`: creates a masked photo texture for local play or draws six cartoon expressions
- `face/vision_*`: MediaPipe Tasks Vision, Apache License 2.0 (`face/LICENSE.txt`). One change to `vision_bundle.js`: its usage reports to Google are switched off
- `models/`: MediaPipe Face Landmarker and Selfie Multiclass models, unmodified except for the file extension
