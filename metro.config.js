const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for additional file extensions
config.resolver.assetExts.push(
  // Add any additional asset extensions here
  'db',
  'mp3',
  'ttf',
  'obj',
  'png',
  'jpg'
);

// Ensure proper module resolution
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Fix for latest Android devices
config.resolver.sourceExts = ['js', 'jsx', 'json', 'ts', 'tsx'];

// Enable Hermes for better performance
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

// Fix Metro bundler issues
config.resolver.alias = {
  ...config.resolver.alias,
};

// Ensure proper cache configuration
// config.resetCache = true; // Removed to prevent bundling issues

module.exports = config;
