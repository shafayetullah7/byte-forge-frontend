// Read-only baseline: tracked source, installed tooling, route/API indicators and build sizes.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { resolve, relative, join, extname } from "node:path";
import { gzipSync } from "node:zlib";
import ts from "typescript";

const root = process.cwd();
const git = (...args) => execFileSync("git", args, { encoding: "utf8", cwd: root });
const files = git("ls-files", "-z").split("\0").filter(Boolean).sort();
const read = (path) => readFileSync(resolve(root, path));
const hash = (path) => createHash("sha256").update(read(path)).digest("hex");
const packageJson = JSON.parse(read("package.json"));
const installed = JSON.parse(execFileSync("pnpm", ["list", "--depth=0", "--json"], { encoding: "utf8" }))[0];
const dependencyVersions = Object.fromEntries(["dependencies", "devDependencies"].map(section => [
  section, Object.fromEntries(Object.entries(packageJson[section] ?? {}).map(([name, declared]) => [
    name, { declared, installed: installed?.[section]?.[name]?.version ?? null }
  ]))
]));
const sourceFiles = files.filter(p => /^src\/.*\.[cm]?[jt]sx?$/.test(p));
const testFiles = sourceFiles.filter(p => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(p));
const configFile = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (configFile.error) throw new Error("Cannot read TypeScript configuration");
const options = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root).options;
const cache = ts.createModuleResolutionCache(root, p => p, options);
const sourceByArea = {};
const routeCandidates = [];
const apiPathCandidates = [];
const unresolvedLocalImports = [];
const dynamicImports = [];
const envKeys = new Set();
const importsByPackage = {};
const sourceStats = [];
const patterns = ["createAsync", "createResource", "query", "action", "revalidate", "createEffect", "createMemo", "createSignal"];
const callCounts = Object.fromEntries(patterns.map(p => [p, 0]));
const indicators = { serverDirectives: 0, deferStreamTrue: 0, rawFetchCalls: 0, consoleCalls: 0, metaElements: 0 };
for (const path of sourceFiles) {
  const content = read(path).toString("utf8");
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
  const area = path.split("/")[1] ?? "root";
  sourceByArea[area] = (sourceByArea[area] ?? 0) + 1;
  sourceStats.push({ path, lines: content.split("\n").length, bytes: Buffer.byteLength(content) });
  if (path.startsWith("src/routes/")) routeCandidates.push(path);
  for (const m of content.matchAll(/import\.meta\.env\.([A-Z][A-Z0-9_]*)/g)) envKeys.add(m[1]);
  indicators.deferStreamTrue += [...content.matchAll(/\bdeferStream\s*:\s*true\b/g)].length;
  function recordImport(specifier) {
    if (specifier.startsWith(".") || specifier.startsWith("~/")) {
      const result = ts.resolveModuleName(specifier, resolve(root, path), options, ts.sys, cache).resolvedModule;
      // CSS/images and other bundler resources are not TypeScript modules.
      if (!result && !/\.(?:css|scss|svg|png|jpe?g|webp|avif|json|woff2?)(?:\?.*)?$/i.test(specifier))
        unresolvedLocalImports.push({ path, specifier });
    } else {
      const parts = specifier.split("/");
      const key = specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
      importsByPackage[key] = (importsByPackage[key] ?? 0) + 1;
    }
  }
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) recordImport(node.moduleSpecifier.text);
    if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression) && node.expression.text === "use server") indicators.serverDirectives++;
    if (ts.isCallExpression(node)) {
      const name = ts.isIdentifier(node.expression) ? node.expression.text : "";
      if (patterns.includes(name)) callCounts[name]++;
      if (name === "fetch") indicators.rawFetchCalls++;
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const arg = node.arguments[0];
        if (arg && ts.isStringLiteralLike(arg)) recordImport(arg.text);
        else dynamicImports.push({ path, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1 });
      }
      if (ts.isPropertyAccessExpression(node.expression) && node.expression.expression.getText(source) === "console") indicators.consoleCalls++;
    }
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ["Title", "Meta", "Link"].includes(node.tagName.getText(source))) indicators.metaElements++;
    if (ts.isStringLiteralLike(node) && /^\/api\/v[0-9]+(?:\/|$)/.test(node.text)) apiPathCandidates.push({ path, value: node.text });
    ts.forEachChild(node, visit);
  }
  visit(source);
}
const exampleKeys = Object.fromEntries(files.filter(p => /^\.env(?:\.[\w-]+)*\.example$/.test(p)).map(p => [
  p, [...new Set([...read(p).toString("utf8").matchAll(/^\s*(?:#\s*)?([A-Z][A-Z0-9_]*)\s*=/gm)].map(m => m[1]))].sort()
]));
function buildInventory() {
  const out = "dist";
  if (!existsSync(join(out, "server/node.js")) || !existsSync(join(out, "client"))) {
    throw new Error("Expected dist/server/node.js and dist/client after production build");
  }
  const assets = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) {
        const bytes = statSync(path).size;
        const gzip = /\.(?:m?js|css|html|json)$/.test(path) ? gzipSync(readFileSync(path)).length : null;
        assets.push({ path: relative(out, path), bytes, gzip });
      }
    }
  }
  walk(out);
  const byExtension = {};
  for (const asset of assets) {
    const key = extname(asset.path) || "(none)";
    const entry = byExtension[key] ??= { files: 0, bytes: 0, gzipBytes: 0 };
    entry.files++; entry.bytes += asset.bytes; entry.gzipBytes += asset.gzip ?? 0;
  }
  return { files: assets.length, totalBytes: assets.reduce((sum, x) => sum + x.bytes, 0), byExtension, largest: assets.sort((a,b) => b.bytes-a.bytes).slice(0, 40), limitations: ["Uncompressed output size and per-file gzip estimates; not per-route transfer size or browser performance."] };
}
const report = {
  formatVersion: 1,
  commit: git("rev-parse", "HEAD").trim(),
  runtime: { node: process.version, pnpm: execFileSync("pnpm", ["--version"], { encoding: "utf8" }).trim(), platform: process.platform, arch: process.arch },
  manifest: { engines: packageJson.engines, packageManager: packageJson.packageManager, lockfileSha256: hash("pnpm-lock.yaml"), dependencies: dependencyVersions },
  trackedFiles: files.length, sourceFiles: sourceFiles.length, sourceByArea, testFiles,
  routeCandidates, apiPathCandidates, callCounts, indicators,
  importsByPackage, unresolvedLocalImports, dynamicImports,
  environment: { sourceKeys: [...envKeys].sort(), exampleKeys },
  largestSourceFiles: sourceStats.sort((a,b) => b.lines-a.lines).slice(0, 35),
  sourceHashes: Object.fromEntries(sourceFiles.map(p => [p, hash(p)])),
  configHashes: Object.fromEntries(files.filter(p => /^(?:package\.json|pnpm-lock\.yaml|tsconfig.*\.json|app\.config\.ts|vite.*\.config\.ts|oxlint\.config\.ts|pnpm-workspace\.yaml|\.nvmrc|Dockerfile|docker-compose.*\.yml|\.github\/workflows\/.*\.ya?ml)$/.test(p)).map(p => [p, hash(p)])),
  ...(process.argv.includes("--build") ? { build: buildInventory() } : {}),
  limitations: ["Static source indicators are not resolved routes, runtime coverage, dead-code proof or a security assessment.", "Environment key names only; no environment values, user data or provider credentials collected.", "No browser or live API requests."]
};
console.log(JSON.stringify(report, null, 2));
