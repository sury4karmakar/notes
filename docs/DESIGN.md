# Open FPS — UI Design System

## Purpose

This document is the visual source of truth for every user interface in Open FPS: the Lobby, match setup, Settings, Controls, loading and error states, match HUD, training HUD, notifications, and future menus or panels.

Use these rules when adding or changing a UI so new work looks like part of the same game. Do not infer a new visual language from an isolated component or add one-off colors, spacing, radii, or interaction behavior without updating this document first.

The visual language is restrained and tactical: near-black surfaces, white hierarchy, cool gray supporting text, blue interaction accents, thin borders, compact spacing, and purposeful motion.

## Design principles

- **Clarity first:** Every view has one obvious primary purpose and one clear primary action.
- **High contrast:** White is reserved for primary text, headings, important values, and active borders.
- **Controlled color:** Blue communicates interaction, focus, selection, and Blue Team identity. Red is reserved for errors, damage, destructive warnings, and Red Team identity.
- **Quiet surfaces:** Near-black translucent surfaces keep the game atmosphere visible while preserving readability.
- **Technical precision:** Uppercase labels, compact spacing, restrained letter spacing, thin borders, and small radii create a consistent tactical interface.
- **Consistent hierarchy:** A component's size, weight, color, and placement must communicate its importance without relying on decoration.
- **Accessible by default:** Keyboard focus, semantic structure, readable contrast, and non-color status cues are required for every new UI.

## Color tokens

Use these conceptual tokens even when implementation is plain CSS. If a new color is needed, add it here with a clear purpose before using it.

| Token | Value | Usage |
|---|---|---|
| `ink-950` | `#000000` | Deepest surfaces and primary text contrast |
| `ink-900` | `#090d12` | Application background and dark page surfaces |
| `surface-strong` | `rgb(0 0 0 / 82%)` | Modals, Settings, Controls, setup, and error panels |
| `surface-soft` | `rgb(0 0 0 / 38–72%)` | Buttons, HUD cards, controls over video or gameplay |
| `white` | `#ffffff` | Primary text, primary button fill, active borders |
| `white-muted` | `rgb(255 255 255 / 74–82%)` | Secondary borders and readable control text |
| `gray-100` | `#f4f7fb` | Default application text |
| `gray-300` | `#d8e6f2` | Supporting text and descriptions |
| `gray-500` | `#94a9b9` | Helper text, notes, and inactive metadata |
| `gray-700` | `#718899` | Low-priority footnotes and disabled-looking copy |
| `blue` | `#1586ff` | Wordmark, focus, selection, interaction, Blue Team accents |
| `blue-soft` | `#7ed6ff` | Secondary interactive accent and status indicators |
| `error` | `#ff6258` | Recoverable errors and destructive warnings |
| `red-team` | Existing Red Team accent | Red Team identity and combat feedback only |

### Color rules

- Use a white filled button with black text for the single primary action in a view.
- Use transparent or translucent black with a white or muted-white border for secondary actions.
- Use blue for focus, selection, links, active values, and player-side identity; do not make every interactive element blue.
- Never use red for ordinary hover, selection, decoration, or generic emphasis.
- Do not communicate a state through color alone. Pair color with text, an icon, a shape, a value, or a change in border treatment.
- Text over video or gameplay must sit on a sufficient scrim/surface; do not depend on text shadows to repair poor contrast.

## Typography

Use the existing display font variable where available: `var(--font-display, sans-serif)`. Body and helper text use the application sans-serif stack.

| Element | Weight | Treatment |
|---|---:|---|
| Wordmark / game identity | `900` | Large uppercase, tight tracking, subtle blue glow |
| Screen or panel title | `800–900` | White, compact line height, short and purposeful |
| HUD value | `800–900` | High contrast, tabular or stable numerals where values change |
| Eyebrow / section label | `800–900` | Uppercase, `0.12–0.14em` tracking, gray or blue |
| Button label | `700–850` | Uppercase, `0.08–0.10em` tracking |
| Body message | `400–600` | Gray-white, `1.4–1.5` line height |
| Helper / note | `600–700` | Smaller gray text; never the only source of meaning |
| Keyboard key | `700–800` | White text on a dark bordered keycap |

Avoid mixing display treatments within one component. A panel normally has one eyebrow, one title, one explanatory message, and one action grouping.

## Spacing and layout

Use a compact 4px-based rhythm:

| Token | Value | Use |
|---|---:|---|
| `space-1` | `4px` | Icon/text separation and tiny label gaps |
| `space-2` | `8px` | Control gaps and compact rows |
| `space-3` | `12px` | Button padding and grouped controls |
| `space-4` | `16px` | Standard component spacing |
| `space-5` | `24px` | Section separation and mobile panel gaps |
| `space-6` | `32px` | Desktop panel padding and major grouping |
| `space-7` | `48px` | Large-screen modal padding and layout separation |

- Align related labels, controls, values, and status messages to a shared edge.
- Use full-screen composition for the Lobby and gameplay HUD; use centered surfaces for focused modal tasks.
- Use a wide surface for information-dense views such as Settings, Controls, and future side-by-side tabs.
- Keep interactive controls at least 44px tall whenever possible.
- Leave enough surrounding space for focus outlines, translated text, and pointer precision.
- New side-by-side layouts must define a stacked narrow-screen layout rather than shrinking columns until they become unusable.

## Surfaces, borders, and depth

