   

# SPEC – DASHBOARD DE ESTADÍSTICAS Y RESÚMENES

## 1. Información general

Campo

Descripción

Nombre de la feature

Dashboard de estadísticas y resúmenes de gastos

Proyecto

ControlGastos

Módulo

Resumen

Tipo

Nueva funcionalidad

Prioridad

Alta

Estado

En desarrollo

## 2. Contexto actual del proyecto

Actualmente, la aplicación ControlGastos cuenta con cuatro secciones principales:

-   Inicio.
    
-   Gastos.
    
-   Nuevo.
    
-   Resumen.
    

La aplicación está desarrollada utilizando Ionic y Angular mediante Standalone Components.

Actualmente no se dispone de un backend desarrollado con Spring Boot.

Para las pruebas y el desarrollo inicial se utiliza un archivo `db.json`, que simula una API REST mediante JSON Server.

Por este motivo, la nueva funcionalidad deberá trabajar inicialmente con los datos obtenidos desde JSON Server.

Los cálculos estadísticos se realizarán temporalmente en el frontend utilizando Angular y TypeScript.

La arquitectura deberá permitir reemplazar posteriormente JSON Server por una API REST desarrollada con Spring Boot, evitando modificar los componentes visuales y la lógica de presentación.

----------

## 3. Descripción general

Se deberá implementar un dashboard de estadísticas dentro de la pestaña "Resumen".

El objetivo es permitir que el usuario pueda visualizar y analizar sus gastos de manera sencilla mediante indicadores, gráficos y comparaciones.

Toda la información estadística deberá estar concentrada en esta sección.

No se deberán agregar nuevas pestañas a la navegación principal.

El dashboard deberá obtener los gastos registrados desde la API simulada y procesar los datos para generar información estadística.

La información deberá actualizarse cuando se registre un nuevo gasto o se elimine uno existente.

----------

## 4. Funcionalidades principales

### 4.1. Indicadores generales

En la parte superior de la pantalla Resumen se deberán mostrar tarjetas con los siguientes indicadores:

-   Total gastado durante el período seleccionado.
    
-   Cantidad de gastos registrados.
    
-   Promedio de gastos.
    
-   Categoría con mayor consumo.
    

Cada indicador deberá actualizarse cuando el usuario modifique el período seleccionado.

### 4.2. Gráfico de gastos por categoría

Se deberá implementar un gráfico circular tipo Doughnut.

El gráfico permitirá visualizar cómo se distribuyen los gastos según sus categorías.

Cada segmento representará una categoría.

Al seleccionar un segmento se deberá mostrar:

-   Nombre de la categoría.
    
-   Importe total gastado.
    
-   Porcentaje respecto al total.
    

Las categorías deberán obtenerse de los gastos registrados, sin utilizar categorías fijas.

### 4.3. Gráfico de evolución mensual

Se deberá implementar un gráfico de barras que represente la evolución de los gastos durante los últimos seis meses.

Cada barra representará el importe total gastado durante un mes.

El gráfico permitirá identificar:

-   Mes con mayor gasto.
    
-   Mes con menor gasto.
    
-   Evolución del consumo.
    

Los meses sin gastos deberán representarse con valor cero para mantener la continuidad del gráfico.

### 4.4. Comparación de períodos

Se deberá implementar una sección que permita comparar los gastos del período seleccionado con el período anterior de igual duración.

Se deberá mostrar:

-   Total gastado en el período actual.
    
-   Total gastado en el período anterior.
    
-   Diferencia entre ambos períodos.
    
-   Variación porcentual.
    

La interfaz deberá indicar visualmente si los gastos aumentaron o disminuyeron.

Si el período anterior no registra gastos, se deberá evitar una división por cero y mostrar un mensaje adecuado.

### 4.5. Filtros temporales

El dashboard deberá permitir filtrar la información mediante las siguientes opciones:

-   Esta semana.
    
-   Este mes.
    
-   Últimos 3 meses.
    
-   Últimos 6 meses.
    

Al cambiar el filtro deberán actualizarse todos los indicadores y gráficos correspondientes.

El filtro seleccionado deberá aplicarse de manera consistente a los indicadores y al gráfico de distribución por categoría.

El gráfico de evolución mensual deberá mantener una referencia de los últimos seis meses.

----------

## 5. Distribución visual de la pantalla

La pantalla Resumen deberá organizarse de la siguiente manera:

1.  Encabezado: título "Resumen de gastos".
    
