import { Injectable, computed, inject, signal } from '@angular/core';
import { Gasto } from '../models/gasto';
import { PeriodoFiltro, ResumenEstadisticas } from '../models/estadisticas';
import { GastosService } from './gastos.service';
import { EstadisticasService } from './estadisticas.service';

/** Mensaje de error definido por la spec (sección 9). */
export const ERROR_CARGA_ESTADISTICAS = 'No se pudieron cargar las estadísticas. Verificá la conexión e intentá nuevamente.';

/**
 * Servicio encargado de obtener los gastos y administrar la información
 * necesaria para las estadísticas del dashboard (spec 7).
 *
 * Reutiliza el servicio existente que consulta JSON Server (spec 6.1) y
 * delega todos los cálculos en EstadisticasService. El estado se administra
 * con Angular Signals: gastos, período, indicadores, gráficos, carga y error.
 *
 * Para evitar múltiples consultas innecesarias a la API (spec 8):
 * - La primera visita a Resumen consulta los gastos una sola vez.
 * - Los cambios de período se resuelven en memoria, sin pedidos HTTP.
 * - Solo se vuelve a consultar cuando se creó o eliminó un gasto (la revisión
 *   de GastosService cambió) o cuando el usuario reintenta tras un error.
 */
@Injectable({ providedIn: 'root' })
export class ResumenService {
  private readonly gastosService = inject(GastosService);
  private readonly estadisticas = inject(EstadisticasService);

  private readonly _gastos = signal<Gasto[]>([]);
  private readonly _periodo = signal<PeriodoFiltro>('mes');
  private readonly _cargando = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _cargado = signal(false);

  /** Revisión de GastosService atendida por la última carga exitosa. */
  private ultimaRevision = -1;

  readonly gastos = this._gastos.asReadonly();
  readonly periodo = this._periodo.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();

  /** Resumen estadístico completo, recalculado en memoria ante cualquier cambio. */
  readonly resumen = computed<ResumenEstadisticas>(() =>
    this.estadisticas.calcularResumen(this._gastos(), this._periodo())
  );
  readonly indicadores = computed(() => this.resumen().indicadores);
  readonly porCategoria = computed(() => this.resumen().porCategoria);
  readonly evolucionMensual = computed(() => this.resumen().evolucionMensual);
  readonly comparacion = computed(() => this.resumen().comparacion);

  /** Estado sin información: no hay ningún gasto registrado (spec 9). */
  readonly sinGastos = computed(() =>
    this._cargado() && !this._cargando() && this._error() === null && this._gastos().length === 0
  );

  /** Cambia el filtro temporal; los cálculos se actualizan sin consultar la API. */
  cambiarPeriodo(periodo: PeriodoFiltro): void {
    this._periodo.set(periodo);
  }

  /**
   * Recupera los gastos desde la API simulada cuando hace falta.
   * @param forzar fuerza una nueva consulta (reintento tras un error).
   */
  cargar(forzar = false): void {
    if (this._cargando()) {
      return; // Ya hay una consulta en curso: no duplicar pedidos.
    }
    const revision = this.gastosService.revision();
    if (!forzar && this._cargado() && this._error() === null && revision === this.ultimaRevision) {
      return; // Los datos en caché siguen vigentes.
    }
    this._cargando.set(true);
    this._error.set(null);
    this.gastosService.listar().subscribe({
      next: gastos => {
        this._gastos.set(gastos);
        this._cargado.set(true);
        this.ultimaRevision = revision;
        this._cargando.set(false);
      },
      error: () => {
        // No se presentan estadísticas incorrectas (spec, escenario 8).
        this._gastos.set([]);
        this._cargado.set(false);
        this._error.set(ERROR_CARGA_ESTADISTICAS);
        this._cargando.set(false);
      }
    });
  }
}