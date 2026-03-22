# Orbit Pong MVP — Execution Summary

## What Was Built

A fully playable single-player circular Pong game running in the browser with React + Vite.

## File Structure

```
src/
  gameLogic.js       — Pure game logic (angle math, physics, collision, state management)
  OrbitPong.jsx      — React components (MenuScreen, GameScreen, OrbitPong) + canvas rendering
  main.jsx           — Entry point
  testSetup.js       — Vitest/jest-dom setup
  gameLogic.test.js  — 41 unit tests for all game logic
  OrbitPong.test.jsx — 7 integration tests for UI flows
index.html           — Vite HTML shell with base styles
vite.config.js       — Vite + React + Vitest config
```

## Features Implemented

- **Circular arena** with radial gradient, grid rings, and blue border
- **Orbital paddle** that slides along the circle perimeter, always perpendicular to the radius
- **Ball physics** with linear movement and circle-boundary collision detection
- **Bounce angle variation** based on hit offset from paddle center (edge hits deflect more)
- **Mouse/touch input** — paddle smoothly follows cursor angle (lerp factor 0.18)
- **Keyboard input** — A/D and arrow keys move paddle at fixed angular velocity
- **5 lives, score counter** tracking successful hits
- **Configurable settings** via menu sliders: paddle width (5–40%), ball speed (1–7), ball size (4–18px)
- **Visual effects**: screen shake on miss, border flash (red on miss, blue on hit), paddle glow on hit
- **Game over screen** with score display, click/tap to return to menu
- **Dark space theme** with Courier New typography and blue accent lighting

## Architecture Decisions

- **Separated pure logic from rendering**: `gameLogic.js` contains all physics, collision, and state functions as pure functions. `OrbitPong.jsx` handles React components and canvas drawing. This makes the game logic fully testable without DOM/canvas mocks.
- **Ref-based game state**: Game state lives in `useRef` to avoid re-render overhead during the 60fps game loop. React state is only used for screen routing and config.
- **Immutable updates**: `updateGameState` returns a new state object each frame rather than mutating in place.

## Testing

- **41 unit tests** covering: angle normalization, angle difference (including wrap-around), ball creation, ball movement, distance calculation, edge detection, paddle hit detection, bounce physics, state initialization, paddle smoothing, and full game state updates (hits, misses, game over, effect decay).
- **7 integration tests** covering: menu rendering, config sliders, control instructions, menu→game transition, back-to-menu navigation, config persistence across screen changes, and touch-action CSS.
- All 48 tests pass.

## Refactoring Done

After the initial implementation, the following cleanup was applied:

1. **Eliminated mutation**: `createBall` now accepts `ballRadius` as a parameter instead of having it mutated on after creation
2. **Fixed `drawHUD` signature**: Added missing `cy` parameter instead of reusing `cx` for Y coordinates (worked by coincidence since the canvas is square)
3. **Removed unused code**: Dropped unused `angleDiff` import from OrbitPong.jsx and unused `menuBg` color constant
4. **DRY input handling**: Extracted shared angle-from-cursor calculation used by both pointer and touch handlers into `setAngleFromClient`
