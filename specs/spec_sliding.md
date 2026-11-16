# SPEC – INTERACCIÓN AVANZADA EN LISTA DE GASTOS

## 1. Información general
- **Nombre de la feature:** Eliminación con gesto de deslizamiento y confirmación
- **Proyecto:** ControlGastos
- **Módulo:** Gastos
- **Prioridad:** Media
- **Estado:** En desarrollo

## 2. Contexto
La lista de gastos actual permite eliminar registros, pero se requiere una interacción más intuitiva y segura. Se implementará un gesto de deslizamiento (`ion-item-sliding`) para revelar la acción de eliminar, seguido de una confirmación con una alerta o modal.

## 3. Descripción general
En la página `GastosPage`, cada elemento de la lista (`ion-item`) estará envuelto en un `ion-item-sliding`. Al deslizar hacia la izquierda, se revelará un botón de "Eliminar". Al presionarlo, se mostrará una alerta de confirmación. Si el usuario confirma, se llama a `GastosService.eliminar()`.

## 4. Funcionalidades principales
- **Gesto de deslizamiento:** Usar `ion-item-sliding` con un `ion-item-options` que contenga un `ion-item-option` de color peligro (`color="danger"`).
- **Confirmación:** Al presionar "Eliminar", se muestra un `ion-alert` con el mensaje "¿Estás seguro de que querés eliminar este gasto?" y botones "Cancelar" y "Eliminar".
- **Acción de eliminar:** Si el usuario confirma, se ejecuta `GastosService.eliminar(id)`. Si la operación es exitosa, se muestra un toast y el elemento desaparece de la lista.
- **Feedback:** Si la eliminación falla (por ejemplo, sin conexión), el gasto se elimina localmente y se muestra un mensaje de que se sincronizará luego.

## 5. Lineamientos técnicos
- **Componentes de Ionic:** `ion-item-sliding`, `ion-item-options`, `ion-item-option`, `ion-alert`, `ion-toast`.
- **Servicio:** `GastosService.eliminar(id)`.
- **Manejo de errores:** Usar `catchError` para mostrar un mensaje adecuado si la API falla.
- **Tests:** Se puede testear la lógica de eliminación en `gastos.service.spec.ts` (ya implementado).

## 6. Restricciones
- No se debe eliminar un gasto sin confirmación del usuario.
- La lista debe actualizarse inmediatamente después de la eliminación.
- Si la API falla, la eliminación local debe completarse igualmente (estrategia offline).

## 7. Criterios de aceptación
- **Escenario 1:** Dado que el usuario desliza un gasto hacia la izquierda, entonces ve el botón "Eliminar".
- **Escenario 2:** Dado que el usuario presiona "Eliminar", entonces aparece una alerta de confirmación.
- **Escenario 3:** Dado que el usuario confirma la eliminación, entonces el gasto desaparece de la lista y se muestra un toast.
- **Escenario 4:** Dado que el usuario cancela la eliminación, entonces el gasto permanece en la lista.
- **Escenario 5:** Dado que la API falla al eliminar, entonces el gasto se elimina localmente y se muestra un mensaje de que se sincronizará luego.