# Ghost Court audio

The game uses edited excerpts of field recordings and locally generated sound. Everything plays from this folder. No streaming, external audio services, microphone access or additional codecs are needed.

## Recording credits

The original Freesound pages below identify the source recordings as [Creative Commons Zero 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The bank uses their HQ previews. Credits are retained for provenance.

- zmobie, [Basketball 3](https://freesound.org/people/zmobie/sounds/319785/), [Basketball 7](https://freesound.org/people/zmobie/sounds/319765/), [Basketball 8](https://freesound.org/people/zmobie/sounds/319783/) and [Basketball 9](https://freesound.org/people/zmobie/sounds/319764/). The dry bounce and the ball body on contact.
- fattirewhitey, [Outdoor Basketball Shot.wav](https://freesound.org/people/fattirewhitey/sounds/381410/). Outdoor hits, catches and the net.
- OBXJohn, [shooting and dribbling (wav).wav](https://freesound.org/people/OBXJohn/sounds/262508/). Indoor bounce layers.
- Hann90, [Basketball Net Swish Sound.wav](https://freesound.org/people/Hann90/sounds/518048/). Net accents.
- reedhos, [basketball.wav](https://freesound.org/people/reedhos/sounds/244348/). Rim contacts.
- PerMagnusLindborg, [Basketball backboard.wav](https://freesound.org/people/PerMagnusLindborg/sounds/324247/). Backboard contacts.

## Playback

The clips were trimmed, filtered, blended with contact resonances, early reflections and nylon noise, level matched and faded. The 17 takes in `court-audio.js` are mono signed 16-bit PCM at 24 kHz. Each group has a count and frame length. The takes are decoded once on the first audio gesture. Consecutive hits vary slightly in pitch and alternate takes where available.

The animation clock determines dribble contacts. Flight events determine impacts, including board and rim contacts on made shots. Only a made basket triggers the net. A catch is reserved for a completed pass. The backing track dips briefly around rim, board and net sounds. Arena reactions are sparse and delayed. The master control mutes the complete mix, including the video recording bus. The 3×3 pause menu also has an independent music switch.
