import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
const local = process.argv.includes("--pages");
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/ui.tsx"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
  define: { PAGES: String(local) },
  jsx: "automatic",
});
const name = (await import("./src/domain.ts")).name;
await writeFile(
  "dist/index.html",
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} | Demonstração</title><link rel="stylesheet" href="./app.css"></head><body><div id="root"></div><script src="./app.js" defer></script></body></html>`,
);
