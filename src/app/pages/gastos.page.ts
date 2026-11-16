import { ChangeDetectorRef, Component } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon, IonText, IonSpinner, AlertController, IonItemSliding, IonItemOptions, IonItemOption, ViewWillEnter } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trashOutline } from 'ionicons/icons';
import { GastosService } from '../services/gastos.service';
import { Gasto } from '../models/gasto';

@Component({
  standalone: true,
  imports: [CurrencyPipe, NgFor, NgIf, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon, IonText, IonSpinner, IonItemSliding, IonItemOptions, IonItemOption],
  template: `
    <ion-header><ion-toolbar><ion-title>Mis gastos</ion-title></ion-toolbar></ion-header>
    <ion-content><div class="page-wrap"><p class="muted">Deslizá un gasto hacia la izquierda para eliminarlo.</p>
      <div *ngIf="cargando"><ion-spinner></ion-spinner> Cargando gastos...</div>
      <ion-text color="danger" *ngIf="error">{{error}}</ion-text>
      <ion-list><ion-item-sliding *ngFor="let g of gastos">
        <ion-item><ion-label><h2>{{g.descripcion}}</h2><p>{{g.categoria}} · {{g.fecha}}</p></ion-label><strong>{{g.monto | currency:'ARS':'symbol':'1.0-0'}}</strong></ion-item>
        <ion-item-options side="end"><ion-item-option color="danger" (click)="eliminar(g)"><ion-icon name="trash-outline"></ion-icon> Eliminar</ion-item-option></ion-item-options>
      </ion-item-sliding></ion-list>
      <p *ngIf="!cargando && gastos.length===0" class="muted">Todavía no hay gastos registrados.</p>
    </div></ion-content>`
})
export class GastosPage implements ViewWillEnter {
  gastos: Gasto[] = []; cargando = true; error = '';
  private peticionEnCurso = false;
  constructor(private service: GastosService, private alert: AlertController, private cdr: ChangeDetectorRef) { addIcons({ trashOutline }); }
  /**
   * Único punto de carga: Ionic dispara este hook tanto en la primera visita
   * como al volver a la pestaña. Antes también se llamaba desde ngOnInit, lo
   * que generaba dos pedidos idénticos en la primera entrada.
   */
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