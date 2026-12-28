# Ghost Court audio

The game uses edited excerpts of field recordings and locally generated sound. Everything plays from this folder. Game playback requires no streaming, microphone access or external codecs. The optional Real dribbling exercise requests the microphone separately to count impacts on the device.

## Recording credits

The original Freesound pages below identify the source recordings as [Creative Commons Zero 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The bank uses their HQ previews. Credits are retained for provenance.

- kyles, [basketball ext dribble bounce hard surface.flac](https://freesound.org/people/kyles/sounds/453757/). Exterior dribbles and ball resonance.
- whi1ter1ce, [Basketball noises singular Person](https://freesound.org/people/whi1ter1ce/sounds/708054/). Indoor ball contacts.
- OBXJohn, [Dribbling basketball](https://freesound.org/people/OBXJohn/sounds/262507/). Indoor bounce layers.
- 21100495, [basketball through hoop.wav](https://freesound.org/people/21100495/sounds/655323/). Net and hoop impacts.
- Luisa_Sanchez, [basketball net](https://freesound.org/people/Luisa_Sanchez/sounds/816983/). Contact mic recording of net movement.
- fattirewhitey, [Outdoor Basketball Shot.wav](https://freesound.org/people/fattirewhitey/sounds/381410/). Catch and net accents.
- Hann90, [Basketball Net Swish Sound.wav](https://freesound.org/people/Hann90/sounds/518048/). Net accents.
- reedhos, [basketball.wav](https://freesound.org/people/reedhos/sounds/244348/). Rim contacts.
- PerMagnusLindborg, [Basketball backboard.wav](https://freesound.org/people/PerMagnusLindborg/sounds/324247/). Backboard contacts.

## Playback

The clips were trimmed, filtered, layered with early reflections, level matched and faded. The 23 takes in `court-audio.js` are mono signed 16-bit PCM at 24 kHz. Each group has a count and frame length. The takes are decoded once on the first audio gesture. Consecutive hits vary slightly in pitch and alternate takes where available.

The animation clock determines dribble contacts. Flight events determine impacts, including board and rim contacts on made shots. Only a made basket triggers the net. A clean make and a make off the rim use different groups of recordings. A catch is reserved for a completed pass. The backing track dips briefly around rim, board and net sounds. Arena reactions are sparse and delayed. The master control mutes the complete mix, including the video recording bus. Music is off by default. The 3×3 pause menu and the shooting duel menu share a separate music switch. The setting also applies to recorded clips.
