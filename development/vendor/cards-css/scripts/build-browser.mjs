import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function buildBrowser() {
  await Promise.all([
    build({
      entryPoints: [path.join(packageDir, "src", "index.ts")],
      bundle: true,
      format: "iife",
      globalName: "NikkeHoloCards",
      platform: "browser",
      target: ["es2020"],
      minify: true,
      legalComments: "none",
      outfile: path.join(packageDir, "browser.js"),
      logLevel: "silent",
    }),
    build({
      entryPoints: [path.join(packageDir, "src", "styles", "index.css")],
      bundle: true,
      minify: true,
      legalComments: "none",
      outfile: path.join(packageDir, "browser.css"),
      logLevel: "silent",
    }),
  ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildBrowser();
  console.log("已生成 cards-css 浏览器版和样式。");
}
