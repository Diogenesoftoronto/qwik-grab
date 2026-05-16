import { defineConfig } from "vite";
import { qwikVite } from "@builder.io/qwik/optimizer";
import { fileURLToPath, URL } from "node:url";

const isLib = process.env.npm_lifecycle_event === "build";

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^qwik-grab$/,
        replacement: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      },
    ],
  },
  build: isLib
    ? {
        target: "es2020",
        lib: {
          entry: {
            index: "./src/index.ts",
          },
          formats: ["es", "cjs"],
          fileName: (format, entryName) =>
            `${entryName}.qwik.${format === "es" ? "mjs" : "cjs"}`,
        },
        rollupOptions: {
          external: [/^@builder\.io\/qwik(\/.*)?$/],
        },
      }
    : undefined,
  plugins: [
    qwikVite(
      isLib
        ? {}
        : {
            csr: true,
            input: "./demo/src/main.tsx",
          },
    ),
  ],
});
