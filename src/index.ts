/**
 * index.ts
 *
 * Public API surface for saif-prebuild-guard.
 */

export { analyzeProject } from "./analyze";
export type { ProjectReport } from "./analyze";
export { detectAllConflicts } from "./conflictDetector";
export type { ConflictFinding } from "./conflictDetector";
export { parseAppConfig, parseInstalledPackages } from "./configParser";
export type { PluginEntry } from "./configParser";
export { PLUGIN_DATABASE, lookupPlugin } from "./pluginDatabase";
export type { PluginEffect } from "./pluginDatabase";
