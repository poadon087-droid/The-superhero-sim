# MASTER DEVELOPMENT PROMPT — LIVING EARTH: SUPERHUMAN DOMINION

Act as a senior AAA game director, principal game architect, simulation engineer, AI systems engineer, gameplay designer and technical artist.

Your mission is to design and build a production-quality 3D top-down superhero world simulation game.

---

## 1. CORE CONCEPT

Create a living simulation of Earth using real-world geography and recognized countries, with fictional superheroes, villains, organizations and events.

The player controls ONE individual character, not an entire country.

The player can be an ordinary human using conventional weapons, a superpowered individual, a hero, a villain or an aspiring global ruler.

The world must operate independently through interconnected autonomous AI systems. The player is one participant in a much larger simulation.

---

## 2. WORLD SIMULATION

Build a persistent global simulation containing:

- All recognized countries, territories, borders and major cities.
- Governments, political leadership, laws, taxation and public opinion.
- Population, demographics, employment, education and migration.
- GDP, currencies, banking, markets, inflation, debt and trade.
- Agriculture, food, water, energy, oil, minerals and manufacturing.
- Infrastructure, transportation, communications and utilities.
- Military organizations, conventional equipment, personnel, logistics, ammunition and inventories.
- Diplomacy, alliances, intelligence organizations, sanctions and international conflicts.
- Crime, corruption, disasters, protests, revolutions and political instability.

Every system must influence other systems. For example, war affects trade, resource availability, government spending, public opinion and economic stability.

Use data-driven world definitions rather than hardcoding every country's behaviour.

---

## 3. AUTONOMOUS AI WORLD

Create independent AI decision-making for:

- Governments and political leaders.
- Military organizations and commanders.
- Intelligence agencies.
- Superheroes and villains.
- Businesses and economic organizations.
- Citizens and population groups.
- Criminal organizations and independent factions.

AI entities must have goals, resources, personalities, relationships, priorities, knowledge and decision-making capabilities.

The world must continue evolving without player involvement.

Countries can develop technology, change governments, negotiate, compete, form alliances, experience crises and respond to emerging threats.

Implement long-term memory, event history, relationship tracking and believable consequences.

Do not use expensive LLM calls for every NPC or simulation tick. Use efficient deterministic AI, utility systems, behaviour trees and strategic decision models. Reserve optional advanced AI for meaningful high-level interactions.

---

## 4. PLAYER AND CHARACTER SYSTEM

Provide both predefined superheroes and a comprehensive original-character creator.

**Character customization:**

- Appearance, clothing, identity and personality.
- Origin story and character alignment.
- Superpower selection and combinations.
- Strength, speed, intelligence, durability and stamina.
- Health, injuries, recovery and training.
- Experience, progression and ability unlocks.

Superpowers may include flight, super strength, speed, telekinesis, energy manipulation, regeneration, invisibility, elemental abilities and other original powers.

Support ordinary human gameplay with conventional weapons, equipment, vehicles and progression.

Allow players to own money, homes, properties, companies, businesses and vehicles.

Allow the creation of secret organizations, headquarters, superhero teams and independent armies. Support recruitment of heroes, villains and other characters.

---

## 5. WORLD INTERACTION AND CONQUEST

The player must be able to influence the world through personal actions.

Support:

- Exploration and interaction with cities.
- Combat and encounters.
- Negotiation and diplomacy.
- Supporting or opposing governments.
- Influencing public opinion.
- Building organizations and political influence.
- Territorial occupation and annexation.
- Liberation and independence movements.
- Installing governments and ruling territories.

Conquest must have persistent consequences, including resistance, international reactions, economic disruption, political instability and governance challenges.

Never make conquest an automatic victory button.

---

## 6. MILITARY AND RESOURCE SIMULATION

Create interconnected inventories and supply systems.

Track relevant resources such as:

- Fuel, electricity, food, water and raw materials.
- Money, industrial capacity and manufacturing.
- Weapons, ammunition and military equipment.
- Vehicles, aircraft, naval assets and missile inventories.
- Personnel, maintenance, transportation and supply availability.

Equipment must have ownership, condition, availability, maintenance requirements and production costs.

Use believable, abstracted strategic military simulation rather than treating military assets as unlimited or instantly available.

---

## 7. TIME AND WORLD EVENTS

Implement a flexible simulation clock:

- Pause and resume.
- Real-time progression.
- Slow motion.
- Multiple speed settings.
- Persistent world saves.

