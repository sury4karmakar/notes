# Open FPS — Lobby Module 1: Implementation

## Outcome

The Lobby is the application entry screen. It appears after the Babylon engine and application-level SettingsManager are initialized, but before Foundry or Training Ground scene construction. The Lobby owns activity entry, persisted preferences, loading feedback, and recovery from activity-load failures.

The Lobby is a full-screen video-backed UI with a dark scrim, Open FPS wordmark, and three active home actions:

- Start 3v3 Match — opens match setup before loading the selected configuration.
- Start Training — loads Training Ground directly.
- Settings — opens preferences and the read-only control reference.

Controls are no longer a separate Lobby action or state. They are integrated into the two-column Settings view.

## What is implemented

### 1. Lobby foundation and lifecycle

- [x] `src/game/lobby/LobbyManager.ts` provides a disposable controller and typed HUD contract.
- [x] The Lobby appears after application startup without constructing an arena scene.
- [x] The Babylon engine and render loop remain available while map creation is deferred.
- [x] The active Lobby hides gameplay HUD, audio toggle, training navigation, exit controls, controls hint, and pointer interaction.
- [x] Implemented Lobby states are `home`, `match-setup`, `settings`, `loading`, and `error`.
- [x] Home, Settings, loading, and error views have explicit focus handling and Back/Retry actions where applicable.
- [x] The Lobby uses the existing background video asset with a black scrim and responsive layout.

### 2. Activity entry flow

- [x] Start 3v3 Match opens a modal setup view before loading the match.
- [x] The setup view allows Easy, Normal, or Hard bot difficulty selection.
- [x] The saved competitive map and bot difficulty are used as the initial setup values.
- [x] Foundry with Normal difficulty is the safe default when no valid saved setup exists.
- [x] Start Training directly loads Training Ground using the training configuration.
- [x] Competitive and training map construction remains lazy through the map registry.
- [x] Successful activity loading hides the Lobby and starts the activity immediately.
- [x] Activity-load failures are presented in the Lobby with a Retry action and a Back to Lobby action.
- [x] Existing Training Ground navigation remains available after Training Ground loads.

### 3. Settings and control reference

- [x] Settings is an application-lifetime view rather than a per-scene settings overlay.
- [x] Mouse sensitivity, master volume, mute, and graphics quality are editable from Settings.
- [x] The control reference is embedded in Settings and is read-only.
- [x] Preferences are stored in the versioned `open-fps:lobby-preferences:v1` local-storage record.
- [x] Persisted mouse sensitivity, volume, mute state, graphics quality, competitive map, and bot difficulty are validated individually.
- [x] Invalid, missing, or outdated values fall back to safe defaults.
- [x] Graphics quality applies immediately while the Lobby is visible and after a scene loads.
- [x] Sensitivity and audio preferences bind to newly created scene runtime ports.
- [x] The in-game audio toggle remains synchronized with the persisted audio state.

### 4. Match, training, and return-to-Lobby flow

- [x] Exit Map and Exit Training Ground stop gameplay and dispose all map-bound runtime resources.
- [x] Exiting an activity returns to the Lobby home screen instead of an in-map waiting screen.
- [x] `MatchManager` owns loaded-activity timer, score, gameplay enablement, training navigation, and result state.
- [x] Top-level map selection and activity launching were removed from the in-map match overlay.
- [x] Match results provide Play Again and Return to Lobby actions.
- [x] Play Again resets combat, weapon, score, timer, and gameplay state without rebuilding the scene.
- [x] Return to Lobby disposes the active scene while preserving the engine and application-level SettingsManager.
- [x] Repeated Lobby → Match → Lobby → Training → Lobby transitions have deterministic disposal paths for observers, DOM handlers, audio subscriptions, bots, pickups, sections, and scene resources.

## Verification status

### Code verification completed

- [x] `npm run typecheck`
- [x] `npm run build -- --configLoader runner`
- [x] `git diff --check`

### Manual verification still required

- [x] Confirm startup shows Lobby before any arena construction.
- [x] Confirm Start 3v3 Match restores Foundry/Normal defaults and valid persisted setup.
- [x] Confirm Start Training enters Training Ground directly.
- [x] Confirm Exit Map, Exit Training Ground, and Return to Lobby produce a clean Lobby.
- [x] Confirm Play Again creates no duplicate observers, bots, pickups, or handlers.
- [x] Confirm settings persist across browser reload and apply before and after scene creation.
- [x] Confirm invalid local-storage values fall back safely.
- [x] Confirm activity-load failure leaves no incomplete gameplay scene and exposes Retry/Back.
- [x] Run the complete Lobby → Match → Lobby → Training → Lobby browser lifecycle test.

## Lobby rules

- No Foundry or Training Ground arena is constructed at application startup.
- Start 3v3 Match and Start Training are separate activity paths.
- The active competitive setup is restored from valid persisted preferences.
- Training Ground remains practice-only and retains its own section navigation.
- Match score, timer, and activity state are never persisted.
- Settings survive scene disposal and browser visits.
- Exit always returns to Lobby.
- The Lobby does not alter Foundry team-combat rules or Training Ground practice rules.
- The Lobby does not provide accounts, parties, matchmaking, network rooms, loadouts, progression, rebinding, or server persistence.

## Primary implementation files

- `src/game/lobby/LobbyManager.ts` — Lobby states, activity requests, loading/error UI, and focus behavior.
- `src/game/GameApplication.ts` — engine lifetime, scene replacement/disposal, and runtime settings binding.
- `src/game/settings/SettingsManager.ts` — persisted application preferences and runtime binding.
- `src/game/match/MatchManager.ts` — loaded-activity lifecycle, results, Play Again, and Return to Lobby callback.
- `src/game/createScene.ts` — gameplay composition and disposal callbacks.
- `src/main.ts` — application/Lobby wiring.
- `index.html` and `src/styles.css` — Lobby, Settings, controls reference, and activity UI.
- `src/game/lobby/docs/LOBBY_DESIGN_SYSTEM.md` — visual consistency rules.

## Implementation summary

The application opens into a video-backed Lobby. Start 3v3 Match opens a modal where the player confirms the competitive setup and bot difficulty before loading the activity. Start Training loads Training Ground on demand. Settings and controls are available from the Lobby, preferences persist across visits, and every activity exit returns to a clean Lobby while preserving application-level settings.
