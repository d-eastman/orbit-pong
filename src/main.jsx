import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import OrbitPong from "./OrbitPong.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <OrbitPong />
  </StrictMode>
);
