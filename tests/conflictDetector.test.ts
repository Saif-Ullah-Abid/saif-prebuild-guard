import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectNotInstalled,
  detectDuplicatePlugins,
  detectSharedNativeKeys,
  detectAllConflicts,
} from "../src/conflictDetector";
import { PluginEntry } from "../src/configParser";

function entry(name: string, line = 0): PluginEntry {
  return { name, line };
}

describe("detectNotInstalled", () => {
  it("flags a plugin listed in config but missing from package.json", () => {
    const findings = detectNotInstalled(
      [entry("expo-camera")],
      new Set(["react", "expo"])
    );
    assert.strictEqual(findings.length, 1);
    assert.strictEqual(findings[0].type, "not-installed");
    assert.match(findings[0].message, /expo-camera/);
  });

  it("does not flag a plugin that IS installed", () => {
    const findings = detectNotInstalled(
      [entry("expo-camera")],
      new Set(["expo-camera"])
    );
    assert.strictEqual(findings.length, 0);
  });

  it("reports a missing plugin only once even if listed multiple times", () => {
    const findings = detectNotInstalled(
      [entry("expo-camera"), entry("expo-camera")],
      new Set([])
    );
    assert.strictEqual(findings.length, 1);
  });
});

describe("detectDuplicatePlugins", () => {
  it("flags the same plugin listed twice", () => {
    const findings = detectDuplicatePlugins([
      entry("expo-build-properties"),
      entry("expo-build-properties"),
    ]);
    assert.strictEqual(findings.length, 1);
    assert.strictEqual(findings[0].type, "duplicate-plugin");
    assert.match(findings[0].message, /2 times/);
  });

  it("does not flag plugins listed exactly once", () => {
    const findings = detectDuplicatePlugins([
      entry("expo-camera"),
      entry("expo-location"),
    ]);
    assert.strictEqual(findings.length, 0);
  });

  it("flags a plugin listed 3 times with the correct count", () => {
    const findings = detectDuplicatePlugins([
      entry("expo-camera"),
      entry("expo-camera"),
      entry("expo-camera"),
    ]);
    assert.match(findings[0].message, /3 times/);
  });
});

describe("detectSharedNativeKeys", () => {
  it("flags two known plugins that share a native key", () => {
    // expo-notifications and @react-native-firebase/messaging both touch
    // android.permission.POST_NOTIFICATIONS in the curated database.
    const findings = detectSharedNativeKeys([
      entry("expo-notifications"),
      entry("@react-native-firebase/messaging"),
    ]);
    assert.strictEqual(findings.length, 1);
    assert.strictEqual(findings[0].type, "shared-native-key");
    assert.match(findings[0].message, /POST_NOTIFICATIONS/);
  });

  it("does not flag two plugins with no overlapping native keys", () => {
    const findings = detectSharedNativeKeys([
      entry("expo-camera"),
      entry("expo-contacts"),
    ]);
    assert.strictEqual(findings.length, 0);
  });

  it("does not flag unknown plugins (not in the database) - skips rather than guesses", () => {
    const findings = detectSharedNativeKeys([
      entry("some-random-unlisted-plugin"),
      entry("another-unlisted-plugin"),
    ]);
    assert.strictEqual(findings.length, 0);
  });

  it("does not flag a plugin against itself", () => {
    const findings = detectSharedNativeKeys([entry("expo-camera")]);
    assert.strictEqual(findings.length, 0);
  });
});

describe("detectAllConflicts - integration", () => {
  it("catches all three violation types at once in a realistic scenario", () => {
    const pluginEntries: PluginEntry[] = [
      entry("expo-camera"), // installed, fine
      entry("expo-notifications"), // installed, shares a key with the next one
      entry("@react-native-firebase/messaging"), // installed, shares a key
      entry("expo-build-properties"), // listed twice below
      entry("expo-build-properties"),
      entry("some-uninstalled-plugin"), // not installed
    ];
    const installed = new Set([
      "expo-camera",
      "expo-notifications",
      "@react-native-firebase/messaging",
      "expo-build-properties",
    ]);

    const findings = detectAllConflicts(pluginEntries, installed);

    const types = findings.map((f) => f.type);
    assert.ok(types.includes("not-installed"));
    assert.ok(types.includes("duplicate-plugin"));
    assert.ok(types.includes("shared-native-key"));
  });

  it("returns zero findings for a clean, well-formed config", () => {
    const pluginEntries: PluginEntry[] = [entry("expo-camera"), entry("expo-contacts")];
    const installed = new Set(["expo-camera", "expo-contacts"]);

    const findings = detectAllConflicts(pluginEntries, installed);
    assert.strictEqual(findings.length, 0);
  });
});
