import { Component, computed, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trendingDownOutline, trendingUpOutline } from 'ionicons/icons';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, TooltipItem } from 'chart.js';
import { GastoMensual } from '../../models/estadisticas';

/**
 * Gráfico de barras con la evolución de gastos de los últimos seis meses
 * (spec 4.3). Los meses sin gastos llegan con total cero para mantener la
 * continuidad. Debajo del gráfico se identifican el mes con mayor y el mes
 * con menor gasto. Componente reutilizable: recibe los datos por entrada.
 */
@Component({
  selector: 'app-grafico-mensual',
  standalone: true,
  imports: [CurrencyPipe, BaseChartDirective, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon],
  template: `
    <ion-card>
      <ion-card-header><ion-card-title>Evolución mensual</ion-card-title></ion-card-header>
      <ion-card-content>
        @if (hayDatos()) {
          <div class="grafico-alto">
            <canvas baseChart type="bar" [data]="chartData()" [options]="opciones"></canvas>
          </div>
          <div class="resumen-mensual">
            <p>
              <ion-icon name="trending-up-outline" color="primary"></ion-icon>
              Mes con mayor gasto: <strong>{{ mesMayorGasto()?.etiqueta }}</strong>
              ({{ mesMayorGasto()?.total | currency:'ARS':'symbol':'1.0-2' }})
            </p>
            <p>
              <ion-icon name="trending-down-outline" color="medium"></ion-icon>
              Mes con menor gasto: <strong>{{ mesMenorGasto()?.etiqueta }}</strong>
              ({{ mesMenorGasto()?.total | currency:'ARS':'symbol':'1.0-2' }})
            </p>
          </div>
        } @else {
          <p class="muted estado-vacio-grafico">No hay gastos registrados en los últimos seis meses.</p>
        }
      </ion-card-content>
    </ion-card>
  `
})
export class GraficoMensualComponent {
  readonly datos = input.required<GastoMensual[]>();

  private readonly formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  private readonly formatoEje = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

  /** Hay información para graficar cuando al menos un mes registra gastos. */
  readonly hayDatos = computed(() => this.datos().some(item => item.total > 0));

  readonly chartData = computed<ChartData<'bar'>>(() => ({
    labels: this.datos().map(item => item.etiqueta),
    datasets: [{
      label: 'Gastos',
      data: this.datos().map(item => item.total),
      backgroundColor: '#2563eb',
      borderRadius: 6,
      maxBarThickness: 44
    }]
  }));

  readonly opciones: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item: TooltipItem<'bar'>) => ` ${this.formatoMoneda.format(item.parsed.y ?? 0)}`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { callback: valor => `$${this.formatoEje.format(Number(valor))}` }
      },
      x: { grid: { display: false } }
    }
  };

  readonly mesMayorGasto = computed<GastoMensual | null>(() => {
    const datos = this.datos();
    return datos.length === 0 ? null : datos.reduce((mayor, item) => (item.total > mayor.total ? item : mayor));
  });

  readonly mesMenorGasto = computed<GastoMensual | null>(() => {
    const datos = this.datos();
    return datos.length === 0 ? null : datos.reduce((menor, item) => (item.total < menor.total ? item : menor));
  });

  constructor() {
    addIcons({ trendingUpOutline, trendingDownOutline });
  }
}