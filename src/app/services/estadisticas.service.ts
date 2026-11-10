import { Injectable } from '@angular/core';
import { Gasto } from '../models/gasto';
import {
  CategoriaConsumo,
  ComparacionPeriodos,
  GastoMensual,
  IndicadoresGenerales,
  PeriodoFiltro,
  RangoPeriodo,
  ResumenEstadisticas
} from '../models/estadisticas';

const ETIQUETAS_MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/**
 * Servicio encargado de realizar todos los cálculos estadísticos del dashboard
 * (total, cantidad, promedio, agrupaciones y comparación de períodos).
 *
 * Los cálculos se centralizan acá y no en los componentes visuales (spec 6.2).
 * Durante esta etapa el servicio procesa los datos obtenidos desde JSON Server;
 * cuando exista el backend Spring Boot, el endpoint `GET /api/gastos/estadisticas`
 * podrá devolver el mismo modelo `ResumenEstadisticas` y este servicio dejará de
 * ser necesario para el flujo principal, sin tocar la interfaz (spec 6.3).
 *
 * Todos los métodos aceptan una fecha de referencia opcional para que los
 * cálculos sean determinísticos y testeables.
 */
@Injectable({ providedIn: 'root' })
export class EstadisticasService {

  /**
   * Calcula el resumen completo del dashboard para un período.
   * La evolución mensual siempre mantiene la referencia de los últimos seis
   * meses, independientemente del filtro seleccionado (spec 4.5).
   */
  calcularResumen(gastos: Gasto[], periodo: PeriodoFiltro, referencia: Date = new Date()): ResumenEstadisticas {
    const { actual } = this.rangosDePeriodo(periodo, referencia);
    const gastosDelPeriodo = this.filtrarPorRango(gastos, actual);
    return {
      periodo,
      indicadores: this.calcularIndicadores(gastosDelPeriodo),
      porCategoria: this.agruparPorCategoria(gastosDelPeriodo),
      evolucionMensual: this.agruparPorMes(gastos, 6, referencia),
      comparacion: this.compararPeriodos(gastos, periodo, referencia)
    };
  }

  /** Indicadores generales: total, cantidad, promedio y categoría de mayor consumo (spec 4.1). */
  calcularIndicadores(gastos: Gasto[]): IndicadoresGenerales {
    const validos = this.filtrarValidos(gastos);
    const totalGastado = this.sumarMontos(validos);
    const cantidadGastos = validos.length;
    const promedio = cantidadGastos > 0 ? totalGastado / cantidadGastos : 0;
    const categorias = this.agruparPorCategoria(validos);
    return {
      totalGastado,
      cantidadGastos,
      promedio,
      categoriaMayorConsumo: categorias.length > 0 ? categorias[0] : null
    };
  }

  /**
   * Agrupa los importes por categoría, ordenadas de mayor a menor consumo.
   * Las categorías se obtienen de los gastos registrados: no hay categorías
   * fijas (spec 4.2). El porcentaje se calcula sobre el total recibido y es 0
   * cuando no hay gastos, evitando la división por cero (spec 8).
   */
  agruparPorCategoria(gastos: Gasto[]): CategoriaConsumo[] {
    const validos = this.filtrarValidos(gastos);
    const total = this.sumarMontos(validos);
    const mapa = new Map<string, { total: number; cantidad: number }>();
    for (const gasto of validos) {
      const actual = mapa.get(gasto.categoria) ?? { total: 0, cantidad: 0 };
      actual.total += Number(gasto.monto);
      actual.cantidad += 1;
      mapa.set(gasto.categoria, actual);
    }
    return [...mapa.entries()]
      .map(([categoria, datos]) => ({
        categoria,
        total: datos.total,
        cantidad: datos.cantidad,
        porcentaje: total > 0 ? (datos.total / total) * 100 : 0
      }))
      .sort((a, b) => b.total - a.total);
  }

  /**
   * Agrupa los importes por mes para los últimos `meses` meses (por defecto 6).
   * Los meses sin gastos se incluyen con total cero para mantener la
   * continuidad del gráfico (spec 4.3). Los gastos fuera de la ventana no se
   * contabilizan en este gráfico.
   */
  agruparPorMes(gastos: Gasto[], meses: number = 6, referencia: Date = new Date()): GastoMensual[] {
    const resultado: GastoMensual[] = [];
    const anio = referencia.getFullYear();
    const mes = referencia.getMonth();
    for (let i = meses - 1; i >= 0; i--) {
      const fechaMes = new Date(anio, mes - i, 1);
      resultado.push({
        clave: this.claveMes(fechaMes),
        etiqueta: `${ETIQUETAS_MES[fechaMes.getMonth()]} ${fechaMes.getFullYear()}`,
        total: 0
      });
    }
    const indicePorClave = new Map(resultado.map((item, indice) => [item.clave, indice]));
    for (const gasto of this.filtrarValidos(gastos)) {
      const fecha = this.parseFecha(gasto.fecha)!;
      const indice = indicePorClave.get(this.claveMes(fecha));
      if (indice !== undefined) {
        resultado[indice].total += Number(gasto.monto);
      }
    }
    return resultado;
  }

