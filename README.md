# Eight midnights

2027 arrives one time zone at a time. This page follows midnight west across eight wonders of the world, with a small challenge at each one.

- `make.html` creates a personal link with names, notes and photos. Text lives after the `#` in the link. Photos go in an encrypted file in `docs/gift/` of this repository, where the site reads it, and the key stays in the link.
- `src/stops.js` holds the words for each place. `src/games.js` holds the challenges.
- `npm run dev` to work on it, `npm run build` to rebuild `docs/`, which is deployed to Netlify.

## What is real

- Time zones and their borders are the ones in force on 1 January 2027.
- Star, planet and sun positions are calculated for each place and minute. The direction each photograph faces is estimated, except where the photo itself makes it clear.
- The monuments are real photographs, given depth and relit. The fireworks and floodlights are imagined.

Photo and data credits are in `public/credits.html`.
