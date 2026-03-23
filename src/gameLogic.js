// ── Constants ──────────────────────────────────────────────────────────────────
export const TAU = Math.PI * 2;
export const DEFAULT_LIVES = 5;
export const PADDLE_SMOOTH_FACTOR = 0.18;
export const KEYBOARD_ANGULAR_SPEED = 0.045;
export const HIT_FLASH_FRAMES = 12;
export const MISS_FLASH_FRAMES = 18;
export const SHAKE_DECAY = 0.85;
export const SHAKE_INTENSITY = 8;

// Config limits
export const PADDLE_WIDTH_MIN = 0.05;
export const PADDLE_WIDTH_MAX = 0.40;
export const BALL_SPEED_MIN = 1;
export const BALL_SPEED_MAX = 7;
export const BALL_SIZE_MIN = 4;
export const BALL_SIZE_MAX = 18;
export const PADDLE_SPEED_MIN = 1;
export const PADDLE_SPEED_MAX = 5;
export const BALL_ACCEL_MIN = 0;
export const BALL_ACCEL_MAX = 0.5;

// ── Angle Math ─────────────────────────────────────────────────────────────────
export function normalizeAngle(a) {
  const mod = a % TAU;
  return mod < 0 ? mod + TAU : mod;
}

export function angleDiff(a, b) {
  let d = normalizeAngle(a - b);
  if (d > Math.PI) d -= TAU;
  return d;
}

// ── Ball ───────────────────────────────────────────────────────────────────────
export function createBall(cx, cy, speed, ballRadius) {
  const angle = Math.random() * TAU;
  return {
    x: cx,
    y: cy,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    ballRadius,
  };
}

export function moveBall(ball) {
  return {
    ...ball,
    x: ball.x + ball.vx,
    y: ball.y + ball.vy,
  };
}

// ── Collision ──────────────────────────────────────────────────────────────────
export function distFromCenter(ball, cx, cy) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  return Math.sqrt(dx * dx + dy * dy);
}

export function ballAtEdge(ball, cx, cy, arenaRadius, ballRadius) {
  return distFromCenter(ball, cx, cy) + ballRadius >= arenaRadius;
}

export function ballAngleFromCenter(ball, cx, cy) {
  return Math.atan2(ball.y - cy, ball.x - cx);
}

export function isPaddleHit(ballAngle, paddleAngle, paddleArc) {
  return Math.abs(angleDiff(ballAngle, paddleAngle)) < paddleArc / 2;
}

// ── Bounce ─────────────────────────────────────────────────────────────────────
export function bounceBall(ball, cx, cy, arenaRadius, paddleAngle, paddleArc, speed) {
  const bAngle = ballAngleFromCenter(ball, cx, cy);
  const offset = angleDiff(bAngle, paddleAngle) / (paddleArc / 2); // -1 to 1

  // Base reflection: inward along the normal
  const normalAngle = bAngle + Math.PI;
  // Add offset to vary bounce angle (edge hits = sharper)
  const maxDeflection = Math.PI / 3;
  const bounceAngle = normalAngle + offset * maxDeflection;

  // Clamp ball position to inside arena
  const clampDist = arenaRadius - ball.ballRadius - 1;
  const x = cx + Math.cos(bAngle) * clampDist;
  const y = cy + Math.sin(bAngle) * clampDist;

  return {
    x,
    y,
    vx: Math.cos(bounceAngle) * speed,
    vy: Math.sin(bounceAngle) * speed,
    ballRadius: ball.ballRadius,
  };
}

// ── State ──────────────────────────────────────────────────────────────────────
export function initGameState(cx, cy, radius, config) {
  const { paddleWidth, ballSpeed, ballSize, paddleSpeed = 3, ballAccelRate = 0 } = config;
  const paddleArc = TAU * paddleWidth;
  const ball = createBall(cx, cy, ballSpeed, ballSize);

  return {
    cx,
    cy,
    radius,
    ball,
    paddle: { angle: -Math.PI / 2, arc: paddleArc },
    lives: DEFAULT_LIVES,
    score: 0,
    gameOver: false,
    hitFlash: 0,
    missFlash: 0,
    shakeX: 0,
    shakeY: 0,
    ballSpeed,
    currentBallSpeed: ballSpeed,
    ballAccelRate,
    paddleSpeed,
  };
}

export function paddleSmoothFactor(paddleSpeed) {
  return PADDLE_SMOOTH_FACTOR * (paddleSpeed / 3);
}

export function keyboardAngularSpeed(paddleSpeed) {
  return KEYBOARD_ANGULAR_SPEED * (paddleSpeed / 3);
}

export function updatePaddleAngle(currentAngle, targetAngle, paddleSpeed = 3) {
  const diff = angleDiff(targetAngle, currentAngle);
  return normalizeAngle(currentAngle + diff * paddleSmoothFactor(paddleSpeed));
}

export function updateGameState(state, targetPaddleAngle) {
  if (state.gameOver) return state;

  let { ball, paddle, lives, score, hitFlash, missFlash, shakeX, shakeY, currentBallSpeed } = state;
  const { cx, cy, radius, ballSpeed, ballAccelRate, paddleSpeed } = state;

  // Update paddle
  const newPaddleAngle = updatePaddleAngle(paddle.angle, targetPaddleAngle, paddleSpeed);
  paddle = { ...paddle, angle: newPaddleAngle };

  // Move ball
  ball = moveBall(ball);

  // Decay effects
  hitFlash = Math.max(0, hitFlash - 1);
  missFlash = Math.max(0, missFlash - 1);
  shakeX *= SHAKE_DECAY;
  shakeY *= SHAKE_DECAY;
  if (Math.abs(shakeX) < 0.5) shakeX = 0;
  if (Math.abs(shakeY) < 0.5) shakeY = 0;

  // Check collision with arena edge
  if (ballAtEdge(ball, cx, cy, radius, ball.ballRadius)) {
    const bAngle = ballAngleFromCenter(ball, cx, cy);

    if (isPaddleHit(bAngle, paddle.angle, paddle.arc)) {
      // Hit!
      currentBallSpeed += ballAccelRate;
      ball = bounceBall(ball, cx, cy, radius, paddle.angle, paddle.arc, currentBallSpeed);
      score += 1;
      hitFlash = HIT_FLASH_FRAMES;
    } else {
      // Miss!
      lives -= 1;
      missFlash = MISS_FLASH_FRAMES;
      shakeX = (Math.random() - 0.5) * SHAKE_INTENSITY * 2;
      shakeY = (Math.random() - 0.5) * SHAKE_INTENSITY * 2;

      if (lives <= 0) {
        return {
          ...state,
          ball,
          paddle,
          lives: 0,
          score,
          gameOver: true,
          hitFlash,
          missFlash,
          shakeX,
          shakeY,
        };
      }

      // Respawn ball (reset speed to base)
      currentBallSpeed = ballSpeed;
      ball = createBall(cx, cy, ballSpeed, state.ball.ballRadius);
    }
  }

  return { ...state, ball, paddle, lives, score, hitFlash, missFlash, shakeX, shakeY, currentBallSpeed };
}