2.  Selector de período.
    
3.  Tarjetas de indicadores generales.
    
4.  Sección de comparación de períodos.
    
5.  Gráfico circular de gastos por categoría.
    
6.  Gráfico de barras de evolución mensual.
    
7.  Información complementaria sobre las categorías de mayor consumo.
    

Todos estos elementos deberán estar dentro de la pestaña Resumen.

La interfaz deberá mantener la identidad visual de ControlGastos y adaptarse correctamente a dispositivos móviles.

----------

## 6. API REST simulada

### 6.1. Fuente de datos actual

La aplicación deberá utilizar JSON Server como API simulada.

El archivo `db.json` será la fuente de datos durante esta etapa del desarrollo.

Se deberá reutilizar el servicio existente que obtiene los gastos registrados.

Endpoint actual esperado:

GET [http://localhost:3000/gastos](http://localhost:3000/gastos)

La estructura de los gastos deberá respetar el modelo de datos existente en `db.json`.

No se deberán duplicar los registros ni crear datos ficticios adicionales para generar los gráficos.

### 6.2. Procesamiento de información

Durante esta etapa, Angular deberá:

1.  Consultar los gastos mediante HTTP.
    
2.  Recuperar los registros existentes.
    
3.  Filtrar los gastos según el período seleccionado.
    
4.  Agrupar los importes por categoría.
    
5.  Agrupar los importes por mes.
    
6.  Calcular los totales.
    
7.  Calcular los promedios.
    
8.  Comparar períodos.
    
9.  Preparar los datos para los gráficos.
    

Los cálculos deberán centralizarse en un servicio de estadísticas, evitando implementarlos directamente dentro del componente visual.

### 6.3. Arquitectura futura

Cuando se implemente el backend con Spring Boot, se podrá reemplazar la consulta a JSON Server por un endpoint específico:

GET /api/gastos/estadisticas

El backend será responsable de realizar los cálculos estadísticos y devolver los resultados procesados.

El frontend deberá conservar los mismos modelos de respuesta y la misma interfaz de presentación, siempre que sea posible.

----------

## 7. Lineamientos técnicos

### Frontend

Tecnologías:

-   Ionic.
    
-   Angular.
    
-   TypeScript.
    
-   Standalone Components.
    
-   Angular Signals.
    
-   HttpClient.
    
-   Chart.js.
    
-   ng2-charts.
    

### Componentes sugeridos

**ResumenPage**

Componente principal que contendrá todo el dashboard.

**ResumenService**

Servicio encargado de obtener los gastos y administrar la información necesaria para las estadísticas.

**EstadisticasService**

Servicio encargado de realizar los cálculos estadísticos:

-   Total de gastos.
    
-   Cantidad de gastos.
    
-   Promedio.
    
-   Gastos por categoría.
    
-   Gastos por mes.
    
-   Comparación entre períodos.
    

**Componentes visuales sugeridos:**

-   TarjetasEstadisticasComponent.
    
-   GraficoCategoriasComponent.
    
-   GraficoMensualComponent.
    
-   ComparacionGastosComponent.
    

Los componentes deberán ser reutilizables y recibir los datos necesarios mediante propiedades de entrada.

### Gestión del estado

Se recomienda utilizar Angular Signals para administrar:

-   Gastos obtenidos.
    
-   Período seleccionado.
    
-   Indicadores estadísticos.
    
-   Datos de los gráficos.
    
-   Estado de carga.
    
-   Mensajes de error.
    

Los gráficos deberán actualizarse cuando cambien los datos de entrada.

----------

## 8. Restricciones de negocio

-   Solo se deberán contabilizar los gastos registrados.
    
-   No se deberán generar registros ficticios.
    
-   Los importes deberán ser mayores que cero.
    
-   Los gastos deberán agruparse según su categoría.
    
-   Los gastos deberán agruparse según su fecha.
    
-   Los filtros temporales deberán respetar las fechas seleccionadas.
    
-   Los gastos eliminados no deberán continuar apareciendo en las estadísticas.
    
-   Los gastos nuevos deberán incorporarse a los cálculos.
    
-   Si no existen gastos, los indicadores deberán mostrar cero.
    
-   Si no existen gastos, los gráficos deberán mostrar un estado vacío o un mensaje informativo.
    
-   Se deberá evitar la división por cero.
    
-   Los importes deberán visualizarse utilizando formato monetario argentino (ARS).
    
-   Se deberá evitar realizar múltiples consultas innecesarias a la API.
    

----------

## 9. Estados de la interfaz

### Estado de carga

Mientras se recuperan los gastos desde JSON Server, se deberá mostrar un indicador de carga.

### Estado sin información

Cuando no existan gastos registrados, se deberá mostrar:

"Todavía no tenés gastos registrados para generar estadísticas."

Los indicadores deberán mostrar valores en cero.

Los gráficos deberán mostrar un estado vacío sin provocar errores.

### Estado de error

Si no se puede establecer conexión con JSON Server, se deberá mostrar:

"No se pudieron cargar las estadísticas. Verificá la conexión e intentá nuevamente."

Se deberá proporcionar una opción para volver a intentar la consulta.

----------

## 10. Criterios de aceptación

### Escenario 1 – Visualización del dashboard

Dado que el usuario tiene gastos registrados.

Cuando ingresa a la pestaña Resumen.

Entonces el sistema deberá:

-   Consultar los gastos desde JSON Server.
    
-   Calcular los indicadores.
    
-   Mostrar el total gastado.
    
-   Mostrar la cantidad de gastos.
    
-   Mostrar el promedio.
    
-   Mostrar la categoría de mayor consumo.
    
-   Mostrar los gráficos correspondientes.
    

### Escenario 2 – Gastos por categoría

Dado que existen gastos registrados en diferentes categorías.

Cuando el usuario ingresa al dashboard.

Entonces deberá visualizar un gráfico circular con la distribución de gastos por categoría.

Los importes y porcentajes deberán corresponder a los registros reales de `db.json`.

### Escenario 3 – Evolución mensual

Dado que existen gastos registrados durante diferentes meses.

Cuando el usuario consulta el gráfico mensual.

Entonces deberá visualizar los gastos correspondientes a los últimos seis meses.

Los meses sin registros deberán mostrar valor cero.

### Escenario 4 – Cambio de período

Dado que el usuario se encuentra en la pantalla Resumen.

Cuando selecciona otro período.

Entonces el sistema deberá actualizar:

-   Total de gastos.
    
-   Cantidad de gastos.
    
-   Promedio.
    
-   Categoría de mayor consumo.
    
-   Distribución por categoría.
    
-   Comparación de períodos.
    

### Escenario 5 – Registro de un nuevo gasto

Dado que el usuario registra un gasto desde la pestaña Nuevo.

Cuando vuelve a la pestaña Resumen.

Entonces las estadísticas deberán incorporar el nuevo registro.

### Escenario 6 – Eliminación de un gasto

Dado que el usuario elimina un gasto desde la pestaña Gastos.

Cuando ingresa nuevamente a Resumen.

Entonces las estadísticas deberán reflejar la eliminación.

### Escenario 7 – Sin gastos registrados

Dado que el usuario no tiene gastos registrados.

Cuando ingresa a Resumen.

Entonces el sistema deberá:

-   Mostrar los indicadores en cero.
    
-   Mostrar un mensaje informativo.
    
-   Evitar errores al generar los gráficos.
    

### Escenario 8 – Error de conexión

Dado que JSON Server no se encuentra disponible.

Cuando el usuario ingresa a Resumen.

Entonces el sistema deberá:

-   Mostrar un mensaje de error.
    
-   No presentar estadísticas incorrectas.
    
-   Permitir volver a intentar la consulta.
    

----------

## 11. Pruebas

Se deberán implementar pruebas unitarias para verificar:

1.  Cálculo correcto del total de gastos.
    
2.  Cálculo correcto de la cantidad de gastos.
    
3.  Cálculo del promedio.
    
4.  Agrupación por categoría.
    
5.  Agrupación por mes.
    
6.  Cálculo de comparación entre períodos.
    
7.  Comportamiento cuando no existen gastos.
    
8.  Comportamiento cuando el período anterior no tiene gastos.
    
9.  Manejo de errores de conexión.
    

----------

## 12. Resultado esperado

Al finalizar la implementación, la pestaña Resumen de ControlGastos contará con un dashboard completo de estadísticas.

El usuario podrá visualizar sus gastos mediante indicadores, gráficos y comparaciones temporales.

Durante la etapa actual, los datos serán obtenidos desde JSON Server utilizando `db.json`.

La arquitectura deberá permitir una futura migración hacia Spring Boot sin modificar significativamente la interfaz visual ni los componentes de presentación.
