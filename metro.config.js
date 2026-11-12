// To ensure unique Debug IDs get assigned to the generated bundles and source maps,
// add Sentry Serializer to the Metro configuration:

const path = require("path");
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);

// api/ is a separate Node project (own package.json and node_modules) deployed
// on its own: keep Metro from crawling or ever bundling it.
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const apiDir = escapeRegExp(path.join(__dirname, "api"));
config.resolver.blockList = [
    ...[].concat(config.resolver.blockList ?? []),
    new RegExp(`^${apiDir}[\\\\/].*`),
];

module.exports = config;
