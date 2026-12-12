#!/usr/bin/env node
/**
 * Inspect Solid 2 memo streaming choices in tracked application source.
 * Syntax alone cannot establish whether a callback returns a promise.
 * Report explicit options and potential async callbacks without treating
 * intentional implicit streaming as a failure. Reject legacy createAsync imports.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

const files = execFileSync("git", ["ls-files", "-z", "--", "src"], { encoding: "utf8" })
  .split("\0").filter(path => /\.tsx?$/.test(path) && !/\.(test|spec)\.tsx?$|\.d\.ts$/.test(path));
const report = {
  files: files.length, memoCalls: 0, explicitDefer: [], explicitInitialValue: [],
  asyncCallbacksWithoutOptions: [], callbackCallsWithoutOptions: [], legacyImports: [],
  limitations: ["Syntax inventory only. Direct callback calls can be synchronous; actual SSR behavior requires integration tests."],
};
for (const file of files) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const memos = new Set();
  const namespaces = new Set();
  const location = node => ({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1 });
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const module = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings) && module === "solid-js") namespaces.add(bindings.name.text);
    if (!ts.isNamedImports(bindings)) continue;
    for (const specifier of bindings.elements) {
      const imported = (specifier.propertyName ?? specifier.name).text;
      if (module === "solid-js" && imported === "createMemo") memos.add(specifier.name.text);
      if (module === "@solidjs/router" && imported === "createAsync") report.legacyImports.push(location(specifier));
    }
  }
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const isMemo = (ts.isIdentifier(callee) && memos.has(callee.text)) ||
        (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) &&
          namespaces.has(callee.expression.text) && callee.name.text === "createMemo");
      if (isMemo) {
        report.memoCalls++;
        const callback = node.arguments[0];
        const keys = new Map();
        for (const arg of node.arguments.slice(1)) {
          if (!ts.isObjectLiteralExpression(arg)) continue;
          for (const prop of arg.properties) {
            if (!ts.isPropertyAssignment(prop) || !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name))) continue;
            keys.set(prop.name.text, prop.initializer.getText(source));
          }
        }
        const entry = location(node);
        if (keys.has("deferStream")) report.explicitDefer.push({ ...entry, value: keys.get("deferStream") });
        if (keys.has("initialValue")) report.explicitInitialValue.push(entry);
        if (!keys.has("deferStream") && !keys.has("initialValue") && callback &&
          (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) {
          if (callback.modifiers?.some(mod => mod.kind === ts.SyntaxKind.AsyncKeyword)) report.asyncCallbacksWithoutOptions.push(entry);
          else if (ts.isCallExpression(callback.body)) report.callbackCallsWithoutOptions.push(entry);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log(JSON.stringify(report, null, 2));
if (report.legacyImports.length) {
  console.error("Legacy router createAsync imports remain.");
  process.exitCode = 1;
}
