import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Gasto } from '../models/gasto';

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly api = 'http://localhost:3000/gastos';
  constructor(private http: HttpClient) {}

  listar(): Observable<Gasto[]> {
    return this.http.get<Gasto[]>(this.api).pipe(
      catchError(error => throwError(() => new Error('No se pudieron cargar los gastos. Revisá que la API esté funcionando.')))
    );
  }
  crear(gasto: Gasto): Observable<Gasto> {
    return this.http.post<Gasto>(this.api, gasto);
  }
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}