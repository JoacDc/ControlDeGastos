# ControlGastos

Aplicación híbrida sencilla para registrar gastos personales, consultar movimientos y ver totales por categoría.

## Funcionalidades
- Inicio: total acumulado y últimos gastos.
- Gastos: lista de movimientos y eliminación con confirmación.
- Nuevo gasto: formulario reactivo con validaciones.
- Estadísticas: total y agrupación por categoría.
- API REST simulada con JSON Server, con estados de carga y error.
- Interacción avanzada con `ion-item-sliding` y confirmación modal/alerta.

## Tecnologías
Ionic · Angular standalone · Capacitor · JSON Server · Jasmine/Karma.

> Nota: este proyecto usa versiones compatibles de Ionic 8, Angular 19 y Capacitor 7 como base de ejemplo. Si la cátedra exige estrictamente Ionic 9 y Capacitor 8, actualizá esas dependencias a las versiones solicitadas por el docente antes de entregar.

## Requisitos
- Node.js 22+
- npm

## Instalación y ejecución
```bash
npm install
```

Terminal 1, iniciar la API:
```bash
npm run api
```

Terminal 2, iniciar la aplicación:
```bash
npm start
```
Abrir la dirección que muestra Ionic en el navegador.

## Tests
```bash
npm test
```
Se incluyen dos tests unitarios del servicio `GastosService`.

Karma corre en modo headless y necesita Chrome o Chromium disponible; si el binario está en otra ruta, indicá la vía variable de entorno, por ejemplo `CHROME_BIN=/usr/bin/chromium npm test`.

## Build nativo
```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

## Decisiones técnicas
La aplicación está organizada en páginas standalone y un servicio central para acceder a la API REST. JSON Server permite probar altas, consultas y bajas sin construir un backend propio. El formulario utiliza Reactive Forms con validaciones de campos obligatorios, longitud mínima y monto positivo. La interfaz muestra estados de carga y mensajes de error si la API no responde.

## Autor/es
Completar con nombre y comisión.
