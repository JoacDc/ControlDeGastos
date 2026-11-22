import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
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

/** Normaliza un nombre para comparar categorías sin distinguir mayúsculas ni espacios extremos. */
export function normalizarNombreCategoria(nombre: string): string {
  return nombre.trim().toLocaleLowerCase('es');
}

/**
 * Servicio responsable de obtener y crear categorías en JSON Server.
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
   * la respuesta de la API. Se usa como respaldo si una consulta falla.
   */
  private categorias: Categoria[] = this.copiarPredeterminadas();

  constructor(private http: HttpClient) {}

  /**
   * Obtiene todas las categorías disponibles desde JSON Server.
   *
   * Si la API falla se devuelve la última lista conocida (inicialmente, las
   * cuatro categorías predeterminadas). Así el formulario de gastos sigue
   * siendo utilizable aunque el servidor no esté disponible.
   */
  obtenerCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(this.api).pipe(
      map((categorias) => this.combinarConPredeterminadas(categorias)),
      catchError(() => of(this.categorias.map((categoria) => ({ ...categoria })))),
      tap((categorias) => {
        this.categorias = categorias;
      })
    );
  }

  /**
   * Registra una nueva categoría personalizada en JSON Server.
   * El id lo genera automáticamente el servidor.
   */
  crearCategoria(categoria: CategoriaNueva): Observable<Categoria> {
    return this.http.post<Categoria>(this.api, categoria).pipe(
      map((creada) => this.normalizarCategoria(creada)),
      tap((creada) => {
        if (!this.categorias.some((existente) => existente.id === creada.id)) {
          this.categorias = [...this.categorias, creada];
        }
      })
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
