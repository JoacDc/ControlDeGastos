import { TestBed } from '@angular/core/testing';
import { Gasto } from '../models/gasto';
import { EstadisticasService } from './estadisticas.service';

/**
 * Pruebas unitarias de los cálculos estadísticos (spec, sección 11).
 * Se usa una fecha de referencia fija para que los resultados sean
 * determinísticos: martes 10 de noviembre de 2026.
 */
describe('EstadisticasService', () => {
  let service: EstadisticasService;

  const REFERENCIA = new Date(2026, 10, 10); // 2026-11-10, martes.

  const gasto = (id: number, categoria: string, monto: number, fecha: string): Gasto => ({
    id,
    descripcion: `Gasto ${id}`,
    categoria,
    monto,
    fecha
  });

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EstadisticasService);
  });

  describe('indicadores generales', () => {
    it('debe calcular el total de gastos del conjunto recibido', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-01'),
        gasto(2, 'Comida', 3000, '2026-11-05'),
        gasto(3, 'Transporte', 2000, '2026-11-08')
      ];
      expect(service.calcularIndicadores(gastos).totalGastado).toBe(6000);
    });

    it('debe calcular la cantidad de gastos registrados', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-01'),
        gasto(2, 'Transporte', 2000, '2026-11-08')
      ];
      expect(service.calcularIndicadores(gastos).cantidadGastos).toBe(2);
    });

    it('debe calcular el promedio de los gastos', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-01'),
        gasto(2, 'Comida', 3000, '2026-11-05'),
        gasto(3, 'Transporte', 2000, '2026-11-08')
      ];
      expect(service.calcularIndicadores(gastos).promedio).toBe(2000);
    });

    it('debe identificar la categoría con mayor consumo', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-01'),
        gasto(2, 'Comida', 3000, '2026-11-05'),
        gasto(3, 'Transporte', 2000, '2026-11-08')
      ];
      const mayor = service.calcularIndicadores(gastos).categoriaMayorConsumo;
      expect(mayor?.categoria).toBe('Comida');
      expect(mayor?.total).toBe(4000);
    });

    it('debe mostrar todos los indicadores en cero cuando no existen gastos', () => {
      const indicadores = service.calcularIndicadores([]);
      expect(indicadores.totalGastado).toBe(0);
      expect(indicadores.cantidadGastos).toBe(0);
      expect(indicadores.promedio).toBe(0);
      expect(indicadores.categoriaMayorConsumo).toBeNull();
    });

    it('debe descartar importes menores o iguales a cero y fechas ilegibles', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-01'),
        gasto(2, 'Comida', 0, '2026-11-02'),
        gasto(3, 'Comida', -50, '2026-11-03'),
        gasto(4, 'Comida', Number.NaN, '2026-11-04'),
        gasto(5, 'Comida', 700, 'fecha-invalida')
      ];
      const indicadores = service.calcularIndicadores(gastos);
      expect(indicadores.totalGastado).toBe(1000);
      expect(indicadores.cantidadGastos).toBe(1);
    });
  });

  describe('agrupación por categoría', () => {
    it('debe agrupar los importes por categoría y ordenarlos de mayor a menor', () => {
      const gastos = [
        gasto(1, 'Transporte', 2000, '2026-11-08'),
        gasto(2, 'Comida', 1000, '2026-11-01'),
        gasto(3, 'Comida', 3000, '2026-11-05')
      ];
      const categorias = service.agruparPorCategoria(gastos);
      expect(categorias.map(c => c.categoria)).toEqual(['Comida', 'Transporte']);
      expect(categorias[0].total).toBe(4000);
      expect(categorias[0].cantidad).toBe(2);
      expect(categorias[1].total).toBe(2000);
      expect(categorias[1].cantidad).toBe(1);
    });

    it('debe calcular el porcentaje de cada categoría respecto del total', () => {
      const gastos = [
        gasto(1, 'Comida', 3000, '2026-11-01'),
        gasto(2, 'Transporte', 1000, '2026-11-08')
      ];
      const categorias = service.agruparPorCategoria(gastos);
      expect(categorias[0].porcentaje).toBeCloseTo(75, 5);
      expect(categorias[1].porcentaje).toBeCloseTo(25, 5);
    });

    it('debe usar las categorías de los gastos registrados, sin categorías fijas', () => {
      const gastos = [gasto(1, 'Salud', 500, '2026-11-01'), gasto(2, 'Mascotas', 300, '2026-11-02')];
      const categorias = service.agruparPorCategoria(gastos);
      expect(categorias.map(c => c.categoria)).toEqual(['Salud', 'Mascotas']);
    });

    it('debe devolver una lista vacía cuando no existen gastos', () => {
      expect(service.agruparPorCategoria([])).toEqual([]);
    });
  });

  describe('agrupación por mes (evolución mensual)', () => {
    it('debe agrupar los importes de los últimos seis meses', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-05'),
        gasto(2, 'Comida', 500, '2026-09-10'),
        gasto(3, 'Comida', 200, '2026-06-01')
      ];
      const meses = service.agruparPorMes(gastos, 6, REFERENCIA);
      expect(meses.map(m => m.clave)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
      expect(meses.map(m => m.total)).toEqual([200, 0, 0, 500, 0, 1000]);
    });

    it('debe representar con cero los meses sin gastos para mantener la continuidad', () => {
      const meses = service.agruparPorMes([gasto(1, 'Comida', 1000, '2026-11-05')], 6, REFERENCIA);
      expect(meses.length).toBe(6);
      expect(meses.filter(m => m.total === 0).length).toBe(5);
    });

    it('debe ignorar los gastos fuera de la ventana de seis meses', () => {
      const gastos = [
        gasto(1, 'Comida', 999, '2026-05-15'), // Mes anterior a la ventana.
        gasto(2, 'Comida', 888, '2025-11-15'), // Mismo mes, otro año.
        gasto(3, 'Comida', 100, '2026-11-05')
      ];
      const meses = service.agruparPorMes(gastos, 6, REFERENCIA);
      expect(meses.reduce((suma, m) => suma + m.total, 0)).toBe(100);
    });

    it('debe devolver seis meses en cero cuando no existen gastos', () => {
      const meses = service.agruparPorMes([], 6, REFERENCIA);
      expect(meses.length).toBe(6);
      expect(meses.every(m => m.total === 0)).toBeTrue();
    });

    it('debe manejar correctamente el cambio de año', () => {
      const referencia = new Date(2026, 1, 15); // Febrero 2026.
      const meses = service.agruparPorMes([gasto(1, 'Comida', 400, '2025-12-31')], 6, referencia);
      expect(meses.map(m => m.clave)).toEqual(['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02']);
      expect(meses[3].total).toBe(400);
    });

    it('debe generar etiquetas legibles para el gráfico', () => {
      const meses = service.agruparPorMes([], 6, REFERENCIA);
      expect(meses[0].etiqueta).toBe('Jun 2026');
      expect(meses[5].etiqueta).toBe('Nov 2026');
    });
  });

  describe('comparación de períodos', () => {
    it('debe comparar el mes actual con el mes anterior', () => {
      const gastos = [
        gasto(1, 'Comida', 5000, '2026-11-05'),
        gasto(2, 'Comida', 2000, '2026-10-10')
      ];
      const comparacion = service.compararPeriodos(gastos, 'mes', REFERENCIA);
      expect(comparacion.totalActual).toBe(5000);
      expect(comparacion.totalAnterior).toBe(2000);
      expect(comparacion.diferencia).toBe(3000);
      expect(comparacion.variacionPorcentual).toBeCloseTo(150, 5);
      expect(comparacion.periodoAnteriorVacio).toBeFalse();
    });

    it('debe reflejar una disminución de gastos con variación negativa', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-05'),
        gasto(2, 'Comida', 2000, '2026-10-10')
      ];
      const comparacion = service.compararPeriodos(gastos, 'mes', REFERENCIA);
      expect(comparacion.diferencia).toBe(-1000);
      expect(comparacion.variacionPorcentual).toBeCloseTo(-50, 5);
    });

    it('debe evitar la división por cero cuando el período anterior no tiene gastos', () => {
      const comparacion = service.compararPeriodos([gasto(1, 'Comida', 5000, '2026-11-05')], 'mes', REFERENCIA);
      expect(comparacion.totalAnterior).toBe(0);
      expect(comparacion.periodoAnteriorVacio).toBeTrue();
      expect(comparacion.variacionPorcentual).toBeNull();
      expect(comparacion.diferencia).toBe(5000);
    });

    it('debe comparar la semana actual (lunes a domingo) con la semana anterior', () => {
      const gastos = [
        gasto(1, 'Comida', 100, '2026-11-09'), // Lunes de la semana actual.
        gasto(2, 'Comida', 50, '2026-11-10'),
        gasto(3, 'Comida', 70, '2026-11-08'), // Domingo de la semana anterior.
        gasto(4, 'Comida', 30, '2026-11-02')
      ];
      const comparacion = service.compararPeriodos(gastos, 'semana', REFERENCIA);
      expect(comparacion.totalActual).toBe(150);
      expect(comparacion.totalAnterior).toBe(100);
      expect(comparacion.variacionPorcentual).toBeCloseTo(50, 5);
    });

    it('debe comparar los últimos tres meses con los tres meses anteriores', () => {
      const gastos = [
        gasto(1, 'Comida', 100, '2026-09-01'),
        gasto(2, 'Comida', 100, '2026-11-30'),
        gasto(3, 'Comida', 100, '2026-08-31'), // Período anterior.
        gasto(4, 'Comida', 100, '2026-06-01')  // Período anterior.
      ];
      const comparacion = service.compararPeriodos(gastos, 'tresMeses', REFERENCIA);
      expect(comparacion.totalActual).toBe(200);
      expect(comparacion.totalAnterior).toBe(200);
      expect(comparacion.diferencia).toBe(0);
      expect(comparacion.variacionPorcentual).toBe(0);
    });

    it('debe comparar los últimos seis meses con los seis meses anteriores', () => {
      const gastos = [
        gasto(1, 'Comida', 100, '2026-06-01'),
        gasto(2, 'Comida', 100, '2026-11-30'),
        gasto(3, 'Comida', 100, '2026-05-31'), // Período anterior.
        gasto(4, 'Comida', 100, '2025-12-01')  // Período anterior.
      ];
      const comparacion = service.compararPeriodos(gastos, 'seisMeses', REFERENCIA);
      expect(comparacion.totalActual).toBe(200);
      expect(comparacion.totalAnterior).toBe(200);
    });

    it('debe devolver totales en cero cuando no existen gastos', () => {
      const comparacion = service.compararPeriodos([], 'mes', REFERENCIA);
      expect(comparacion.totalActual).toBe(0);
      expect(comparacion.totalAnterior).toBe(0);
      expect(comparacion.diferencia).toBe(0);
      expect(comparacion.variacionPorcentual).toBeNull();
      expect(comparacion.periodoAnteriorVacio).toBeTrue();
    });
  });

  describe('filtros temporales', () => {
    it('debe filtrar los gastos del mes seleccionado, incluyendo los bordes', () => {
      const gastos = [
        gasto(1, 'Comida', 100, '2026-11-01'),
        gasto(2, 'Comida', 100, '2026-11-30'),
        gasto(3, 'Comida', 100, '2026-10-31'),
        gasto(4, 'Comida', 100, '2026-12-01')
      ];
      const delMes = service.filtrarPorPeriodo(gastos, 'mes', REFERENCIA);
      expect(delMes.map(g => g.id)).toEqual([1, 2]);
    });

    it('debe filtrar los gastos de la semana en curso', () => {
      const gastos = [
        gasto(1, 'Comida', 100, '2026-11-09'),
        gasto(2, 'Comida', 100, '2026-11-15'),
        gasto(3, 'Comida', 100, '2026-11-08')
      ];
      const deLaSemana = service.filtrarPorPeriodo(gastos, 'semana', REFERENCIA);
      expect(deLaSemana.map(g => g.id)).toEqual([1, 2]);
    });
  });

  describe('resumen completo del dashboard', () => {
    it('debe preparar todos los datos del dashboard para el período seleccionado', () => {
      const gastos = [
        gasto(1, 'Comida', 3000, '2026-11-05'),
        gasto(2, 'Transporte', 1000, '2026-11-08'),
        gasto(3, 'Comida', 2000, '2026-10-10')
      ];
      const resumen = service.calcularResumen(gastos, 'mes', REFERENCIA);
      expect(resumen.periodo).toBe('mes');
      expect(resumen.indicadores.totalGastado).toBe(4000);
      expect(resumen.indicadores.cantidadGastos).toBe(2);
      expect(resumen.indicadores.promedio).toBe(2000);
      expect(resumen.porCategoria.map(c => c.categoria)).toEqual(['Comida', 'Transporte']);
      expect(resumen.comparacion.totalActual).toBe(4000);
      expect(resumen.comparacion.totalAnterior).toBe(2000);
    });

    it('la evolución mensual debe mantener los últimos seis meses aunque el filtro sea la semana', () => {
      const gastos = [
        gasto(1, 'Comida', 1000, '2026-11-10'),
        gasto(2, 'Comida', 500, '2026-08-15')
      ];
      const resumen = service.calcularResumen(gastos, 'semana', REFERENCIA);
      expect(resumen.indicadores.totalGastado).toBe(1000);
      expect(resumen.evolucionMensual.length).toBe(6);
      expect(resumen.evolucionMensual[2].total).toBe(500); // Agosto sigue presente.
    });

    it('debe funcionar sin gastos registrados, sin errores y con valores en cero', () => {
      const resumen = service.calcularResumen([], 'mes', REFERENCIA);
      expect(resumen.indicadores.totalGastado).toBe(0);
      expect(resumen.porCategoria).toEqual([]);
      expect(resumen.evolucionMensual.length).toBe(6);
      expect(resumen.evolucionMensual.every(m => m.total === 0)).toBeTrue();
      expect(resumen.comparacion.variacionPorcentual).toBeNull();
    });
  });
});