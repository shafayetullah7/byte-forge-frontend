import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const paths = execFileSync("git", ["ls-files", "-z", "--", "src"], { encoding: "utf8" })
  .split("\0").filter(path => /\.tsx?$/.test(path));
const entries = paths.map(path => {
  const source = readFileSync(path, "utf8");
  return { path, source, lines: source.split("\n").length, bytes: Buffer.byteLength(source) };
});
const tests = entries.filter(({ path }) => /\.(test|spec)\.tsx?$|^src\/test\//.test(path));
const production = entries.filter(entry => !tests.includes(entry));
const mocks = production.filter(({ path }) => /\/mocks\/|\/mock-data\./.test(path));
function references(pattern) {
  return production.flatMap(({ path, source }) => source.split("\n").flatMap((line, index) =>
    pattern.test(line) ? [{ path, line: index + 1, text: line.trim().slice(0, 200) }] : []));
}
const report = {
  sourceModules: entries.length,
  testModules: tests.length,
  largestModules: production.filter(({ path }) => !path.startsWith("src/i18n/"))
    .sort((a, b) => b.lines - a.lines).slice(0, 20).map(({ path, lines, bytes }) => ({ path, lines, bytes })),
  mockModules: mocks.map(({ path, lines }) => ({ path, lines })),
  mockReferences: references(/(?:\/mocks\/|["']\.\/mock-data|\bMOCK_[A-Z0-9_]+\b)/).filter(({ path }) => !mocks.some(mock => mock.path === path)),
  legacyAuthReferences: references(/\b(?:getAuthStatus|buildLoginHref|buildLoginHrefFromLocation)\b/),
  diagnosticLogs: references(/\bconsole\.(?:log|debug)\s*\(/),
  typeSafetyCandidates: {
    suppressions: references(/@ts-(?:ignore|expect-error|nocheck)\b/),
    explicitAny: references(/\bas\s+any\b|:\s*any\b|<\s*any\s*>/),
    doubleAssertions: references(/\bas\s+unknown\s+as\b/),
    nonNullAssertions: references(/[\w)\]]!(?:[.[,);}]|$)/),
  },
  limitations: ["Static source inventory, not proof of dead code. Dynamic imports and framework entrypoints require separate verification.", "Do not delete mock modules until consumer and backend contracts are reviewed.", "Type-safety candidates are line-based heuristics, not compiler diagnostics; they may miss multiline expressions or match comments, strings and definite-assignment declarations. Review each in context before changing it."],
};
console.log(JSON.stringify(report, null, 2));
