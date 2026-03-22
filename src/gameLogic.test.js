import { describe, it, expect } from "vitest";
import {
  TAU,
  normalizeAngle,
  angleDiff,
  createBall,
  moveBall,
  distFromCenter,
  ballAtEdge,
  ballAngleFromCenter,
  isPaddleHit,
  bounceBall,
  initGameState,
  updatePaddleAngle,
  updateGameState,
  DEFAULT_LIVES,
  HIT_FLASH_FRAMES,
  MISS_FLASH_FRAMES,
} from "./gameLogic.js";

// ── normalizeAngle ─────────────────────────────────────────────────────────────
describe("normalizeAngle", () => {
  it("returns 0 for 0", () => {
    expect(normalizeAngle(0)).toBeCloseTo(0);
  });

  it("normalizes positive angles", () => {
    expect(normalizeAngle(TAU + 1)).toBeCloseTo(1);
  });

  it("normalizes negative angles", () => {
    expect(normalizeAngle(-1)).toBeCloseTo(TAU - 1);
  });

  it("normalizes -TAU to 0", () => {
    expect(normalizeAngle(-TAU)).toBeCloseTo(0);
  });

  it("normalizes large multiples", () => {
    expect(normalizeAngle(TAU * 5 + 0.5)).toBeCloseTo(0.5);
  });
});

// ── angleDiff ──────────────────────────────────────────────────────────────────
describe("angleDiff", () => {
  it("returns 0 for same angle", () => {
    expect(angleDiff(1, 1)).toBeCloseTo(0);
  });

  it("returns positive for counter-clockwise difference", () => {
    expect(angleDiff(1, 0)).toBeCloseTo(1);
  });

  it("returns negative for clockwise difference", () => {
    expect(angleDiff(0, 1)).toBeCloseTo(-1);
  });

  it("wraps around correctly (shortest path)", () => {
    // 0.1 vs TAU-0.1 → shortest diff is 0.2
    expect(angleDiff(0.1, TAU - 0.1)).toBeCloseTo(0.2);
  });

  it("handles opposite angles", () => {
    const diff = angleDiff(0, Math.PI);
    expect(Math.abs(diff)).toBeCloseTo(Math.PI);
  });
});

// ── createBall ─────────────────────────────────────────────────────────────────
describe("createBall", () => {
  it("spawns at center", () => {
    const ball = createBall(100, 100, 3, 8);
    expect(ball.x).toBe(100);
    expect(ball.y).toBe(100);
  });

  it("velocity magnitude matches speed", () => {
    const ball = createBall(0, 0, 5, 8);
    const mag = Math.sqrt(ball.vx ** 2 + ball.vy ** 2);
    expect(mag).toBeCloseTo(5);
  });
});

// ── moveBall ───────────────────────────────────────────────────────────────────
describe("moveBall", () => {
  it("advances position by velocity", () => {
    const ball = { x: 10, y: 20, vx: 3, vy: -2 };
    const moved = moveBall(ball);
    expect(moved.x).toBe(13);
    expect(moved.y).toBe(18);
  });

  it("does not mutate original", () => {
    const ball = { x: 0, y: 0, vx: 1, vy: 1 };
    moveBall(ball);
    expect(ball.x).toBe(0);
  });
});

// ── distFromCenter ─────────────────────────────────────────────────────────────
describe("distFromCenter", () => {
  it("returns 0 for ball at center", () => {
    expect(distFromCenter({ x: 50, y: 50 }, 50, 50)).toBe(0);
  });

  it("returns correct distance", () => {
    expect(distFromCenter({ x: 53, y: 54 }, 50, 50)).toBe(5);
  });
});

// ── ballAtEdge ─────────────────────────────────────────────────────────────────
describe("ballAtEdge", () => {
  it("returns false when inside", () => {
    expect(ballAtEdge({ x: 50, y: 50 }, 50, 50, 100, 5)).toBe(false);
  });

  it("returns true when at edge", () => {
    expect(ballAtEdge({ x: 145, y: 50 }, 50, 50, 100, 5)).toBe(true);
  });

  it("returns true when past edge", () => {
    expect(ballAtEdge({ x: 160, y: 50 }, 50, 50, 100, 5)).toBe(true);
  });

  it("accounts for ball radius", () => {
    // Ball center at dist 92 + ballRadius 10 = 102 >= 100
    expect(ballAtEdge({ x: 142, y: 50 }, 50, 50, 100, 10)).toBe(true);
  });
});

