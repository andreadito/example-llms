import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative base so the build works under a GitHub Pages subpath
  // (https://andreadito.github.io/example-llms/) and from any static server.
  base: "./",
  plugins: [react()],
});
