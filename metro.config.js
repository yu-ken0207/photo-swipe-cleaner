// With PICCRUSH_PREVIEW=1 the photo library and file system are replaced by the fakes in tools/preview/mocks,
// so the app runs in a browser with sample pictures. Normal builds are not affected.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (process.env.PICCRUSH_PREVIEW === '1') {
  const fakes = {
    'expo-media-library/legacy': 'media-library.js',
    'expo-file-system': 'file-system.js',
  };
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) =>
    fakes[name]
      ? { type: 'sourceFile', filePath: path.join(__dirname, 'tools/preview/mocks', fakes[name]) }
      : (resolve ?? context.resolveRequest)(context, name, platform);
}

module.exports = config;
