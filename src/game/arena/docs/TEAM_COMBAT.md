# Open FPS — 3v3 Team Combat Specification

## Purpose

This is the reusable rule specification for the local 3v3 team-combat system. Foundry is its current consumer, but a future competitive map must consume the same combat module rather than duplicate its rules.

The map supplies only world, spawn, navigation, and cover data. `TeamCombatSystem` owns local combat authority, state, scoring, respawns, supplies, armor, and bot adapters.

## Current match

| Item | Current rule |
|---|---|
| Match length | Five minutes |
| Teams | Blue versus Red, three combatants per side |
| Blue roster | Local `player`, `blue-bot-1`, `blue-bot-2` |
| Red roster | `red-bot-1`, `red-bot-2`, `red-bot-3` |
| Current controllers | One local human and five `BotAI` instances |
| Score | One point to the attacking team for every elimination |
| Winner | Higher Blue or Red team score when the timer ends; equal scores draw |

The five bots are local stand-ins for future remote-player slots. Team state is independent of the actor controller, so an AI can later be replaced by a network controller without changing combat rules.

## Combat state and authority

- Each combatant has team, health, armor, armor expiry, ammunition, alive/dead state, respawn time, and spawn-protection time.
- `TeamCombatSystem` is the local combat authority. Friendly-fire rejection occurs there, before damage is applied.
- Player weapon hits resolve only against Red combatants; Blue bot hit meshes are recognized but rejected.
- Bots select only living hostile combatants and their attack port applies damage through `TeamCombatSystem`.
- A headshot uses the shared 3× damage multiplier; body hits use base damage.
- Combatants begin with 100 health. Team bots use a local shared 90-ammunition counter; the player retains `WeaponSystem` magazine/reserve handling.
- The HUD shows team score and local-player state only. It must not expose individual enemy health.

## Death, score, and respawn

- An elimination awards one score point to the attacking team, including bot-versus-bot eliminations.
- Death clears the victim's armor, disables its active controller/body as appropriate, and creates one neutral supply at the death position.
- A combatant respawns after 1.8 seconds with 1.5 seconds of spawn protection.
- Respawn selection first prefers an unoccupied spawn for that combatant's team, using 2.2 units of teammate clearance; it then chooses the candidate farthest from living hostile combatants.
- Blue uses the map's `respawnPoints.player` group; Red uses `respawnPoints.bot`. The initial player spawn is the first Blue point; initial bots use their assigned indexed team points.
- Bot outlines show both spawn protection and armor. The player HUD shows the local player's armor state and duration.

## Neutral resource rules

### Death supplies

- Every death creates exactly one neutral supply pickup.
- A supply expires after 15 seconds if uncollected.
- Any living Blue or Red combatant may collect it; it has no killer, victim-team, or side ownership.
- Collection restores health and grants ammunition. Player ammunition is added through `WeaponSystem`; bot ammunition uses shared combatant state.

### Side armor slots

- Two independent armor slots exist: one Blue-side and one Red-side.
- Both first deploy 20 seconds after match start, each at a random spawn point on its named side.
- Armor remains in the world for 18 seconds unless collected.
- Either team may collect either side's armor.
- Collection grants up to 75 armor. Armor absorbs 60% of incoming damage, is depleted by that absorbed amount, and expires after 24 seconds.
- A collected or expired armor slot returns after 28 seconds. Each slot tracks its own timer, so their later return times may differ.

## Bot behavior and difficulty

- All five slots use the established `BotAI` behavior: patrol, visual detection, hostile-shot hearing, pursuit, last-known-position search, cover selection, route planning, obstacle avoidance, stuck recovery, aim, and hitscan firing.
- The selected Easy, Normal, or Hard difficulty is applied to every Foundry bot before the match and propagated to all active bot AI instances.
- Each bot keeps a valid current hostile target when possible and otherwise selects the nearest living hostile combatant.
- A bot shot alerts only hostile bots; it does not alert allies.

## Reuse and multiplayer invariants

- Team validation must remain in authoritative combat handling, never only in input, AI, weapon, or HUD code.
- Team membership and combatant state must not depend on whether an actor is local, remote, or AI-controlled.
- Maps must provide world/spawn/navigation data only and must not decide damage, scores, resource ownership, or armor rules.
- Resources are neutral world objects; neither a killer nor a team receives exclusive pickup rights.
- Both teams receive equivalent initial armor opportunity at the same time.
- Team scores, not personal scores, decide a team-combat match.
- A server-authoritative multiplayer implementation must validate damage, hit/headshot claims, ammunition, team ownership, pickup range, respawn protection, resource timers, respawns, and scores while preserving these rules.

## Current limitations and follow-up checklist

- [ ] Replace local `performance.now()` authority with synchronized server time when multiplayer begins.
- [ ] Add network controllers, replication, interpolation, client prediction/reconciliation, and server-authoritative validation.
- [ ] Replace the fixed local roster with server/lobby roster data and explicit bot-fill policy.
- [ ] Define authoritative actor-occlusion rules for shots involving teammates and other combatants.
- [ ] Align bot magazine/reload behavior with the player model or document a deliberate separate loadout.
- [ ] Add automated tests for friendly-fire rejection, opponent damage, team scoring, protection, safe respawns, neutral supplies, and dual armor slots.
- [ ] Run six-combatant balance and lifecycle playtests at every bot difficulty, including map switching, restart, full timer expiry, and disposal/recreation.

## Primary implementation files

- `src/game/combat/TeamCombatSystem.ts` — local team-combat authority and resource lifecycle.
- `src/game/bot/BotAI.ts` — reusable bot decision-making.
- `src/game/entities/bot/behaviors/BotAttackBehavior.ts` — generic bot attack behavior.
- `src/game/core/contracts.ts` — shared player, bot, combat, audio, and match ports.
- `src/game/createScene.ts` — selects `TeamCombatSystem` for Foundry.
- `src/game/match/MatchManager.ts` — match lifecycle, timer, and Blue/Red presentation.
- `src/game/arena/docs/MODULE2_FOUNDRY.md` — Foundry's map-specific contract and checklist.
