# Duskmarch Survivors

An original fantasy survivors-style browser game.

## Play
Open `duskmarch.html` in a browser. Move with WASD or arrows; drag on touch screens.

## Develop
Edit files in `src/`, then run `python3 build.py` to rebuild `duskmarch.html`.

- `art/render_sprites.py`: original 3D character models, rendered into `src/assets.js` (needs numpy and Pillow)
- `src/data.js`: classes, talents, abilities, relics, synergies, enemies
- `src/game.js`: combat, spawning, level-up cards
- `src/render.js`: art and effects
- `src/ui.js`: menus, input, game loop

`test.py` is a bot playtest (needs Python Playwright). Update the file paths in it before running.
