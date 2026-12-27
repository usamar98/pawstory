# Illustrated story previews

Step 4 offers four films for a specific occasion and pet. Each row covers two versions of four story ideas. Even indices are dogs and odd indices are cats. The two edits have different casts, scenery, staging, props, music cues and story details.

| Indices | Occasion | Actions |
| --- | --- | --- |
| 0–7 | Celebration | Finish the cake, open a present with a balloon, tie the bow, lead a parade |
| 8–15 | In memory | Shelter a fading light, return a star, water a flower, find a keepsake at the shore |
| 16–23 | Gotcha Day | Pair the shoes, make a friend, settle into bed, turn on the welcome lights |
| 24–31 | Everyday | Guide a duckling home, deliver a letter, free a kite, make a bouquet |
| 32–39 | Halloween | Catch the pumpkin, unmask a ghost, open the magic hat, light the trail |
| 40–47 | Something else | Launch a rocket, uncover treasure, ferry a passenger, build a snow friend |

These films are archived. The current Step 4 catalog uses live footage. Keep archival renders outside the public gallery.

## Offline rendering

These are authoring tools. The app serves the committed MP4s and WebPs directly. No Python or rendering service runs in the deployed app.

In a Python virtual environment, run these commands from the repo root. The stop index is exclusive. Use the first example to inspect the poses before regenerating any published assets.

```sh
python -m pip install -r scripts/illustrated/requirements.txt
python scripts/illustrated/render.py stills 24 26 180 2 7 12 17 22 27
python scripts/illustrated/render.py posters 24 26
python scripts/illustrated/render.py films 24 26
```

The first command after installation creates `test-results/illust/sheet.jpg`. The poster command replaces just the matching WebPs. The films command replaces the matching posters and movies in `public/teasers/{dog,cat}`. Use the range `0 48` for the complete set. Keep the original master music files in `public/music`.

## Editing

- `ink.py`, `actors.py`, `props.py` and `sets.py` draw the characters, props and scenery. `stage.py` sets the blocking, gaze, paw contact and timing. `render.py` applies the moving camera, picks a frame for each poster and mixes the score. The outputs are 720 × 1280 H.264, 24 frames per second, with AAC audio.
- Keep IDs in `stage.py` and `lib/illustrated-films.ts` aligned. A saved project references the same ID that determines the poster, video, translated title and production premise.
- Match the cues in `lib/story-captions.ts` to the visual beats. The player uses the media clock, including after seeking or replay. Shared Spanish lines have a regional override where needed.
- Run `npm test` for the catalogue, caption, checkout and file checks. After building with test configuration, use `PAWSTORY_BROWSER_SUITE=guided` with `npm run test:browser` to play the 48 movies in Chrome with requests intercepted from disk. Use `PAWSTORY_BROWSER_SUITE=progress` for resume checks.