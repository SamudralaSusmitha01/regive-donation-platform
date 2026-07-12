import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// getUserMedia requires a secure context (https, or localhost).
// If you test on a phone over your LAN, you'll need https - see README.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  }
});
