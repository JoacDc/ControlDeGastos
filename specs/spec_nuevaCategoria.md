
# SPEC – GESTIÓN DE CATEGORÍAS PERSONALIZADAS

## 1. Información general

-   **Nombre de la feature:** Gestión de categorías personalizadas
    
-   **Proyecto:** ControlGastos
    
-   **Módulo:** Nuevo / Categorías
    
-   **Prioridad:** Media
    
-   **Estado:** Pendiente
    

## 2. Contexto

Actualmente, la aplicación ControlGastos dispone de cuatro categorías predefinidas para clasificar los gastos:

-   Comida
    
-   Transporte
    
-   Servicios
    
-   Otros
    

Sin embargo, estas categorías pueden resultar insuficientes para algunos usuarios, ya que no contemplan todas las necesidades y preferencias personales.

Se necesita incorporar una funcionalidad que permita al usuario crear sus propias categorías, brindándole mayor flexibilidad al momento de registrar y organizar sus gastos.

La aplicación utiliza JSON Server como fuente de datos, por lo que las categorías deberán persistirse en el archivo `db.json`, manteniendo la estructura actual del proyecto.

## 3. Descripción general

Se implementará un sistema de creación de categorías personalizadas integrado al selector de categorías existente en `NuevoPage`.

El selector deberá conservar las cuatro categorías predeterminadas e incorporar una opción adicional denominada **"Agregar nueva categoría"**.

Cuando el usuario seleccione esta opción, se deberá mostrar una ventana modal que permita ingresar el nombre de una nueva categoría.

Una vez creada correctamente, la categoría deberá almacenarse mediante JSON Server y aparecer automáticamente en el selector de categorías, quedando disponible para futuros registros de gastos.

Las categorías personalizadas deberán persistir aunque el usuario cierre y vuelva a abrir la aplicación.

## 4. Funcionalidades principales

### 4.1. Visualización de categorías

-   Obtener las categorías disponibles desde JSON Server.
    
-   Mantener las cuatro categorías predeterminadas:
    
    -   Comida.
        
    -   Transporte.
        
    -   Servicios.
        
    -   Otros.
        
-   Mostrar las categorías personalizadas creadas por el usuario.
    
-   Incorporar al final del selector la opción "Agregar nueva categoría".
    

### 4.2. Creación de categorías

Al seleccionar "Agregar nueva categoría", se deberá abrir un modal con los siguientes elementos:

-   Título: "Nueva categoría".
    
-   Campo de texto para ingresar el nombre.
    
-   Botón "Cancelar".
    
-   Botón "Guardar".
    

**Validaciones:**

-   El nombre de la categoría es obligatorio.
    
-   No se permiten nombres vacíos.
    
-   El nombre debe tener al menos 3 caracteres.
    
-   No se permiten categorías duplicadas.
    
-   La comparación de nombres duplicados deberá ignorar mayúsculas, minúsculas y espacios al principio o al final.
    

### 4.3. Persistencia de datos

Las categorías deberán almacenarse en JSON Server, utilizando el archivo `db.json`.

Se deberá incorporar una colección independiente denominada `categories`.

Estructura propuesta:

```
{
  "id": "5",
  "name": "Salud",
  "isDefault": false
}
```

Las categorías predeterminadas deberán identificarse mediante `isDefault: true`, mientras que las creadas por el usuario utilizarán `isDefault: false`.

**Importante:** Si el archivo `db.json` ya contiene información de otros recursos, se deberá conservar íntegramente. No se debe reemplazar ni eliminar la colección existente de gastos.

### 4.4. Comportamiento después de crear una categoría

Cuando la creación sea exitosa:

1.  Se deberá cerrar el modal.
    
2.  Se actualizará la lista de categorías disponibles.
    
3.  La nueva categoría deberá aparecer en el selector.
    
4.  Se seleccionará automáticamente la categoría recién creada.
    
5.  Se mostrará una notificación de confirmación.
    

Si ocurre un error durante la operación, se deberá informar al usuario y permitirle volver a intentar.

### 4.5. Cancelación

Si el usuario selecciona "Cancelar":

-   Se cerrará el modal.
    
-   No se realizará ninguna operación de persistencia.
    
-   Se conservará el estado anterior del formulario de gastos.
    

## 5. Lineamientos técnicos

### 5.1. Estructura del proyecto

Se deberán respetar las convenciones y organización actuales del proyecto.

