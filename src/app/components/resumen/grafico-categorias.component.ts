import { Component, computed, input, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle } from '@ionic/angular/standalone';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, TooltipItem } from 'chart.js';
import { CategoriaConsumo } from '../../models/estadisticas';

/** Paleta de colores del dashboard, en sintonía con la identidad de ControlGastos. */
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
  template: `
    <ion-card>
      <ion-card-header><ion-card-title>Gastos por categoría</ion-card-title></ion-card-header>
      <ion-card-content>
        @if (hayDatos()) {
          <div class="grafico-alto">
            <canvas baseChart type="doughnut" [data]="chartData()" [options]="opciones" (chartClick)="seleccionarSegmento($event)"></canvas>
          </div>
          <p class="muted grafico-ayuda">Tocá un segmento para ver el detalle de la categoría.</p>
          @if (seleccionada(); as categoria) {
            <div class="detalle-categoria">
              <strong>{{ categoria.categoria }}</strong>
              <span>{{ categoria.total | currency:'ARS':'symbol':'1.0-2' }}</span>
              <span>{{ categoria.porcentaje | number:'1.0-1' }}% del total</span>
            </div>
          }
        } @else {
          <p class="muted estado-vacio-grafico">No hay gastos en el período seleccionado para mostrar la distribución por categoría.</p>
        }
      </ion-card-content>
    </ion-card>
  `
})
export class GraficoCategoriasComponent {
  readonly datos = input.required<CategoriaConsumo[]>();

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

  private porcentajeDe(indice: number): number {
    return this.datos()[indice]?.porcentaje ?? 0;
  }
}