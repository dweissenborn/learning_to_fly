# Working on Learning to Fly

Start by reading the repository documentation. The short path through the game is [README](README.md), [the evidence behind the teaching](docs/why-it-works.md), [the game design guide](docs/game-design.md), and [the decision history](docs/backlog.md). For new island stories, also read [the connected letters and branching routes](docs/ripple-island.md). Check the relevant module, content and evaluation notes before editing. A backlog proposal may still be a proposal. Verify current behaviour in code and by playing.

## The player

- This is a private family learning game. The player loves animals, flying, building places and 8/16-bit games. He enjoys collecting through mazes, finding routes up a tower, platform jumping and discovering secrets. Use original animals, worlds and sounds.
- Keep Reading, Math, Story and Today easy to reach when enabled. Returning should restore the same question, drawing or game. The first island view shows what he has already built. Use the same map for exploring and placing rewards.
- Design each mission around a choice he can understand. Let reading or counting change what his character can do. Make the effect visible and replayable. Favour a clear next move, optional modelling, read-aloud and a way back. Respect movement, sound and reading settings.
- Side games are optional. Keep retries free. Keep existing lesson budgets, assessment rules and privacy boundaries intact. See [game design](docs/game-design.md) for examples and sources.
- During island development, keep a dedicated narrative subagent working in parallel. Ask it to check existing letters, animals and routes, develop the next story, then review the playable choices. Tie each reading and math action to evidence in [why it works](docs/why-it-works.md) and the game design guide. Distinguish a promising game idea from evidence that the player learned something.

## Protect progress

- A learner's log is the source of earned builds. Keep event IDs, island IDs, coordinates, choices, arrivals, scores and old backup formats intact. Project saved places into new artwork. Avoid resetting an existing board to add a feature.
- Check the actual family backup in `apps/web/src/db.ts`, `cloud.ts`, `questSync.ts`, `questBoards.ts` and `api/src/quests.js`. Register every new side quest in the client and server allowlists. Include only authored game fields and keep unfinished lesson answers, private drafts and photos off this path. Use synthetic learners for development and tests. Do not put a child's data, name, private writing, account details or exports in the repository.
- Verify a populated previous save, a fresh learner, repeated import, reload during play and a return from another activity. Confirm earlier builds and unfinished work survive. Test automatic upload, a missing acknowledgement, reconnect, fresh-device restore and two same-named learners with a fake family service. Never clear a real profile to test an upgrade.
- With two disconnected copies of the same save, advance on one and ask for a hint on the other. Reconnect in both orders. On a third copy check the recovered moves, deliberate replays, stamps, and independent changes to text size and colours. An unchanged game should stay quiet on repeated syncs.

Test reconnecting before an earlier save returns. The same revision should retry before the periodic sync. Try My island → Fly the mail immediately after another device sends a parade. In WebKit, block service workers for tests that intercept the family API. Test installed updates separately with the worker enabled and a local server answering the family requests.

Run `e2e/save-update.spec.ts` against the built local preview with the worker enabled. A pending update should leave the Save confirmation and new gear on screen until the player closes them. Check that Keep going stays in view at 320×568 and 568×320 with large type. From a game, try browser Back with Save open. Check that it closes and focus returns to the correct letter with the island name and next action visible. Accept an update in a second tab while playing in the first. Only the tab on Home should reload.

In `e2e/quest-cloud.spec.ts`, make the first family check fail on a linked game. Try Save, bring the game back to the front and test the automatic retry. Require an acknowledgement before showing a family save. A signed-out response must keep the move local.

## Verify the experience

Use `npm run ci` and the relevant Playwright tests. Run the full desktop and touch-phone suite with `npm run e2e` for a release. Check the built offline app, keyboard focus, narrow and large-text layouts, accessibility and motion off. Inspect animation in motion. Report any checks you could not run. Distinguish local tests, the deployment result and an authenticated family session.

For lesson changes, run `npm run e2e -- e2e/lesson-layout.spec.ts e2e/reading-feedback.spec.ts e2e/lesson-recovery.spec.ts modules/math/e2e/lesson-layout.spec.ts`. Also inspect a short laptop screen and a narrow phone with large type. Read the last line of a sign, check that its position agrees with the spoken clue, ask for Help, and return after a detour. Try landscape at 568 × 320, a laptop at 200% zoom, and a shuttle table at the largest type size. Keep the whole stop name with its time. Test the actual tap area above the footer. An element can exist on the page while a toolbar covers it.

Follow a clue to the highlighted words and back to a choice. Check both picture settings. Reopening a question must preserve a partly filled board without supplying a second example. Check that Ask works before an answer and cannot change a result waiting for Next. Keep private writing out of temporary browser checkpoints.

For side quests, check each [direct and story entrance](docs/ripple-island.md), replay a show while a group is unfinished, then verify the original group and the four lesson links. Check five visited islands with builds and earned patches. Check that a short laptop still shows the animal, arcade and lesson buttons together. Return from both the arcade and the animal story to the island view that launched them. Check the focused button is visible, including after browser Back.

Play both flag allocations. Use the painted targets as well as the buttons at 320 × 568 and in short landscape with large text. Check a partial board after an album return, with and without a replay. Listen to the example followed by the player’s own count. Test fresh mail, sent and unsent cargo, and Story off. Earlier letters and sketches must remain playable.

For Seal Rocks, compare the direct and delivered moon. Change the note with the same crew and change the row with the same note. Check the requested fraction, the competing share and the wrong whole. Replay an act above a partly tried ticket, then check it after a fresh-device family restore. Exercise a second Home tab while the first tab is playing.

For show mail, run `e2e/replies.spec.ts` and `e2e/quest-cloud.spec.ts`. Start with an earlier act album, including one unfinished ticket. Check every author, play both letters and compare what actually moves against the requested quantity. Inspect the separate example and its return, the locked invitation, keyboard and painted targets, and the selected stamp after both Back paths. On a populated test profile, check all 29 game boards with a simulated family service. Keep the old five-island arcade rotation intact.

On returning to a game, press a key as soon as the saved move appears. It should count once. Try the same key with focus in navigation, inside a letter and in Save. The game should stay put. With large type, open Hint from the keyboard, check that the hint has visible focus, then Tab back to the choices.

When testing an earned stamp, follow the writer’s clue before the first visit. Try a wrong shore, then land on the right one. Run `e2e/visitors.spec.ts` and both six-workshop cases in `modules/story/e2e/adventures.spec.ts`. Check the first visible screen on a short laptop and a small phone. Include words-only Story, largest text and motion off. Verify partial cargo and a missing stamp each hide the invitation. Leave the original wave, flags and cargo intact.
