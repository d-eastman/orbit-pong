import { useState, useRef, useEffect, useCallback } from "react";
import {
  TAU,
  normalizeAngle,
  initGameState,
  updateGameState,
  PADDLE_WIDTH_MIN,
  PADDLE_WIDTH_MAX,
  BALL_SPEED_MIN,
  BALL_SPEED_MAX,
  BALL_SIZE_MIN,
  BALL_SIZE_MAX,
  PADDLE_SPEED_MIN,
  PADDLE_SPEED_MAX,
  BALL_ACCEL_MIN,
  BALL_ACCEL_MAX,
  keyboardAngularSpeed,
  HIT_FLASH_FRAMES,
  MISS_FLASH_FRAMES,
} from "./gameLogic.js";

// ── Colors ─────────────────────────────────────────────────────────────────────
const COLORS = {
  bg: "#080c14",
  arenaInner: "#0d1220",
  arenaOuter: "#0f172a",
  gridRing: "rgba(59,130,246,0.06)",
  paddle: "#3b82f6",
  paddleGlow: "#60a5fa",
  paddleHit: "#93c5fd",
  ball: "#e0f2fe",
  ballHighlight: "#ffffff",
  hud: "#64748b",
  hudDanger: "#ef4444",
  missFlash: "rgba(239,68,68,0.3)",
  hitFlash: "rgba(59,130,246,0.2)",
  menuCard: "#1e293b",
  accent: "#3b82f6",
};

const FONT = '"Courier New", Courier, monospace';

// ── Menu Screen ────────────────────────────────────────────────────────────────
function Slider({ label, min, max, step, value, onChange, format }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONT,
          fontSize: 13,
          color: COLORS.hud,
          marginBottom: 4,
        }}
      >
        <span>{label}</span>
        <span>{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: COLORS.accent }}
        aria-label={label}
      />
    </div>
  );
}

function MenuScreen({ config, setConfig, onPlay }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: COLORS.bg,
        padding: 20,
      }}
    >
      <h1
        style={{
          fontFamily: FONT,
          fontSize: 36,
          background: "linear-gradient(135deg, #22d3ee, #3b82f6, #a855f7)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          marginBottom: 8,
        }}
      >
        ORBIT PONG
      </h1>
      <p
        style={{
          fontFamily: FONT,
          fontSize: 13,
          color: COLORS.hud,
          marginBottom: 32,
        }}
      >
        circular pong for one
      </p>

      <div
        style={{
          background: COLORS.menuCard,
          borderRadius: 12,
          padding: 24,
          width: 280,
          marginBottom: 12,
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontSize: 11,
            color: COLORS.hud,
            textTransform: "uppercase",
            letterSpacing: 1.5,
            marginBottom: 12,
          }}
        >
          Paddle
        </div>
        <Slider
          label="Paddle Width"
          min={PADDLE_WIDTH_MIN}
          max={PADDLE_WIDTH_MAX}
          step={0.01}
          value={config.paddleWidth}
          onChange={(v) => setConfig((c) => ({ ...c, paddleWidth: v }))}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Paddle Speed"
          min={PADDLE_SPEED_MIN}
          max={PADDLE_SPEED_MAX}
          step={0.5}
          value={config.paddleSpeed}
          onChange={(v) => setConfig((c) => ({ ...c, paddleSpeed: v }))}
        />
      </div>

      <div
        style={{
          background: COLORS.menuCard,
          borderRadius: 12,
          padding: 24,
          width: 280,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontSize: 11,
            color: COLORS.hud,
            textTransform: "uppercase",
            letterSpacing: 1.5,
            marginBottom: 12,
          }}
        >
          Ball
        </div>
        <Slider
          label="Ball Speed"
          min={BALL_SPEED_MIN}
          max={BALL_SPEED_MAX}
          step={0.5}
          value={config.ballSpeed}
          onChange={(v) => setConfig((c) => ({ ...c, ballSpeed: v }))}
        />
        <Slider
          label="Ball Size"
          min={BALL_SIZE_MIN}
          max={BALL_SIZE_MAX}
          step={1}
          value={config.ballSize}
          onChange={(v) => setConfig((c) => ({ ...c, ballSize: v }))}
          format={(v) => `${v}px`}
        />
        <Slider
          label="Ball Acceleration"
          min={BALL_ACCEL_MIN}
          max={BALL_ACCEL_MAX}
          step={0.05}
          value={config.ballAccelRate}
          onChange={(v) => setConfig((c) => ({ ...c, ballAccelRate: v }))}
          format={(v) => (v === 0 ? "Off" : `+${v.toFixed(2)}/hit`)}
        />
      </div>

      <button
        onClick={onPlay}
        data-testid="play-button"
        style={{
          fontFamily: FONT,
          fontSize: 18,
          padding: "12px 48px",
          background: COLORS.accent,
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: "pointer",
          marginBottom: 24,
        }}
      >
        PLAY
      </button>

      <div
        style={{
          fontFamily: FONT,
          fontSize: 11,
          color: COLORS.hud,
          textAlign: "center",
          lineHeight: 1.8,
        }}
      >
        <div>Mouse / Touch — paddle follows cursor</div>
        <div>A / D or ← / → — move paddle</div>
      </div>
    </div>
  );
}

