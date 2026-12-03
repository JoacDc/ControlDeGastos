import { Component, OnInit, computed, inject, viewChild } from '@angular/core';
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
  templateUrl: './resumen.page.html',
})
export class ResumenPage implements OnInit, ViewWillEnter {
  readonly resumen = inject(ResumenService);
  readonly opciones = OPCIONES_PERIODO;

  private readonly graficoCategorias = viewChild(GraficoCategoriasComponent);
  private readonly graficoMensual = viewChild(GraficoMensualComponent);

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
   * Con la pestaña ya visible se vuelve a medir el canvas de los gráficos.
   * En la app nativa el canvas puede haberse creado durante la transición de
   * la pestaña y quedar sin dimensiones; al redibujar acá se muestra bien.
   */
  ionViewDidEnter(): void {
    this.graficoCategorias()?.redibujar();
    this.graficoMensual()?.redibujar();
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