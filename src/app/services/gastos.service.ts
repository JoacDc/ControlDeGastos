import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, from, map, of, switchMap, tap } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { Gasto } from '../models/gasto';
import { API_BASE_URL } from '../config/api.config';

const GASTOS_STORAGE_KEY = 'gastos_locales';

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly api = `${API_BASE_URL}/gastos`;
  private readonly _revision = signal(0);
  readonly revision = this._revision.asReadonly();

  constructor(private http: HttpClient) {}

  // --- Utilidades de almacenamiento local ---
  private async leerGastosLocales(): Promise<Gasto[]> {
    const { value } = await Preferences.get({ key: GASTOS_STORAGE_KEY });
    return value ? JSON.parse(value) : [];
  }

  private async guardarGastosLocales(gastos: Gasto[]): Promise<void> {
    await Preferences.set({
      key: GASTOS_STORAGE_KEY,
      value: JSON.stringify(gastos),
    });
  }

  // --- Métodos públicos ---

 listar(): Observable<Gasto[]> {
  return from(this.leerGastosLocales()).pipe(
    switchMap((gastosLocales) => {
      // Si hay datos locales, los devolvemos inmediatamente (offline-first)
      if (gastosLocales.length > 0) {
        return of(gastosLocales);
      }
      // Si no hay datos locales, intentamos la API (para la primera carga)
      return this.http.get<Gasto[]>(this.api).pipe(
        tap(async (gastosDeApi) => {
          await this.guardarGastosLocales(gastosDeApi);
        }),
        catchError(() => {
          // Si la API falla y no hay datos locales, devolvemos array vacío
          // para que la UI muestre "No hay gastos" en lugar de un error.
          return of([]);
        })
      );
    })
  );
}

  crear(gasto: Gasto): Observable<Gasto> {
    return from(this.agregarGastoLocal(gasto)).pipe(
      switchMap(() => {
        return this.http.post<Gasto>(this.api, gasto).pipe(
          tap(async (gastoCreado) => {
            const locales = await this.leerGastosLocales();
            const actualizados = locales.map(g =>
              g.id === gasto.id ? { ...g, ...gastoCreado } : g
            );
            await this.guardarGastosLocales(actualizados);
            this._revision.update(v => v + 1);
          }),
          catchError(() => {
            // Si la API falla, el gasto ya está guardado localmente
            this._revision.update(v => v + 1);
            return of(gasto);
          })
        );
      })
    );
  }

  private async agregarGastoLocal(gasto: Gasto): Promise<void> {
    const locales = await this.leerGastosLocales();
    const nuevoGasto = { ...gasto, id: gasto.id || Date.now() };
    locales.unshift(nuevoGasto);
    await this.guardarGastosLocales(locales);
  }

  eliminar(id: number): Observable<void> {
    return from(this.eliminarGastoLocal(id)).pipe(
      switchMap(() => {
        return this.http.delete<void>(`${this.api}/${id}`).pipe(
          tap(() => this._revision.update(v => v + 1)),
          catchError(() => {
            // Si la API falla, el gasto ya se borró localmente
            this._revision.update(v => v + 1);
            return of(undefined);
          })
        );
      })
    );
  }

  private async eliminarGastoLocal(id: number): Promise<void> {
    const locales = await this.leerGastosLocales();
    const filtrados = locales.filter(g => g.id !== id);
    await this.guardarGastosLocales(filtrados);
  }
}