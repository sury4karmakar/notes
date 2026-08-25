# Open FPS — Arena Module 1: Training Ground

## Outcome

Training opens directly into the Shooting Range. Selecting **Start Training** in the Lobby builds Training Ground, starts practice, and places the player at the Shooting Range entry.

The range provides close, medium, and long target lanes with non-attacking moving practice targets. The top-right **Exit Training Ground** button is the only exit route and returns the player to the Lobby.

## What is implemented

### 1. Direct Training flow

- [x] Lobby Start Training loads the Training Ground map using the training configuration.
- [x] Match start resets player and weapon state before Shooting Range activation.
- [x] Shooting Range respawns the player at its own entry point after match initialization.
- [x] Training runs without bots, a score panel, match timer, or match result screen.
- [x] Exit Training Ground disposes Training Ground resources and returns to Lobby.
- [x] Training Ground loads one direct practice activity.

### 2. Shooting Range world and targets

- [x] Build a bounded, collidable range with close, medium, and long firing lanes.
- [x] Create shared-material floor, lane markers, walls, backstop, and safe entry boundary.
- [x] Register range collision geometry with the player and weapon systems only while Training is active.
- [x] Spawn non-attacking practice targets through `TrainingRangeTargetController`.
- [x] Medium mode is implemented with lateral movement within each target's lane.
- [x] The range status HUD displays the active mode and elimination count.
- [x] Range targets, interactions, collision registration, HUD state, and generated meshes are disposed together on activity exit.

### 3. Player loadout and practice flow

- [x] Give the player Assault Rifle, Scattergun, and Marksman Rifle immediately.
- [x] Keep all three weapons available using keys 1–3 or the mouse wheel.
- [x] Use unlimited ammunition during Training and display `∞ / ∞` in the weapon HUD.
- [x] Start Medium target movement automatically when Shooting Range opens.
- [x] Hide the in-world exit control; the top-right Exit Training Ground button is the single demo exit route.

### 4. Future release capabilities

The following developed capabilities are scheduled for a future release and are represented in the Shooting Range implementation.

- [x] **Future release:** walk-over weapon stations for Assault Rifle, Scattergun, and Marksman Rifle, with one selected training weapon at a time.
- [x] **Future release:** walk-over ammunition station that refills the selected weapon up to its standard capacity.
- [x] **Future release:** shootable Start Training control that requires a selected weapon before beginning a session.
- [x] **Future release:** shootable Easy, Medium, and Hard mode-selection panel.
- [x] **Future release:** Easy static targets and Hard unpredictable targets with movement, jumps, and crouches.
- [x] **Future release:** in-world Exit Range control.

## Verification status

### Code verification completed

- [x] `npm run typecheck`
- [x] `npm run build -- --configLoader runner`
- [x] `git diff --check`

## Arena rules

- Training Ground contains only Shooting Range gameplay.
- Arena builders own map geometry and collision metadata; combat, weapon, match, and settings systems remain outside the arena module.
- Practice targets use the shared bot presentation and do not attack or enter competitive combat state.
- Training does not alter Foundry's 3v3 combat rules.
- Training loadout settings apply only to Shooting Range and are cleared when Training is disposed or a match is reset.
- Future release capabilities use the existing weapon, pickup, target, and interaction systems.

## Primary implementation files

- `src/game/arena/trainingGround/createTrainingGround.ts` — Training Ground shell and map contract.
- `src/game/arena/trainingGround/shootingRange/createShootingRangeSection.ts` — range geometry, player loadout, future release capabilities, and disposal.
- `src/game/arena/trainingGround/shootingRange/TrainingRangeController.ts` — active-mode and elimination lifecycle.
- `src/game/arena/trainingGround/shootingRange/TrainingRangeTargetController.ts` — practice-target spawn and behavior ownership.
- `src/game/arena/trainingGround/shootingRange/trainingModes.ts` — Easy, Medium, and Hard target definitions.
- `src/game/arena/trainingGround/interactions/TrainingGroundInteractionController.ts` — range shot-target registration and activation.
- `src/game/createScene.ts` — direct Shooting Range loading, collision registration, and scene disposal.
- `src/game/weapon/WeaponSystem.ts` — Training loadout and unlimited ammunition behavior.
- `src/game/match/MatchManager.ts` — practice lifecycle and Exit Training Ground action.

## Implementation summary

Training Ground provides one direct Shooting Range activity. It opens with all three weapons, unlimited ammunition, and Medium moving targets already active. Developed future release capabilities are represented in the Shooting Range implementation and documented above.
