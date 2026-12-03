import {
  Component, Injector, afterNextRender, computed, effect, inject, input, signal, viewChild
} from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { removeOutline, trendingDownOutline, trendingUpOutline } from 'ionicons/icons';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, TooltipItem } from 'chart.js';
import { CategoriaConsumo } from '../../models/estadisticas';

/** Paleta de colores del dashboard, en sintonía con la identidad de Control Financiero. */
const PALETA = ['#2563eb', '#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#64748b'];

/**
 * Gráfico circular (Doughnut) de gastos por categoría (spec 4.2).
 * Las categorías provienen de los datos recibidos: no hay categorías fijas.
 * Al seleccionar un segmento se muestra nombre, importe total y porcentaje.
 * Componente reutilizable: recibe los datos por una propiedad de entrada y
 * el gráfico se actualiza cuando cambian.
 */
@Component({
  selector: 'app-grafico-categorias',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, BaseChartDirective, IonCard, IonCardContent, IonCardHeader, IonCardTitle],
  templateUrl: './grafico-categorias.component.html'
})
export class GraficoCategoriasComponent {
  readonly datos = input.required<CategoriaConsumo[]>();

  private readonly grafico = viewChild(BaseChartDirective);
  private readonly injector = inject(Injector);
  private readonly categoriaSeleccionada = signal<string | null>(null);
  private readonly formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  readonly hayDatos = computed(() => this.datos().length > 0);

  readonly chartData = computed<ChartData<'doughnut'>>(() => ({
    labels: this.datos().map(item => item.categoria),
    datasets: [{
      data: this.datos().map(item => item.total),
      backgroundColor: this.datos().map((_, indice) => PALETA[indice % PALETA.length]),
      borderColor: '#ffffff',
      borderWidth: 2
    }]
  }));

  readonly opciones: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } },
      tooltip: {
        callbacks: {
          label: (item: TooltipItem<'doughnut'>) =>
            ` ${item.label}: ${this.formatoMoneda.format(item.parsed)} (${this.porcentajeDe(item.dataIndex).toFixed(1)}%)`
        }
      }
    }
  };

  /** Categoría seleccionada actualmente; se descarta si deja de existir en los datos. */
  readonly seleccionada = computed(() => {
    const nombre = this.categoriaSeleccionada();
    return nombre === null ? null : this.datos().find(item => item.categoria === nombre) ?? null;
  });

  seleccionarSegmento(evento: { active?: object[] }): void {
    const activos = evento.active ?? [];
    if (activos.length === 0) {
      return;
    }
    const indice = (activos[0] as { index: number }).index;
    const categoria = this.datos()[indice];
    if (categoria) {
      this.categoriaSeleccionada.set(categoria.categoria);
    }
  }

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
    addIcons({ trendingUpOutline, trendingDownOutline, removeOutline });

    // Cuando llegan los datos se crea el canvas: se reprograma el redibujado
    // para después del render, cuando el elemento ya tiene dimensiones.
    effect(() => {
      if (this.datos().length === 0) {
        return;
      }
      afterNextRender(() => this.redibujar(), { injector: this.injector });
    });
  }

  private porcentajeDe(indice: number): number {
    return this.datos()[indice]?.porcentaje ?? 0;
  }
}