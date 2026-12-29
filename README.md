# Ghost Court

An English and Spanish 3D basketball game. A four-stage driveway warm-up introduces World Tour, a solo 3×3 career. **Shooting duels** opens the original rhythm game. Time ten shots against a rival’s ghost and save or share a highlight video. Music is optional. Challenge links preserve the shot timings and style without overriding a friend’s audio settings.

**Courts from 2126** replace the arenas and street courts in career games, Daily Court, crew games and duels. Practice keeps its rooftop. The floor is glowing glass that mirrors the players, the crowd is a hologram, and the hall floats in orbit or above a city. Switch between today and 2126 with the button on the court or under Courts in the Career menu. The choice is saved and changes looks only, never the odds. The picture lowers its own quality when a device cannot keep up.

Shots now slow down in the air, backspin lifts them slightly, spin fades and the ball squeezes on contact. Your tap still decides the score, and saved plays end the way they did before.

**Rim Lab** is available from Career and Practice. Alternate sides on six attempts. Tap Finish or swipe up as the marker crosses the green center for a dunk (2 points), or the gold edges for a layup (1 point). The target shrinks after each pair. The instant replay samples the same 3D flight, with a draggable timeline, three camera views and 0.4× playback. Drag across the court to orbit the finish, up or down to change height. Tap Path to show or hide the sampled flight. Front and Side restore fixed angles. The offset in milliseconds measures how far from center you tapped. Only completed sets can update the personal best. Reviewing a shot adds no practice time or rewards.

**Game Night** lives in World Tour and the gym. Shot Race visits six spots twice. The second lap tightens the timing window and doubles the score. Only complete runs update your best out of 18. Game Film reconstructs the last completed solo career match from shot data, with team filters, scoring runs, a lead chart and a downloadable PNG. It does not record video. Older saves start with an empty shot history. Online matches and exhibitions are excluded.

**Daily Court** is a scored run of five spots and three balls, the same for every player each day. A first-ball make is worth 3, then 2, then 1. Every ball is saved, so a run can be finished later that day. The result can be sent as a picture and a link that lets a friend shoot the same court. Practice repeats the court without changing the score. Sixty lifetime points unlock the Daybreak ball, which only changes looks. Days follow the device calendar and results are not verified by the server.

Deciding shots slow down briefly, contacts throw sparks and dust, and Coach Reed comments on finished career games. Slow motion only scales the time passed to the simulation, so it cannot change a result. All of it follows the reduced motion setting.

Plain HTML, CSS and JavaScript with no build step. To run it locally:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening index.html directly also works with manual face fitting. Automatic fitting needs the local web server.

## District (45)

Open **Career → Market → Store**. Select a style to preview its price and consequences. The six shelves share a wallet of earned credits. Blends start practice challenges with a fixed reward. These fictional items give no health advice, connect to no hardware and use no real money. The three original shoe colours carry forward.

After each of six career games, use **Choose** or **Spotlight → My story** to make a decision. A representative rewards wins or long shots. Equipment may change reputation once at purchase. Change jersey labels for different solo goals. Solo defenders can anticipate a repeated play after six actions. This changes their position and the visible timing zone on later possessions. The changes never apply in live games.

Optional account sync includes inventory, decisions, recent virtual shot timing and practice summaries. No raw camera, microphone or wearable data are stored by District. The web release is separate from any native store submission.

## After Hours

Open **Career → After Hours** or **Practice → After Hours**. Start a chain at 5–6 with 7 seconds left, or play solo with computer teammates. Use a screen for an alley-oop. Jump shots in this mode use the actual collision result. Live league rules are unchanged.

