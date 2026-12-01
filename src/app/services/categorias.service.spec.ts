import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { API_BASE_URL } from '../config/api.config';
import { Categoria } from '../models/categoria';
import { CATEGORIAS_PREDETERMINADAS, CategoriasService } from './categorias.service';

const API = `${API_BASE_URL}/categories`;
const STORAGE_KEY = 'categorias_locales';
const STORAGE_PREFIX = 'CapacitorStorage.';

/** Deja correr las promesas internas antes de comprobar las peticiones HTTP. */
const esperarMicrotareas = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

describe('CategoriasService', () => {
  let service: CategoriasService;
  let http: HttpTestingController;

  const leerGuardadas = (): Categoria[] =>
    JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + STORAGE_KEY) ?? '[]') as Categoria[];

  beforeEach(async () => {
    window.localStorage.clear();
    // Fuerza la carga de la implementación web de Preferences (import dinámico)
    // para que los tests no dependan del tiempo de carga del plugin.
    await Preferences.get({ key: '__warmup__' });

    TestBed.configureTestingModule({
      providers: [
        CategoriasService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CategoriasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la API y guarda las categorías cuando no hay datos locales', async () => {
    const promesa = firstValueFrom(service.obtenerCategorias());
    await esperarMicrotareas();

    const req = http.expectOne(API);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: '5', name: 'Salud', isDefault: false }]);

    const resultado = await promesa;
    expect(resultado.some((categoria) => categoria.name === 'Salud')).toBeTrue();
    expect(leerGuardadas().some((categoria) => categoria.name === 'Salud')).toBeTrue();
    expect(resultado.slice(0, 4).map((categoria) => categoria.name)).toEqual(
      CATEGORIAS_PREDETERMINADAS.map((categoria) => categoria.name)
    );
  });

  it('usa las categorías guardadas en el teléfono sin llamar a la API', async () => {
    window.localStorage.setItem(
      STORAGE_PREFIX + STORAGE_KEY,
      JSON.stringify([{ id: 'local-1', name: 'Salud', isDefault: false }])
    );

    const resultado = await firstValueFrom(service.obtenerCategorias());

    http.expectNone(API);
    expect(resultado.some((categoria) => categoria.name === 'Salud')).toBeTrue();
  });

  it('crea la categoría localmente aunque la API falle', async () => {
    const creada = await firstValueFrom(
      service.crearCategoria({ name: 'Salud', isDefault: false })
    );

    expect(creada.name).toBe('Salud');
    expect(creada.id.startsWith('local-')).toBeTrue();
    expect(leerGuardadas().some((categoria) => categoria.name === 'Salud')).toBeTrue();

    const req = http.expectOne(API);
    expect(req.request.method).toBe('POST');
    req.error(new ProgressEvent('error'));
    await esperarMicrotareas();

    expect(leerGuardadas().some((categoria) => categoria.name === 'Salud')).toBeTrue();
  });

  it('reemplaza el id local por el id de la API cuando la sincronización funciona', async () => {
    await firstValueFrom(service.crearCategoria({ name: 'Salud', isDefault: false }));

    const req = http.expectOne(API);
    req.flush({ id: 'server-5', name: 'Salud', isDefault: false });
    await esperarMicrotareas();

    const guardada = leerGuardadas().find((categoria) => categoria.name === 'Salud');
    expect(guardada?.id).toBe('server-5');
  });

  it('detecta nombres duplicados sin distinguir mayúsculas ni espacios', () => {
    const categorias: Categoria[] = [
      { id: '1', name: 'Comida', isDefault: true },
      { id: '5', name: 'Salud', isDefault: false },
    ];

    expect(service.existeCategoria('  salud ', categorias)).toBeTrue();
    expect(service.existeCategoria('Otra', categorias)).toBeFalse();
  });
});
