import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { Gasto } from '../models/gasto';

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly api = 'http://localhost:3000/gastos';

  private readonly _revision = signal(0);
  /**
   * Se incrementa cuando se crea o elimina un gasto correctamente.
   * Permite a otras vistas (por ejemplo el dashboard de Resumen) saber si
   * deben volver a consultar la API, evitando pedidos innecesarios (spec 8).
   */
  readonly revision = this._revision.asReadonly();

  constructor(private http: HttpClient) {}

  listar(): Observable<Gasto[]> {
    return this.http.get<Gasto[]>(this.api).pipe(
      catchError(error => throwError(() => new Error('No se pudieron cargar los gastos. Revisá que la API esté funcionando.')))
    );
  }
  crear(gasto: Gasto): Observable<Gasto> {
    return this.http.post<Gasto>(this.api, gasto).pipe(
      tap(() => this._revision.update(valor => valor + 1))
    );
  }
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`).pipe(
      tap(() => this._revision.update(valor => valor + 1))
    );
  }
}