- **Pass It On** freezes the ball halfway through each pass. Share with the next player. They choose **Receive the pass → Catch**. The third player must finish. Local files and localhost share a code to paste into **Open a play code**. Sites served to other players use links. Anyone with a code can play it. Codes contain display names, kit numbers, avatar and style settings, a court design and moves. They contain no photos or camera frames.
- **Break My Ghost** lets a defender match a drive or time a block. **Ghost Rival** alternates attacks and defenses against King. **My Court** has seven stages. **Basketball IQ** uses simplified defensive diagrams from practice and career decisions.
- **Ghost DNA** estimates four style settings with optional camera access. The ball assist in **Real Court** is experimental. Set down the phone, tap the center of the hoop, match the oval to its width and lock it. The detector follows moving orange shapes through the oval. Confirm each attempt with Made or Missed. Undo reverses the last attempt at that spot. You can keep the camera active for a whole set. Manual logging works without a camera. These extras grant no advantage in league games.
- **Ghost TV → Legends** replays local plays and selected career shots. **Save 9:16** uses the browser recorder where supported. Gallery, style, shooting map and court are device-local. **Club House** and shared defense stats require accounts on the Node server. Weekly goals reset on Monday UTC.
- To make a portable HTML copy with embedded pose tracking, run `node pack-solo.mjs ../Ghost-Court-50.html`. It uses manual photo fitting and has no account server. Camera access depends on browser permissions and secure context. Use the full project on localhost or HTTPS for the most reliable sensor support.

## Court motion and replay

In solo 3×3 career games, tap the opening matchup to skip it. The game clock starts after the introduction. Swipe up over the court to shoot or contest, or sideways for a crossover or defensive slide. Buttons and keyboard controls still work. In Crossover drills keep the downward gesture for a between-the-legs move.

On an open drive in solo career, hit the center of the gold window to dunk. Elsewhere in the gold window, finish off the glass with the outside hand. Early and late misses also play out against the glass. The flight after release uses the same fixed-step collision and rotation model as a jump shot. Timing still determines the result. Online matches and exhibitions keep their own rules.

**Road** lists the fictional schedule in 21 real cities across 16 countries. Venues, graphics and the tournament are imaginary. Geographic labels in destinations.js are separate from the opponents and save data. Run node tests/finishes.js to check the route, both hands, collisions and scoring.

After a shot in solo career play or shooting practice, pause and choose **Last shot / ½×**. Close it to return to the pause menu. Playback uses the same ball path, without advancing either clock, awarding points, replaying sound events or writing to the profile. Live and spectator games do not pause for replays.

The active lineup uses continuous elbow meshes, separate fingers and two pose-driven garment folds in `anatomy.js`. The match selects expressions on stock and illustrated heads. Photo heads retain the chosen expression. `terrace.js` batches the nearest spectator rows and animates their cheers at a reduced update rate. Run `node tests/anatomy.js` to check geometry and animation isolation.

Player geometry, time-based poses, net simulation and broadcast graphics live in athlete.js, motion.js, net.js and presentation.js. Test the numerical models with node tests/motion.js, node tests/ball.js and node tests/tour.js.

## Optional accounts and private clubs

Career → Account & club creates a player from the current guest career. Keep the private player key in a password manager. It is the only login credential. There is no email recovery. Replace a lost key from a still signed-in device under Account. This invalidates other sessions. Session cookies expire after 30 days. Sign out on shared devices. The prior guest save remains separate. Leaving a club is required before account deletion. Account deletion removes server data and sessions. Other devices can retain their own offline copy until cleared.

The `vault.js` module keeps a separate local record, retries pending writes on reconnect and checks cloud revisions. A mismatch offers a choice between complete saves. There is no automatic merging. Match progress is committed at the normal career checkpoints. Local preferences, images, unfinished driveway steps, audio and raw pose measurements are excluded. Explicitly choosing a cloud save replaces unsynced career progress on that device. A guest on another origin, including GitHub Pages, has a different local save.

Create a private club after one win and ten points in each captain track. Anyone with an account can accept a single-use invitation. An invitation expires in 48 hours or when replaced. Each account belongs to at most one club. A club has up to 12 members. Its captain can invite, remove, transfer leadership to another eligible member or close an empty roster. In the locker choose 1×1, 2×2 or 3×3. Clubmates refresh the locker and join the same scrimmage. Rooms require enough people, one seat per account, and use the existing readiness and in-game voting rules. Lobby and game state are temporary. Club membership persists. Eligibility for captaincy and skill levels in friendly rooms derive from local progress.

### Club competition and transfers