Archivos involucrados:

-   **Página:**  `src/app/pages/nuevo.page.ts`
    
-   **Vista:**  `src/app/pages/nuevo.page.html`
    
-   **Modelo:**  `src/app/models/categoria.ts`
    
-   **Servicio:**  `src/app/services/categorias.service.ts`
    
-   **Persistencia:**  `db.json`
    

Si es necesario, se podrán incorporar archivos adicionales, respetando la arquitectura existente.

### 5.2. Modelo de datos

Crear una interfaz `Categoria`:

```
export interface Categoria {
  id: string;
  name: string;
  isDefault: boolean;
}
```

### 5.3. Servicio de categorías

Crear `CategoriasService`, responsable de administrar las operaciones relacionadas con las categorías.

Métodos principales:

-   `obtenerCategorias()`: obtener todas las categorías disponibles.
    
-   `crearCategoria(categoria)`: registrar una nueva categoría.
    
-   `existeCategoria(nombre)`: comprobar si una categoría ya existe.
    

Las operaciones deberán realizarse mediante `HttpClient` y utilizar la URL base configurada en el proyecto.

Endpoint:

-   GET `/categories`
    
-   POST `/categories`
    

### 5.4. Componentes de Ionic

Utilizar los componentes de Ionic existentes en el proyecto.

Se podrán utilizar:

-   `ion-select`
    
-   `ion-select-option`
    
-   `ion-modal` o `AlertController`
    
-   `ion-input`
    
-   `ion-button`
    
-   `ion-toast`
    

La interfaz deberá mantener la coherencia visual con el formulario actual de registro de gastos.

### 5.5. Integración con el formulario de gastos

La funcionalidad deberá integrarse directamente con el selector de categorías existente en `NuevoPage`.

No se deberá modificar el comportamiento actual del registro de gastos.

La categoría seleccionada deberá continuar enviándose al método de creación de gastos utilizando el formato de datos que actualmente espera `GastosService`.

No se deberá modificar innecesariamente el modelo `Gasto` ni los componentes relacionados con estadísticas y gráficos.

## 6. Restricciones

-   No se deben eliminar ni modificar las cuatro categorías predeterminadas.
    
-   No se deben permitir categorías con nombres vacíos.
    
-   No se deben permitir categorías duplicadas.
    
-   No se debe modificar la estructura actual de los gastos.
    
-   No se debe afectar el funcionamiento del formulario de nuevo gasto.
    
-   No se debe reemplazar el contenido existente de `db.json`.
    
-   Las categorías personalizadas deben persistir mediante JSON Server.
    
-   No se debe implementar funcionalidad de edición o eliminación de categorías en esta etapa.
    
-   Se debe mantener la compatibilidad con la versión web y la aplicación Android.
    

## 7. Criterios de aceptación

-   **Escenario 1:** Dado que el usuario abre el selector de categorías, cuando visualiza las opciones, entonces aparecen las cuatro categorías predeterminadas y la opción "Agregar nueva categoría".
    
-   **Escenario 2:** Dado que el usuario selecciona "Agregar nueva categoría", cuando se abre el modal, entonces puede ingresar el nombre de una nueva categoría.
    
-   **Escenario 3:** Dado que el usuario ingresa un nombre válido, cuando presiona "Guardar", entonces la categoría se almacena correctamente en JSON Server.
    
-   **Escenario 4:** Dado que la categoría se creó correctamente, cuando se actualiza el selector, entonces aparece disponible y queda seleccionada automáticamente.
    
-   **Escenario 5:** Dado que el usuario intenta crear una categoría con un nombre existente, cuando presiona "Guardar", entonces se informa que la categoría ya existe y no se registra un duplicado.
    
-   **Escenario 6:** Dado que el usuario intenta guardar una categoría sin nombre o con menos de 3 caracteres, cuando presiona "Guardar", entonces se muestran los mensajes de validación correspondientes.
    
-   **Escenario 7:** Dado que el usuario crea una categoría personalizada, cuando cierra y vuelve a abrir la aplicación, entonces la categoría continúa disponible.
    
-   **Escenario 8:** Dado que el usuario selecciona "Cancelar", cuando se cierra el modal, entonces no se registra ninguna categoría nueva.
    
-   **Escenario 9:** Dado que el usuario selecciona una categoría personalizada, cuando registra un gasto, entonces el gasto se guarda correctamente utilizando la categoría seleccionada.
