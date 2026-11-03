import { Component, OnInit } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonText, IonSpinner, ViewWillEnter } from '@ionic/angular/standalone';
import { GastosService } from '../services/gastos.service';
import { Gasto } from '../models/gasto';

@Component({
  standalone: true,
  imports: [CurrencyPipe, NgFor, NgIf, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonText, IonSpinner],
  template: `
    <ion-header><ion-toolbar><ion-title>Estadísticas</ion-title></ion-toolbar></ion-header>
    <ion-content><div class="page-wrap">
      <div *ngIf="cargando"><ion-spinner></ion-spinner> Cargando...</div><ion-text color="danger" *ngIf="error">{{error}}</ion-text>
      <ion-card><ion-card-header><ion-card-title>Total de gastos</ion-card-title></ion-card-header><ion-card-content><div class="big-number">{{total | currency:'ARS':'symbol':'1.0-0'}}</div><p>{{gastos.length}} movimientos registrados</p></ion-card-content></ion-card>
      <ion-card><ion-card-header><ion-card-title>Por categoría</ion-card-title></ion-card-header><ion-card-content>
        <ion-list><ion-item *ngFor="let item of categorias"><ion-label>{{item.nombre}} <p>{{item.cantidad}} movimiento(s)</p></ion-label><strong>{{item.total | currency:'ARS':'symbol':'1.0-0'}}</strong></ion-item></ion-list>
        <p *ngIf="categorias.length===0" class="muted">Todavía no hay datos para mostrar.</p>
      </ion-card-content></ion-card>
    </div></ion-content>`
})
export class EstadisticasPage implements OnInit, ViewWillEnter {
  gastos: Gasto[] = []; cargando = true; error = '';
  get total(): number { return this.gastos.reduce((s, g) => s + Number(g.monto), 0); }
  get categorias(): {nombre:string; total:number; cantidad:number}[] {
    const map = new Map<string, {nombre:string; total:number; cantidad:number}>();
    for (const g of this.gastos) {
      const item = map.get(g.categoria) ?? { nombre: g.categoria, total: 0, cantidad: 0 };
      item.total += Number(g.monto); item.cantidad++; map.set(g.categoria, item);
    }
    return [...map.values()].sort((a,b) => b.total-a.total);
  }
  constructor(private service: GastosService) {}
  ngOnInit(): void { this.cargar(); }
  ionViewWillEnter(): void { this.cargar(); }
  cargar(): void {
    this.cargando = this.gastos.length === 0; this.error = '';
    this.service.listar().subscribe({ next: d => { this.gastos=d; this.cargando=false; }, error: e => { this.error=e.message; this.cargando=false; } });
  }
}