On the online server, sign in and open **Career → Account & club → League**. Each calendar month (UTC) has separate 1×1, 2×2 and 3×3 tables. Captains enter their clubs with at least the required number of players. In **Games**, challenge another enrolled club. Once the other captain accepts, each participant joins the same fixture from Games and confirms readiness. Use Refresh to check changes. Each pair can finish one match per format per season.

The server assigns sides and equal skill levels. The first team to reach at least seven points or lead after two minutes wins. Ties go to overtime. Leaving after tip-off or losing a connection for over 20 seconds costs the team a 0–7 forfeit with zero individual scoring points. The 20 seconds also run when teammates drop out by turns. So do repeated breaks of one player that add up to more than 45 seconds. Breaks of up to four seconds are free, longer ones count from their first second. Time when the rival side is disconnected too does not count. An absence of over 20 seconds costs the game only if the rival side was there for more than four seconds of it. Otherwise the fixture can be replayed once both sides have been away for over 20 seconds, or one side for over 40. The first rule that is broken decides, also over a later final score or exit. A break that is still under four seconds when the game ends is free. `server/absence.cjs` holds these limits. The result stays available for two minutes after the game. Friendly games end only after one break of over 20 seconds. Each win earns three league points. Ties are ranked by score difference then points scored. Individual standings use points scored, then wins, then fewer games. Signed-in players can view club names, results, nicknames, numbers and points for the current and previous seasons. Closing a club removes it from the table. Its opponents keep their results.

**Transfers** lets a free agent or non-captain opt in for seven days. Captains see the listed nickname, number, club and total league points. Each side can have up to eight pending offers. Offers close within 48 hours or when the listing ends. Only the player can approve a move. The server checks availability and roster capacity again when signing. A move closes remaining offers, keeps career and personal points, and leaves each club’s previous results intact. The player can see their last ten moves. Hand over captaincy before listing. No payments or direct messages.

The account service adds entries, fixtures, individual scores, listings, offers and moves to PostgreSQL on first use. Only the server writes match results, once per fixture. Stored results survive restarts. A restart can interrupt a live game before its result is saved. Unfinished games can be retried during the same season. These are recreational standings. The game cannot rule out multiple accounts or collusion. Use a separate test database in GC_TEST_DB for `node tests/competition.js`. Run `node tests/desk.js` to check both languages without a database.

### Service setup

Use Node 22 or 24, one service instance and a dedicated persistent PostgreSQL database. Run `npm ci --omit=dev` then `npm start`. Set `GC_ORIGIN` to the exact HTTPS site origin without a trailing slash and `GC_DATABASE_URL` to the database connection string in the hosting secret store. Use a provider connection with verified TLS for remote traffic. For local checks use a loopback origin with port. The account endpoint fails closed without configuration. For production configure proxy request limits, database backups and retention and review the privacy notice before inviting young players. Never put database credentials in static files or Git. Use separate test data.

A Free Render service stops after 15 minutes without visits. There `server/awake.cjs` visits the public address every 10 minutes, so players do not wait for a restart. This uses up to 744 of the 750 free hours per month, so run no other free web service in the same workspace, or set `GC_AWAKE=0` to switch it off. It does nothing on other hosts.

The first account request creates missing gc_ tables and indexes in the current schema. A runtime role needs access to those tables and schema creation permissions for initialization. The database holds digests for random player keys, invitations and sessions. The client sends its current save revision. Writes run under a player row lock. Club membership changes also serialize across the database. Test with `GC_TEST_DB` pointing to an isolated test database and run `node tests/accounts.js`. This creates and drops a temporary schema. Run `node tests/vault.js` for offline and conflict tests. A plain static copy supports guest play and links to the online service.

## Private live games

Run the static game and the live endpoint together in one Node.js process (tested with the local Node runtime, no external packages).

    node server/start.cjs