// ── ballAngleFromCenter ────────────────────────────────────────────────────────
describe("ballAngleFromCenter", () => {
  it("returns 0 for ball to the right", () => {
    expect(ballAngleFromCenter({ x: 60, y: 50 }, 50, 50)).toBeCloseTo(0);
  });

  it("returns PI/2 for ball below", () => {
    expect(ballAngleFromCenter({ x: 50, y: 60 }, 50, 50)).toBeCloseTo(Math.PI / 2);
  });
});

// ── isPaddleHit ────────────────────────────────────────────────────────────────
describe("isPaddleHit", () => {
  it("returns true when ball is at paddle center", () => {
    expect(isPaddleHit(0, 0, 0.5)).toBe(true);
  });

  it("returns true when ball is within arc", () => {
    expect(isPaddleHit(0.1, 0, 0.5)).toBe(true);
  });

  it("returns false when ball is outside arc", () => {
    expect(isPaddleHit(1.0, 0, 0.5)).toBe(false);
  });

  it("handles wrap-around (ball near 0, paddle near TAU)", () => {
    expect(isPaddleHit(0.05, TAU - 0.05, 0.5)).toBe(true);
  });
});

// ── bounceBall ─────────────────────────────────────────────────────────────────
describe("bounceBall", () => {
  it("returns ball inside arena", () => {
    const ball = { x: 195, y: 100, vx: 3, vy: 0, ballRadius: 8 };
    const bounced = bounceBall(ball, 100, 100, 100, 0, 0.5, 3);
    expect(distFromCenter(bounced, 100, 100)).toBeLessThan(100);
  });

  it("velocity magnitude matches speed", () => {
    const ball = { x: 195, y: 100, vx: 3, vy: 0, ballRadius: 8 };
    const bounced = bounceBall(ball, 100, 100, 100, 0, 0.5, 5);
    const mag = Math.sqrt(bounced.vx ** 2 + bounced.vy ** 2);
    expect(mag).toBeCloseTo(5);
  });

  it("center hit bounces roughly inward", () => {
    // Ball at right edge, paddle centered at angle 0
    const ball = { x: 195, y: 100, vx: 3, vy: 0, ballRadius: 8 };
    const bounced = bounceBall(ball, 100, 100, 100, 0, 0.5, 3);
    // vx should be negative (heading left, toward center)
    expect(bounced.vx).toBeLessThan(0);
  });

  it("edge hit deflects more", () => {
    // Ball slightly off-center on paddle
    const ballCenter = { x: 195, y: 100, vx: 3, vy: 0, ballRadius: 8 };
    const ballEdge = { x: 190, y: 120, vx: 3, vy: 0, ballRadius: 8 };
    const bCenter = bounceBall(ballCenter, 100, 100, 100, 0, 1.0, 3);
    const bEdge = bounceBall(ballEdge, 100, 100, 100, 0, 1.0, 3);
    // Edge hit should have more vy component than center hit
    expect(Math.abs(bEdge.vy)).toBeGreaterThan(Math.abs(bCenter.vy));
  });
});

// ── initGameState ──────────────────────────────────────────────────────────────
describe("initGameState", () => {
  it("creates state with correct defaults", () => {
    const s = initGameState(200, 200, 150, {
      paddleWidth: 0.15,
      ballSpeed: 3,
      ballSize: 8,
    });
    expect(s.cx).toBe(200);
    expect(s.cy).toBe(200);
    expect(s.radius).toBe(150);
    expect(s.lives).toBe(DEFAULT_LIVES);
    expect(s.score).toBe(0);
    expect(s.gameOver).toBe(false);
    expect(s.ball.x).toBe(200);
    expect(s.ball.y).toBe(200);
    expect(s.ball.ballRadius).toBe(8);
  });

  it("paddle arc matches config", () => {
    const s = initGameState(100, 100, 80, {
      paddleWidth: 0.20,
      ballSpeed: 3,
      ballSize: 8,
    });
    expect(s.paddle.arc).toBeCloseTo(TAU * 0.2);
  });
});

