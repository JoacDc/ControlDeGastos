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
  template: `
    <div class="tarjetas">
      <ion-card class="tarjeta-indicador">
        <ion-card-content>
          <p class="indicador-titulo">Total gastado</p>
          <div class="indicador-valor">{{ indicadores().totalGastado | currency:'ARS':'symbol':'1.0-2' }}</div>
          <p class="indicador-detalle">en el período seleccionado</p>
        </ion-card-content>
      </ion-card>
      <ion-card class="tarjeta-indicador">
        <ion-card-content>
          <p class="indicador-titulo">Cantidad de gastos</p>
          <div class="indicador-valor">{{ indicadores().cantidadGastos }}</div>
          <p class="indicador-detalle">movimientos registrados</p>
        </ion-card-content>
      </ion-card>
      <ion-card class="tarjeta-indicador">
        <ion-card-content>
          <p class="indicador-titulo">Promedio</p>
          <div class="indicador-valor">{{ indicadores().promedio | currency:'ARS':'symbol':'1.0-2' }}</div>
          <p class="indicador-detalle">por gasto registrado</p>
        </ion-card-content>
      </ion-card>
      <ion-card class="tarjeta-indicador">
        <ion-card-content>
          <p class="indicador-titulo">Categoría de mayor consumo</p>
          @if (indicadores().categoriaMayorConsumo; as mayor) {
            <div class="indicador-valor indicador-categoria">{{ mayor.categoria }}</div>
            <p class="indicador-detalle">{{ mayor.total | currency:'ARS':'symbol':'1.0-2' }}</p>
          } @else {
            <div class="indicador-valor indicador-categoria">—</div>
            <p class="indicador-detalle">Sin gastos en el período</p>
          }
        </ion-card-content>
      </ion-card>
    </div>
  `
})
export class TarjetasEstadisticasComponent {
  readonly indicadores = input.required<IndicadoresGenerales>();
}