import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as path from "path";
import { analyzeProject } from "../src/analyze";

describe("analyzeProject - full integration", () => {
  it("finds all 3 deliberate violations in the broken fixture project", () => {
    const projectRoot = path.join(__dirname, "../examples/broken-project");
    const report = analyzeProject(projectRoot);

    assert.strictEqual(report.configFileFound, "app.json");
    assert.strictEqual(report.pluginEntries.length, 6);

    const types = report.findings.map((f) => f.type);
    assert.ok(types.includes("not-installed"));
    assert.ok(types.includes("duplicate-plugin"));
    assert.ok(types.includes("shared-native-key"));

    const errorCount = report.findings.filter((f) => f.severity === "error").length;
    assert.strictEqual(errorCount, 2);
  });

  it("finds zero issues in the clean fixture project", () => {
    const projectRoot = path.join(__dirname, "../examples/clean-project");
    const report = analyzeProject(projectRoot);

    assert.strictEqual(report.findings.length, 0);
  });

  it("handles a project with no app config gracefully", () => {
    const report = analyzeProject("/tmp/definitely-does-not-exist-xyz");
    assert.strictEqual(report.configFileFound, null);
    assert.strictEqual(report.findings.length, 0);
  });
});
