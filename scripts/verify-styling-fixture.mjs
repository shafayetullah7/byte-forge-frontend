import assert from "node:assert/strict";
import { writeFileSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "vite";
import tailwindcss from "@tailwindcss/vite";

// Compile the real application stylesheet and scan the real source classes,
// without depending on the application's recently published Solid packages.
writeFileSync("index.html", '<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/src/app.css"></head><body><main class="bg-cream-50 dark:bg-forest-900"><h1 class="text-3xl text-forest-800 dark:text-cream-50">Styling fixture</h1></main></body></html>');
await build({ configFile: false, plugins: [tailwindcss()] });
const files = readdirSync("dist/assets");
const css = files.filter(name => name.endsWith(".css")).map(name => readFileSync(join("dist/assets", name), "utf8")).join("\n");
assert.ok(css.length > 0, "Generated stylesheet missing");
assert.match(css, /--color-forest-800\s*:/, "Forest brand token missing");
assert.match(css, /--color-cream-50\s*:/, "Cream brand token missing");
assert.ok(css.includes(".dark\\:text-cream-50"), "Manual dark utility missing");
assert.match(css, /Plus Jakarta Sans Variable/i, "Latin font missing");
assert.match(css, /Noto Sans Bengali/i, "Bengali font missing");
assert.ok(files.some(name => /\.woff2?$/.test(name)), "Generated font assets missing");
console.log(JSON.stringify({ cssBytes: Buffer.byteLength(css), fontAssets: files.filter(name => /\.woff2?$/.test(name)).length, assertions: 7 }));
