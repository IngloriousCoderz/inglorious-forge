---
name: game-recipe
description: The recipe for making an Inglorious Forge game - goals as numbers, a visual brief and AI art prompts, a static mockup animated before the real renderer, a tested core, simulation batches, juice, demo-proofing, and proposing generic code for upstream. Load when starting a new game or a new chapter, level or look for one.
---

# Game Recipe

The path a Forge game takes from idea to a stage demo. APIs live in [engine](../engine/SKILL.md), testing in [engine-best-practices](../engine-best-practices/SKILL.md), scaffolding in [create-game](../create-game/SKILL.md).

## 1. Before any code

- One paragraph: the fantasy, the player's verb, the short loop (what a player does in the first 30 seconds, and again).
- **Success as numbers**: "a stranger is playing within 15 s", "a round lasts 3 minutes", "a protocell forms in 7 runs out of 10". **Anti-goals** too: "players can't tell which piece is theirs".
- Non-goals that narrow the work on purpose ("no sprites, ASCII only"). A narrow style is cheap and looks deliberate.
- Who plays where: one screen, online with friends, or phones as controllers of a projector. Any of the last two means [server](../server/SKILL.md) from the start: keep handlers deterministic (seeded RNG in state) and inputs as events stamped with the sender.

## 2. Visual brief

Write the look in words before drawing it; it becomes the prompt for agents and image models, and the yardstick for review. Keep it in the repo (`docs/art-brief.md`).

- **Mood in one sentence**, a scene not adjectives: "a night meadow, navy to violet, fireflies, a warm glow round the egg".
- **A palette with roles**: 4–6 colours, each meaning one thing (amber the present, violet the past; red only for damage). Players learn the code.
- **Two fonts**: one for display and big numbers, one for labels (`tabular-nums` on numbers).
- **Tokens**: palette, fonts, spacing, one easing curve, as CSS variables or a `palette.js`, used everywhere from day one.
- Ask the user for the style when it isn't given: offer 2–3 short briefs in different directions (medium, palette, mood) and let them choose, rather than picking a default look.

### Prompting for art

- For an image model: the medium ("neon ASCII art on black", "flat low-poly, flat shading, rim light"), the palette as hex codes, the subject, the framing (1280×720, floor line at 80%), and what to avoid (text, logos, gradients). Describe techniques, never "in the style of" a named game or artist.
- Generate a set, keep one, then make every other image with the same prompt changing only the subject. Save the prompt with the images.
- Image models are for what stays still: backdrops, title cards, stills. What moves or shows the game's state is drawn in code, in a palette sampled from the art.
- For an agent writing render code: paste the brief and the mockup, and ask for the scene described in a comment first, then the code.

## 3. Static mockup, then animate it

1. **A static mockup**: one throwaway HTML page or canvas showing one frozen moment at the target quality (a mid-game frame, the HUD, a card). Fake data, no engine. The user approves it.
2. **Animate the mockup**: the same page, autoplaying fake data, with the motion and juice (wobble, particles, transitions). Cheap to change, and it settles the feel before anything depends on it.
3. The approved mockup is the **quality bar**: the real renderer is reviewed against it, side by side, with screenshots.

Meanwhile the core can be built and simulated (sections 4–5): the look and the rules don't wait for each other.

## 4. Contract and core

- **A contract in code**, not prose: named constants (grid, palette, every tuning number), entity shapes, event names, the input format, with a test. Whoever builds against it stops and asks if it seems wrong.
- **A tested core** first: the rules as plain functions or types, deterministic (all randomness through a seeded `createRng` kept in the state), driven frame by frame with `createGame` from `@inglorious/engine/test.js`.
- When the work splits cleanly (simulation / view / UI / network), build it in parallel lanes on disjoint files, each against the contract, merged in a fixed order.
- Big worlds (hundreds of agents) live in typed-array pools, not as plain objects in the store: drafting a plain world of 300 organisms cost 30 ms a frame.

## 5. Simulation batches

Start as soon as the core runs, while the look is still being made.

- A **headless harness** that plays the core without a view, many seeds at a time.
- **Simulated players** (random, greedy, one per play style) that send input through the same path as a human. They double as bots, an attract mode and playtest stand-ins.
- **Targets written as numbers** (`docs/balance-targets.md`: median run length, score range, how often the key moment happens), checked by the batches and turned into tests.
- Report each batch as a table per setting and seed range; look for the master dial (the one parameter that moves everything).

## 6. Make it feel alive

- **Effects as events**: a handler that sees something happen (a bond, a birth, a hit) notifies the effects (particles, a flash, a shake, a sound); a core in plain JS with no `api` writes it to an event list that the handler running it turns into events ([engine](../engine/SKILL.md), Effects). Everything goes through the store; the core knows nothing about the view.
- **Show state in the shape**, not only colour: traits grow spikes, tails, buds; states get faces (happy, hit, sleeping).
- **Render-side memory** per entity (trails, last health, eased values) stays in the view, so the core stays lean.
- Cheap depth: a background drawn once offscreen, glow sprites cached per colour and size and drawn additively, drifting motes, a vignette. One hero object in 3D can carry a 2D scene.
- Film grammar for story beats: cuts through black, a slow push-in, title cards.
- Respect `prefers-reduced-motion`.

## 7. Play, tune, demo-proof

- Playable within the first hour; most of the time goes into playing and tuning.
- Screenshot scenarios for every moment worth seeing, re-run after visual changes.
- A demo flag (`?demo`) that makes the key moment certain, presenter keys to jump ahead, an attract mode, a 60-second script.

## 8. Propose upstream

At each milestone, list what any game could use: renderers and draw helpers, effects, steering, physics, camera moves, harnesses, test helpers. Propose moving each to Forge (`@inglorious/renderer-2d`, the engine, `@inglorious/utils`, pure physics in `@inglorious/utils/physics`) to the user, with where it is now and where it would go. Move it once it works, not when a second game needs it; only what is still being tuned waits. Once Forge publishes it, the game adopts it and drops its copy.
