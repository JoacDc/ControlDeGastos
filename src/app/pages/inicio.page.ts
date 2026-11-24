import { Component, OnInit } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonSpinner, IonText, ViewWillEnter } from '@ionic/angular/standalone';
import { GastosService } from '../services/gastos.service';
import { Gasto } from '../models/gasto';

@Component({
  standalone: true,
  imports: [CurrencyPipe, NgIf, NgFor, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonSpinner, IonText],
  template: `
    <ion-header><ion-toolbar><ion-title>ControlGastos</ion-title></ion-toolbar></ion-header>
    <ion-content><div class="page-wrap">
      <h2>¡Hola! 👋</h2><p class="muted">Este es el resumen de tus gastos.</p>
      <ion-card><ion-card-header><ion-card-title>Total registrado</ion-card-title></ion-card-header>
        <ion-card-content><div class="big-number">{{ total | currency:'ARS':'symbol':'1.0-0' }}</div><p class="muted">Entre todos tus gastos</p></ion-card-content>
      </ion-card>
      <h3>Últimos gastos</h3>
      <div *ngIf="cargando"><ion-spinner></ion-spinner> Cargando...</div>
      <ion-text color="danger" *ngIf="error">{{ error }}</ion-text>
      <ion-list><ion-item *ngFor="let g of gastos.slice(-3).reverse()"><ion-label><h2>{{g.descripcion}}</h2><p>{{g.categoria}} · {{g.fecha}}</p></ion-label><strong>{{g.monto | currency:'ARS':'symbol':'1.0-0'}}</strong></ion-item></ion-list>
    </div></ion-content>`
})
export class InicioPage implements OnInit, ViewWillEnter {
  gastos: Gasto[] = []; cargando = true; error = '';
  private peticionEnCurso = false;
  get total(): number { return this.gastos.reduce((s, g) => s + Number(g.monto), 0); }
  constructor(private service: GastosService) {}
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
      next: data => { this.gastos = data; this.cargando = false; this.peticionEnCurso = false; },
      error: e => { this.error = e.message; this.cargando = false; this.peticionEnCurso = false; }
    });
  }
}