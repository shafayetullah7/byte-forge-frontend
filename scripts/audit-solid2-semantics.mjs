// Structural audit for Solid 2 behavior changes that type checking cannot see.
// Rules follow node_modules/solid-js/CHEATSHEET.md ("What changed from 1.x").
// Inventory, not proof: every finding needs human triage.
import ts from "typescript";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SRC = join(ROOT, "src");

const RULES = {
  "set-then-read": "Signal written then read in the same synchronous run; reads return the previous value until flush",
  "owned-write": "Signal/store write in a component body or computation; Solid 2 throws in dev (write under owned scope)",
  "top-level-read": "Reactive read at the top level of a component body; value freezes (STRICT_READ_UNTRACKED)",
  "destructured-props": "Component destructures props; reactivity is lost",
  "conditional-handler": "Event handler binding expression is conditional; handlers bind once",
  "frozen-callback-read": "Accessor read at the top of a <For>/<Show>/<Match> callback; freezes at the initial value",
  "component-oncleanup": "onCleanup in a component body; Solid 2 reserves it for computations (use onSettled cleanup)",
  "store-path-setter": "Store setter called with a Solid 1 path argument; Solid 2 setters are draft-first",
  "async-read-in-handler": "Async memo read inside an event handler; throws NotReadyError while pending",
  "props-destructure": "Object destructuring of props in a body reads every getter (children included): use omit/props.x so JSX children are not created twice",
  "effect-apply-read": "Signal/params read synchronously in an effect's apply callback; untracked (STRICT_READ_UNTRACKED) and may be a stale snapshot: read it in the compute",
  "preload-unhandled-promise": "Route preload is async or returns a composed promise; the router ignores it, so a rejection is unhandled and exits the Node server",
};

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) files.push(path);
  }
})(SRC);