  /**
   * Compara el período seleccionado con el período anterior de igual duración
   * (spec 4.4). Si el período anterior no registra gastos, la variación
   * porcentual es null para evitar la división por cero.
   */
  compararPeriodos(gastos: Gasto[], periodo: PeriodoFiltro, referencia: Date = new Date()): ComparacionPeriodos {
    const { actual, anterior } = this.rangosDePeriodo(periodo, referencia);
    const totalActual = this.sumarMontos(this.filtrarPorRango(gastos, actual));
    const totalAnterior = this.sumarMontos(this.filtrarPorRango(gastos, anterior));
    const diferencia = totalActual - totalAnterior;
    const periodoAnteriorVacio = totalAnterior === 0;
    return {
      totalActual,
      totalAnterior,
      diferencia,
      variacionPorcentual: periodoAnteriorVacio ? null : (diferencia / totalAnterior) * 100,
      periodoAnteriorVacio
    };
  }

  /** Filtra los gastos cuya fecha cae dentro del período seleccionado. */
  filtrarPorPeriodo(gastos: Gasto[], periodo: PeriodoFiltro, referencia: Date = new Date()): Gasto[] {
    const { actual } = this.rangosDePeriodo(periodo, referencia);
    return this.filtrarPorRango(gastos, actual);
  }

  /** Filtra los gastos cuya fecha cae dentro de un rango (extremos inclusivos). */
  filtrarPorRango(gastos: Gasto[], rango: RangoPeriodo): Gasto[] {
    return this.filtrarValidos(gastos).filter(gasto => {
      const fecha = this.parseFecha(gasto.fecha)!;
      return fecha >= rango.inicio && fecha <= rango.fin;
    });
  }

  /**
   * Devuelve los rangos del período actual y del anterior de igual duración.
   * - Semana: lunes a domingo (la semana inicia el lunes).
   * - Mes: mes calendario completo.
   * - 3 / 6 meses: ventana de meses calendario terminada en el mes actual.
   */
  rangosDePeriodo(periodo: PeriodoFiltro, referencia: Date = new Date()): { actual: RangoPeriodo; anterior: RangoPeriodo } {
    const anio = referencia.getFullYear();
    const mes = referencia.getMonth();
    switch (periodo) {
      case 'semana': {
        const inicio = this.inicioDelDia(referencia);
        const diasDesdeLunes = (inicio.getDay() + 6) % 7;
        inicio.setDate(inicio.getDate() - diasDesdeLunes);
        const fin = this.finDelDia(this.sumarDias(inicio, 6));
        return {
          actual: { inicio, fin },
          anterior: { inicio: this.sumarDias(inicio, -7), fin: this.finDelDia(this.sumarDias(inicio, -1)) }
        };
      }
      case 'mes':
        return this.rangosPorMeses(1, referencia);
      case 'tresMeses':
        return this.rangosPorMeses(3, referencia);
      case 'seisMeses':
        return this.rangosPorMeses(6, referencia);
    }
  }

  /**
   * Descarta registros que no deben contabilizarse (spec 8): importes no
   * numéricos o menores/iguales a cero y fechas ilegibles. Solo se procesan
   * gastos registrados; no se generan datos ficticios.
   */
  filtrarValidos(gastos: Gasto[]): Gasto[] {
    return gastos.filter(gasto => {
      const monto = Number(gasto.monto);
      return Number.isFinite(monto) && monto > 0 && this.parseFecha(gasto.fecha) !== null;
    });
  }

  private rangosPorMeses(cantidadMeses: number, referencia: Date): { actual: RangoPeriodo; anterior: RangoPeriodo } {
    const anio = referencia.getFullYear();
    const mes = referencia.getMonth();
    return {
      actual: {
        inicio: new Date(anio, mes - (cantidadMeses - 1), 1),
        fin: this.finDelDia(new Date(anio, mes + 1, 0))
      },
      anterior: {
        inicio: new Date(anio, mes - (2 * cantidadMeses - 1), 1),
        fin: this.finDelDia(new Date(anio, mes - (cantidadMeses - 1), 0))
      }
    };
  }

  private sumarMontos(gastos: Gasto[]): number {
    return gastos.reduce((acumulado, gasto) => acumulado + Number(gasto.monto), 0);
  }

  private claveMes(fecha: Date): string {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Parsea fechas 'YYYY-MM-DD' en horario local (evita el corrimiento de día
   * que produce interpretarlas como UTC) y admite otros formatos ISO válidos.
   * Devuelve null para fechas ilegibles.
   */
  private parseFecha(fecha: string): Date | null {
    if (!fecha) {
      return null;
    }
    const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    const parsed = soloFecha
      ? new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]))
      : new Date(fecha);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private inicioDelDia(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  }

  private finDelDia(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 23, 59, 59, 999);
  }

  private sumarDias(fecha: Date, dias: number): Date {
    const resultado = new Date(fecha);
    resultado.setDate(resultado.getDate() + dias);
    return resultado;
  }
}