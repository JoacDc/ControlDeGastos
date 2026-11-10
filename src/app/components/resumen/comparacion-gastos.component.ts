import { Component, computed, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { removeOutline, trendingDownOutline, trendingUpOutline } from 'ionicons/icons';
import {
  ComparacionPeriodos,
  ETIQUETAS_PERIODO_ANTERIOR,
  OPCIONES_PERIODO,
  PeriodoFiltro
} from '../../models/estadisticas';

/**
 * Sección de comparación entre el período seleccionado y el período anterior
 * de igual duración (spec 4.4). Muestra totales, diferencia y variación
 * porcentual, e indica visualmente si los gastos aumentaron o disminuyeron.
 * Cuando el período anterior no tiene gastos se informa sin dividir por cero.
 * Componente reutilizable: recibe los datos por propiedades de entrada.
 */
@Component({
  selector: 'app-comparacion-gastos',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon],
  template: `
    <ion-card>
      <ion-card-header><ion-card-title>Comparación de períodos</ion-card-title></ion-card-header>
      <ion-card-content>
        <div class="comparacion-totales">
          <div>
            <p class="muted">{{ etiquetaActual() }}</p>
            <div class="comparacion-total">{{ comparacion().totalActual | currency:'ARS':'symbol':'1.0-2' }}</div>
          </div>
          <div>
            <p class="muted">{{ etiquetaAnterior() }}</p>
            <div class="comparacion-total">{{ comparacion().totalAnterior | currency:'ARS':'symbol':'1.0-2' }}</div>
          </div>
        </div>
        <p class="comparacion-diferencia">
          Diferencia: <strong>{{ comparacion().diferencia | currency:'ARS':'symbol':'1.0-2' }}</strong>
        </p>
        @if (comparacion().periodoAnteriorVacio) {
          <p class="muted comparacion-aviso">
            El período anterior no registra gastos, por lo que no es posible calcular la variación porcentual.
          </p>
        } @else {
          <div class="comparacion-variacion" [class.aumento]="aumento()" [class.disminucion]="disminucion()">
            <ion-icon [name]="icono()"></ion-icon>
            <span>{{ mensaje() }} {{ comparacion().variacionPorcentual | number:'1.0-1' }}% respecto del período anterior.</span>
          </div>
        }
      </ion-card-content>
    </ion-card>
  `
})
export class ComparacionGastosComponent {
  readonly comparacion = input.required<ComparacionPeriodos>();
  readonly periodo = input.required<PeriodoFiltro>();

  readonly etiquetaActual = computed(() =>
    OPCIONES_PERIODO.find(opcion => opcion.valor === this.periodo())?.etiqueta ?? 'Período actual'
  );
  readonly etiquetaAnterior = computed(() => ETIQUETAS_PERIODO_ANTERIOR[this.periodo()]);

  readonly aumento = computed(() => this.comparacion().diferencia > 0);
  readonly disminucion = computed(() => this.comparacion().diferencia < 0);

  readonly icono = computed(() => {
    if (this.aumento()) {
      return 'trending-up-outline';
    }
    return this.disminucion() ? 'trending-down-outline' : 'remove-outline';
  });

  readonly mensaje = computed(() => {
    if (this.aumento()) {
      return 'Los gastos aumentaron';
    }
    return this.disminucion() ? 'Los gastos disminuyeron' : 'Los gastos se mantuvieron sin cambios:';
  });

  constructor() {
    addIcons({ trendingUpOutline, trendingDownOutline, removeOutline });
  }
}