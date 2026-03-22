# Orbit Pong MVP Plan

## Goal
Build a single-player circular Pong game as a browser-based React canvas app.

## Project Setup
1. Initialize npm project with Vite + React
2. Single game file: `src/OrbitPong.jsx` (all game logic, rendering, UI)
3. Minimal `src/main.jsx` entry point to mount OrbitPong
4. Extract pure game logic into `src/gameLogic.js` for testability
5. Unit tests in `src/gameLogic.test.js`, integration tests in `src/OrbitPong.test.jsx`
6. Use Vitest + React Testing Library for tests

## Architecture

### Files
- `src/gameLogic.js` — Pure functions: angle math, physics, collision, state transitions
- `src/OrbitPong.jsx` — React components: MenuScreen, GameScreen, OrbitPong (router)
- `src/main.jsx` — Entry point
- `index.html` — Vite HTML shell

### Component Structure
- **OrbitPong** (default export): manages screen state (`menu` | `game`) and config
- **MenuScreen**: sliders for paddle width, ball speed, ball size; Play button
- **GameScreen**: canvas element, game loop, HUD overlay, back button

### Game State (ref-based)
```
{ cx, cy, radius, ball: {x,y,vx,vy}, paddle: {angle, arc},
  lives, score, gameOver, hitFlash, missFlash, shakeX, shakeY, ballRadius }
```

## Implementation Steps

### Step 1: Project Scaffolding
- `npm create vite` with React template
- Add Vitest + jsdom + React Testing Library
- Verify dev server runs

### Step 2: Pure Game Logic (`src/gameLogic.js`)
- Constants: TAU, default speeds, paddle limits
- `normalizeAngle(a)` — normalize to [0, TAU)
- `angleDiff(a, b)` — signed shortest difference [-π, π]
- `createBall(cx, cy, speed, ballRadius)` — spawn ball at center with random direction
- `moveBall(ball)` — advance position by velocity
- `checkCollision(ball, cx, cy, radius)` — returns true if ball reached arena edge
- `checkPaddleHit(ballAngle, paddleAngle, paddleArc)` — is ball within paddle arc?
- `bounceBall(ball, cx, cy, radius, paddleAngle, paddleArc, speed)` — reflect + offset
- `initGameState(cx, cy, radius, config)` — full initial state
- `updateGameState(state, inputAngle, dt)` — one tick: move ball, check collision, update lives/score/effects

### Step 3: Unit Tests for Game Logic
- Angle math: normalize, diff, wrap-around
- Ball creation: position at center, velocity magnitude matches speed
- Collision detection: inside vs edge vs outside
- Paddle hit: center hit, edge hit, miss
- Bounce: reflection angle, offset variation
- State transitions: hit → score+1, miss → lives-1, lives=0 → gameOver

### Step 4: React Components (`src/OrbitPong.jsx`)
- **MenuScreen**: config sliders (paddle width 5–40%, ball speed 1–7, ball size 4–18px), Play button, control instructions
- **GameScreen**:
  - Canvas ref, resize observer (fit container, max 650px)
  - Mouse/touch input → target angle via atan2
  - Keyboard input → angular velocity (A/D, ←/→)
  - requestAnimationFrame loop calling updateGameState + render
  - Render: arena (radial gradient + grid rings), paddle (blue arc + glow), ball (white highlight), HUD (lives, score)
  - Visual effects: screen shake on miss, border flash (red miss / blue hit), paddle glow on hit
  - Game over overlay: score display, tap/click to return to menu
- **OrbitPong**: screen router, config state

### Step 5: Canvas Rendering
- Dark background `#080c14`
- Arena: radial gradient `#0d1220` → `#0f172a`, subtle blue grid rings
- Paddle: `#3b82f6` fill, `#60a5fa` glow, `#93c5fd` on hit flash
- Ball: `#e0f2fe` with white inner highlight
- HUD: Courier New, `#64748b`, red for low lives
- Menu: gradient title (cyan → blue → purple), blue sliders

### Step 6: Integration Tests
- Menu → configure → Play → game starts
- Game loop runs, ball moves
- Game over → shows score → click → back to menu
- Keyboard input changes paddle angle
- Config changes persist across menu visits

### Step 7: Polish & Edge Cases
- Prevent paddle arc > 40% (trivial game)
- Ball spawn direction avoids immediate paddle hit (or handle gracefully)
- Touch: `touchAction: "none"` on canvas
- Cleanup animation frame on unmount
