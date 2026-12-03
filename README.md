# Control Financiero

Aplicación híbrida para registrar gastos personales, consultar movimientos y visualizar estadísticas. Funciona offline-first: los datos se guardan localmente en el dispositivo y se sincronizan con una API REST cuando hay conexión.

## Funcionalidades

- Inicio: total acumulado y últimos gastos.
- Gastos: lista de movimientos y eliminación con confirmación (interacción avanzada con ion-item-sliding).
- Nuevo gasto: formulario reactivo con validaciones (campos obligatorios, monto positivo, longitud mínima).
- Categorías personalizadas: creación desde el selector de categorías, con validación de nombres y persistencia local en el teléfono (sincronización opcional con JSON Server).
- Estadísticas: total y agrupación por categoría, con gráficos.
- Persistencia local: los gastos se guardan en el dispositivo usando @capacitor/preferences. La app funciona sin conexión.
- Sincronización con API REST: si hay red, los datos se sincronizan con JSON Server. Manejo de estados de carga y error.
- Interacción avanzada: ion-item-sliding para eliminar gastos con confirmación modal/alerta.

## Tecnologías

- Ionic (UI components)
- Angular (standalone components)
- Capacitor (acceso a APIs nativas)
- @capacitor/preferences (persistencia local)
- JSON Server (API REST simulada)
- Jasmine/Karma (tests unitarios)

## Requisitos

- Node.js 22+
- npm
- Java JDK 17 (para compilar el APK)
- Android SDK (Command-line tools, sin necesidad de Android Studio)

## Instalación y ejecución (desarrollo web)

npm install

Terminal 1 — Iniciar la API (JSON Server):
npm run api

Terminal 2 — Iniciar la aplicación:
npm start

Abrir la dirección que muestra Ionic en el navegador (por defecto http://localhost:8100).

## Tests

npm test

Se incluyen tests unitarios de GastosService, ResumenService, EstadisticasService, CategoriasService, NuevoPage y de la utilidad de fechas. Los tests de GastosService y ResumenService usan un mock de @capacitor/preferences para simular el almacenamiento local en el entorno de pruebas. Los tests de categorías cubren los nueve escenarios de aceptación de la spec.

Si el binario de Chrome está en otra ruta:
CHROME_BIN=/usr/bin/chromium npm test

## Build nativo (APK) — sin Android Studio

npm run build
npx cap sync android
cd android
./gradlew assembleDebug

El APK se genera en:
android/app/build/outputs/apk/debug/app-debug.apk

## Decisiones técnicas

Arquitectura offline-first: la app lee primero de @capacitor/preferences. Si hay datos locales, los devuelve sin esperar a la API. Si no hay datos locales, consulta la API REST. Al crear o eliminar un gasto, primero se actualiza el almacenamiento local y luego se intenta la API. Esto garantiza que la app funcione sin conexión y que el usuario nunca pierda datos.

Categorías offline-first: las categorías personalizadas se guardan primero en @capacitor/preferences y se muestran de inmediato. La sincronización con JSON Server se intenta en segundo plano; si el servidor no responde, la categoría queda igualmente disponible en el teléfono. La API solo se consulta la primera vez, cuando todavía no hay categorías guardadas localmente.

Servicio centralizado: la lógica de acceso a datos está en GastosService, que expone listar(), crear() y eliminar(). Usa una señal revision que se incrementa cuando hay cambios, permitiendo que otras vistas sepan cuándo recargar datos.

Formulario reactivo: el formulario de "Nuevo gasto" usa Reactive Forms con validaciones de campos obligatorios, longitud mínima y monto positivo.

Manejo de estados: la interfaz muestra estados de carga y mensajes de error si la API no responde. Con la estrategia offline, si no hay datos locales ni conexión, se muestra un estado vacío en lugar de un error bloqueante.

Tests con mock de Preferences: los tests unitarios usan un mock de @capacitor/preferences (un Map en memoria) para simular el almacenamiento local en el entorno de Node.js, donde los plugins nativos de Capacitor no están disponibles.

## Autor/es

Diego Joaquin del Canto - Estudiante de Ing. en Sistemas.