- Standard panel border: `1px solid rgb(255 255 255 / 38%)`.
- Strong/active border: `1px solid rgb(255 255 255 / 82%)`.
- Divider: `1px solid rgb(255 255 255 / 20%)`.
- Standard radius: `5–9px` for controls and panels; use larger radii only when an existing component establishes them.
- Avoid heavy outlines, excessive cards, and decorative rounded “pills.” Pills are limited to compact status indicators or the controls hint.
- Use a deep shadow such as `0 18px 60px rgb(0 0 0 / 54%)` only to separate a surface from video or gameplay.
- Blue glow belongs primarily to identity, selection, and focus—not to every control.
- HUD elements should be lighter and more transparent than modal panels so they do not obscure gameplay.

## Component rules

### Primary button

- White background, black text, white border.
- One primary button per action group whenever possible.
- Use for the main action: Start, Confirm, Retry, Apply, or Continue.
- Hover changes the white surface to restrained light gray; focus adds the standard visible outline.

### Secondary and quiet actions

- Transparent or translucent black background.
- White or muted-white border and text.
- Use for Back, Cancel, Settings, Return, Exit, and secondary activity actions.
- Destructive actions must remain visually secondary unless preventing loss requires stronger emphasis; label them explicitly.

### Panels, tabs, and side-by-side views

- Use one coherent dark surface for related content.
- Give the panel one title and divide sections with spacing or a thin divider, not unrelated card styles.
- Tabs must have semantic buttons, a visible selected state, keyboard focus, and a clear active indicator beyond color alone.
- Keep tab labels short and stable. On narrow screens, allow horizontal scrolling or stack the tabs rather than clipping them.
- Side-by-side settings or information columns should be functionally separate but visually equal; stack them below the mobile breakpoint.

### Forms and controls

- Use dark controls with thin translucent borders and white text.
- Labels remain visible; never rely on placeholder text alone.
- Blue marks focus and selected state. Keep the current value readable in text.
- Range controls must expose their current value and remain usable by keyboard.
- Read-only references such as Controls should not look like editable inputs.

### HUD and gameplay status

- Keep the local player's health, armor, weapon, ammo, score, timer, and training status scannable at a glance.
- Prefer compact labels and stable numeric alignment over large decorative text.
- Use consistent team colors and pair them with team names or labels.
- Status messages should be brief, time-bounded, and placed where they do not cover the crosshair or critical gameplay view.
- Enemy-specific information must follow the gameplay specification; UI polish must not expose restricted state.

### Loading and boot states

- The critical boot state may use minimal inline styling to prevent an unstyled HTML flash; full component styling belongs in `src/styles.css`.
- Use a dark surface, short status message, and restrained blue indicator.
- Disable or hide the initiating action while a request is in progress.
- Keep the current context visible when safe, and never expose a partially constructed arena.
- Respect reduced motion and never communicate loading through animation alone.

### Recoverable errors

- Keep recoverable errors inside the current application surface where possible.
- Use the error token for a label, border, or small accent—not an entire saturated screen.
- Explain what failed in plain language and provide explicit Retry and Back/Cancel actions.
- Preserve user selections when retrying is safe.

### Focus and interaction feedback

- Every keyboard-focusable control requires a visible white outline with at least `3px` offset.
- Focus must not depend on hover or pointer position.
- Hover may adjust surface contrast, but must not be the only feedback channel.
- Pressed, selected, disabled, loading, and error states need distinct styling and accessible state attributes.
- After opening a panel, focus the first meaningful control. After closing it, restore focus to the opener when possible.

## State behavior

| State | Surface | Primary emphasis | Required behavior |
|---|---|---|---|
| Initial boot | Inline dark screen | Loading indicator and short status | Hide unstyled application markup |
| Home / Lobby | Video or gameplay backdrop plus scrim | Start or primary entry action | Keep secondary navigation quiet |
| Setup / Settings | Centered or wide dark panel | Current task and primary action | Preserve hierarchy and focus order |
| Gameplay | Transparent HUD over scene | Health, ammo, score, timer, status | Avoid obscuring play |
| Loading activity | Dark overlay or contextual status | Progress/status | Disable duplicate requests |
| Error | Dark panel with small error accent | Explanation and recovery | Retry or return explicitly |
| Result | Dark panel over completed scene | Outcome and final values | Offer restart/return actions |

## Responsive and motion rules

- Preserve hierarchy at desktop widths and common laptop sizes.
- Stack multi-column layouts below the existing mobile breakpoint.
- Keep labels readable when controls wrap; do not replace important text with icons only.
- Keep the crosshair, critical HUD values, and primary actions within predictable viewport regions.
- Respect `prefers-reduced-motion: reduce`: remove idle animation, background video motion, and nonessential transitions where practical.
- Never communicate loading, selection, success, or errors through motion alone.

## Accessibility rules

- Use semantic buttons, headings, labels, landmarks, and live regions.
- Give icon-only controls an accessible name and tooltip/help text when needed.
- Keep status and error messages available to assistive technology.
- Maintain visible focus styles with sufficient contrast.
- Do not use color as the only signal for selection, disabled, error, health, armor, or team state.
- Ensure text remains readable against video and gameplay backgrounds.
- Preserve logical reading and keyboard order when layouts change responsively.

## Source of truth

Shared UI styling is implemented in `src/styles.css`; static UI structure is in `index.html`; behavior is owned by the relevant module, such as `src/game/lobby/LobbyManager.ts` or `src/game/match/MatchManager.ts`. This document defines the cross-game design intent. When implementation and this system differ, update both deliberately and record any new reusable token or component rule here.
