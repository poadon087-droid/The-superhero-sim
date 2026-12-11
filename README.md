# Living Earth: Superhuman Dominion

A playable **vertical-slice prototype**, not the complete game in the design brief. Create one character, navigate a schematic world, move around a small 3D-projected district, and intervene in local incidents while five aggregate country simulations run independently. This repository started with only the brief; see [architecture and roadmap](docs/ARCHITECTURE.md) for system boundaries, risks and future milestones.

## Run

Requires Python 3 and a modern browser with JavaScript, canvas and localStorage. The `npm` commands also require Node.js 18 or newer. There are no runtime packages or build step.

```sh
npm run dev
# Open http://localhost:5173
```

Alternatively run `python3 -m http.server 5173` from the repository root. Use an HTTP server rather than opening `index.html` directly, because the game uses ES modules. Tests require Node.js 18 or newer:

```sh
npm test
```

## Play

1. Name your character, pick an origin and starting city, then enter the world. The operative is an ordinary human; Titan has stronger responses and more health; Velocity moves faster and travels more cheaply.
2. Select any of the five city markers or use the city selector. The intelligence panel displays that city's threat and its country's stocks, approval and current government priority. Select another city and pay its travel cost to relocate instantly.
3. Use the four observation-scale buttons or scroll on the map. **City** and **Character** views follow your character, not the selected destination. Move with WASD, arrow keys, or the on-screen arrows. Approach the red **Incident**, mint **Relief station**, or gold **Safehouse** marker to enable its action.
4. Responding to an incident reduces threat, costs stamina and health, and earns credits and XP; strength and level affect the reduction. Relief costs credits and adds food and approval while reducing threat. Recovery costs credits and restores health and stamina. You also recover 4 health and 8 stamina per day for free, even if you run out of credits. There is no victory or defeat screen in this slice.
5. Pause the world or choose ½×, 1×, 2× or 4× at the top. At 1×, five active real seconds equal one simulated day. Pausing stops daily simulation, but not movement or personal actions. The browser may throttle background tabs; no offline time is simulated.
6. **Save** and **Load** use one local browser save slot. Starting a new world does not overwrite it until you save. Day, fractional day, speed, RNG, character, resources, policies and event history persist; camera and selected destination reset on load. Clearing site data clears the save. Storage errors and invalid or unsupported saves are reported in the interface.

## Field dispatch update

**Try a first shift:** start in London and choose **Go to your city**. You arrive at the safehouse. Collect the grid supplies, follow the violet line southeast to the Substation, and deliver. The first London call uses 5 energy from the UK's actual reserves and pays 30 credits and 30 XP. Press **E** near a site for its contextual action, or use the dock buttons to choose explicitly. If you want time to learn the controls, pause or slow the clock.

- Every four days the districts rotate among a clinic cold-chain run, a grid restart and a shelter kitchen delivery. Inspect the city selector before traveling: each city has its own call. Pickup requires available national stock. Deliver by the **end** of the listed day to reduce threat, improve approval and earn a dispatch stipend. Ignoring an offer is free; accepting and missing it consumes the supplies and adds local pressure, even if you leave town.
- Patrol now resolves at most one incident per city per day. Completing a call, a patrol and a relief delivery earns the first level-up. In **Your identity**, permanently choose **Endurance** (lower patrol stamina cost) or **Logistics** (lower relief cost).
- The original save slot still works. Version 1 worlds open with fresh dispatch boards and no specialty; saving writes version 2, including active deliveries, training and same-day patrol status.

## What is simulated

The United States, United Kingdom, Brazil, Japan and Kenya each have one featured city and fictional starting values. Each daily step produces and consumes food and energy, collects revenue, pays upkeep and updates approval and city threat. Countries can trade food when reserves run low: the buyer pays the seller, and a seller reserves enough food for its own needs. Governments independently invest in food or energy, fund public safety or support public services according to their needs and treasury. Incidents gradually recur even in stable cities; shortages lower approval and increase local pressure, while player relief changes those same stocks and approval. Events record the day, source, affected entities and consequences; the latest 80 are retained.

All values are gameplay abstractions, **not real-world statistics or predictions**. Patrol rewards and relief purchases interact with an unmodeled external economy; national food trades themselves conserve money and food. Production, consumption, taxes, upkeep and investments are explicit sources or sinks. This is not a balanced macroeconomic model.

## Known scope and limitations

- City coordinates are real, but the hand-drawn continental map is highly schematic, has no country borders, and is not an authoritative geographic dataset. The rest of Earth is not simulated. Local buildings and streets are procedural and do not depict real city layouts.
- The canvas uses orthographic projection of simple 3D city blocks, not a full 3D engine, terrain, animated characters or photorealistic assets. Movement is bounded to one small district and has no collision. Zoom levels are transitions in this scene, not separate fully realized simulations.
- The action at an incident is an abstract resolution, not a combat, weapon or superpower system. Character creation is limited to name, origin and starting city; progression improves incident effectiveness and unlocks one field specialty. There are no autonomous individual NPCs, organizations, diplomacy, military logistics, conquest, detailed economies, relationships or multiplayer.
- The independent agents are deterministic country-level rules, not a comprehensive AI society. Event history is bounded. Only local saves are supported; there is no cloud synchronization.
- Tests cover simulation rules, deterministic continuation, economic transfers, save validation, a canvas-renderer smoke test, and UI wiring through a lightweight mock DOM. They do not replace real-browser visual, accessibility or performance testing.
