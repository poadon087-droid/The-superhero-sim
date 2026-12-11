# Vertical-slice architecture and roadmap

## Starting point and scope

The repository contained only the design brief: no engine, assets, or executable code. This slice uses a browser, a dependency-free canvas renderer with orthographic 3D projection for local buildings, and a pure JavaScript simulation. Package registries were unreachable in the development environment, so the global map uses a hand-drawn, highly schematic continental silhouette rather than a geographic dataset. It is a prototype, not a production Earth simulator. City coordinates are real but the map is only an approximation; the five modeled countries' numbers, institutions, incidents and characters are deliberately fictional and are not estimates of real conditions.

## Boundaries and data

- `data.js`: declarative country/city definitions and character archetypes. The rest of the world is an unlabeled geographic sketch, not simulated countries.
- `simulation.js`: serializable world, fixed daily step, seeded randomness, country policy, stocks, local threats, player actions and event records. No DOM, renderer or real clock. One simulated day is an abstract unit, not a macroeconomic forecast. Units and constants are gameplay abstractions.
- `dispatch.js`: pure four-day schedule and route definitions shared by scene, UI and simulation. `simulation.js` owns all stock debits, rewards, expiry and training effects. Cities store only a call status and a daily patrol flag; a call deadline follows from the saved day. Missed active calls add pressure before policy selection; unaccepted offers expire without penalty. Stipends are external rewards, not government treasury transfers.
- `persistence.js`: versioned JSON saves and validation at the boundary. The simulation state includes RNG state, clock, player position, countries, cities and a bounded event history.
- `scene.js`: canvas scene, orthographic 3D projection and zoom transitions. The global map is a schematic equirectangular sketch with no country borders, not an authoritative geographic dataset. City blocks are procedural, not actual street maps. City markers can be selected; movement and proximity to local sites drive the action UI.
- `main.js`: input, fixed-step clock, UI and save/load orchestration. Simulation continues independently of player actions while unpaused. The renderer interpolates camera motion; it never drives rules.

## Initial rules and invariants

Each country has treasury, food, energy, public approval and policy, plus production/consumption parameters. Each day it produces, consumes, collects revenue, pays upkeep and chooses one policy based on its current situation. Shortages hurt approval and raise local threats. Governments can invest in food and energy production, fund public safety, or support services when their resources and priorities permit. Governments may buy food from a surplus neighbor: food and treasury transfers balance, subject to seller stock and buyer funds. City threats also change autonomously; patrol and relief are personal actions with costs and consequences. Events carry a day, source, affected entities and descriptive consequences. Values are bounded, and a seeded PRNG plus fixed steps makes a saved timeline reproducible.

## Risks and performance constraints

- Country data is intentionally synthetic and sparse; the map has no political borders and should not be interpreted as a territorial claim.
- A single main-thread daily step is adequate for five aggregates. Large-scale expansion needs profiling, batching/workers and hierarchical activation; do not simulate individual citizens globally.
- Geographic projection, simplified polygons and procedurally generated blocks cannot represent terrain, roads or real city layouts. The camera levels are scale transitions in one scene, not four fully realized simulations.
- Browser storage is local to an origin and may be unavailable or cleared; save validation and error reporting are required. Version 2 migrates version 1 worlds at the storage boundary while retaining the v1 slot key; unknown versions are rejected.
- No server authority, multiplayer, anti-cheat, or real-world data pipeline is provided.

## Milestones

1. **Vertical slice:** map, one character, zoom, city movement, independent aggregated country economies, local incidents, player intervention, event log and local persistence; tests for deterministic rules and saves.
2. Expand geography/data provenance, navigation and detailed local scenes; robust accessibility, input remapping and performance profiling.
3. Rich character creator, injuries, equipment, combat, progression and more local interactions.
4. Organizations, recruitment, relationships, diplomacy and consequential territorial control; explicit resource/logistics models.
5. Broader autonomous agents, hierarchical simulation, real content pipeline, save migrations, optimization and production-quality art/audio.

The later milestones are not implemented by this slice. Military, conquest, comprehensive demographics, detailed diplomacy and the majority of the brief remain future work.
