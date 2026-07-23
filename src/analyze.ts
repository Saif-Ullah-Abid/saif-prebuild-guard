/**
 * analyze.ts
 *
 * Given a project root directory, finds the app config (app.json,
 * app.config.js, or app.config.ts) and package.json, parses both, and
 * runs every conflict detection rule.
 */

import * as fs from "fs";
import * as path from "path";
import { parseAppConfig, parseInstalledPackages, PluginEntry } from "./configParser";
import { detectAllConflicts, ConflictFinding } from "./conflictDetector";

export interface ProjectReport {
  configFileFound: string | null;
  pluginEntries: PluginEntry[];
  findings: ConflictFinding[];
}

const CONFIG_FILENAMES = ["app.json", "app.config.js", "app.config.ts"];

export function analyzeProject(projectRoot: string): ProjectReport {
  let configFileFound: string | null = null;
  let pluginEntries: PluginEntry[] = [];

  for (const filename of CONFIG_FILENAMES) {
    const fullPath = path.join(projectRoot, filename);
    if (fs.existsSync(fullPath)) {
      configFileFound = filename;
      const content = fs.readFileSync(fullPath, "utf-8");
      pluginEntries = parseAppConfig(fullPath, content);
      break; // Expo resolves these in a defined precedence; first match wins
    }
  }

  const packageJsonPath = path.join(projectRoot, "package.json");
  const installedPackages = fs.existsSync(packageJsonPath)
    ? parseInstalledPackages(fs.readFileSync(packageJsonPath, "utf-8"))
    : new Set<string>();

  const findings = configFileFound
    ? detectAllConflicts(pluginEntries, installedPackages)
    : [];

  return { configFileFound, pluginEntries, findings };
}
