# Working on Learning to Fly

Start by reading the repository documentation. The short path through the game is [README](README.md), [the evidence behind the teaching](docs/why-it-works.md), [the game design guide](docs/game-design.md), and [the decision history](docs/backlog.md). Check the relevant module, content and evaluation notes before editing. A backlog proposal may still be a proposal. Verify current behaviour in code and by playing.

## The player

- This is a private family learning game. The player loves animals, flying, building places and 8/16-bit games. He enjoys collecting through mazes, finding routes up a tower, platform jumping and discovering secrets. Use original animals, worlds and sounds.
- Keep Reading, Math, Story and Today easy to reach when enabled. Returning should restore the same question, drawing or game. The first island view shows what he has already built. Use the same map for exploring and placing rewards.
- Design each mission around a choice he can understand. Let reading or counting change what his character can do. Make the effect visible and replayable. Favour a clear next move, optional modelling, read-aloud and a way back. Respect movement, sound and reading settings.
- Side games are optional. Keep retries free. Keep existing lesson budgets, assessment rules and privacy boundaries intact. See [game design](docs/game-design.md) for examples and sources.

## Protect progress

- A learner's log is the source of earned builds. Keep event IDs, island IDs, coordinates, choices, arrivals, scores and old backup formats intact. Project saved places into new artwork. Avoid resetting an existing board to add a feature.
- Distinguish linked family data from local-only game boards. Check the actual data paths in `apps/web/src/db.ts`, `cloud.ts` and `Bookmark.tsx`. Use synthetic learners for development and tests. Do not put a child's data, name, private writing, account details or exports in the repository.
- Verify a populated previous save, a fresh learner, repeated import, reload during play and a return from another activity. Confirm earlier builds and unfinished work survive. Test with a fake family service when changing sync. Never clear a real profile to test an upgrade.

## Verify the experience

Use `npm run ci` and the relevant Playwright tests. Run the full desktop and touch-phone suite with `npm run e2e` for a release. Check the built offline app, keyboard focus, narrow and large-text layouts, accessibility and motion off. Inspect animation in motion. Report any checks you could not run. Distinguish local tests, the deployment result and an authenticated family session.