Open http://127.0.0.1:8828/ and select **Career → Online · Crew**. Quick match pairs two players automatically for 1×1 using fixed avatars and equal levels. A player can cancel the search. No nickname, club or chat goes to the rival. For team play choose **Play with friends**. Create a private 1×1, 2×2 or 3×3 room and share the invitation with friends who can reach the same host. Players choose sides and confirm they are ready. Reed holds the armband virtually if nobody qualifies. One eligible player leads automatically. With several, teammates can vote and the lower seat number breaks ties. The elected captain’s club name appears in the private room. Each roster change clears votes and readiness. The captain starts the first attack. The ball handler rotates on later possessions. Games last two minutes or until one side reaches seven points, with overtime for a tie. A lost connection pauses play after four seconds and ends the match after twenty. Leaving ends the game immediately. No bots fill seats. Friendly matches do not award career credits.

The default address is local to the host computer. For testing on a private host, set HOST and PORT and use a single server behind HTTPS preserving the original Host. Serve the app at the root and route GET and POST /court28 to the same process. Room codes grant access, so share them privately. The server holds rooms in memory only. Nicknames, avatar parameters and the four local skill levels are visible to other players. Private skill levels and captain eligibility come from local saves and are self-reported. Regular friendlies do not affect league standings. Optional accounts are separate from regular friendly rooms. Request limits use the forwarded visitor address only when the connection comes from a proxy on a private network. Any other connection is limited by its own address. Review rate limits for the actual proxy and test real network latency before wider release.

Static hosting including GitHub Pages supports CPU matches and ten-shot replay challenges. Live play requires the Node service. On HTTPS or localhost the browser can save a standalone copy of the solo game after the first successful load. This depends on browser storage and does not include camera models or live rooms. New offline bundles need a new cache suffix in offline.js. The Node service lets browsers keep versioned scripts and styles for a week, so every changed file needs a new `?v=` in index.html.

Run the room and six-client regression tests with Node.js.

    node tests/live.js

## Player profile

On a fresh visit, choose a nickname and jersey number, club, position and playing style. **Look** changes the avatar. **Photo** is optional. **Later** starts the warm-up with the current settings. **Career** keeps the player card directly below the navigation. Tap it to finish or edit the profile at any time.

The first visit screen yields to existing saves, driveway checkpoints, direct warm-up links and challenges. A nickname other than the default Player replaces the setup reminder with the player's name, number, club and position. Avatar and league settings still use their original local saves.

## Match coach

After a completed career match, the coach can suggest one practice set based on at least three decisions in a skill. The coach checks dribble timing and direction, open passing lanes, shot timing and defensive positioning plus jump timing. Expand the shot map for makes and attempts by location. Choose **Train now** or find the same plan in **Practice**. Meet the target within six attempts to compare the skill in the next completed match. The local save keeps the plan and totals, not a replay. Captain mode and abandoned games do not replace it.

Opponents vary in how often they drive, pass or shoot from distance. In 3×3 the flight time depends on range, with constant gravity and timing-dependent aim. Selected passes now bounce on the court.

## Real training

Open **Practice → Real training** on HTTPS or localhost. The first tip in each section can be dismissed. Select **?** to see it again. Choose a set and then **Start microphone** or **Start camera**. For video exercises, switch between the front and rear camera before starting. The joint overlay and prompts help with framing and lighting. Recalibrate after a signal break. Permissions are optional. Ordinary practice still works without sensors.

| Exercise | Daily target | Game credits |
| --- | ---: | ---: |
| Real dribbling | 20 bounces | 6 |
| Squats | 10 reps | 5 |
| Push-ups | 10 reps | 10 |
| Jumping jacks | 20 reps | 8 |
| Plank | 30 cumulative seconds | 10 |

- Put the device clear of the ball. Wait for the room noise check and then dribble steadily. Three similar impacts start the counter and all three count. Quiet or irregular bounces may be missed. Other rhythmic thumps may count. This is a sound estimate, not ball identification.
- For camera exercises use good light, keep your whole body visible and prop the device up. Try landscape for floor exercises. The counter looks for a complete outward and return movement, or a held position for the plank. It estimates repetitions, not exercise safety or form.
- For squats, wait for **READY** while standing. The vertical bar follows movement relative to this position. A rep ends once standing again. After longer tracking gaps, return to standing to recalibrate. Completed reps stay saved.
- Pause at any time and continue the same day. Guest progress is local. Each set pays once per day, up to 39 credits total. Activity time is estimated only on accepted events, separately from the existing 10-minute daily goal. Camera or microphone access ends on pause, exit, backgrounding, inactivity or completion.
- **Recovery** lets you buy and equip two permanent cosmetic shoe colors and a fictional one-game shake that gives a wider crossover window. All purchases use game credits. The local save and counters are not suitable for real-money transactions or verified competitions.

