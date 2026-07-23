#!/usr/bin/env node
/**
 * cli.ts
 *
 * Usage:
 *   npx saif-prebuild-guard
 *   npx saif-prebuild-guard /path/to/project
 *
 * Exits with code 1 if any error-severity finding exists, 0 otherwise.
 */

import { analyzeProject } from "./analyze";

const RESET = "\x1b[0m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const GRAY = "\x1b[90m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";

function main(): void {
  const projectRoot = process.argv[2] || process.cwd();
  const report = analyzeProject(projectRoot);

  if (!report.configFileFound) {
    console.log(
      `${YELLOW}No app.json, app.config.js, or app.config.ts found in ${projectRoot}${RESET}`
    );
    process.exitCode = 0;
    return;
  }

  console.log(`${BOLD}Checked: ${report.configFileFound}${RESET}`);
  console.log(`${GRAY}${report.pluginEntries.length} plugin entr${report.pluginEntries.length === 1 ? "y" : "ies"} declared${RESET}\n`);

  let errorCount = 0;
  let warningCount = 0;

  for (const finding of report.findings) {
    const color = finding.severity === "error" ? RED : YELLOW;
    const label = finding.severity === "error" ? "error" : "warning";
    const linePrefix = finding.line ? `${GRAY}line ${finding.line}${RESET}  ` : "";
    console.log(`${linePrefix}${color}${label}${RESET}  ${finding.message}`);
    if (finding.severity === "error") errorCount++;
    else warningCount++;
  }

  console.log("");
  if (errorCount === 0 && warningCount === 0) {
    console.log(`${GREEN}No config plugin conflicts detected.${RESET}`);
  } else {
    console.log(`${BOLD}${errorCount} error(s), ${warningCount} warning(s)${RESET}`);
  }

  if (errorCount > 0) {
    process.exitCode = 1;
  }
}

main();
