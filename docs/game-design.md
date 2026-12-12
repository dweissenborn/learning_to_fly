# Designing games for Learning to Fly

The promise is simple. He can recognise what he made, choose somewhere to go, use a word or a number to do something there, and see a friend respond. Leaving to read, talk or take a break should feel safe.

Read [why it works](why-it-works.md) for teaching evidence, uncertainty and assessment. This guide explains the game design choices. The arcade examples are design hypotheses. A completed game or a long play session does not establish that learning transferred.

## Design a playable choice

1. Start with an experience. For example, he notices something the animal needs and thinks, “I know a way.”
2. Give him a verb. Steer, count, climb, hop, send or build. Show the verb on the very first screen where it works.
3. Put information in the world that changes his move. A note can tell him which objects to carry, how many more are needed or which ladder reaches a nest.
4. Show the consequence in the world. As he gathers a shell it leaves the beach and fills a slot. A wrong turn leaves the route open. The same number should be visible in the clue, the action and the result.
5. Let him stop at a satisfying point. Offer another path, a replay or a return to the exact island. Restore unfinished play after a detour or reload. Never make someone spend an earned piece to retry.

## Why these choices

| Lens | What the source supports | How we use it here |
| --- | --- | --- |
| [Hunicke, LeBlanc and Zubek, Mechanics, Dynamics, Aesthetics](https://www.cs.northwestern.edu/~hunicke/MDA.pdf) | A way to reason from rules through play to the experience a player has. | Work backwards from discovery or mastery. If the rule is a one-square move, watch whether he plans a path or simply taps at random. Change the cue or control if play diverges from the intended experience. |
| [Habgood and Ainsworth, intrinsic integration](https://tca2.education.illinois.edu/docs/librariesprovider23/default-document-library/j-of-the-learning-sc-2011-habgood.pdf) | Two studies compared ways of connecting arithmetic to one educational game. Generalisation to other games and learners is uncertain. | Let the operation deliver the move. Counting the gap changes where the animal lands. A quiz between unrelated jumps would teach a different habit. |
| [Ryan, Rigby and Przybylski, self-determination and games](https://link.springer.com/article/10.1007/s11031-006-9051-8) | Their studies connect perceived autonomy and competence with enjoyment and play. | Give a real choice of activity, understandable controls and a small success he can cause. Animal friends provide continuity. These design choices have not been evaluated with this learner. |
| [WWC reading comprehension](https://ies.ed.gov/ncee/wwc/PracticeGuide/14) and [elementary mathematics](https://ies.ed.gov/ncee/wwc/PracticeGuide/26) | Comprehension strategies, explicit instruction, representations, number lines and word problems have teaching guidance. | Offer a short rereadable clue, a hint tied to the words, a worked count on request and another independent turn. Teach in lessons. Keep optional play outside mastery, daily allowance and point calculations. |

## How the islands fit together

The paintings are the persistent home. Commit an earned build once. Keep its old tile and ID. A numbered flight visits builds in order. A gold marker means he placed it. A green marker means a quest opened it. All nine familiar animals should remain recognisable in a sketch, a large painting and a tiny sprite.

For a new story, draw the path from each decision to the next letter. In [Ripple Island](ripple-island.md) two clues narrow the choice of boat, then either shore is a valid plan. The same tap changes the story, the animation and the next calculation. Record the actual landing before animating. Keep the album separate from the active trip. A replay must leave the next question exactly where he put it. A story proposal still needs a playable check on short screens with speech and large type.

The [two bridges](ripple-island.md) reuse the arcade’s pixel grid. The sign, the taps, Loop’s response and the final show share the same [arch and hook data](../apps/web/src/flight/moonStory.ts). Keep the useful endpoints in view. An empty hook and an extra bat mean different things. If he asks two bats to wave after five, only two should stay lit. Keep the count legible without motion or sound. Verify that a replay reached from the album leaves the active trip alone.

On [Little Flag Island](ripple-island.md#little-flag-island) the two crews ask for different amounts. Give both requests a voice and keep the seven places on the same beach. All five flags can come back. The example uses its own five flags and ends before the next move. Name the player's count separately. A final grouping has to match the equation, the flags that sail and the number of crabs on the sand. Two solutions and five scenes leave a reason to try another plan.

For [Skip’s moon show](ripple-island.md#seal-rocks), let him choose which pair performs. Changing just the note can change what that same pair wants. Changing just the row changes the size of each share. A ticket opens actual windows on the pixel stage. The separate example keeps the player’s ticket intact. The four finished acts can be watched for fun without recording an answer. A direct visitor sees Skip’s own moon. A visitor who sent one from Loop can find the bat on their copy.

A callback needs a saved fact. Use the [Story module’s public hook](../modules/story/src/index.ts) only when enabled. A crew can have received boards even if the player never opened its workshop. If no evidence survives on this device, start with a fresh letter. Use the same rule for the passenger in Speck’s sketch. Check which parades the player has seen, since importing an album can change the order.

The arcade is a short side trip. Use original characters, layouts, music and drawings. Capture the feel of 8/16-bit play through crisp silhouettes, limited palettes, expressive poses, readable tile edges, simple inputs and immediate sound. Use ordinary readable type for clues. Leave the first move to him. Let ambient motion settle within a few seconds. In reduced motion, show the entire result as a still.

| Kind of play | What he can work out | Fair recovery |
| --- | --- | --- |
| Collect through a maze | Match the note to the right object and count what remains. | He can backtrack and keep what he collected. |
| Climb a tower | Compare number signs. Read a clue to choose between two pictures. Work out the last number. | Point back to a word or show a count on that same floor. |
| Jump between platforms | Work out the direction and distance of a hop. | Let him try a different jump from a safe place. |

The code in [arcade](../apps/web/src/arcade) keeps the move rules in `games.ts` independent of the pixels in `draw.ts`. Every animal draws its own island, four poses and a delivery that uses the actual quantity collected. Each island has a separate game book. Each move updates one game in an IndexedDB transaction. Until it commits, the browser keeps a temporary copy of the move for that learner, island and game so an immediate reload can recover the landing. A second tab must be able to add a star without rolling back a completed trail. Keep the game book in the private file backup. A linked learner also gets a family copy with all three trails, patches and stars. A downloaded game must combine discoveries without resetting a later round.

## Review through the player's eyes

- Can he tell who he controls, what to do first and what just changed without an adult explaining the interface?
- Can he see the words that decide the answer? A train sign must include the destination, even at the largest text setting. The middle door should be in the same place in the picture, the read-aloud order and the choices. Attach each step number to the object he picked. Bring requested help into view and keep the page still when a timed hint appears.
- Can he get from Help to the relevant sentence or timetable row and back to an answer without hunting? Keep the first available choice visible when the question takes a whole screen. Turning off optional picture cues should leave the signs he has to read. When pictures are on, show the named tools or quantity. Two full bottles and two empty bottles should look different.
- Does the action still work with a keyboard, touch, large text, no sound and reduced or no movement? Try it on a narrow screen. Keep a visible equivalent of any audio cue. Avoid flashing, precise timing and forced repeated presses. See [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/avoid-repeated-inputs-button-mashingquick-time-events/) and [W3C on interaction animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
- Can he take a detour to Today or a lesson, reload, switch islands, then return to the same position with the same finds? Verify the game backup in a second synthetic profile. Confirm what stays local and what actually syncs.
- Does the first island after an update still look like his? Test both a populated save and an empty one. Check the story he sees against his actual build IDs, arrival dates and route choices.
- Did he use the clue or just discover a button sequence? A grown-up can try a different small example later. Respect his choice to stop. Keep observations private and avoid adding telemetry to answer a design question.

## Designing a letter the player can use

Work from the [letters](../apps/web/src/flight/replies/letters.ts) through the [controls](../apps/web/src/flight/replies/play.ts) to the [return visit](../apps/web/src/flight/replies/homecoming.ts). For each animal, the second request changes the relevant words and the numerical answer. The same fish has different tail markings, the train crosses on a different side of the river, the sled travels in the other direction, and Fern needs a different group of stars. A player who memorised the first solution should have a reason to read again.

Use the lenses under [Why these choices](#why-these-choices) to review a new game. The quantity has to do work. Each gust should move the kite through the bows it collects. Each pair of ants should get seats on the train. Confirm both the active animation and its final still. Let the player choose either rail, steer back, turn a bend again or reverse a switch. Separate an example’s objects from the current turn and offer an explicit way back. Leave the whole note available while playing.

The [save](../apps/web/src/flight/replies/passport.ts) keeps both letters, each partly played position and two independently earned stamps per animal. Any new controls should be reachable on the picture, on labelled buttons and by keyboard. Verify a hint reaches the end from every reachable position. Check that clicking a number actually operates its bend or bell. Keep the lesson engine out of the loop.

### Let an earned object travel

Give the stamp a use the player can predict from its shape or what happened on the trip. Rusty’s boat can fit between two moons. Dot can sing into Zig’s shell. Ask the question before the trip. Wait for a real landing and a deliberate press before showing what the animal does. The next choice belongs to the player.

Use the existing [show and stamp records](ripple-island.md#when-the-visitor-steps-off-the-stamp) to decide whether a visitor can appear. In the moon show, keep even a wave of zero visible as zero. In the workshop, count only boards already delivered. Offer every visit again. Keep it outside lesson scoring, mastery, points and the upload queue.
