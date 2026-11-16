import { Capacitor } from '@capacitor/core';
import { environment } from '../../environments/environment';

/** IP con la que el emulador Android alcanza a la máquina anfitriona. */
const IP_EMULADOR_ANDROID = '10.0.2.2';

/**
 * Resuelve la URL base de la API a partir de `environment.apiBaseUrl`.
 *
 * En la app nativa de Android, `localhost` apunta al propio dispositivo y no
 * a la PC donde corre JSON Server. Para evitar errores al probar en el
 * emulador, si la configuración usa `localhost` se reemplaza automáticamente
 * por `10.0.2.2`. Para un dispositivo físico, configurá directamente la IP
 * LAN de la PC en `environment.prod.ts`.
 */
export function resolverApiBaseUrl(): string {
  const base = environment.apiBaseUrl.replace(/\/+$/, '');
  const esAndroidNativo = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  if (esAndroidNativo && /\/\/localhost(:\d+)?$/.test(base)) {
    return base.replace('//localhost', `//${IP_EMULADOR_ANDROID}`);
  }
  return base;
}

/** URL base de la API, calculada una sola vez al iniciar la aplicación. */
export const API_BASE_URL = resolverApiBaseUrl();
