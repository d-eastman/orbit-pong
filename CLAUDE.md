# Orbit Pong

## Project Overview

Orbit Pong is a circular twist on classic Pong. Instead of paddles sliding along flat walls, paddles orbit the perimeter of a circle. The player must position their paddle to prevent the ball from escaping the arena. The game is built as a browser-based canvas game using React (single-file JSX artifact targeting Claude.ai's artifact renderer, or portable to any React environment).

## Current Phase: MVP (Single Player)

The MVP is a focused, single-player experience with one ball, one paddle, fixed speed, and fixed paddle size. It is **complete and playable**.

### MVP Features (Done)
- Single circular arena rendered on HTML5 Canvas
- One paddle that slides along the circle perimeter, always perpendicular to the radius
- One ball that bounces inside the arena
- Paddle controlled by mouse/touch (smooth follow) with keyboard fallback (A/D, ←/→)
- Bounce angle varies based on hit offset from paddle center (edge hits = sharper angle)
- 5 lives, score counter (successful hits)
- Configurable before each game: paddle width (5–40%), ball speed (1–7), ball size (4–18px)
- Visual feedback: screen shake on miss, border flash (red on miss, blue on hit), paddle glow on hit
- Game over screen with score, tap/click to return to menu
- Monospace "Courier New" typography, dark space-themed palette with blue accent lighting
- 100% unit test coverage for all game logic (physics, collision detection, angle math, state transitions)
- Integration tests covering full gameplay flows (menu → game → game over → menu, input handling, configuration changes)

## Future Phases

All future features are additive. Each phase should be developed behind a mode toggle on the menu screen so all modes remain accessible. The game state and physics loop should be structured to support these cleanly.

### Phase 2: Two-Player Mode
- Two paddles on opposite sides of the circle (red and blue)
- Players alternate responsibility — ball changes color (red/blue) to indicate whose turn it is to hit
- Player 1 controls: A/D keys
- Player 2 controls: ←/→ keys
- Each player has independent lives (5 each)
- Score tracks hits per player
- Win condition: opponent reaches 0 lives

### Phase 3: Dynamic Paddle Size
- Three sub-modes: Static (default), Shrinking, Growing
- Shrinking: paddle arc decreases slowly over time (min cap to stay playable)
- Growing: paddle arc increases slowly over time (max cap to prevent triviality)
- Applies per-paddle in 2P mode

### Phase 4: Accelerating Ball Speed
- Toggle: Stable (default) vs Accelerating
- In accelerating mode, ball velocity magnitude increases by a small multiplier each frame
- No max cap — game becomes inevitably unwinnable, goal is survival score

### Phase 5: Multi-Ball
- Ball count configurable (1–8) from menu
- Each ball independent — bounces off paddle, costs a life if it escapes
- In 2P mode, each ball tracks its own owner (color matches responsible player)
- Ball respawns at center with random direction after escape

### Phase 6: Lasers
- Toggle: Normal vs Lasers
- Each player can fire a laser bolt from their paddle toward the center of the circle
- Laser is a short bright line that travels inward at fixed speed
- Laser destroys any ball it contacts (ball respawns at center)
- **Laser also damages any paddle it hits, including the shooter's own paddle** — hitting a paddle costs that player a life
- Cooldown between laser shots (≈800ms), with a small HUD indicator showing recharge
- Controls: Space (P1) / Enter (P2)
- Explosions (particle burst) on any laser impact

## Architecture

### Single-File Structure
The game is a single `.jsx` file with no external dependencies beyond React. It uses:
- `useRef` for canvas, game state, input tracking, and animation frame
- `useCallback` for game initialization
- `useEffect` for the game loop, input listeners, and canvas sizing
- HTML5 Canvas 2D API for all rendering (no DOM game elements)

### Key Components
- **`MenuScreen`** — Mode toggles, parameter sliders, Play button, control instructions
- **`GameScreen`** — Canvas element, game loop, back-to-menu button
- **`OrbitPong`** (default export) — Screen router, config state

### Game State Shape (`stateRef.current`)
```
{
  cx, cy,          // canvas center
  radius,          // arena radius
  ball: { x, y, vx, vy },
  paddle: { angle, arc },
  lives: number,
  score: number,
  gameOver: boolean,
  hitFlash: number,    // frames remaining for hit glow
  missFlash: number,   // frames remaining for miss flash
  shakeX, shakeY,      // screen shake offset (decays per frame)
  ballRadius: number,
}
```

For future phases, this expands to:
```
{
  balls: [{ x, y, vx, vy, owner, id }],
  paddles: [{ angle, arc, color, speed }],
  lasers: [{ x, y, dx, dy, owner, color }],
  explosions: [{ x, y, color, startTime, particles }],
  lives: [number, number],
  scores: [number, number],
  lastLaserTime: [number, number],
  winner: number,
}
```

### Physics Model
- Ball moves linearly each frame (`x += vx, y += vy`)
- Collision detection: distance from center + ball radius ≥ arena radius
- On collision, compute ball's angle from center and compare to paddle angle
- Hit = angle difference < half the paddle arc → bounce
- Bounce angle = reflected off circle normal + offset based on where ball hit the paddle (edge = sharper)
- Miss = ball escapes → lose life, respawn ball at center with random direction

### Input Model
- Mouse/touch: compute angle from cursor to arena center, paddle smoothly follows (`diff * 0.18` per frame)
- Keyboard: fixed angular velocity (0.045 rad/frame)
- In 2P mode, mouse is disabled; each player uses dedicated key pair

## Code Conventions
- All angles in radians, measured from positive x-axis (standard `atan2` convention)
- `TAU = Math.PI * 2` used throughout
- `normalizeAngle(a)` → [0, TAU)
- `angleDiff(a, b)` → signed shortest difference in [-π, π]
- Constants at top of file, ALL_CAPS naming
- No `localStorage` — all state in React refs/state
- Canvas resizes to fit container, capped at 650px
- `requestAnimationFrame` loop with cleanup on unmount

## Visual Design
- Dark background: `#080c14`
- Arena: radial gradient `#0d1220` → `#0f172a` with subtle blue grid rings
- Paddle: `#3b82f6` fill with `#60a5fa` glow, brightens to `#93c5fd` on hit
- Ball: `#e0f2fe` with white inner highlight
- HUD: Courier New monospace, `#64748b` neutral, red for damage
- Menu: gradient title (cyan → blue → purple), blue accent sliders, dark card-style controls

## Testing Notes
- Edge case: ball spawns with trajectory that immediately hits paddle — should bounce normally
- Edge case: paddle arc ≥ π (50%) — ball can never escape, game becomes trivial (cap at 40% in UI)
- Edge case: very high speed + large ball — ball can tunnel through paddle in one frame. Mitigation: keep max speed reasonable (7) and ball size ≤ 18px at 60fps
- Touch input: `touchAction: "none"` on canvas prevents scroll interference
