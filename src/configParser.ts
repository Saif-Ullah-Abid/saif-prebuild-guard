/**
 * configParser.ts
 *
 * Extracts the `plugins` array from an Expo app config, in the exact
 * order and with the exact duplicates the developer wrote - duplicates
 * matter here, since a repeated plugin entry is itself a real bug this
 * tool needs to catch.
 *
 * Supports:
 *   - app.json (plain JSON - fully supported)
 *   - app.config.js / app.config.ts (best-effort static extraction of
 *     literal plugin names via the TypeScript Compiler API)
 *
 * Honest scope: app.config.js/ts can contain arbitrary JavaScript,
 * including plugins added conditionally or computed at runtime. This
 * parser only recognizes LITERAL plugin entries in a `plugins: [...]`
 * array - anything computed dynamically is skipped rather than guessed,
 * consistent with this tool's "don't report what we can't confirm"
 * philosophy.
 */

import * as ts from "typescript";

export interface PluginEntry {
  /** The plugin's package name as declared. */
  name: string;
  /** 1-based line number where this entry appears, for reporting. */
  line: number;
}

export function parseAppJson(content: string): PluginEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return [];
  }

  if (typeof parsed !== "object" || parsed === null) return [];

  const root = parsed as Record<string, unknown>;
  // Expo's app.json nests everything under an "expo" key.
  const expoSection = (root.expo as Record<string, unknown> | undefined) ?? root;
  const pluginsRaw = expoSection.plugins;

  if (!Array.isArray(pluginsRaw)) return [];

  const entries: PluginEntry[] = [];
  for (const item of pluginsRaw) {
    if (typeof item === "string") {
      entries.push({ name: item, line: 0 }); // JSON parsing loses line info
    } else if (Array.isArray(item) && typeof item[0] === "string") {
      entries.push({ name: item[0], line: 0 });
    }
  }
  return entries;
}

/**
 * Best-effort extraction for app.config.js / app.config.ts, using the
 * TypeScript Compiler API to find a `plugins: [...]` property inside any
 * object literal in the file, and pulling out literal string entries
 * (or the first element of literal [name, config] array entries).
 */
export function parseAppConfigJs(filePath: string, content: string): PluginEntry[] {
  const scriptKind = filePath.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );

  const entries: PluginEntry[] = [];

  function extractFromArray(arr: ts.ArrayLiteralExpression) {
    for (const el of arr.elements) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(el.getStart());
      if (ts.isStringLiteral(el)) {
        entries.push({ name: el.text, line: line + 1 });
      } else if (ts.isArrayLiteralExpression(el)) {
        const first = el.elements[0];
        if (first && ts.isStringLiteral(first)) {
          entries.push({ name: first.text, line: line + 1 });
        }
      }
      // Non-literal entries (variables, function calls, spreads) are
      // intentionally skipped - we can't confirm what they resolve to.
    }
  }

  function visit(node: ts.Node) {
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.getText().replace(/^["']|["']$/g, "") === "plugins" &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      extractFromArray(node.initializer);
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return entries;
}

export function parseAppConfig(filePath: string, content: string): PluginEntry[] {
  if (filePath.endsWith(".json")) return parseAppJson(content);
  if (filePath.endsWith(".js") || filePath.endsWith(".ts")) {
    return parseAppConfigJs(filePath, content);
  }
  return [];
}

/**
 * Parses package.json and returns the set of installed dependency names
 * (both regular and dev dependencies).
 */
export function parseInstalledPackages(packageJsonContent: string): Set<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(packageJsonContent);
  } catch {
    return new Set();
  }
  if (typeof parsed !== "object" || parsed === null) return new Set();

  const root = parsed as Record<string, unknown>;
  const deps = (root.dependencies as Record<string, string> | undefined) ?? {};
  const devDeps = (root.devDependencies as Record<string, string> | undefined) ?? {};

  return new Set([...Object.keys(deps), ...Object.keys(devDeps)]);
}
