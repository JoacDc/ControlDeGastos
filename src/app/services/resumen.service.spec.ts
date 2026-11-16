import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Gasto } from '../models/gasto';
import { GastosService } from './gastos.service';
import { ERROR_CARGA_ESTADISTICAS, ResumenService } from './resumen.service';
import { API_BASE_URL } from '../config/api.config';
import { Preferences } from '@capacitor/preferences';

const API = `${API_BASE_URL}/gastos`;

// --- Mock de Preferences para tests ---
const storageMock = new Map<string, string>();

const preferencesMock = {
  get: async ({ key }: { key: string }) => ({ value: storageMock.get(key) ?? null }),
  set: async ({ key, value }: { key: string; value: string }) => {
    storageMock.set(key, value);
  },
  remove: async ({ key }: { key: string }) => {
    storageMock.delete(key);
  },
  clear: async () => {
    storageMock.clear();
  },
};

describe('ResumenService', () => {
  let service: ResumenService;
  let gastosService: GastosService;
  let http: HttpTestingController;

  const gasto = (id: number, categoria: string, monto: number, fecha: string): Gasto => ({
    id,
    descripcion: `Gasto ${id}`,
    categoria,
    monto,
    fecha
  });

  beforeEach(() => {
    storageMock.clear();
    TestBed.configureTestingModule({
      providers: [
        ResumenService,
        GastosService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Preferences, useValue: preferencesMock },
      ]
    });
    service = TestBed.inject(ResumenService);
    gastosService = TestBed.inject(GastosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('debe consultar los gastos una sola vez y calcular los indicadores', () => {
    service.cargar();
    expect(service.cargando()).toBeTrue();
    const req = http.expectOne(API);
    expect(req.request.method).toBe('GET');
    req.flush([gasto(1, 'Comida', 1000, '2026-11-01'), gasto(2, 'Transporte', 3000, '2026-11-05')]);
    expect(service.cargando()).toBeFalse();
    expect(service.error()).toBeNull();
    expect(service.gastos().length).toBe(2);
    expect(service.indicadores().totalGastado).toBe(4000);
    expect(service.indicadores().cantidadGastos).toBe(2);
    expect(service.indicadores().promedio).toBe(2000);
    expect(service.sinGastos()).toBeFalse();
  });

  it('no debe repetir la consulta si los datos siguen vigentes', () => {
    service.cargar();
    http.expectOne(API).flush([gasto(1, 'Comida', 1000, '2026-11-01')]);
    service.cargar();
    http.expectNone(API);
  });

  it('no debe duplicar consultas mientras hay una en curso', () => {
    service.cargar();
    service.cargar();
    const solicitud = http.expectOne(API);
    solicitud.flush([]);
    http.expectNone(API);
  });

  it('debe cambiar el período sin realizar consultas a la API', () => {
    service.cargar();
    http.expectOne(API).flush([
      gasto(1, 'Comida', 1000, '2026-11-01'),
      gasto(2, 'Comida', 500, '2026-08-15')
    ]);
    service.cambiarPeriodo('seisMeses');
    http.expectNone(API);
    expect(service.periodo()).toBe('seisMeses');
    expect(service.indicadores().cantidadGastos).toBeGreaterThanOrEqual(1);
    expect(service.evolucionMensual().length).toBe(6);
  });

  it('debe volver a consultar cuando se registra un nuevo gasto (escenario 5)', () => {
    service.cargar();
    http.expectOne(API).flush([gasto(1, 'Comida', 1000, '2026-11-01')]);

    gastosService.crear(gasto(2, 'Transporte', 500, '2026-11-09')).subscribe();
    http.expectOne(API).flush(gasto(2, 'Transporte', 500, '2026-11-09'));

    service.cargar();
    const req = http.expectOne(API);
    req.flush([gasto(1, 'Comida', 1000, '2026-11-01'), gasto(2, 'Transporte', 500, '2026-11-09')]);
    expect(service.indicadores().cantidadGastos).toBe(2);
    expect(service.indicadores().totalGastado).toBe(1500);
  });

  it('debe volver a consultar cuando se elimina un gasto (escenario 6)', () => {
    service.cargar();
    http.expectOne(API).flush([gasto(1, 'Comida', 1000, '2026-11-01'), gasto(2, 'Transporte', 500, '2026-11-09')]);

    gastosService.eliminar(2).subscribe();
    http.expectOne(`${API}/2`).flush({});

    service.cargar();
    http.expectOne(API).flush([gasto(1, 'Comida', 1000, '2026-11-01')]);
    expect(service.indicadores().cantidadGastos).toBe(1);
    expect(service.indicadores().totalGastado).toBe(1000);
  });

  it('debe mostrar el estado sin información cuando no hay gastos (escenario 7)', () => {
    service.cargar();
    http.expectOne(API).flush([]);
    expect(service.sinGastos()).toBeTrue();
    expect(service.indicadores().totalGastado).toBe(0);
    expect(service.indicadores().cantidadGastos).toBe(0);
    expect(service.indicadores().promedio).toBe(0);
    expect(service.porCategoria()).toEqual([]);
    expect(service.evolucionMensual().every(m => m.total === 0)).toBeTrue();
    expect(service.error()).toBeNull();
  });

  it('debe mostrar el mensaje de error de la spec cuando falla la conexión (escenario 8)', () => {
    service.cargar();
    const req = http.expectOne(API);
    req.error(new ProgressEvent('error'), { status: 0, statusText: 'Sin conexión' });
    expect(service.cargando()).toBeFalse();
    expect(service.error()).toBe(ERROR_CARGA_ESTADISTICAS);
    expect(service.gastos()).toEqual([]);
    expect(service.indicadores().totalGastado).toBe(0);
    expect(service.sinGastos()).toBeFalse();
  });

  it('debe permitir reintentar la consulta después de un error', () => {
    service.cargar();
    http.expectOne(API).error(new ProgressEvent('error'));
    expect(service.error()).toBe(ERROR_CARGA_ESTADISTICAS);

    service.cargar(true);
    const req = http.expectOne(API);
    req.flush([gasto(1, 'Comida', 1000, '2026-11-01')]);
    expect(service.error()).toBeNull();
    expect(service.gastos().length).toBe(1);
    expect(service.indicadores().totalGastado).toBe(1000);
  });

  it('debe reintentar automáticamente en la próxima visita si la carga anterior falló', () => {
    service.cargar();
    http.expectOne(API).error(new ProgressEvent('error'));
    service.cargar();
    http.expectOne(API).flush([]);
    expect(service.error()).toBeNull();
    expect(service.sinGastos()).toBeTrue();
  });
});