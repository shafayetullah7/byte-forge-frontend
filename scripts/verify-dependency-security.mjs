import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const output = process.argv[2];
if (!output) throw Error("Provide an audit evidence directory");
mkdirSync(output, { recursive: true });
let failed = false;
for (const [name, flags] of [["all", []], ["production", ["--prod"]]]) {
  const result = spawnSync("pnpm", ["audit", "--json", ...flags], {
    encoding: "utf8", timeout: 90000, maxBuffer: 32 * 1024 * 1024,
  });
  writeFileSync(join(output, name + ".json"), result.stdout || "{}");
  let report;
  try { report = JSON.parse(result.stdout); } catch { throw Error(name + ": invalid audit response"); }
  const summary = report.metadata?.vulnerabilities;
  if (!summary || report.error || result.error || result.signal || ![0, 1].includes(result.status)) {
    throw Error(name + ": registry audit unavailable or invalid");
  }
  const advisories = Object.values(report.advisories ?? {}).map(({ module_name, severity, patched_versions, findings }) => ({
    package: module_name, severity, patched: patched_versions,
    findings: (findings ?? []).map(({ version, paths }) => ({ version, paths })),
  }));
  console.log(JSON.stringify({ scope: name, summary, advisories }, null, 2));
  if (result.status !== 0 || Object.values(summary).some(count => typeof count === "number" && count > 0)) failed = true;
}
if (failed && process.argv.includes("--enforce")) process.exitCode = 1;
