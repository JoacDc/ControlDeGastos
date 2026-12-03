import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, from, map, of, switchMap, tap, timeout } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { API_BASE_URL } from '../config/api.config';
import { Categoria, CategoriaNueva } from '../models/categoria';

/**
 * Categorías históricas de la aplicación. Se mantienen siempre disponibles,
 * incluso si la API no responde, para no bloquear el registro de gastos.
 */
export const CATEGORIAS_PREDETERMINADAS: readonly Categoria[] = [
  { id: '1', name: 'Comida', isDefault: true },
  { id: '2', name: 'Transporte', isDefault: true },
  { id: '3', name: 'Servicios', isDefault: true },
  { id: '4', name: 'Otros', isDefault: true },
];

/** Clave de @capacitor/preferences donde se guardan las categorías del teléfono. */
const CATEGORIAS_STORAGE_KEY = 'categorias_locales';

/**
 * Tiempo máximo que se espera a JSON Server antes de seguir trabajando con la
 * copia local. Evita que la app quede bloqueada cuando el servidor no responde.
 */
const TIEMPO_MAXIMO_API_MS = 4000;

/** Normaliza un nombre para comparar categorías sin distinguir mayúsculas ni espacios extremos. */
export function normalizarNombreCategoria(nombre: string): string {
  return nombre.trim().toLocaleLowerCase('es');
}

/**
 * Servicio responsable de obtener y crear categorías.
 *
 * Estrategia offline-first, igual que GastosService:
 * 1. Las categorías se guardan en el almacenamiento del teléfono.
 * 2. Al crear una categoría se persiste localmente y se devuelve de inmediato.
 * 3. La API (JSON Server) se usa como respaldo/sincronización opcional; si no
 *    responde, la categoría igual queda guardada en el dispositivo.
 *
 * La colección `categories` es independiente de `gastos`. Las categorías
 * predeterminadas se combinan con las personalizadas para que el selector
 * siempre muestre primero las cuatro históricas.
 */
