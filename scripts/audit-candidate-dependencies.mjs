import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const list = execFileSync("pnpm", ["list", "--depth", "Infinity", "--json"], {
  encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
});
const graph = JSON.parse(list);
const versions = new Map();
function visit(entry) {
  for (const group of ["dependencies", "devDependencies", "optionalDependencies"]) {
    for (const [name, dependency] of Object.entries(entry[group] ?? {})) {
      if (!dependency || typeof dependency !== "object") continue;
      if (dependency.version) {
        const set = versions.get(name) ?? new Set();
        set.add(dependency.version);
        versions.set(name, set);
      }
      visit(dependency);
    }
  }
}
for (const root of graph) visit(root);
const direct = Object.fromEntries(Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).map(([name, range]) => {
  const groups = graph[0] ?? {};
  const resolved = groups.dependencies?.[name]?.version ?? groups.devDependencies?.[name]?.version;
  return [name, { range, resolved: resolved ?? null }];
}));
const legacyNames = ["@solidjs/start", "vinxi", "vite-plugin-solid", "nitropack"];
const legacyPackages = legacyNames.filter(name => versions.has(name));
const solidVersions = [...(versions.get("solid-js") ?? [])].sort();
const corePackages = ["solid-js", "@solidjs/web", "@solidjs/signals", "@solidjs/diagnostics"];
const coreVersions = Object.fromEntries(corePackages.map(name => [name, [...(versions.get(name) ?? [])].sort()]));
const sourceAudit = spawnSync("git", ["grep", "-nE", String.raw`(from[[:space:]]*['"]|import\(['"]|reference types=['"])(@solidjs/start|vinxi|vite-plugin-solid|solid-js/web|solid-js/store)(/|['"])`, "--", "src"], { encoding: "utf8" });
if (![0, 1].includes(sourceAudit.status)) throw Error(sourceAudit.stderr || "Source audit failed");
function auditDependencies(productionOnly) {
  const args = ["audit", "--json", ...(productionOnly ? ["--prod"] : [])];
  const result = spawnSync("pnpm", args, { encoding: "utf8", timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  try {
    const parsed = JSON.parse(result.stdout);
    return {
      exitCode: result.status,
      summary: parsed.metadata?.vulnerabilities ?? null,
      advisories: Object.values(parsed.advisories ?? {}).map(({ module_name, severity, title, vulnerable_versions, patched_versions, url, findings }) => ({
        module_name, severity, title, vulnerable_versions, patched_versions, url,
        findings: (findings ?? []).map(({ version, paths }) => ({ version, paths })),
      })),
      error: parsed.error ?? null,
    };
  } catch {
    return { exitCode: result.status, error: (result.error?.message || result.stderr || result.stdout || "No audit output").slice(0, 1000) };
  }
}
const security = { all: auditDependencies(false), production: auditDependencies(true) };
const report = { direct, solidVersions, coreVersions, legacyPackages, legacySourceReferences: sourceAudit.stdout.trim().split("\n").filter(Boolean), security };
console.log(JSON.stringify(report, null, 2));
// Prevent framework regressions; security advisories remain reported separately
// until the dependency remediation phase establishes a clean security baseline.
const expectedSolidVersion = pkg.dependencies["solid-js"];
const mismatchedCore = Object.entries(coreVersions).filter(([, resolved]) => resolved.length !== 1 || resolved[0] !== expectedSolidVersion);
if (mismatchedCore.length || legacyPackages.length || sourceAudit.status === 0) {
  console.error("Framework dependency audit failed: expected a single aligned Solid core version " + expectedSolidVersion + " with no legacy framework packages or imports.");
  process.exitCode = 1;
}
