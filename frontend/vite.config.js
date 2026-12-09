import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  base: "/smart-supermarket-dapp/",
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      "@contract-artifact": path.resolve(
        __dirname,
        "../artifacts/contracts/SmartSupermarket.sol/SmartSupermarket.json"
      ),
    },
  },
});