// ── Canvas Rendering ───────────────────────────────────────────────────────────
function drawArena(ctx, cx, cy, radius) {
  // Background gradient
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, COLORS.arenaInner);
  grad.addColorStop(1, COLORS.arenaOuter);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fillStyle = grad;
  ctx.fill();

  // Grid rings
  ctx.strokeStyle = COLORS.gridRing;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (radius * i) / 5, 0, TAU);
    ctx.stroke();
  }

  // Arena border
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.strokeStyle = "rgba(59,130,246,0.15)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPaddle(ctx, cx, cy, radius, angle, arc, hitFlash) {
  const startAngle = angle - arc / 2;
  const endAngle = angle + arc / 2;
  const color = hitFlash > 0 ? COLORS.paddleHit : COLORS.paddle;

  // Glow
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = hitFlash > 0 ? COLORS.paddleHit : COLORS.paddleGlow;
  ctx.lineWidth = 10;
  ctx.globalAlpha = hitFlash > 0 ? 0.6 : 0.2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Paddle body
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawBall(ctx, x, y, ballRadius) {
  // Outer glow
  ctx.beginPath();
  ctx.arc(x, y, ballRadius + 3, 0, TAU);
  ctx.fillStyle = "rgba(224,242,254,0.15)";
  ctx.fill();

  // Main ball
  ctx.beginPath();
  ctx.arc(x, y, ballRadius, 0, TAU);
  ctx.fillStyle = COLORS.ball;
  ctx.fill();

  // Inner highlight
  ctx.beginPath();
  ctx.arc(x - ballRadius * 0.25, y - ballRadius * 0.25, ballRadius * 0.4, 0, TAU);
  ctx.fillStyle = COLORS.ballHighlight;
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, cx, cy, radius, lives, score) {
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = "center";

  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`SCORE: ${score}`, cx, cy - radius - 20);

  ctx.fillStyle = lives <= 2 ? COLORS.hudDanger : COLORS.hud;
  ctx.fillText(`LIVES: ${lives}`, cx, cy + radius + 35);
}

