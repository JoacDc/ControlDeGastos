import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon, IonText, IonSpinner, AlertController, IonItemSliding, IonItemOptions, IonItemOption, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trashOutline } from 'ionicons/icons';
import { GastosService } from '../services/gastos.service';
import { Gasto } from '../models/gasto';

@Component({
  standalone: true,
  imports: [CurrencyPipe, NgFor, NgIf, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon, IonText, IonSpinner, IonItemSliding, IonItemOptions, IonItemOption],
  templateUrl:'./gasto.page.html'
})
export class GastosPage implements OnInit, ViewWillEnter {
  gastos: Gasto[] = []; cargando = true; error = '';
  private peticionEnCurso = false;
  constructor(private service: GastosService, private alert: AlertController, private cdr: ChangeDetectorRef) { addIcons({ trashOutline }); }
  /**
   * ngOnInit cubre la carga inicial cuando se entra por URL directa (ahí
   * ionViewWillEnter puede no dispararse) y ionViewWillEnter refresca al
   * volver a la pestaña. El flag evita que ambos generen dos pedidos.
   */
  ngOnInit(): void { this.cargar(); }
  ionViewWillEnter(): void { this.cargar(); }
  cargar(): void {
    if (this.peticionEnCurso) { return; } // Evita pedidos duplicados por cambios rápidos de pestaña.
    this.peticionEnCurso = true;
    this.cargando = this.gastos.length === 0; this.error = '';
    this.service.listar().subscribe({
      next: d => { this.gastos = d; this.cargando = false; this.peticionEnCurso = false; },
      error: e => { this.error = e.message; this.cargando = false; this.peticionEnCurso = false; }
    });
  }
  async eliminar(g: Gasto): Promise<void> {
    const a = await this.alert.create({ header: 'Eliminar gasto', message: `¿Querés eliminar "${g.descripcion}"?`, buttons: [
      { text: 'Cancelar', role: 'cancel' },
      { text: 'Eliminar', role: 'destructive', handler: () => {
        // El handler del overlay se dispara fuera del zone de Angular: hay que repintar a mano.
        if (g.id !== undefined) this.service.eliminar(g.id).subscribe({ next: () => { this.gastos = this.gastos.filter(x => x.id !== g.id); this.cdr.detectChanges(); }, error: () => { this.error = 'No se pudo eliminar el gasto.'; this.cdr.detectChanges(); } });
      } }
    ] });
    await a.present();
  }
}