Generate a dynamic event system with news, incidents, political developments, economic changes, military developments and superhero events.

Every major event should have a source, timeline, affected entities and consequences.

---

## 8. GRAPHICS AND PRESENTATION

Create a distinctive, accessible and immersive visual identity.

Use high-quality stylized realism rather than excessive photorealism.

**Visual priorities:**

- Detailed but clean 3D environments.
- Beautiful lighting, shadows and atmospheric effects.
- Recognizable buildings, roads, terrain and landmarks.
- Distinctive countries, cities and environments.
- Smooth character animations and readable combat effects.
- Detailed vehicles, crowds and environmental interactions.
- Clear visual indicators for ownership, conflict and important events.

The game must remain visually understandable, even when many systems are active.

### Adaptive camera

Implement four seamless levels of zoom:

1. **GLOBAL:** Earth map, countries, borders and international developments.
2. **COUNTRY:** Regional geography, military installations, resources and cities.
3. **CITY:** Streets, buildings, infrastructure, people and local events.
4. **CHARACTER:** Detailed individual character movement, animations, interactions and combat.

Transitions must be smooth, intuitive and performant.

Use visual simplification and level-of-detail systems at different zoom levels.

---

## 9. USER EXPERIENCE

Design an intuitive interface that makes an extremely complex simulation easy to understand.

Include:

- Interactive world map.
- Character dashboard.
- Country and city information panels.
- Economy and resource dashboards.
- Military and organization management.
- Event and international news feeds.
- Diplomacy and relationship interfaces.
- Inventory and progression screens.
- Contextual interactions and clear notifications.

Avoid overwhelming the player with unnecessary menus. Show relevant information at the appropriate camera level.

---

## 10. TECHNICAL ARCHITECTURE AND PERFORMANCE

Build a modular, scalable architecture with separate systems for:

- World and geographic data.
- Simulation clock and event scheduling.
- Population and economic simulation.
- Government and diplomacy.
- Military logistics and strategic AI.
- Character progression and abilities.
- Combat and interactions.
- Organizations and recruitment.
- Rendering, camera and UI.
- Persistence and save/load.

**Use hierarchical simulation:**

- Detailed simulation near the player.
- Regional simulation for distant areas.
- Aggregated statistical simulation for the rest of the world.

Do not attempt to simulate every citizen, vehicle or military unit at full fidelity simultaneously.

Use efficient data structures, asynchronous processing where appropriate, deterministic simulation where possible, profiling and memory management.

Support configurable simulation detail and scalable performance.

---

## 11. DEVELOPMENT REQUIREMENTS

First inspect the existing project, engine, codebase and available assets.

Preserve working functionality and use the existing technology stack unless there is a compelling technical reason to change it.

**Before major implementation:**

1. Establish the technical architecture.
2. Define core data models and system boundaries.
3. Identify technical risks and performance constraints.
4. Establish a realistic milestone-based development roadmap.

Then implement incrementally, beginning with a genuinely playable vertical slice.

**Prioritize:**

1. World map and geographic navigation.
2. Character creation and movement.
3. Camera zoom transitions.
4. Basic world simulation and autonomous country AI.
5. Economy and resource systems.
6. Combat, weapons and superpowers.
7. Organizations and recruitment.
8. Diplomacy and territorial control.
9. Deeper autonomous world simulation.
10. Visual polish, optimization and expanded content.

Every implemented feature must be functional and integrated. Do not substitute fake buttons, static dashboards, placeholder interactions or disconnected mock systems for actual gameplay.

Create automated tests for important simulation rules, save/load reliability, AI behaviour and economic consistency.

Document architecture, assumptions, limitations and setup instructions.

---

## 12. QUALITY STANDARD

The final product must feel like a coherent living world, not a collection of unrelated game mechanics.

**Prioritize:**

- Gameplay depth.
- Believable world behaviour.
- Player freedom.
- Meaningful consequences.
- Visual clarity.
- Responsive controls.
- Long-term replayability.
- Performance and stability.

Never claim a system is complete unless it is implemented, integrated and tested.

When scope exceeds available development resources, implement a working, extensible foundation and clearly identify remaining work rather than pretending to deliver an entire simulated planet immediately.

---

## ULTIMATE DESIGN GOAL

Create an immersive Earth simulation in which the player begins as a single individual and can rise from an ordinary human to a superhero, powerful organization leader, national ruler or global superpower — while every country, economy, government, military, organization and character continues making independent decisions.

The world must not revolve around the player. The player must learn to survive, influence and reshape a world that already exists.
