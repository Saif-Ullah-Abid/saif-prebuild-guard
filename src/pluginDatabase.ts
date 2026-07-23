/**
 * pluginDatabase.ts
 *
 * A curated knowledge base of well-known Expo config plugins and the
 * native configuration keys they're documented to modify during
 * `expo prebuild` (Continuous Native Generation).
 *
 * Honesty about scope: this is a hand-curated starting set of commonly
 * used plugins, not an exhaustive registry of every Expo config plugin
 * in existence. It's intentionally designed to be extended - see
 * CONTRIBUTING guidance in the README. An unlisted plugin is simply
 * skipped by the conflict checks rather than assumed safe or unsafe.
 */

export interface PluginEffect {
  /** The exact npm package name, as it would appear in package.json. */
  packageName: string;
  /**
   * Native configuration keys this plugin is documented to modify.
   * Namespaced loosely as "platform.category.key" for readability in
   * reports - these are not literal file paths, just stable identifiers
   * for "the same underlying native setting."
   */
  nativeKeys: string[];
  /** Short human-readable description, shown in conflict reports. */
  description: string;
}

export const PLUGIN_DATABASE: PluginEffect[] = [
  {
    packageName: "expo-build-properties",
    nativeKeys: [
      "android.build.minSdkVersion",
      "android.build.compileSdkVersion",
      "android.build.targetSdkVersion",
      "ios.build.deploymentTarget",
    ],
    description: "Directly controls native build configuration values.",
  },
  {
    packageName: "expo-camera",
    nativeKeys: ["android.permission.CAMERA", "ios.infoPlist.NSCameraUsageDescription"],
    description: "Adds camera permission and usage description.",
  },
  {
    packageName: "expo-av",
    nativeKeys: ["ios.infoPlist.NSMicrophoneUsageDescription", "android.permission.RECORD_AUDIO"],
    description: "Adds microphone/audio recording permission and usage description.",
  },
  {
    packageName: "expo-image-picker",
    nativeKeys: [
      "ios.infoPlist.NSPhotoLibraryUsageDescription",
      "android.permission.READ_MEDIA_IMAGES",
    ],
    description: "Adds photo library permission and usage description.",
  },
  {
    packageName: "expo-location",
    nativeKeys: [
      "ios.infoPlist.NSLocationWhenInUseUsageDescription",
      "android.permission.ACCESS_FINE_LOCATION",
    ],
    description: "Adds location permission and usage description.",
  },
  {
    packageName: "expo-contacts",
    nativeKeys: ["ios.infoPlist.NSContactsUsageDescription", "android.permission.READ_CONTACTS"],
    description: "Adds contacts permission and usage description.",
  },
  {
    packageName: "expo-notifications",
    nativeKeys: [
      "android.permission.POST_NOTIFICATIONS",
      "ios.entitlements.aps-environment",
      "android.googleServicesFile",
    ],
    description: "Adds push notification permissions, entitlements, and Firebase config file reference.",
  },
  {
    packageName: "expo-splash-screen",
    nativeKeys: ["ios.launchScreen", "android.styles.splashScreen"],
    description: "Modifies native launch screen configuration.",
  },
  {
    packageName: "@react-native-firebase/app",
    nativeKeys: [
      "android.googleServicesFile",
      "android.build.googleServicesClasspath",
      "ios.googleServicesFile",
    ],
    description: "Registers Firebase native config files and Gradle classpath.",
  },
  {
    packageName: "@react-native-firebase/messaging",
    nativeKeys: ["android.permission.POST_NOTIFICATIONS", "android.googleServicesFile"],
    description: "Adds Firebase Cloud Messaging permissions and config file reference.",
  },
  {
    packageName: "react-native-fbsdk-next",
    nativeKeys: [
      "ios.infoPlist.CFBundleURLSchemes",
      "ios.infoPlist.FacebookAppID",
      "android.strings.facebook_app_id",
    ],
    description: "Registers Facebook SDK app ID and URL scheme.",
  },
  {
    packageName: "expo-document-picker",
    nativeKeys: ["ios.infoPlist.NSPhotoLibraryUsageDescription"],
    description: "May request photo library access depending on configuration.",
  },
];

export function lookupPlugin(packageName: string): PluginEffect | undefined {
  return PLUGIN_DATABASE.find((p) => p.packageName === packageName);
}
