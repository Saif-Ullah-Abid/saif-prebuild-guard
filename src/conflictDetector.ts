/**
 * conflictDetector.ts
 *
 * Given the plugins declared in an app config (in order, duplicates
 * preserved) and the set of packages actually installed, detects three
 * real, concrete classes of misconfiguration:
 *
 *   1. A plugin listed in app config but not installed in package.json
 *      -> guaranteed to fail at `expo prebuild` / `eas build` time.
 *
 *   2. The exact same plugin listed more than once in the plugins array
 *      -> Continuous Native Generation applies it twice, which can
 *      silently duplicate native permissions/entries or apply
 *      conflicting configs from each occurrence.
 *
 *   3. Two DIFFERENT plugins that are both documented (per the curated
 *      plugin database) to modify the same underlying native key
 *      -> not a guaranteed failure, but a real, concrete risk worth a
 *      human's attention before spending EAS Build minutes finding out.
 */

import { PluginEntry } from "./configParser";
import { lookupPlugin } from "./pluginDatabase";

export interface ConflictFinding {
  type: "not-installed" | "duplicate-plugin" | "shared-native-key";
  severity: "error" | "warning";
  message: string;
  line?: number;
}

export function detectNotInstalled(
  pluginEntries: PluginEntry[],
  installedPackages: Set<string>
): ConflictFinding[] {
  const findings: ConflictFinding[] = [];
  const seen = new Set<string>();

  for (const entry of pluginEntries) {
    if (seen.has(entry.name)) continue; // report each missing plugin once
    seen.add(entry.name);

    if (!installedPackages.has(entry.name)) {
      findings.push({
        type: "not-installed",
        severity: "error",
        message: `Plugin "${entry.name}" is listed in your app config but is not in package.json. This will fail at prebuild/build time.`,
        line: entry.line || undefined,
      });
    }
  }

  return findings;
}

export function detectDuplicatePlugins(pluginEntries: PluginEntry[]): ConflictFinding[] {
  const findings: ConflictFinding[] = [];
  const counts = new Map<string, number>();

  for (const entry of pluginEntries) {
    counts.set(entry.name, (counts.get(entry.name) || 0) + 1);
  }

  for (const [name, count] of counts.entries()) {
    if (count > 1) {
      findings.push({
        type: "duplicate-plugin",
        severity: "error",
        message: `Plugin "${name}" appears ${count} times in your plugins array. Continuous Native Generation will apply it ${count} times, which can duplicate native entries or apply conflicting configuration from each occurrence.`,
      });
    }
  }

  return findings;
}

export function detectSharedNativeKeys(pluginEntries: PluginEntry[]): ConflictFinding[] {
  const findings: ConflictFinding[] = [];
  const uniqueNames = Array.from(new Set(pluginEntries.map((e) => e.name)));

  for (let i = 0; i < uniqueNames.length; i++) {
    for (let j = i + 1; j < uniqueNames.length; j++) {
      const a = lookupPlugin(uniqueNames[i]);
      const b = lookupPlugin(uniqueNames[j]);
      if (!a || !b) continue; // unknown plugins are skipped, not guessed

      const sharedKeys = a.nativeKeys.filter((k) => b.nativeKeys.includes(k));
      if (sharedKeys.length > 0) {
        findings.push({
          type: "shared-native-key",
          severity: "warning",
          message: `"${a.packageName}" and "${b.packageName}" both modify: ${sharedKeys.join(
            ", "
          )}. Verify their configuration doesn't conflict before building.`,
        });
      }
    }
  }

  return findings;
}

export function detectAllConflicts(
  pluginEntries: PluginEntry[],
  installedPackages: Set<string>
): ConflictFinding[] {
  return [
    ...detectNotInstalled(pluginEntries, installedPackages),
    ...detectDuplicatePlugins(pluginEntries),
    ...detectSharedNativeKeys(pluginEntries),
  ];
}
