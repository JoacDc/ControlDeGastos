# SPEC – PERSISTENCIA OFFLINE Y SINCRONIZACIÓN

## 1. Información general
- **Nombre de la feature:** Persistencia local y estrategia offline-first
- **Proyecto:** ControlGastos
- **Módulo:** Core / Servicios
- **Prioridad:** Alta
- **Estado:** En desarrollo

## 2. Contexto
La aplicación depende actualmente de una API REST simulada con JSON Server. Si el usuario no tiene conexión (o el servidor no está disponible), la app no puede mostrar ni registrar gastos. Se requiere que la app sea **offline-first**, garantizando que el usuario pueda seguir operando sin red y que los datos no se pierdan.

## 3. Descripción general
Se implementará una capa de persistencia local usando `@capacitor/preferences`. El `GastosService` será el encargado de gestionar esta lógica. La estrategia es:
1. **Lectura:** Primero se buscan los datos en el almacenamiento local. Si existen, se devuelven de inmediato. Si no, se consulta la API.
2. **Escritura:** Al crear o eliminar un gasto, primero se actualiza el almacenamiento local y luego se intenta sincronizar con la API.
3. **Fallback:** Si la API falla, la operación local ya se completó, por lo que la app sigue funcionando sin errores bloqueantes.

## 4. Funcionalidades principales
- **Lectura offline:** El método `listar()` del `GastosService` debe leer primero de `Preferences`. Si hay datos, los devuelve sin hacer la petición HTTP.
- **Escritura local primero:** El método `crear()` debe guardar el gasto en `Preferences` antes de intentar el POST a la API.
- **Eliminación local primero:** El método `eliminar()` debe borrar el gasto de `Preferences` antes de intentar el DELETE a la API.
- **Sincronización pasiva:** Si la API responde correctamente, se actualiza la copia local con los datos frescos del servidor.
- **IDs temporales:** Los gastos creados offline recibirán un ID temporal (`Date.now()`) hasta que se sincronicen con la API.

## 5. Lineamientos técnicos
- **Plugin:** `@capacitor/preferences` (versión 7.x para compatibilidad con Capacitor 7).
- **Servicio:** `GastosService` (`src/app/services/gastos.service.ts`).
- **Clave de almacenamiento:** `gastos_locales`.
- **Manejo de errores:** Si no hay datos locales ni conexión, `listar()` debe devolver un array vacío (`[]`) en lugar de lanzar un error, para que la UI muestre el estado "sin gastos".
- **Tests:** Se debe usar un mock de `Preferences` en los tests unitarios (`gastos.service.spec.ts`) para simular el almacenamiento en el entorno de Node.js.

## 6. Restricciones
- No se deben duplicar los registros al sincronizar.
- Los datos locales deben persistir aunque la app se cierre.
- La UI no debe bloquearse si la API no responde.

## 7. Criterios de aceptación
- **Escenario 1:** Dado que el usuario no tiene conexión, cuando abre la app, entonces ve los gastos guardados localmente.
- **Escenario 2:** Dado que el usuario no tiene conexión, cuando crea un gasto, entonces el gasto aparece en la lista y se guarda en el dispositivo.
- **Escenario 3:** Dado que el usuario recupera la conexión, cuando la app hace una petición exitosa a la API, entonces los datos locales se actualizan con los del servidor.
- **Escenario 4:** Dado que el usuario cierra y abre la app sin conexión, entonces los gastos creados offline siguen visibles.