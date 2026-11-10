import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { GastosService } from './gastos.service';

describe('GastosService', () => {
  let service: GastosService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [GastosService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(GastosService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('debe pedir la lista de gastos a la API', () => {
    service.listar().subscribe(gastos => expect(gastos.length).toBe(1));
    const req = http.expectOne('http://localhost:3000/gastos');
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, descripcion: 'Café', categoria: 'Comida', monto: 2000, fecha: '2026-11-01' }]);
  });
  it('debe enviar un gasto nuevo a la API', () => {
    const gasto = { descripcion: 'Taxi', categoria: 'Transporte', monto: 3000, fecha: '2026-11-01' };
    service.crear(gasto).subscribe(res => expect(res.descripcion).toBe('Taxi'));
    const req = http.expectOne('http://localhost:3000/gastos');
    expect(req.request.method).toBe('POST');
    req.flush({ id: 3, ...gasto });
  });
  it('debe incrementar la revisión cuando se crea un gasto', () => {
    const revisionInicial = service.revision();
    const gasto = { descripcion: 'Taxi', categoria: 'Transporte', monto: 3000, fecha: '2026-11-01' };
    service.crear(gasto).subscribe();
    http.expectOne('http://localhost:3000/gastos').flush({ id: 3, ...gasto });
    expect(service.revision()).toBe(revisionInicial + 1);
  });
  it('debe incrementar la revisión cuando se elimina un gasto', () => {
    const revisionInicial = service.revision();
    service.eliminar(7).subscribe();
    const req = http.expectOne('http://localhost:3000/gastos/7');
    expect(req.request.method).toBe('DELETE');
    req.flush({});
    expect(service.revision()).toBe(revisionInicial + 1);
  });
  it('no debe incrementar la revisión si la operación falla', () => {
    const revisionInicial = service.revision();
    service.eliminar(7).subscribe({ error: () => {} });
    http.expectOne('http://localhost:3000/gastos/7').error(new ProgressEvent('error'));
    expect(service.revision()).toBe(revisionInicial);
  });
});