import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/orbit-pong/',
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/testSetup.js"],
  },
})
