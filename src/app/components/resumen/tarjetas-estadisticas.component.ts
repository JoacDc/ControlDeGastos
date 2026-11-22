import { Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { IonCard, IonCardContent } from '@ionic/angular/standalone';
import { IndicadoresGenerales } from '../../models/estadisticas';

/**
 * Tarjetas con los indicadores generales del período (spec 4.1):
 * total gastado, cantidad de gastos, promedio y categoría de mayor consumo.
 * Componente reutilizable: recibe los datos por una propiedad de entrada.
 */
@Component({
  selector: 'app-tarjetas-estadisticas',
  standalone: true,
  imports: [CurrencyPipe, IonCard, IonCardContent],
  templateUrl: './tarjetas-estadisticas.component.html',
})
export class TarjetasEstadisticasComponent {
  readonly indicadores = input.required<IndicadoresGenerales>();
}