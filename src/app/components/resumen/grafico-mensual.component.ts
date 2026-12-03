import {
  Component, Injector, afterNextRender, computed, effect, inject, input, viewChild
} from '@angular/core';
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
  templateUrl: './grafico-mensual.component.html',
})
export class GraficoMensualComponent {
  readonly datos = input.required<GastoMensual[]>();

  private readonly grafico = viewChild(BaseChartDirective);
  private readonly injector = inject(Injector);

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

  /**
   * Vuelve a medir el canvas y redibuja el gráfico.
   *
   * En la app nativa (Android WebView) el canvas puede crearse mientras la
   * pestaña todavía no terminó de mostrarse y quedar con tamaño cero. Al
   * recalcular el tamaño cuando la vista ya es visible, el gráfico aparece
   * correctamente. También se invoca al cambiar los datos.
   */
  redibujar(): void {
    const chart = this.grafico()?.chart;
    if (!chart) {
      return;
    }
    chart.resize();
    chart.update('none');
  }

  constructor() {
    addIcons({ trendingUpOutline, trendingDownOutline });

    // Cuando llegan los datos se crea el canvas: se reprograma el redibujado
    // para después del render, cuando el elemento ya tiene dimensiones.
    effect(() => {
      if (!this.hayDatos()) {
        return;
      }
      afterNextRender(() => this.redibujar(), { injector: this.injector });
    });
  }
}