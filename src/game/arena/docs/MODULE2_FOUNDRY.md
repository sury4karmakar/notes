# Open FPS — Arena Module 2: Foundry

## Outcome

Foundry is the available competitive industrial arena. Selecting **Start 3v3 Match** in the Lobby and confirming Foundry lazily loads the map, builds one bounded warehouse scene, and starts the standard five-minute Blue-versus-Red match.

Foundry owns the world only: industrial geometry, environment, collision, tactical points, and spawn data. The reusable 3v3 rules are specified separately in [TEAM_COMBAT.md](TEAM_COMBAT.md).

## What is implemented

### 1. Map registration and lazy loading

- [x] `foundry` is an available `ArenaMapId` and the default competitive-map selection.
- [x] The Lobby describes Foundry as a 3v3 industrial team arena.
- [x] `MAP_REGISTRY` dynamically imports `arena/foundry/createFoundry` only after Foundry is selected.
- [x] The map exports the common `createArena` builder signature.
- [x] `assets.ts` provides the map-owned loading boundary; Foundry currently uses Babylon primitives and declares no GLB models or textures.

### 2. Warehouse world and environment

- [x] Build a 48-by-36 bounded warehouse with a collidable floor and perimeter walls.
- [x] Add split roof panels, cross-beams, a central furnace, and a raised north loading dock with a broad ramp.
- [x] Add west/east tanks, pipe racks, south ingots, dock crates, structural columns, and L-shaped spawn bays as combat cover.
- [x] Use Foundry-owned cool warehouse fog, sky sphere, hemispheric and directional light, warm furnace light, and PCF shadows.
- [x] Keep non-gameplay decoration non-collidable and non-pickable where appropriate.

### 3. Collision and arena contract

- [x] Register the floor, walls, machinery, dock, ramp, cover, and spawn shields as collidable map geometry.
- [x] Mark every registered collision mesh with the shared arena-collision metadata and enable Babylon collisions/picking.
- [x] Return `ArenaBuildResult` with Foundry id, shadow generator, collision meshes, spawn data, and tactical data.
- [x] Validate all returned arena data through `validateArenaBuildResult`.
- [x] Validate every Foundry spawn, patrol, navigation, and cover coordinate remains finite and inside the playable boundary.

### 4. Spawns and tactical navigation

- [x] Provide three Blue-side respawn points and three Red-side respawn points.
- [x] Use the first Blue and Red points as the initial player and opposing-team spawns.
- [x] Add L-shaped spawn-bay shields to prevent direct spawn-to-spawn fire while retaining wide exits.
- [x] Provide a 12-point patrol route around the warehouse lanes.
- [x] Provide explicit navigation points for spawn-bay escape, side-lane connectors, furnace approaches, and every cover/peek point.
- [x] Provide eight named cover positions with paired peeks around the furnace, pipes, tanks, and south ingots.
- [x] Render the two initial spawn pads with Blue and Red visual identifiers.

### 5. Shared-system integration boundaries

- [x] `createScene.ts` selects `TeamCombatSystem` for Foundry; Foundry does not import combat, bot AI, weapon, HUD, match, or settings implementations.
- [x] Shared player, weapon, bot view, pickup view, audio, HUD, and match systems consume the arena result through their contracts.
- [x] Foundry relies on shared arena disposal when its scene is disposed; it owns no long-lived application state.
- [x] Training Ground remains a separate direct practice activity and does not build Foundry.

## Verification status

### Code verification completed

- [x] Foundry builder validates its local point data before returning.
- [x] Shared map loading validates the complete arena result.
- [x] `npm run typecheck`
- [x] `npm run build -- --configLoader runner`
- [x] `git diff --check`

### Manual verification still required

- [x] Confirm Foundry is absent from the initial application load and is built only after match setup.
- [x] Confirm player and bots can traverse the loading ramp, all lanes, cover routes, and spawn-bay exits without collision or navigation stalls.
- [x] Confirm collision prevents leaving the warehouse and shots are blocked by all intended cover.
- [x] Confirm lighting, fog, furnace glow, and shadows preserve target readability across the map.
- [x] Confirm repeated Lobby → Foundry → Lobby transitions leave no map meshes, lights, observers, or collision registrations behind.

## Arena rules

- Foundry provides world data only; it never decides team membership, damage, score, pickups, armor ownership, or respawn protection.
- New Foundry assets belong in `arena/foundry/assets.ts` so they remain behind the dynamic import.
- All player- and bot-blocking geometry must be returned in `collidableMeshes` and pass the shared arena validator.
- Every tactical coordinate must be kept within the playable bounds and updated with geometry changes.
- Changes to Foundry team rules belong in [TEAM_COMBAT.md](TEAM_COMBAT.md), not in the map builder.

## Primary implementation files

- `src/game/arena/foundry/createFoundry.ts` — geometry, collision registration, tactical data, spawn pads, and local validation.
- `src/game/arena/foundry/createFoundryEnvironment.ts` — Foundry fog, lighting, sky, and shadow configuration.
- `src/game/arena/foundry/assets.ts` — map-owned future asset manifest and load hook.
- `src/game/arena/mapRegistry.ts` — lazy map loading and common builder resolution.
- `src/game/arena/arenaTypes.ts` — shared arena contract and build-result validation.
- `src/game/combat/TeamCombatSystem.ts` — reusable Foundry-selected 3v3 combat implementation; see [TEAM_COMBAT.md](TEAM_COMBAT.md).

## Implementation summary

Foundry is a lazily loaded industrial warehouse designed around a central furnace, side processing lanes, a raised north dock, and protected team spawn bays. Its map module supplies validated geometry and tactical data to shared systems, while all 3v3 combat rules remain isolated in the reusable team-combat specification.
