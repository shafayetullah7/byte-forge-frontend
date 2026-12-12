// Static migration inventory. Counts syntax sites, not runtime calls or guaranteed incompatibilities.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0").filter(path => /^(src\/|scripts\/)/.test(path) && /\.(tsx?|mjs)$/.test(path));
const packages = new Set(["solid-js", "@solidjs/web", "@solidjs/vite-plugin", "@solidjs/diagnostics", "filesystem-routing", "solid-js/web", "solid-js/store", "@solidjs/start", "@solidjs/router", "@solidjs/meta", "vinxi", "@modular-forms/solid", "@solid-primitives/i18n", "@solidjs/testing-library", "vite-plugin-solid"]);
const primitives = new Set(["createAsync", "createResource", "flush", "createEffect", "createRenderEffect", "createComputed", "createMemo", "createSignal", "createStore", "createMutable", "produce", "reconcile", "unwrap", "on", "onMount", "onCleanup", "batch", "untrack", "splitProps", "mergeProps", "createContext", "useContext", "query", "action", "revalidate", "useAction", "useSubmission", "useSubmissions", "useNavigate", "useSearchParams", "useParams", "getRequestEvent", "createMiddleware", "appendResponseHeader", "createForm"]);
const jsx = new Set(["Router", "FileRoutes", "A", "Loading", "Errored", "Suspense", "ErrorBoundary", "SuspenseList", "Index", "For", "Show", "Dynamic", "Portal", "MetaProvider", "Title", "Meta", "Link", "Form", "Field"]);
const sites = {};
const routeModules = [];
const relevantImports = {};
function record(key, path, source, node) {
  const item = sites[key] ??= { count: 0, files: {} };
  item.count++;
  const lines = item.files[path] ??= [];
  lines.push(source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
}
for (const path of files) {
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
  const aliases = new Map();
  let defaultExport = false;
  const apiMethods = new Set();
  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;
      if ([...packages].some(pkg => specifier === pkg || specifier.startsWith(pkg + "/"))) {
        const entries = relevantImports[specifier] ??= {};
        entries[path] = (entries[path] ?? 0) + 1;
        const bindings = node.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings)) {
          for (const entry of bindings.elements) aliases.set(entry.name.text, entry.propertyName?.text ?? entry.name.text);
        }
      }
    }
    if (ts.isExportAssignment(node) && !node.isExportEquals) defaultExport = true;
    const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
    if (modifiers?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword)) defaultExport = true;
    if (modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      const names = ts.isVariableStatement(node)
        ? node.declarationList.declarations.map(d => d.name.getText(source))
        : ts.isFunctionDeclaration(node) ? [node.name?.text] : [];
      for (const name of names) if (["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].includes(name)) apiMethods.add(name);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = aliases.get(node.expression.text) ?? node.expression.text;
      if (primitives.has(name)) {
        record("call:" + name, path, source, node);
        if (name === "createEffect" && node.arguments.length === 1) record("legacy:singleArgumentEffect", path, source, node);
      }
    }
    if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression) && node.expression.text === "use server") record("directive:use server", path, source, node);
    if (ts.isPropertyAccessExpression(node) && node.name.text === "nativeEvent") record("legacy:nativeEvent", path, source, node);
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      if (jsx.has(tag)) record("jsx:" + tag, path, source, node);
      for (const attr of node.attributes.properties) {
        if (ts.isJsxAttribute(attr) && ["classList", "ref", "innerHTML", "onMount"].includes(attr.name.getText(source))) record("attribute:" + attr.name.getText(source), path, source, attr);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (path.startsWith("src/routes/") && (defaultExport || apiMethods.size)) routeModules.push({ path, defaultExport, apiMethods: [...apiMethods].sort() });
}
const result = {
  trackedSourceFiles: files.length,
  routeModuleCandidates: routeModules,
  imports: Object.fromEntries(Object.entries(relevantImports).sort(([a], [b]) => a.localeCompare(b))),
  syntaxSites: Object.fromEntries(Object.entries(sites).sort(([a], [b]) => a.localeCompare(b))),
  limitations: ["Static syntax inventory, not a resolved route manifest or runtime behavior proof.", "Import aliases are recognized only for named imports; namespace calls and re-exports may be missed.", "Route candidates can include helper components with default exports; resolve actual route manifests separately.", "No source bodies, environment values, secrets or user records are emitted."],
};
console.log(JSON.stringify(result, null, 2));
