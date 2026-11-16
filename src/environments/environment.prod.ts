/**
 * Configuración de producción (usada por `npm run build`).
 *
 * Antes de generar el APK, reemplazá `apiBaseUrl` por la URL real de tu API.
 * Si vas a probar contra el JSON Server de tu PC desde un emulador Android,
 * usá `http://10.0.2.2:3000` (el emulador resuelve esa IP hacia la máquina
 * anfitriona). Desde un dispositivo físico usá la IP LAN de tu PC, por
 * ejemplo `http://192.168.0.15:3000`.
 *
 * Recomendado para producción real: servir la API por HTTPS.
 */
export const environment = {
  production: true,
  apiBaseUrl: 'http://10.0.2.2:3000'
};
