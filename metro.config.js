const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Zustand 4.x ships an ESM build (with `import.meta`) that Metro cannot parse.
// Disabling package-exports resolution forces Metro to fall back to the CJS
// `main` field, which works fine.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