const findings = [];
const isFn = (n) => ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n);
const calleeName = (call) => ts.isIdentifier(call.expression) ? call.expression.text : undefined;
const containsJsx = (node) => {
  let found = false;
  const visit = (n) => { if (found) return; if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n)) { found = true; return; } ts.forEachChild(n, visit); };
  visit(node);
  return found;
};

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rel = relative(ROOT, file);
  const report = (rule, node, detail) => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    findings.push({ rule, file: rel, line: line + 1, detail, code: text.split("\n")[line].trim().slice(0, 160) });
  };

  // Collect reactive bindings declared in this file.
  const signals = new Map(); // getter -> setter
  const setters = new Map(); // setter -> { getter, kind }
  const asyncMemos = new Set();
  const reactiveObjects = new Set(); // results of useParams / useSearchParams / useLocation
  const collect = (n) => {
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isCallExpression(n.initializer)) {
      const kind = calleeName(n.initializer);
      if (ts.isArrayBindingPattern(n.name) && ["createSignal", "createStore", "createOptimistic", "createOptimisticStore"].includes(kind)) {
        const [g, s] = n.name.elements;
        if (g && s && ts.isBindingElement(g) && ts.isBindingElement(s) && ts.isIdentifier(g.name) && ts.isIdentifier(s.name)) {
          signals.set(g.name.text, s.name.text);
          setters.set(s.name.text, { getter: g.name.text, kind });
        }
        if (ts.isArrayBindingPattern(n.name) && kind === "useSearchParams") {
          const [p] = n.name.elements;
          if (p && ts.isBindingElement(p) && ts.isIdentifier(p.name)) reactiveObjects.add(p.name.text);
        }
      }
      if (ts.isArrayBindingPattern(n.name) && kind === "useSearchParams") {
        const [p] = n.name.elements;
        if (p && ts.isBindingElement(p) && ts.isIdentifier(p.name)) reactiveObjects.add(p.name.text);
      }
      if (ts.isIdentifier(n.name) && ["useParams", "useLocation"].includes(kind)) reactiveObjects.add(n.name.text);
      if (ts.isIdentifier(n.name) && kind === "createMemo") {
        const opts = n.initializer.arguments[1];
        const compute = n.initializer.arguments[0];
        const deferStream = opts && ts.isObjectLiteralExpression(opts) && opts.properties.some(p => p.name && p.name.getText(sf) === "deferStream");
        const returnsQuery = compute && /\b(get[A-Z]\w*|fetch\w*|Promise\.resolve)\(/.test(compute.getText(sf));
        if (deferStream || returnsQuery) asyncMemos.add(n.name.text);
      }
    }
    ts.forEachChild(n, collect);
  };
  collect(sf);

  // Component bodies: capitalized functions (or consts) whose body returns JSX.
  const components = new Set();
  const markComponents = (n) => {
    let name, fn;
    if (ts.isFunctionDeclaration(n) && n.name) { name = n.name.text; fn = n; }
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))) { name = n.name.text; fn = n.initializer; }
    if (name && fn && /^[A-Z]/.test(name) && fn.body && containsJsx(fn.body)) {
      components.add(fn);
      const param = fn.parameters[0];
      if (param && ts.isObjectBindingPattern(param.name)) report("destructured-props", param, name);
    }
    ts.forEachChild(n, markComponents);
  };
  markComponents(sf);

  const enclosingFn = (n) => { let p = n.parent; while (p && !isFn(p)) p = p.parent; return p; };
  const insideJsx = (n, stop) => { let p = n.parent; while (p && p !== stop) { if (ts.isJsxExpression(p) || ts.isJsxAttribute(p)) return true; p = p.parent; } return false; };
  const isComputeArg = (fn) => {
    const call = fn.parent;
    if (!call || !ts.isCallExpression(call) || call.arguments[0] !== fn) return false;
    return ["createMemo", "createEffect", "createRenderEffect", "createTrackedEffect"].includes(calleeName(call));
  };
  const isHandlerFn = (fn) => {
    const attr = fn.parent && ts.isJsxExpression(fn.parent) ? fn.parent.parent : undefined;
    if (attr && ts.isJsxAttribute(attr) && /^on[A-Z]/.test(attr.name.getText(sf))) return true;
    const decl = fn.parent;
    return decl && ts.isVariableDeclaration(decl) && ts.isIdentifier(decl.name) && /^(handle|on)[A-Z]/.test(decl.name.text);
  };

  const visit = (n) => {
    if (ts.isCallExpression(n)) {
      const name = calleeName(n);
      const fn = enclosingFn(n);
      // owned-write
      if (name && setters.has(name) && fn && (components.has(fn) || isComputeArg(fn))) {
        report("owned-write", n, components.has(fn) ? "component body" : "computation");
      }
      // store-path-setter
      if (name && setters.get(name)?.kind === "createStore" && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
        report("store-path-setter", n, name);
      }
      // component-oncleanup
      if (name === "onCleanup" && fn && components.has(fn)) report("component-oncleanup", n, "");
      // top-level-read of a signal getter
      if (name && signals.has(name) && n.arguments.length === 0 && fn && components.has(fn) && !insideJsx(n, fn)) {
        report("top-level-read", n, name + "()");
      }
      // async-read-in-handler
      if (name && asyncMemos.has(name) && n.arguments.length === 0 && fn && isHandlerFn(fn)) {
        report("async-read-in-handler", n, name + "()");
      }
    }
    // top-level-read of props.x / params.x / searchParams.x
    if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression)) {
      const base = n.expression.text;
      const fn = enclosingFn(n);
      // <props.icon /> names a component (created once, as in Solid 1), not a data read.
      const isTagName = n.parent && (ts.isJsxOpeningElement(n.parent) || ts.isJsxSelfClosingElement(n.parent) || ts.isJsxClosingElement(n.parent)) && n.parent.tagName === n
        || (n.parent && ts.isPropertyAccessExpression(n.parent) && n.parent.parent && (ts.isJsxOpeningElement(n.parent.parent) || ts.isJsxSelfClosingElement(n.parent.parent) || ts.isJsxClosingElement(n.parent.parent)) && n.parent.parent.tagName === n.parent);
      if (!isTagName && fn && components.has(fn) && !insideJsx(n, fn) && (base === "props" || reactiveObjects.has(base))) {
        // Skip method calls like props.onClick?.() that are not reads at setup: still report, triage decides.
        report("top-level-read", n, n.getText(sf));
      }
    }
    // conditional-handler
    // Only native elements bind once; component props named onX are re-read reactively.
    if (ts.isJsxAttribute(n) && /^on[A-Z]/.test(n.name.getText(sf)) && /^[a-z]/.test(n.parent.parent.tagName.getText(sf)) && n.initializer && ts.isJsxExpression(n.initializer) && n.initializer.expression) {
      const e = n.initializer.expression;
      if (ts.isConditionalExpression(e) || (ts.isBinaryExpression(e) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(e.operatorToken.kind))) {
        report("conditional-handler", n, n.name.getText(sf));
      }
    }
    // props-destructure: `const { a, ...rest } = props` anywhere (parameters are destructured-props)
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer && ts.isIdentifier(n.initializer) && n.initializer.text === "props") {
      report("props-destructure", n, n.name.elements.some(e => e.dotDotDotToken) ? "rest copy" : "fields");
    }
    // effect-apply-read: createEffect(compute, apply) where apply reads a getter synchronously
    if (ts.isCallExpression(n) && ["createEffect", "createRenderEffect"].includes(calleeName(n)) && n.arguments[1] && isFn(n.arguments[1])) {
      const apply = n.arguments[1];
      const scan = (m) => {
        if (m !== apply && isFn(m)) return; // nested callbacks (timers, handlers) run later, outside apply
        if (ts.isCallExpression(m) && ts.isIdentifier(m.expression) && m.arguments.length === 0 && (signals.has(m.expression.text) || asyncMemos.has(m.expression.text))) {
          report("effect-apply-read", m, m.expression.text + "()");
        }
        if (ts.isIdentifier(m) && reactiveObjects.has(m.text) && m.parent && !(ts.isPropertyAccessExpression(m.parent) && m.parent.name === m)) {
          report("effect-apply-read", m, m.text);
        }
        ts.forEachChild(m, scan);
      };
      ts.forEachChild(apply, scan);
    }
    // preload-unhandled-promise
    // The router attaches .catch to each query promise created during preload but
    // never awaits what preload returns: Promise.all/then chains and async preloads
    // produce a fresh promise whose rejection reaches process "unhandledRejection".
    if (ts.isPropertyAssignment(n) && n.name.getText(sf) === "preload" && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))) {
      const fn = n.initializer;
      const isAsync = fn.modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword);
      const returned = [];
      if (!ts.isBlock(fn.body)) returned.push(fn.body);
      else {
        const collectReturns = (m) => { if (isFn(m)) return; if (ts.isReturnStatement(m) && m.expression) returned.push(m.expression); ts.forEachChild(m, collectReturns); };
        ts.forEachChild(fn.body, collectReturns);
      }
      const composed = returned.some(e => /\bPromise\.|\.(then|catch|finally)\(/.test(e.getText(sf)));
      if (isAsync || composed) report("preload-unhandled-promise", n, isAsync ? "async preload" : "returns composed promise");
    }
    // frozen-callback-read inside <For>/<Show>/<Match> function children
    if ((ts.isJsxElement(n)) && ["For", "Show", "Match"].includes(n.openingElement.tagName.getText(sf))) {
      const tag = n.openingElement.tagName.getText(sf);
      const attrs = n.openingElement.attributes.properties;
      const keyedAttr = attrs.find(a => ts.isJsxAttribute(a) && a.name.getText(sf) === "keyed");
      const keyedText = keyedAttr ? (keyedAttr.initializer ? keyedAttr.initializer.getText(sf) : "true") : undefined;
      for (const child of n.children) {
        if (!ts.isJsxExpression(child) || !child.expression || !(ts.isArrowFunction(child.expression) || ts.isFunctionExpression(child.expression))) continue;
        const cb = child.expression;
        const accessorParams = [];
        if (tag === "For") {
          if (keyedText === undefined || keyedText === "true" || keyedText === "{true}") { if (cb.parameters[1]) accessorParams.push(cb.parameters[1]); }
          else { cb.parameters.slice(0, 2).forEach(p => accessorParams.push(p)); }
        } else if (keyedText === undefined || keyedText === "{false}") { if (cb.parameters[0]) accessorParams.push(cb.parameters[0]); }
        const names = new Set(accessorParams.filter(p => ts.isIdentifier(p.name)).map(p => p.name.text));
        if (!names.size || !ts.isBlock(cb.body)) continue;
        const scan = (m) => {
          if (isFn(m)) return;
          if (ts.isJsxElement(m) || ts.isJsxSelfClosingElement(m) || ts.isJsxFragment(m) || ts.isJsxExpression(m)) return;
          if (ts.isCallExpression(m) && ts.isIdentifier(m.expression) && names.has(m.expression.text) && m.arguments.length === 0) {
            report("frozen-callback-read", m, `<${tag}> ${m.expression.text}()`);
          }
          ts.forEachChild(m, scan);
        };
        cb.body.statements.forEach(scan);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);

  // Local helper summaries: which getters a named local function writes before
  // its first await (directly or through other local helpers, to a fixpoint).
  const localFns = new Map(); // name -> fn node
  const collectFns = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name) localFns.set(n.name.text, n);
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))) localFns.set(n.name.text, n.initializer);
    ts.forEachChild(n, collectFns);
  };
  collectFns(sf);
  const syncCalls = (fn) => {
    const calls = [];
    let stopped = false;
    const walk = (m) => {
      if (stopped || (m !== fn && isFn(m))) return;
      if (ts.isAwaitExpression(m) || ts.isYieldExpression(m)) { stopped = true; return; }
      if (ts.isCallExpression(m) && calleeName(m)) calls.push(calleeName(m));
      ts.forEachChild(m, walk);
    };
    if (fn.body) ts.forEachChild(fn.body, walk);
    return calls;
  };
  const writesOf = new Map([...localFns.keys()].map(name => [name, new Set()]));
  const callsOf = new Map([...localFns].map(([name, fn]) => [name, syncCalls(fn)]));
  for (let changed = true; changed;) {
    changed = false;
    for (const [name, calls] of callsOf) {
      const set = writesOf.get(name);
      for (const c of calls) {
        const add = setters.has(c) ? [setters.get(c).getter] : writesOf.has(c) && c !== name ? [...writesOf.get(c)] : [];
        for (const g of add) if (!set.has(g)) { set.add(g); changed = true; }
      }
    }
  }

  const storeGetters = new Set([...setters.values()].filter(v => v.kind.includes("Store")).map(v => v.getter));
  // set-then-read: per function, in source order, without entering nested functions.
  const scanFn = (fn) => {
    if (!fn.body) return;
    const written = new Map();
    const step = (m) => {
      if (m !== fn && isFn(m)) return;
      // JSX reads are reactive: they re-run after the flush, so they are not stale.
      if (ts.isJsxElement(m) || ts.isJsxSelfClosingElement(m) || ts.isJsxFragment(m)) return;
      if (ts.isAwaitExpression(m) || ts.isYieldExpression(m)) { ts.forEachChild(m, step); written.clear(); return; }
      // Store reads are property accesses on the store proxy.
      if (ts.isPropertyAccessExpression(m) && ts.isIdentifier(m.expression) && storeGetters.has(m.expression.text) && written.has(m.expression.text)) {
        const w = written.get(m.expression.text);
        const { line } = sf.getLineAndCharacterOfPosition(w.node.getStart(sf));
        report("set-then-read", m, `${m.getText(sf)} after ${w.via} at line ${line + 1}`);
        return;
      }
      if (ts.isCallExpression(m)) {
        const name = calleeName(m);
        ts.forEachChild(m, step); // arguments are evaluated before the write
        if (name && setters.has(name)) written.set(setters.get(name).getter, { node: m, via: name });
        if (name && writesOf.has(name) && !setters.has(name)) for (const g of writesOf.get(name)) written.set(g, { node: m, via: name + "()" });
        if (name && written.has(name) && m.arguments.length === 0) {
          const w = written.get(name);
          const { line } = sf.getLineAndCharacterOfPosition(w.node.getStart(sf));
          report("set-then-read", m, `${name}() after ${w.via} at line ${line + 1}`);
        }
        return;
      }
      ts.forEachChild(m, step);
    };
    ts.forEachChild(fn.body, step);
  };
  const eachFn = (n) => { if (isFn(n)) scanFn(n); ts.forEachChild(n, eachFn); };
  eachFn(sf);
}

