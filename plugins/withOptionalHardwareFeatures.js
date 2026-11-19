const { withAndroidManifest } = require("expo/config-plugins");

// Android infers required hardware from permissions and settings:
// the Wi-Fi from expo-network's ACCESS_WIFI_STATE (used by Better Auth for online detection only),
// the portrait screen from `orientation: "portrait"`.
// Required, they hide the app from devices without them (Play Console blocks the release):
// declared optional, the app installs everywhere.
const OPTIONAL_FEATURES = [
    "android.hardware.wifi",
    "android.hardware.screen.portrait",
];

module.exports = function withOptionalHardwareFeatures(config) {
    return withAndroidManifest(config, (config) => {
        const manifest = config.modResults.manifest;
        const features = (manifest["uses-feature"] ??= []);
        for (const name of OPTIONAL_FEATURES) {
            const existing = features.find(
                (feature) => feature.$["android:name"] === name,
            );
            if (existing) {
                existing.$["android:required"] = "false";
            } else {
                features.push({
                    $: { "android:name": name, "android:required": "false" },
                });
            }
        }
        return config;
    });
};
