/**
 * Modelos del dashboard de estadísticas (spec – Dashboard de estadísticas y resúmenes).
 *
 * La estructura de `ResumenEstadisticas` está pensada como contrato de respuesta:
 * hoy la calcula el frontend a partir de JSON Server y, cuando exista el backend
 * Spring Boot, el endpoint `GET /api/gastos/estadisticas` podrá devolver exactamente
 * este mismo modelo sin modificar los componentes visuales (spec 6.3).
 */

/** Filtros temporales disponibles en el dashboard (spec 4.5). */
export type PeriodoFiltro = 'semana' | 'mes' | 'tresMeses' | 'seisMeses';

export interface OpcionPeriodo {
  valor: PeriodoFiltro;
  etiqueta: string;
}

/** Opciones del selector de período, en el orden definido por la spec. */
export const OPCIONES_PERIODO: readonly OpcionPeriodo[] = [
  { valor: 'semana', etiqueta: 'Esta semana' },
  { valor: 'mes', etiqueta: 'Este mes' },
  { valor: 'tresMeses', etiqueta: 'Últimos 3 meses' },
  { valor: 'seisMeses', etiqueta: 'Últimos 6 meses' }
];

/** Etiquetas del período anterior equivalente, para la comparación (spec 4.4). */
export const ETIQUETAS_PERIODO_ANTERIOR: Readonly<Record<PeriodoFiltro, string>> = {
  semana: 'Semana anterior',
  mes: 'Mes anterior',
  tresMeses: '3 meses anteriores',
  seisMeses: '6 meses anteriores'
};

/** Rango de fechas con extremos inclusivos. */
export interface RangoPeriodo {
  inicio: Date;
  fin: Date;
}

/** Información de una categoría dentro del período analizado. */
export interface CategoriaConsumo {
  categoria: string;
  total: number;
  cantidad: number;
  /** Porcentaje respecto del total del período (0 cuando no hay gastos). */
  porcentaje: number;
}

/** Indicadores generales del período seleccionado (spec 4.1). */
export interface IndicadoresGenerales {
  totalGastado: number;
  cantidadGastos: number;
  promedio: number;
  /** Categoría con mayor consumo; null cuando no hay gastos en el período. */
  categoriaMayorConsumo: CategoriaConsumo | null;
}

/** Total gastado en un mes de la evolución mensual (spec 4.3). */
export interface GastoMensual {
  /** Clave estable del mes, por ejemplo '2026-11'. */
  clave: string;
  /** Etiqueta legible para el gráfico, por ejemplo 'Nov 2026'. */
  etiqueta: string;
  total: number;
}

/** Comparación entre el período actual y el anterior de igual duración (spec 4.4). */
export interface ComparacionPeriodos {
  totalActual: number;
  totalAnterior: number;
  /** totalActual - totalAnterior (positivo si los gastos aumentaron). */
  diferencia: number;
  /** Variación porcentual; null cuando el período anterior no tiene gastos (evita división por cero). */
  variacionPorcentual: number | null;
  periodoAnteriorVacio: boolean;
}

/** Respuesta completa del dashboard de estadísticas. */
export interface ResumenEstadisticas {
  periodo: PeriodoFiltro;
  indicadores: IndicadoresGenerales;
  /** Distribución de gastos por categoría del período, ordenada de mayor a menor. */
  porCategoria: CategoriaConsumo[];
  /** Evolución de los últimos seis meses; los meses sin gastos llevan total cero. */
  evolucionMensual: GastoMensual[];
  comparacion: ComparacionPeriodos;
}