@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly api = `${API_BASE_URL}/categories`;

  /**
   * Última lista conocida. Arranca con las predeterminadas y se reemplaza con
   * la lista local (o con la de la API la primera vez). Se usa como respaldo.
   */
  private categorias: Categoria[] = this.copiarPredeterminadas();

  constructor(private http: HttpClient) {}

  /**
   * Obtiene las categorías disponibles.
   *
   * Si ya hay categorías guardadas en el teléfono se devuelven sin esperar a
   * la API. Solo la primera vez (sin datos locales) se consulta JSON Server;
   * si falla, se devuelven las cuatro predeterminadas.
   */
  obtenerCategorias(): Observable<Categoria[]> {
    return from(this.leerCategoriasLocales()).pipe(
      switchMap((locales) => {
        if (locales.length > 0) {
          return of(this.combinarConPredeterminadas(locales));
        }

        return this.http.get<Categoria[]>(this.api).pipe(
          timeout(TIEMPO_MAXIMO_API_MS),
          map((recibidas) => this.combinarConPredeterminadas(recibidas)),
          switchMap((combinadas) =>
            from(this.guardarCategoriasLocales(combinadas)).pipe(map(() => combinadas))
          ),
          catchError(() => of(this.copiarPredeterminadas()))
        );
      }),
      tap((categorias) => {
        this.categorias = categorias;
      })
    );
  }

  /**
   * Registra una nueva categoría personalizada.
   *
   * Primero se guarda en el almacenamiento del teléfono y se devuelve la
   * categoría local. Después se intenta sincronizar con JSON Server en segundo
   * plano; si la API falla, la categoría sigue disponible en el dispositivo.
   */
  crearCategoria(categoria: CategoriaNueva): Observable<Categoria> {
    return from(this.agregarCategoriaLocal(categoria)).pipe(
      tap((local) => this.sincronizarCategoria(local, categoria))
    );
  }

  /**
   * Comprueba si ya existe una categoría con ese nombre.
   *
   * La comparación ignora mayúsculas, minúsculas y espacios al principio o al
   * final. Se puede indicar una lista concreta para validar contra lo que el
   * usuario está viendo en pantalla.
   */
  existeCategoria(nombre: string, categorias: Categoria[] = this.categorias): boolean {
    const buscado = normalizarNombreCategoria(nombre);
    if (!buscado) {
      return false;
    }
    return categorias.some(
      (categoria) => normalizarNombreCategoria(categoria.name) === buscado
    );
  }

  /** Sincroniza en segundo plano una categoría recién creada con JSON Server. */
  private sincronizarCategoria(local: Categoria, categoria: CategoriaNueva): void {
    this.http
      .post<Categoria>(this.api, categoria)
      .pipe(
        timeout(TIEMPO_MAXIMO_API_MS),
        map((creada) => this.normalizarCategoria(creada)),
        switchMap((creada) =>
          from(this.reemplazarCategoriaLocal(local.id, creada)).pipe(map(() => creada))
        ),
        catchError(() => of(local))
      )
      .subscribe();
  }

  /** Guarda una categoría nueva en el teléfono y actualiza la lista en memoria. */
  private async agregarCategoriaLocal(categoria: CategoriaNueva): Promise<Categoria> {
    const locales = await this.leerCategoriasLocales();
    const nueva: Categoria = {
      id: this.generarIdLocal(),
      name: String(categoria.name ?? '').trim(),
      isDefault: Boolean(categoria.isDefault),
    };

    const combinadas = this.combinarConPredeterminadas([...locales, nueva]);
    await this.guardarCategoriasLocales(combinadas);
    this.categorias = combinadas;

    return nueva;
  }

  /**
   * Reemplaza el id local por el id que asigna JSON Server cuando la
   * sincronización termina bien.
   */
  private async reemplazarCategoriaLocal(idLocal: string, creada: Categoria): Promise<void> {
    const locales = await this.leerCategoriasLocales();
    const actualizadas = locales.map((categoria) =>
      categoria.id === idLocal
        ? { ...creada, name: creada.name || categoria.name }
        : categoria
    );

    const combinadas = this.combinarConPredeterminadas(actualizadas);
    await this.guardarCategoriasLocales(combinadas);
    this.categorias = combinadas;
  }

  /** Lee las categorías guardadas en el teléfono. Devuelve [] si no hay datos válidos. */
  private async leerCategoriasLocales(): Promise<Categoria[]> {
    try {
      const { value } = await Preferences.get({ key: CATEGORIAS_STORAGE_KEY });
      if (!value) {
        return [];
      }

      const parsed = JSON.parse(value) as Categoria[];
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed
        .filter((categoria) => Boolean(categoria) && typeof categoria.name === 'string')
        .map((categoria) => this.normalizarCategoria(categoria));
    } catch {
      return [];
    }
  }

  private async guardarCategoriasLocales(categorias: Categoria[]): Promise<void> {
    await Preferences.set({
      key: CATEGORIAS_STORAGE_KEY,
      value: JSON.stringify(categorias),
    });
  }

  /** Id provisorio para la categoría mientras no responde JSON Server. */
  private generarIdLocal(): string {
    return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  /** Garantiza que las cuatro predeterminadas estén siempre presentes y primero. */
  private combinarConPredeterminadas(categorias: Categoria[]): Categoria[] {
    const recibidas = (Array.isArray(categorias) ? categorias : [])
      .filter((categoria) => categoria && typeof categoria.name === 'string')
      .map((categoria) => this.normalizarCategoria(categoria));

    const predeterminadas = this.copiarPredeterminadas();
    const recibidasPorNombre = new Map(
      recibidas.map((categoria) => [normalizarNombreCategoria(categoria.name), categoria])
    );

    const resultado = predeterminadas.map((predeterminada) => {
      const recibida = recibidasPorNombre.get(normalizarNombreCategoria(predeterminada.name));
      // Se conserva el id del servidor, pero el nombre canónico de la categoría
      // predeterminada ("Comida", "Transporte", etc.) y su marca isDefault.
      return recibida
        ? { ...recibida, name: predeterminada.name, isDefault: true }
        : predeterminada;
    });

    const nombresUsados = new Set(
      predeterminadas.map((categoria) => normalizarNombreCategoria(categoria.name))
    );
    const personalizadas = recibidas.filter((categoria) => {
      const clave = normalizarNombreCategoria(categoria.name);
      if (nombresUsados.has(clave)) {
        return false;
      }
      nombresUsados.add(clave);
      return true;
    });

    return [...resultado, ...personalizadas];
  }

  private normalizarCategoria(categoria: Categoria): Categoria {
    return {
      id: categoria.id === undefined || categoria.id === null ? '' : String(categoria.id),
      name: String(categoria.name ?? '').trim(),
      isDefault: Boolean(categoria.isDefault),
    };
  }

  private copiarPredeterminadas(): Categoria[] {
    return CATEGORIAS_PREDETERMINADAS.map((categoria) => ({ ...categoria }));
  }
}
