import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// L'ABI et le catalogue IPFS sont lus dans ../integration (source unique, côté back end).
export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: {
    alias: {
      "@integration": fileURLToPath(new URL("../integration", import.meta.url)),
    },
  },
  server: { port: 5173, fs: { allow: [".."] } },
});