The exercise catalog and payout limits are in `real-rules.js`. Append new slots to preserve old saves. `sensors.js` handles permissions and stream lifetime. `movement.js`, `squat.js` and `bounce.js` are pure counters testable without devices. `workout.js` and `coach.js` handle controls and hints. `tracking.js` handles short gaps in a session. During an observed squat descent it can briefly use the last visible ankles for up to 300 ms if the knees remain visible and close. A return must be measured to count. Changing video dimensions discards unfinished movements. Push-ups require shoulder travel relative to the hands. Jacks allow 175 ms between arm and leg extension. Plank time excludes gaps above 300 ms. The audio detector compares bass energy and decay in 70 ms windows.

Run `node tests/physical.js`, `node tests/tracking.js` and `node tests/squat.js` for sensor and reward regression checks. Run `node tests/review.js` for coach and ball checks.

## The driveway

The one-time prologue starts before World Tour on a fresh save. Tap the scene or press **Shoot** when the white line reaches gold. The goal in each shooting set is at least three baskets in at least six attempts. Extra tries slow the marker and widen the target.

1. Take six close shots.
2. Follow the rhythm for twelve dribbles. Swipe down to keep the ball on the same side or across to the other hand. You can also tap the arrow buttons. The highlighted move is due as the ball returns to your hand.
3. Shoot from alternating positions. The target moves between attempts.
4. Link two or three dribbles before each of six shots.

Space shoots, A/S/D or the arrow keys control the dribble. Reloading resumes from the last completed action. The automatic warm-up awards no daily minutes. Select **World Tour** to start your career or **Skip** to dismiss the introduction. Challenge links go straight to the duel.

**Practice → Driveway** returns to the house. Completing the introduction counts as clearing level 1, including on an older save. Skipping it leaves level 1 available. **Back** saves your progress within the workout. Reopening the driveway resumes it. Only active practice on manual visits counts toward the daily goal.

There are six levels. The target for each shooting set rises from three to six baskets. Dribbling increases from 27 to 69 moves per workout before extra attempts. The marker speeds up and the timing zone narrows. Clearing level 1 earns 16 handling and 4 shooting points. Each subsequent level awards 6 points in both skills once. Level 6 can be repeated. The occasional visitor in the right window appears only during manual workouts. With reduced motion enabled the visitor fades in and out in place.

The background is an AI reconstruction based on a supplied driveway image. The ball uses the same flight, collision and sound routines as the main game.

## Player card and ten-shot invitations

In Profile → Photo, choose a photo to preview your face on your team jersey. A photo lasts until reload. Confirming a cartoon saves it in this browser when storage is available. The card uses the same cutout, number and uniform color as the player. Changing or removing it updates the preview.

Choose Shooting duels and play ten shots. On the result screen use Share link where supported, or Copy link and paste it into a private message. The recipient opens the link, accepts ten shots and can send back a new link. This is asynchronous. No one needs to be online together. The link encodes nickname, avatar settings, music choice, boost and shot timing, without a face image or club details. Paste an invite also accepts older codes. The watch button still plays the highlight video.

## Earning the armband

From Career, open the shield. Win the first solo career game at Brick Lane and collect ten points each for attack, passing and defense. A successful practice rep earns one point. Shooting and crossover share the attack track, and a completed driveway warm-up contributes five attack points once. Existing records count. Short sets end on five successes, the remaining target, or ten tries. The local captain can save a club name in this browser. Clubs are labels for friendlies, without a persistent roster.

## Coach exhibition

Open **Career → Coach exhibition** for a CPU exhibition between the Comets and the Waves. Both teams play automatically. Change the viewing speed from 1× to 2× or 3×. Choose **Balanced**, **Drive** or **Two-point** to influence the next Comets attack. The ball handler, defender, energy and shot selection affect the odds. Captain mode runs locally.

