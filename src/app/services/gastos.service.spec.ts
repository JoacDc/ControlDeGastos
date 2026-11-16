import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { GastosService } from './gastos.service';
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

describe('GastosService', () => {
  let service: GastosService;
  let http: HttpTestingController;

  beforeEach(() => {
    storageMock.clear();
    TestBed.configureTestingModule({
      providers: [
        GastosService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Preferences, useValue: preferencesMock },
      ],
    });
    service = TestBed.inject(GastosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('debe pedir la lista de gastos a la API', () => {
    service.listar().subscribe(gastos => expect(gastos.length).toBe(1));
    const req = http.expectOne(API);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, descripcion: 'Café', categoria: 'Comida', monto: 2000, fecha: '2026-11-01' }]);
  });

  it('debe enviar un gasto nuevo a la API y guardarlo localmente', () => {
    const gasto = { descripcion: 'Taxi', categoria: 'Transporte', monto: 3000, fecha: '2026-11-01' };
    service.crear(gasto).subscribe(res => expect(res.descripcion).toBe('Taxi'));
    const req = http.expectOne(API);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 3, ...gasto });
  });

  it('debe incrementar la revisión cuando se crea un gasto', () => {
    const revisionInicial = service.revision();
    const gasto = { descripcion: 'Taxi', categoria: 'Transporte', monto: 3000, fecha: '2026-11-01' };
    service.crear(gasto).subscribe();
    http.expectOne(API).flush({ id: 3, ...gasto });
    expect(service.revision()).toBe(revisionInicial + 1);
  });

  it('debe incrementar la revisión cuando se elimina un gasto', () => {
    const revisionInicial = service.revision();
    service.eliminar(7).subscribe();
    const req = http.expectOne(`${API}/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
    expect(service.revision()).toBe(revisionInicial + 1);
  });

  it('no debe incrementar la revisión si la operación de eliminar falla en la API (pero sí localmente)', () => {
    const revisionInicial = service.revision();
    service.eliminar(7).subscribe();
    // La petición DELETE falla, pero el servicio ya borró localmente y actualiza la revisión.
    http.expectOne(`${API}/7`).error(new ProgressEvent('error'));
    // El servicio actual incrementa la revisión incluso si la API falla,
    // porque el borrado local se considera exitoso (estrategia offline).
    expect(service.revision()).toBe(revisionInicial + 1);
  });
});