if (process.argv.includes("--enforce")) {
  // Every finding must be triaged in the allowlist with a reason; entries that
  // no longer match a finding are stale and must be removed.
  const allowPath = join(ROOT, "scripts/solid2-audit-allowlist.json");
  const allow = JSON.parse(readFileSync(allowPath, "utf8"));
  const key = (x) => `${x.rule}|${x.file}|${x.code}`;
  const allowed = new Map(allow.map(entry => [key(entry), entry]));
  for (const entry of allow) if (!entry.reason || entry.reason.length < 20) throw new Error("Allowlist entry needs a triage reason: " + key(entry));
  const unreviewed = findings.filter(f => !allowed.has(key(f)));
  const live = new Set(findings.map(key));
  const stale = allow.filter(entry => !live.has(key(entry)));
  for (const f of unreviewed) console.error(`UNREVIEWED ${f.rule} ${f.file}:${f.line}  ${f.code}\n  -> ${RULES[f.rule]}`);
  for (const entry of stale) console.error(`STALE allowlist entry (no longer found): ${key(entry)}`);
  console.log(`Solid 2 semantics audit: ${findings.length} findings, ${findings.length - unreviewed.length} triaged, ${unreviewed.length} unreviewed, ${stale.length} stale allowlist entries`);
  if (unreviewed.length || stale.length) process.exit(1);
  process.exit(0);
}

const byRule = Object.fromEntries(Object.keys(RULES).map(r => [r, findings.filter(f => f.rule === r)]));
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ files: files.length, rules: RULES, counts: Object.fromEntries(Object.entries(byRule).map(([r, f]) => [r, f.length])), findings }, null, 2));
} else {
  console.log(`Scanned ${files.length} source files`);
  for (const [rule, list] of Object.entries(byRule)) {
    console.log(`\n## ${rule} (${list.length}) — ${RULES[rule]}`);
    for (const f of list) console.log(`  ${f.file}:${f.line}  [${f.detail}]  ${f.code}`);
  }
}