**Substitutions** pauses the simulation. The reserve appears at the top. Tap an active player to request a swap or reopen the panel to cancel the request. Changes happen before the next check ball, including after an out-of-bounds play. A made basket or live rebound does not interrupt play. A queued substitution can expire at the end of the game. The reserve regains energy while resting.

The postgame box score shows points, made/attempted field goals, assists, rebounds and turnovers. Exhibition results are temporary. They do not consume boosts, advance the career, award credits or count toward daily practice.

## World Tour

The close camera follows the ball handler and cuts to the rim for the finish. In the mini-map, mint is your team, orange is the opposition and gold marks the ball. The mint ring identifies an open teammate. Tap **Zoom out** for a fixed view of all six players, then **Zoom in** to follow the ball again. In spot shooting, the wide view stays behind the shooter from release to finish. Your camera preference is saved on this device independently of career progress. Reduced motion starts in the wide view and disables rim cuts and trails.

Start on the block with two teammates. Advance through six chapters with 3, 3, 5, 6, 8 and 5 fixtures. A defeat before the quarterfinals opens an optional three-minute play-in to seven points. The last three rounds require a direct win. **Road** lists games, unlocked replays, the knockout bracket and the last 40 results. The draw, other teams and off-screen scores are fictional. Replays do not advance the draw. A new season keeps your skills, form, credits and trophies.

