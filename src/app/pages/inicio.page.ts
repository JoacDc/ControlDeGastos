import { Component, OnInit } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonSpinner, IonText, ViewWillEnter } from '@ionic/angular/standalone';
import { GastosService } from '../services/gastos.service';
import { Gasto } from '../models/gasto';

@Component({
  standalone: true,
  imports: [CurrencyPipe, NgIf, NgFor, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonList, IonItem, IonLabel, IonSpinner, IonText],
  templateUrl:'./inicio.page.html'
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