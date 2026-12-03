# SPEC – FORMULARIO DE NUEVO GASTO

## 1. Información general
- **Nombre de la feature:** Formulario reactivo para registro de gastos
- **Proyecto:** ControlGastos
- **Módulo:** Nuevo
- **Prioridad:** Alta
- **Estado:** En desarrollo

## 2. Contexto
La aplicación necesita permitir al usuario registrar nuevos gastos de forma controlada. El formulario debe validar los datos antes de enviarlos y proporcionar retroalimentación visual al usuario.

## 3. Descripción general
Se implementará un formulario en la página `NuevoPage` utilizando **Angular Reactive Forms**. El formulario capturará: descripción, monto, categoría y fecha. Las validaciones se aplicarán tanto a nivel de campo como a nivel de formulario completo.

## 4. Funcionalidades principales
- **Campos del formulario:**
  - `descripcion` (texto, obligatorio, mínimo 3 caracteres).
  - `monto` (numérico, obligatorio, mayor a 0).
  - `categoria` (selector, obligatorio).
  - `fecha` (date picker, obligatorio, no puede ser futura).
- **Validaciones:**
  - Todos los campos son obligatorios.
  - El monto debe ser un número positivo.
  - La descripción debe tener al menos 3 caracteres.
  - La fecha no puede ser posterior al día actual.
- **Retroalimentación visual:**
  - Mensajes de error debajo de cada campo cuando es inválido y ha sido tocado.
  - El botón "Guardar" permanece deshabilitado hasta que el formulario sea válido.
- **Acción de guardar:**
  - Al enviar, se llama a `GastosService.crear()`.
  - Si la operación es exitosa, se muestra un toast de confirmación y se redirige a la pestaña "Gastos".
  - Si falla, se muestra un mensaje de error.

## 5. Lineamientos técnicos
- **Componente:** `NuevoPage` (`src/app/pages/nuevo.page.ts`).
- **FormBuilder:** `FormBuilder` de `@angular/forms`.
- **Componentes de Ionic:** `ion-input`, `ion-select`, `ion-datetime`, `ion-button`, `ion-item`.
- **Validadores:** `Validators.required`, `Validators.min`, `Validators.minLength`.
- **Fecha no futura:** Validador personalizado o comparación con `new Date()`.

## 6. Restricciones
- No se debe permitir enviar el formulario si es inválido.
- El monto debe ser mayor a 0.
- La fecha no puede ser futura.
- No se deben crear gastos duplicados por doble clic en "Guardar".

## 7. Criterios de aceptación
- **Escenario 1:** Dado que el usuario abre el formulario, cuando intenta guardar sin completar campos, entonces el botón está deshabilitado y se muestran mensajes de error.
- **Escenario 2:** Dado que el usuario completa todos los campos correctamente, cuando guarda, entonces el gasto se registra y se redirige a la lista.
- **Escenario 3:** Dado que el usuario ingresa un monto negativo, cuando intenta guardar, entonces se muestra un error de validación.
- **Escenario 4:** Dado que el usuario ingresa una fecha futura, cuando intenta guardar, entonces se muestra un error de validación.