- **Player card** tracks six styles from training and game actions. Only the selected style provides its gameplay bonus. Auto picks the style with the most XP. None of these bonuses apply in live rooms.
- **Phone** records replies to eleven events. Decisions change reputation and may change teammates, credit rewards and the ending. Trust unlocks a more demanding shooting drill from Reed. A new season resets the story and keeps unlocked endings. Old saves move to the corresponding stage, including completed finals.
- In a solo career match, cross on gold and center the next release for a one-point dunk. A replay uses the same ball path.
- Play on one half court. A field goal counts for 1 point inside the arc and 2 beyond it. The shot clock lasts 12 seconds. The first team to 21 or the leader after 10 minutes wins. A tie goes to untimed overtime, won by the first side to add two points. The player gets the opening possession and the opponent starts overtime.
- This is a timing-based adaptation of [FIBA 3×3](https://about.fiba.basketball/en/our-sport/3x3-basketball). Players move into position automatically. The game simulates rebounds, check balls and clearing the arc. Career games have no contact fouls, free throws or substitutions.
- Shoot on gold, cross into the indicated lane on gold or pass to the teammate with a mint ring. Slide to close the indicated lane, then contest in the gold zone. On a keyboard use A/D, Q/E and Space. Escape pauses.
- **Practice** includes unlimited crossover, passing, shooting and defensive drills. The circuit has four blocks of 150 active seconds. A block change waits for the current action to resolve. Individual reps can be repeated after the daily goal.
- Practice uses a separate teal rooftop with padded rails, benches and cones. Each of the 30 games has its own court design. Sunset Row, Grove Park and East Bridge lead into three gyms and 24 arena variants. The name appears in Career and Road. Replaying a game restores its venue.
- **Crossover** runs in sets of eight. Swipe across the court or tap Left / Right on gold (A / D). A crossover changes hands. An in-and-out fakes a change and keeps the same hand. Swipe down or tap Legs (Space) to switch between the legs. The next cue assumes a successful move and adjusts to your actual hand after a mistake. Gold segments show perfect timing, mint shows a successful move, orange a miss. Completing at least six speeds up the next set. Fewer than four slows it down. There are seven pace levels. The first cue loops until you start and the drill waits after two unanswered cues. In a match, an accurately timed crossover automatically plays a between-the-legs move without a scoring bonus.
- Play actively for 600 seconds in a local calendar day to earn 20 credits. Time accumulates across sessions on this browser. After an accepted action the game counts up to 6.5 seconds of active foreground time, including shot animations. Pauses, background time, menus, clips and coach-entered activity do not count.
- Starting the day after your first win each missed full day permanently reduces form by 0.25 percentage points, capped at 3. Timing windows scale with form. Clearing site data removes guest saves and any pending updates. Sign back in with your key to recover the last synced account save.
- A successful drill repetition adds three points to its skill. The equivalent match action adds one. Level N requires 4 × N² points, up to level 10. Practice shows the remaining successful reps, and results show any levels gained.
- Watch the gold target move between possessions. Shooting increases the release window, passing improves the window after an open pass, and dribbling helps you enter the lane and finish. In career defense, wait for the attacker to commit before sliding. Defensive training gives you more time to jump and reduces the opponent’s chance of scoring when challenged. A good contest can still result in a basket.
- Practice awards one credit per 40 successful dribbles, 16 passes, six makes or four defensive stops. Each drill keeps its own count. Each completed game awards 14 credits for a win or 5 for a loss. **Recovery** spends earned credits only. Coaching improves shots permanently. Massage and team meals improve one game each and are consumed on entry. These are fictional bonuses. They never restore lost form.

## Shooting duels and the original cup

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

Finish ten attempts and open **Teams** from the duel menu. In **Teams** a coach can paste five different GC1 player codes, assign positions, select a club and choose an offense. **Build team A** creates a GC5 code. Paste another lineup into Team B and choose **Watch club duel**. **Load example lineups** fills both sides for a quick test.

This is a position-by-position shooting contest. Each player takes two attempts. C and PF open inside, SF shoots from midrange, SG and PG finish beyond the arc. Pick and roll favors the bigs, five-out favors the guards and motion offense distributes the advantage evenly. Skills, position fit, the opposing lineup and both saved seeds modify timing. With music enabled, each role adds a musical layer. The same two codes always give the same result. The shooting contest does not require an account or provide live verification.

## Photo face

Choose Add your face (or Change photo), then choose a front-facing photo. Photo is the default. Inspect the actual cutout on a light or dark background. Hair adjusts the automatic crop. For stray background or missing strands, open Refine edges. Drag to erase or restore with a magnifier. Undo reverses a stroke and Cancel discards the current edits. Apply updates the preview and jersey. Reframing or replacing the source starts a new cutout. Select Use photo, then Done. Use Adjust manually to drag and zoom if needed. To save a stylised face instead, select Cartoon and Use cartoon. Remove my face clears both the current face and any saved drawing.

## Privacy

- Accounts are optional. No chat or analytics.
- The workout uses either the microphone or the selected camera on request. Counter totals and game progress can sync with a signed-in account. No audio, camera frames or detected joints are stored or uploaded. Pose files are served from the game origin on demand.
- The optional photo is processed on the device. The photo is never uploaded or saved. The local photo face lasts until reload or removal. Any previously saved cartoon remains available after reload. Only an explicitly confirmed cartoon is saved in the browser.
- A challenge link holds the nickname, built player, practice boost and ten shot timings. It never holds a photo or drawing. Local replay shows the selected face. Saved videos use the built player without any custom face.
- Anton and Barlow are bundled locally under the SIL Open Font License. Font files, audio synthesis and face assets need no external service.
- The player card, up to 30 confirmed training days, the last 50 individual series, cup progress and the latest player code are saved locally. Signed-in accounts also sync these to PostgreSQL. Team lineups stay in the current page only.
- Codes contain a nickname, build, role, club, style, skills and shot timing. Only share a code with the intended coach or opponent. A code is a replay, not proof of identity. Coach confirmation is a local checkbox.

## Shooting duel scoring

- A basket counts 2, or 3 from behind the arc (shots 7 to 10).
- A perfect tap is a clean swish: +1. Any other basket touches the rim or board first.
- From the fourth basket in a row: +1 each.
- The tenth ball is gold: its basket counts double (3 becomes 6). The best possible score is 44.
- Links v1 to v3 are played without the gold ball, so the score their sender saw stays true. New links are v4.

## Court sound

Use **Sound** in the menu to mute everything. Music starts off across practice, games, duels and videos, even if the previous 3×3 soundtrack was enabled. Tap **Music off** in the 3×3 pause menu or the shooting duel menu to opt in. Tap again to return to court sounds only. Both menus share this preference on this device. See [audio credits and playback details](AUDIO.md).

## Checks

From this directory with Node.js 22 or 24, run every suite in parallel. A single suite still runs on its own, for example `node tests/ball.js`.

    npm ci --omit=dev
    npm test

Without `GC_TEST_DB` the two database suites report SKIP. Point it at an isolated test database to include them. GitHub Pages deploys only after the suites pass. They cover legacy scoring, ten-player round trips, 1,000 seeded lineup pairs and 2,160 legacy flights, 108 half-court trajectories, the 30-game career, drills, daily rewards, missed days, overtime, audio timing, muting, sample integrity and contact deduplication.

## Mobile

The web app uses touch input, responsive controls, local assets, safe-area insets and a pause when hidden. For a phone, serve this folder from a trusted web origin. Keep the same origin for saved progress. File previews and embedded browsers can restrict WebGL, uploads, downloads and sharing.

An iOS release still needs a native project, device testing, privacy review, accessibility checks and store preparation. There are no real-money purchases. GitHub Pages deploys on a push to main or a manual dispatch. It stages runtime files only.

## Files

- `tour.js` handles career saves, the daily goal, match simulation and drills.
- `season.js` and `season.css` provide the career screens and controls.
- `daily.js`, `daily-ui.js`, `daily.css`: Daily Court rules and saves, screens, and the shared picture and link
- `moment.js`: slow motion on deciding shots
- `impact.js`: sparks and dust at ball contacts, in one draw call
- `reed-says.js`: Coach Reed's comment after a career game

- `league.js` implements cup opponents, stats, training and roster replays.
- `hub.js` and `club.css` implement the bilingual menus, reports and team screens.
- `arena.js` builds the five venues procedurally.

- `index.html`: rules, screens, texts, video recording
- `world.js`: 3D court, players, cameras
- `ball.js`: ball physics: rim, board, net and floor. The tap decides the score; this file finds a real flight that ends the same way
- `lens.js`: picture pass: glow, colour, floor mirror and automatic quality. Based on the official three.js r149 examples (MIT)
- `future.js`: the 2126 courts: hall, glass floor, hologram crowd and scoreboards
- `era.js`, `era.css`: the switch between today and 2126
- `beat.js` controls the synthesised score and the court mix.
- `court-audio.js` contains the local sound bank.
- `three.min.js`: three.js r149, MIT (`three-LICENSE.txt`)
- `face/draw-face.js`: finds every face in a photo, fits the oval to one of them, levels and crops the head
- `face/portrait.js`, `face/mimic.js`: head boundaries and expressions, from FaceKit in SlingToon
- `face/byhand.js`: fallback without the face finder, the player aims with an oval
- `face/toon.js`: creates a masked photo texture for local play or draws six cartoon expressions
- `face/vision_*`: MediaPipe Tasks Vision, Apache License 2.0 (`face/LICENSE.txt`). One change to `vision_bundle.js`: its usage reports to Google are switched off
- `models/`: MediaPipe Face Landmarker, Selfie Multiclass and [Pose Landmarker Lite](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) models. [Pose weights](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) are unmodified and stored as `pose_lite.bin`.

## Spotlight (44)

Open Spotlight under the career match button. Each of three stories has three contracts. A previous choice makes the matching follow-up easier or raises the other offer by four credits. Each path supports one active goal. Only completed career games count for match tasks. Training and daily sets count when earned. Collect explicitly to apply the season reputation trade-off. Story progress, medals and equipment persist across seasons.

Market → Gear only uses earned credits. The three signature balls unlock for free. Events open after completing a contract on both linked paths. Select one objective, then play a career game. A loss does not block stat-only goals. Leave or retry at no cost. One medal and one 20-credit payout per event. Shot lab samples the latest in-game jumper from release to the planned rim arrival. Tip-ins, dunks and real-world camera data are excluded.

The standalone edition starts in Spotlight. It stores progress separately from the hosted game and does not provide online accounts or live league play. Build it with `node pack-solo.mjs Spotlight.html` using a fresh output filename.
