import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseAppJson,
  parseAppConfigJs,
  parseInstalledPackages,
} from "../src/configParser";

describe("parseAppJson", () => {
  it("extracts simple string plugin entries", () => {
    const content = JSON.stringify({
      expo: {
        name: "MyApp",
        plugins: ["expo-camera", "expo-location"],
      },
    });
    const entries = parseAppJson(content);
    assert.deepStrictEqual(
      entries.map((e) => e.name),
      ["expo-camera", "expo-location"]
    );
  });

  it("extracts [name, config] tuple entries", () => {
    const content = JSON.stringify({
      expo: {
        plugins: [["expo-build-properties", { android: { minSdkVersion: 24 } }]],
      },
    });
    const entries = parseAppJson(content);
    assert.deepStrictEqual(entries.map((e) => e.name), ["expo-build-properties"]);
  });

  it("preserves duplicate entries - this matters for conflict detection", () => {
    const content = JSON.stringify({
      expo: {
        plugins: [
          ["expo-build-properties", { android: { minSdkVersion: 24 } }],
          ["expo-build-properties", { android: { minSdkVersion: 26 } }],
        ],
      },
    });
    const entries = parseAppJson(content);
    assert.strictEqual(entries.length, 2);
    assert.strictEqual(entries[0].name, "expo-build-properties");
    assert.strictEqual(entries[1].name, "expo-build-properties");
  });

  it("returns an empty array for invalid JSON", () => {
    assert.deepStrictEqual(parseAppJson("not valid json{"), []);
  });

  it("returns an empty array when there's no plugins key", () => {
    const content = JSON.stringify({ expo: { name: "MyApp" } });
    assert.deepStrictEqual(parseAppJson(content), []);
  });
});

describe("parseAppConfigJs", () => {
  it("extracts literal string plugins from a JS config export", () => {
    const content = `
      module.exports = {
        expo: {
          name: "MyApp",
          plugins: ["expo-camera", "expo-notifications"],
        },
      };
    `;
    const entries = parseAppConfigJs("app.config.js", content);
    assert.deepStrictEqual(
      entries.map((e) => e.name),
      ["expo-camera", "expo-notifications"]
    );
  });

  it("extracts [name, config] tuples from a JS config export", () => {
    const content = `
      module.exports = {
        plugins: [
          ["expo-build-properties", { android: { minSdkVersion: 24 } }],
        ],
      };
    `;
    const entries = parseAppConfigJs("app.config.js", content);
    assert.deepStrictEqual(entries.map((e) => e.name), ["expo-build-properties"]);
  });

  it("skips non-literal (computed) plugin entries rather than guessing", () => {
    const content = `
      const dynamicPlugin = getPluginName();
      module.exports = {
        plugins: ["expo-camera", dynamicPlugin],
      };
    `;
    const entries = parseAppConfigJs("app.config.js", content);
    assert.deepStrictEqual(entries.map((e) => e.name), ["expo-camera"]);
  });

  it("records line numbers correctly", () => {
    const content = `module.exports = {\n  plugins: [\n    "expo-camera",\n  ],\n};`;
    const entries = parseAppConfigJs("app.config.js", content);
    assert.strictEqual(entries[0].line, 3);
  });
});

describe("parseInstalledPackages", () => {
  it("extracts both dependencies and devDependencies", () => {
    const content = JSON.stringify({
      dependencies: { "expo-camera": "^1.0.0" },
      devDependencies: { typescript: "^5.0.0" },
    });
    const packages = parseInstalledPackages(content);
    assert.ok(packages.has("expo-camera"));
    assert.ok(packages.has("typescript"));
  });

  it("returns an empty set for invalid JSON", () => {
    const packages = parseInstalledPackages("not json{");
    assert.strictEqual(packages.size, 0);
  });
});