function drawBorderFlash(ctx, cx, cy, radius, hitFlash, missFlash) {
  if (missFlash > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.strokeStyle = COLORS.missFlash;
    ctx.lineWidth = 6;
    ctx.globalAlpha = missFlash / MISS_FLASH_FRAMES;
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (hitFlash > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.strokeStyle = COLORS.hitFlash;
    ctx.lineWidth = 4;
    ctx.globalAlpha = hitFlash / HIT_FLASH_FRAMES;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawGameOver(ctx, cx, cy, score) {
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, 0, cx * 2, cy * 2);

  ctx.font = `bold 28px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.ball;
  ctx.fillText("GAME OVER", cx, cy - 20);

  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`Score: ${score}`, cx, cy + 15);

  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText("tap or click to return to menu", cx, cy + 50);
}

// ── Game Screen ────────────────────────────────────────────────────────────────
function GameScreen({ config, onBackToMenu }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const inputRef = useRef({ targetAngle: -Math.PI / 2, keys: {} });
  const rafRef = useRef(null);

  const initGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = Math.min(canvas.parentElement.clientWidth, 650);
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.42;
    stateRef.current = initGameState(cx, cy, radius, config);
    inputRef.current.targetAngle = -Math.PI / 2;
  }, [config]);

  useEffect(() => {
    initGame();

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Input handlers
    const setAngleFromClient = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const s = stateRef.current;
      if (!s) return;
      inputRef.current.targetAngle = Math.atan2(
        clientY - rect.top - s.cy,
        clientX - rect.left - s.cx
      );
    };

    const onPointerMove = (e) => setAngleFromClient(e.clientX, e.clientY);

    const onTouchMove = (e) => {
      e.preventDefault();
      setAngleFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };

    const onKeyDown = (e) => {
      inputRef.current.keys[e.key] = true;
    };
    const onKeyUp = (e) => {
      inputRef.current.keys[e.key] = false;
    };

    const onClick = () => {
      const s = stateRef.current;
      if (s && s.gameOver) {
        onBackToMenu();
      }
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("click", onClick);

    // Game loop
    const loop = () => {
      const s = stateRef.current;
      const ctx = canvas.getContext("2d");
      if (!s || !ctx) return;

      // Keyboard input
      const keys = inputRef.current.keys;
      const kbSpeed = keyboardAngularSpeed(s.paddleSpeed);
      if (keys["a"] || keys["A"] || keys["ArrowLeft"]) {
        inputRef.current.targetAngle = normalizeAngle(
          inputRef.current.targetAngle - kbSpeed
        );
      }
      if (keys["d"] || keys["D"] || keys["ArrowRight"]) {
        inputRef.current.targetAngle = normalizeAngle(
          inputRef.current.targetAngle + kbSpeed
        );
      }

      // Update
      stateRef.current = updateGameState(s, inputRef.current.targetAngle);
      const ns = stateRef.current;

      // Render
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Apply screen shake
      ctx.translate(ns.shakeX, ns.shakeY);

      drawArena(ctx, ns.cx, ns.cy, ns.radius);
      drawPaddle(ctx, ns.cx, ns.cy, ns.radius, ns.paddle.angle, ns.paddle.arc, ns.hitFlash);
      drawBall(ctx, ns.ball.x, ns.ball.y, ns.ball.ballRadius);
      drawBorderFlash(ctx, ns.cx, ns.cy, ns.radius, ns.hitFlash, ns.missFlash);

      ctx.restore();

      drawHUD(ctx, ns.cx, ns.cy, ns.radius, ns.lives, ns.score);

      if (ns.gameOver) {
        drawGameOver(ctx, ns.cx, ns.cy, ns.score);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("click", onClick);
    };
  }, [initGame, onBackToMenu]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: COLORS.bg,
        minHeight: "100vh",
        padding: 20,
      }}
    >
      <button
        onClick={onBackToMenu}
        data-testid="back-button"
        style={{
          fontFamily: FONT,
          fontSize: 12,
          padding: "6px 16px",
          background: "transparent",
          color: COLORS.hud,
          border: `1px solid ${COLORS.hud}`,
          borderRadius: 4,
          cursor: "pointer",
          marginBottom: 12,
          alignSelf: "flex-start",
        }}
      >
        ← MENU
      </button>
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        style={{
          maxWidth: 650,
          width: "100%",
          touchAction: "none",
        }}
      />
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function OrbitPong() {
  const [screen, setScreen] = useState("menu");
  const [config, setConfig] = useState({
    paddleWidth: 0.15,
    ballSpeed: 2,
    ballSize: 8,
    ballAccelRate: 0.05,
    paddleSpeed: 2.5,
  });

  if (screen === "menu") {
    return (
      <MenuScreen
        config={config}
        setConfig={setConfig}
        onPlay={() => setScreen("game")}
      />
    );
  }

  return (
    <GameScreen
      config={config}
      onBackToMenu={() => setScreen("menu")}
    />
  );
}
