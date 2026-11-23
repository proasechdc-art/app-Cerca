// Marca la funcion "pantalla vertical" como OPCIONAL para Google Play.
// Asi la app puede instalarse en todos los dispositivos compatibles y
// Google deja de mostrar el aviso de "funciones de hardware obligatorias".
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withOptionalPortrait(config) {
  return withAndroidManifest(config, (c) => {
    const manifest = c.modResults.manifest;
    const nombre = 'android.hardware.screen.portrait';
    manifest['uses-feature'] = manifest['uses-feature'] || [];
    const existente = manifest['uses-feature'].find((f) => f.$ && f.$['android:name'] === nombre);
    if (existente) existente.$['android:required'] = 'false';
    else manifest['uses-feature'].push({ $: { 'android:name': nombre, 'android:required': 'false' } });
    return c;
  });
};
