import { Component, OnInit, computed, inject } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent,
  IonHeader, IonIcon, IonItem, IonLabel, IonList, IonSegment, IonSegmentButton,
  IonSpinner, IonTitle, IonToolbar, ViewWillEnter
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cloudOfflineOutline } from 'ionicons/icons';
import { OPCIONES_PERIODO, PeriodoFiltro } from '../models/estadisticas';
import { ResumenService } from '../services/resumen.service';
import { TarjetasEstadisticasComponent } from '../components/resumen/tarjetas-estadisticas.component';
import { ComparacionGastosComponent } from '../components/resumen/comparacion-gastos.component';
import { GraficoCategoriasComponent } from '../components/resumen/grafico-categorias.component';
import { GraficoMensualComponent } from '../components/resumen/grafico-mensual.component';

/**
 * Pestaña Resumen: dashboard de estadísticas y resúmenes de gastos.
 * Toda la información estadística vive en esta pestaña; no se agregan nuevas
 * pestañas a la navegación (spec 3). La página solo orquesta: delega el estado
 * en ResumenService y los cálculos en EstadisticasService, y muestra los
 * componentes visuales reutilizables en el orden definido por la spec.
 */
@Component({
  selector: 'app-resumen',
  standalone: true,
  imports: [
    CurrencyPipe, DecimalPipe,
    IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent,
    IonHeader, IonIcon, IonItem, IonLabel, IonList, IonSegment, IonSegmentButton,
    IonSpinner, IonTitle, IonToolbar,
    TarjetasEstadisticasComponent, ComparacionGastosComponent,
    GraficoCategoriasComponent, GraficoMensualComponent
  ],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Resumen de gastos</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page-wrap">
        <ion-segment class="selector-periodo" [value]="resumen.periodo()" (ionChange)="cambiarPeriodo($event)" aria-label="Selector de período">
          @for (opcion of opciones; track opcion.valor) {
            <ion-segment-button [value]="opcion.valor"><ion-label>{{ opcion.etiqueta }}</ion-label></ion-segment-button>
          }
        </ion-segment>

        @if (resumen.cargando()) {
          <div class="estado-panel">
            <ion-spinner name="crescent"></ion-spinner>
            <p class="muted">Cargando estadísticas...</p>
          </div>
        } @else {
          @if (resumen.error(); as error) {
            <div class="estado-panel">
              <ion-icon name="cloud-offline-outline" color="danger" class="estado-icono"></ion-icon>
              <p>{{ error }}</p>
              <ion-button (click)="reintentar()">Reintentar</ion-button>
            </div>
          } @else {
            @if (resumen.sinGastos()) {
              <p class="aviso-vacio">Todavía no tenés gastos registrados para generar estadísticas.</p>
            }

            <app-tarjetas-estadisticas [indicadores]="resumen.indicadores()"></app-tarjetas-estadisticas>

            <app-comparacion-gastos [comparacion]="resumen.comparacion()" [periodo]="resumen.periodo()"></app-comparacion-gastos>

            <app-grafico-categorias [datos]="resumen.porCategoria()"></app-grafico-categorias>

            <app-grafico-mensual [datos]="resumen.evolucionMensual()"></app-grafico-mensual>

            <ion-card>
              <ion-card-header><ion-card-title>Categorías de mayor consumo</ion-card-title></ion-card-header>
              <ion-card-content>
                @if (topCategorias().length > 0) {
                  <ion-list lines="none">
                    @for (categoria of topCategorias(); track categoria.categoria; let indice = $index) {
                      <ion-item class="item-categoria">
                        <ion-label>
                          <h2>{{ indice + 1 }}. {{ categoria.categoria }}</h2>
                          <p>{{ categoria.cantidad }} gasto(s) · {{ categoria.porcentaje | number:'1.0-1' }}% del total</p>
                        </ion-label>
                        <strong>{{ categoria.total | currency:'ARS':'symbol':'1.0-2' }}</strong>
                      </ion-item>
                    }
                  </ion-list>
                } @else {
                  <p class="muted">Sin datos en el período seleccionado.</p>
                }
              </ion-card-content>
            </ion-card>
          }
        }
      </div>
    </ion-content>
  `
})
export class ResumenPage implements OnInit, ViewWillEnter {
  readonly resumen = inject(ResumenService);
  readonly opciones = OPCIONES_PERIODO;

  /** Información complementaria: las tres categorías de mayor consumo del período. */
  readonly topCategorias = computed(() => this.resumen.porCategoria().slice(0, 3));

  constructor() {
    addIcons({ cloudOfflineOutline });
  }

  /**
   * Al entrar a la pestaña se asegura de tener datos vigentes: consulta la API
   * solo si nunca se cargaron, si hubo altas/bajas de gastos o si se reintenta
   * tras un error (escenarios 5 y 6 de la spec).
   */
  ionViewWillEnter(): void {
    this.resumen.cargar();
  }

  /**
   * Respaldo para la primera navegación directa a la pestaña: en ese caso el
   * hook ionViewWillEnter puede no dispararse. ResumenService evita duplicar
   * la consulta si ya hay una en curso.
   */
  ngOnInit(): void {
    this.resumen.cargar();
  }

  cambiarPeriodo(evento: Event): void {
    const valor: unknown = (evento as CustomEvent).detail?.value;
    if (this.esPeriodoValido(valor)) {
      this.resumen.cambiarPeriodo(valor);
    }
  }

  reintentar(): void {
    this.resumen.cargar(true);
  }

  private esPeriodoValido(valor: unknown): valor is PeriodoFiltro {
    return OPCIONES_PERIODO.some(opcion => opcion.valor === valor);
  }
}