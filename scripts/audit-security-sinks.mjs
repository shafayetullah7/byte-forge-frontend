import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// A review inventory, not a vulnerability detector. Report locations only.
const patterns = {
  rawHtml: /\b(?:innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML)\b|\bdocument\.write\s*\(/,
  scriptData: /application\/ld\+json|\b(?:eval|Function)\s*\(/,
  dynamicNavigation: /\b(?:window\.)?location\s*(?:=|\.href\s*=|\.(?:assign|replace)\s*\()|\bwindow\.open\s*\(|\b(?:navigate|redirect|httpHeader)\s*\(/,
  dynamicResource: /\b(?:href|src|srcset|action)\s*=\s*\{/i,
  outboundFetch: /\bfetch\s*\(/,
  objectUrl: /\bURL\.(?:createObjectURL|revokeObjectURL)\s*\(/,
};

function walk(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return walk(path);
    return /\.[jt]sx?$/.test(path) && !/\.(?:test|spec|d)\.[jt]sx?$/.test(path) ? [path] : [];
  });
}

const files = walk("src").sort();
const findings = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    for (const [kind, pattern] of Object.entries(patterns)) {
      if (pattern.test(line)) findings.push({ file, line: index + 1, kind });
    }
  });
}
const counts = Object.fromEntries(Object.keys(patterns).map(kind => [kind, findings.filter(item => item.kind === kind).length]));
console.log(JSON.stringify({ files: files.length, counts, findings }, null, 2));
