# Duskmarch Survivors

An original fantasy survivors-style browser game.

## Play
Open `duskmarch.html` in a browser. Move with WASD or arrows; drag on touch screens.

## Develop
Edit files in `src/`, then run `python3 build.py` to rebuild `duskmarch.html`.

- `art/render_sprites.py`: original 3D character models, rendered into `src/assets.js` (needs numpy and Pillow)
- `art/pixel.py`: pixel-art pass; `art/custom/` holds the hero and companion images (the later ones are painted by `art/paint_heroes.py`)
- `src/data.js`, `src/data2.js`, `src/data3.js` (talent keystones), `src/data7.js` (daily challenge, boss relics, map sites, pets), `src/data6.js` (gear, goals, looks, save backup), `src/data5.js` (maps, events, class tuning), `src/audio.js`, `src/data4.js` (Shaman totems, Druid shapeshifting; keys 1-5 or the on-screen bar): classes, hero classes, talents, abilities, relics, synergies, enemies
- `src/game.js`: combat, spawning, level-up cards
- `src/render.js`: art and effects
- `src/ui.js`: menus, input, game loop

`test.py` is a bot playtest (needs Python Playwright). Update the file paths in it before running.

## Install on a phone

`build.py` also writes an installable, offline-capable copy to `docs/`. To host it, enable GitHub Pages for the `main` branch, folder `/docs`, then open the page on your phone and choose "Add to Home Screen".

## Added systems
Ultimates (Q), status combos, elite traits, relic sets, gear rarities, legacy perks, talent loadouts, card lock,
class mechanics (Rogue combo points, Warlock soul shards Z/X, Druid form mastery), a second starting skill,
the Frozen Marsh, a secret boss, merchant, side quests, story scenes, endless mode, weekly challenge,
difficulty modifiers and run resume. New code lives mostly in `src/ext.js` and `src/data9.js`.

## Balance test
`python3 build.py && python3 tools/balance.py` plays bot runs for every class (needs Playwright with Chromium).
Class numbers are in `src/data8.js`.

## Depth systems
Skill paths at rank 3, class fusions, a second hero class for each class, three gear slots with sets and boss
legendaries, scrap and a forge, cursed altars, route choices between bosses, boss weaknesses and monster factions,
camp buildings, recruitable companions with talents, class quest lines, Torment ranks and a bestiary.
Data is in `src/data10.js`, logic in `src/ext2.js`.

## Third hero classes
Each class now has three hero paths. New: Juggernaut, Pyromancer, Hexlord, Guardian, Trapper, Venomancer, Inquisitor, Spiritwalker, Stargazer.

## Legendary heroes
One per class. Unlock by killing the Hollow King with that class on Nightmare or Torment.

## Living world and modes (src/ext3.js)
Day and night, weather, barrels/ice/bonfires, visitors, hero voices, adaptive bosses, nemesis, dark bargains, 36 hero powers (button or E), skill runes, Boss Rush, Tower, hero masteries with gilded looks, run history.
