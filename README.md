# The scroll

The page at [github.com/walktalkmeditate](https://github.com/walktalkmeditate): one ink painting that a visitor walks down, repainted every day.

A gate, the projects as stations along a path, a bridge with the day's question, a lake that breathes, and a way out the door.

## How a day is made

`.github/workflows/scroll.yml` runs each day at 13:40 UTC:

1. `src/sources.mjs` asks for the day's facts: the walks counted by Pilgrim, where the duck is, the questions, each project's working days, and the answers an owner gave a heart. A source that fails is answered from the last good run.
2. `paint/scroll.js` paints the whole scroll by day and by night in headless Chrome, with Pilgrim's own brush.
3. `src/tiles.mjs` cuts it into linked tiles and lays the moving parts over them.
4. The tiles go to GitHub Pages; `profile/README.md` is committed when its words change.

If a run fails, yesterday's page stays up.

The profile page is only touched while the repository variable `SCROLL_IS_LIVE` is `true`. Without it the job still paints and publishes the tiles, as a dry run.

## Changing it

```sh
npm install
npm test
npm run preview                                   # today
npm run preview -- --date=2027-04-22 --watch="the sea" --wish="less hurry" --lanterns
npm run check:seams                               # macOS: no gaps between tiles in Safari
```

- **A new project:** a character and two short lines in `src/stations.mjs`, and a tile in `src/geometry.mjs`. The daily job opens an issue when one is missing.
- **A new character:** its outline goes in `fonts/kanji.json`, from Shippori Mincho.
- **Where things stand:** `src/geometry.mjs`, shared by the painting and the moving parts.

## What it will not do

Count streaks, rank anyone, or show a number that could be one person's walk.

## Thanks

The brush in `paint/brush` comes from [pilgrim-landing](https://github.com/walktalkmeditate/pilgrim-landing) (GPLv3). Lettering is Cormorant Garamond and Shippori Mincho (SIL OFL, in `fonts/`). This repo is [GPLv3](LICENSE).
