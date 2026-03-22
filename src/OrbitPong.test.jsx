import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import OrbitPong from "./OrbitPong.jsx";

// Mock canvas context since jsdom doesn't support canvas
const mockCtx = {
  save: vi.fn(),
  restore: vi.fn(),
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  fillText: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  translate: vi.fn(),
  createRadialGradient: vi.fn(() => ({
    addColorStop: vi.fn(),
  })),
  fillStyle: "",
  strokeStyle: "",
  lineWidth: 0,
  lineCap: "",
  globalAlpha: 1,
  font: "",
  textAlign: "",
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    // Run one frame immediately for testing
    setTimeout(cb, 0);
    return 1;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

describe("OrbitPong", () => {
  it("renders menu screen by default", () => {
    render(<OrbitPong />);
    expect(screen.getByText("ORBIT PONG")).toBeInTheDocument();
    expect(screen.getByTestId("play-button")).toBeInTheDocument();
  });

  it("shows config sliders on menu", () => {
    render(<OrbitPong />);
    expect(screen.getByLabelText("Paddle Width")).toBeInTheDocument();
    expect(screen.getByLabelText("Ball Speed")).toBeInTheDocument();
    expect(screen.getByLabelText("Ball Size")).toBeInTheDocument();
  });

  it("shows control instructions", () => {
    render(<OrbitPong />);
    expect(screen.getByText(/Mouse \/ Touch/)).toBeInTheDocument();
    expect(screen.getByText(/A \/ D or/)).toBeInTheDocument();
  });

  it("transitions to game screen on Play", async () => {
    const user = userEvent.setup();
    render(<OrbitPong />);
    await user.click(screen.getByTestId("play-button"));
    expect(screen.getByTestId("game-canvas")).toBeInTheDocument();
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
  });

  it("returns to menu on back button", async () => {
    const user = userEvent.setup();
    render(<OrbitPong />);
    await user.click(screen.getByTestId("play-button"));
    await user.click(screen.getByTestId("back-button"));
    expect(screen.getByText("ORBIT PONG")).toBeInTheDocument();
  });

  it("config changes persist when returning to menu", async () => {
    const user = userEvent.setup();
    render(<OrbitPong />);

    // Change ball speed slider
    const speedSlider = screen.getByLabelText("Ball Speed");
    fireEvent.change(speedSlider, { target: { value: "5" } });
    expect(speedSlider.value).toBe("5");

    // Go to game and back
    await user.click(screen.getByTestId("play-button"));
    await user.click(screen.getByTestId("back-button"));

    // Config should persist
    expect(screen.getByLabelText("Ball Speed").value).toBe("5");
  });

  it("canvas element has touch-action none", async () => {
    const user = userEvent.setup();
    render(<OrbitPong />);
    await user.click(screen.getByTestId("play-button"));
    const canvas = screen.getByTestId("game-canvas");
    expect(canvas.style.touchAction).toBe("none");
  });
});
