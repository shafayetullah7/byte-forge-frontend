import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

function inspectModuleGraph(entries, trackedPaths = new Set()) {
  const paths = new Set(entries.map(entry => entry.path));
  const edges = new Map(entries.map(entry => [entry.path, new Set()]));
  const unresolved = [];
  const trackedAssetImports = [];
  const sharedToRoutes = [];
  const normalize = value => {
    const segments = [];
    for (const part of value.split("/")) {
      if (part === "..") segments.pop();
      else if (part && part !== ".") segments.push(part);
    }
    return segments.join("/");
  };
  const localPath = (source, specifier) => normalize(specifier.startsWith("~/")
    ? "src/" + specifier.slice(2)
    : source.slice(0, source.lastIndexOf("/") + 1) + specifier);
  const resolve = (source, specifier) => {
    const base = localPath(source, specifier);
    const withoutJs = base.replace(/\.[cm]?jsx?$/, "");
    const candidates = [base, ...[base, withoutJs].flatMap(name =>
      [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"].map(ext => name + ext)),
      ...[".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"].map(ext => base + "/index" + ext)];
    return candidates.find(candidate => paths.has(candidate));
  };
  // Heuristic: ordinary static declarations at the beginning of a line.
  const declarations = /^[ \t]*(?:import[ \t]+(?!type\b)(?:(?<imports>(?:[\w$]+\s*,\s*)?(?:\{[^}]*\}|\*\s+as\s+[\w$]+)|[\w$]+)\s+from\s+)?|export[ \t]+(?!type\b)(?<exports>\{[^}]*\}|\*(?:\s+as\s+[\w$]+)?)\s+from\s+)(?<quote>["'])(?<specifier>[^"'\r\n]+)\k<quote>/gm;
  for (const { path, source } of entries) {
    for (const match of source.matchAll(declarations)) {
      const { specifier, imports, exports } = match.groups;
      const bindings = imports ?? exports;
      if (bindings?.startsWith("{")) {
        const names = bindings.slice(1, -1).split(",").map(name => name.trim()).filter(Boolean);
        if (names.length && names.every(name => /^type\s+\w/.test(name))) continue;
      }
      if (!specifier.startsWith("~/") && !specifier.startsWith(".")) continue;
      const target = resolve(path, specifier);
      if (!target) {
        const assetPath = localPath(path, specifier);
        if (trackedPaths.has(assetPath) && /\.(?:css|scss|sass|less|svg|png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|json)$/.test(assetPath)) {
          trackedAssetImports.push({ source: path, target: assetPath });
        } else {
          unresolved.push({ source: path, specifier });
        }
        continue;
      }
      if (edges.get(path).has(target)) continue;
      edges.get(path).add(target);
      if (/^src\/(?:components|lib|schemas)\//.test(path) && target.startsWith("src/routes/")) {
        sharedToRoutes.push({ source: path, target });
      }
    }
  }
  // Strongly connected components avoid reporting the same cycle repeatedly.
  const index = new Map(), low = new Map(), stack = [], active = new Set(), cycles = [];
  let sequence = 0;
  function visit(node) {
    index.set(node, sequence);
    low.set(node, sequence++);
    stack.push(node);
    active.add(node);
    for (const dependency of edges.get(node)) {
      if (!index.has(dependency)) {
        visit(dependency);
        low.set(node, Math.min(low.get(node), low.get(dependency)));
      } else if (active.has(dependency)) low.set(node, Math.min(low.get(node), index.get(dependency)));
    }
    if (low.get(node) === index.get(node)) {
      const component = [];
      let member;
      do {
        member = stack.pop();
        active.delete(member);
        component.push(member);
      } while (member !== node);
      if (component.length > 1 || edges.get(node).has(node)) cycles.push(component.sort());
    }
  }
  for (const path of paths) if (!index.has(path)) visit(path);
  const bySource = (a, b) => a.source.localeCompare(b.source) || (a.target ?? a.specifier).localeCompare(b.target ?? b.specifier);
  return {
    modules: paths.size,
    staticEdges: [...edges.values()].reduce((sum, targets) => sum + targets.size, 0),
    circularGroups: cycles.sort((a, b) => a[0].localeCompare(b[0])),
    sharedToRoutes: sharedToRoutes.sort(bySource),
    trackedAssetImports: trackedAssetImports.sort(bySource),
    unresolvedLocalImports: unresolved.sort(bySource),
    limitations: ["Static declaration heuristics; not a parser, compiler or bundler.", "Excludes explicit type-only declarations, dynamic imports, virtual modules and generated framework routes. Comments and unusual syntax can produce false positives or misses.", "Unresolved local imports may be assets or generated files. Cycles and route imports are review candidates, not automatic defects."]
  };
}

function verifyGraph() {
  const report = inspectModuleGraph([
    {path:"src/lib/a.ts", source:'import { b } from "./b";\nimport type { C } from "./c";\nimport { type D } from "./d";\nimport "~/routes/page";\nimport "./missing";'},
    {path:"src/lib/b.ts", source:'export { a } from "./a";'},
    {path:"src/lib/c.ts", source:'import "./a";'},
    {path:"src/lib/d.ts", source:'import "./a";'},
    {path:"src/routes/page.tsx", source:'import { a,\n b } from "~/lib/a";'},
    {path:"src/self.ts", source:'import "./self";'},
    {path:"src/entry.ts", source:'import Default, { item } from "./dir";\nimport "./other.js";\nimport "./app.css";'},
    {path:"src/dir/index.ts",source:""},
    {path:"src/other.ts",source:""}
  ], new Set(["src/app.css"]));
  if (report.modules !== 9 || report.staticEdges !== 9 || report.circularGroups.length !== 2 ||
    !report.circularGroups.some(group => group.join(",") === "src/lib/a.ts,src/lib/b.ts,src/routes/page.tsx") ||
    !report.circularGroups.some(group => group.join(",") === "src/self.ts") ||
    report.sharedToRoutes.length !== 1 || report.unresolvedLocalImports.length !== 1 ||
    report.unresolvedLocalImports[0].specifier !== "./missing" ||
    report.trackedAssetImports.length !== 1 || report.trackedAssetImports[0].target !== "src/app.css") {
    throw new Error("Module graph fixture failed: " + JSON.stringify(report));
  }
  return report;
}

verifyGraph();
const trackedPaths = new Set(execFileSync("git", ["ls-files", "-z", "--", "src"], { encoding: "utf8" })
  .split("\0").filter(Boolean));
const paths = [...trackedPaths].filter(path => /\.[cm]?[jt]sx?$/.test(path) && !/\.(test|spec)\.[cm]?[jt]sx?$|^src\/test\//.test(path));
const entries = paths.map(path => ({ path, source: readFileSync(path, "utf8") }));
console.log(JSON.stringify(inspectModuleGraph(entries, trackedPaths), null, 2));