// ── updatePaddleAngle ──────────────────────────────────────────────────────────
describe("updatePaddleAngle", () => {
  it("moves toward target", () => {
    const current = 0;
    const target = 1;
    const next = updatePaddleAngle(current, target);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1);
  });

  it("takes shortest path around wrap", () => {
    // Current near TAU, target just past 0
    const current = TAU - 0.1;
    const target = 0.1;
    const next = updatePaddleAngle(current, target);
    // Should move past TAU toward 0, not backward
    const diffToTarget = Math.abs(angleDiff(next, target));
    const diffFromStart = Math.abs(angleDiff(next, current));
    expect(diffToTarget).toBeLessThan(Math.abs(angleDiff(current, target)));
  });
});

// ── updateGameState ────────────────────────────────────────────────────────────
describe("updateGameState", () => {
  function makeState(overrides = {}) {
    return {
      cx: 200,
      cy: 200,
      radius: 150,
      ball: { x: 200, y: 200, vx: 0, vy: -3, ballRadius: 8 },
      paddle: { angle: -Math.PI / 2, arc: TAU * 0.15 },
      lives: 5,
      score: 0,
      gameOver: false,
      hitFlash: 0,
      missFlash: 0,
      shakeX: 0,
      shakeY: 0,
      ballSpeed: 3,
      ...overrides,
    };
  }

  it("does not update when game is over", () => {
    const s = makeState({ gameOver: true });
    const next = updateGameState(s, 0);
    expect(next).toBe(s);
  });

  it("moves ball each frame", () => {
    const s = makeState();
    const next = updateGameState(s, -Math.PI / 2);
    expect(next.ball.y).toBeLessThan(200);
  });

  it("increments score on paddle hit", () => {
    // Place ball about to hit top of arena, paddle at top
    const s = makeState({
      ball: { x: 200, y: 55, vx: 0, vy: -3, ballRadius: 8 },
      paddle: { angle: -Math.PI / 2, arc: TAU * 0.15 },
    });
    const next = updateGameState(s, -Math.PI / 2);
    expect(next.score).toBe(1);
    expect(next.hitFlash).toBe(HIT_FLASH_FRAMES);
  });

  it("decrements lives on miss", () => {
    // Place ball about to escape at right side, paddle at top
    const s = makeState({
      ball: { x: 345, y: 200, vx: 3, vy: 0, ballRadius: 8 },
      paddle: { angle: -Math.PI / 2, arc: TAU * 0.15 },
    });
    const next = updateGameState(s, -Math.PI / 2);
    expect(next.lives).toBe(4);
    expect(next.missFlash).toBe(MISS_FLASH_FRAMES);
    // Ball respawned at center
    expect(next.ball.x).toBe(200);
    expect(next.ball.y).toBe(200);
  });

  it("sets gameOver when lives reach 0", () => {
    const s = makeState({
      ball: { x: 345, y: 200, vx: 3, vy: 0, ballRadius: 8 },
      paddle: { angle: -Math.PI / 2, arc: TAU * 0.15 },
      lives: 1,
    });
    const next = updateGameState(s, -Math.PI / 2);
    expect(next.gameOver).toBe(true);
    expect(next.lives).toBe(0);
  });

  it("decays screen shake", () => {
    const s = makeState({ shakeX: 5, shakeY: -5 });
    const next = updateGameState(s, -Math.PI / 2);
    expect(Math.abs(next.shakeX)).toBeLessThan(5);
    expect(Math.abs(next.shakeY)).toBeLessThan(5);
  });

  it("decays flash effects", () => {
    const s = makeState({ hitFlash: 5, missFlash: 5 });
    const next = updateGameState(s, -Math.PI / 2);
    expect(next.hitFlash).toBe(4);
    expect(next.missFlash).toBe(4);
  });
});
