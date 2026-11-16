import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIf } from '@angular/common';
import { Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton, IonText, ToastController } from '@ionic/angular/standalone';
import { GastosService } from '../services/gastos.service';
import { fechaLocalISO } from '../utils/fecha';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton, IonText],
  template: `
    <ion-header><ion-toolbar><ion-title>Nuevo gasto</ion-title></ion-toolbar></ion-header>
    <ion-content><div class="page-wrap"><ion-card><ion-card-content>
      <p class="muted">Completá los datos para registrar un gasto.</p>
      <form [formGroup]="form" (ngSubmit)="guardar()">
        <ion-item><ion-label position="stacked">Descripción</ion-label><ion-input formControlName="descripcion" placeholder="Ej. Compra del súper"></ion-input></ion-item>
        <ion-text color="danger" *ngIf="form.controls.descripcion.touched && form.controls.descripcion.invalid"><small>Ingresá una descripción de al menos 3 caracteres.</small></ion-text>
        <ion-item><ion-label position="stacked">Categoría</ion-label><ion-select formControlName="categoria" placeholder="Elegí una categoría">
          <ion-select-option value="Comida">Comida</ion-select-option><ion-select-option value="Transporte">Transporte</ion-select-option><ion-select-option value="Servicios">Servicios</ion-select-option><ion-select-option value="Otros">Otros</ion-select-option>
        </ion-select></ion-item>
        <ion-text color="danger" *ngIf="form.controls.categoria.touched && form.controls.categoria.invalid"><small>Elegí una categoría.</small></ion-text>
        <ion-item><ion-label position="stacked">Monto ($)</ion-label><ion-input type="number" formControlName="monto" placeholder="0"></ion-input></ion-item>
        <ion-text color="danger" *ngIf="form.controls.monto.touched && form.controls.monto.invalid"><small>El monto debe ser mayor a cero.</small></ion-text>
        <ion-item><ion-label position="stacked">Fecha</ion-label><ion-input type="date" formControlName="fecha"></ion-input></ion-item>
        <ion-button expand="block" type="submit" class="ion-margin-top" [disabled]="guardando">Guardar gasto</ion-button>
      </form>
      <ion-text color="danger" *ngIf="error">{{error}}</ion-text>
    </ion-card-content></ion-card></div></ion-content>`
})
export class NuevoPage {
  guardando = false; error = '';
  form = this.fb.group({
    descripcion: ['', [Validators.required, Validators.minLength(3)]],
    categoria: ['', Validators.required],
    monto: [null as number | null, [Validators.required, Validators.min(1)]],
    fecha: [fechaLocalISO(), Validators.required]
  });
  constructor(private fb: FormBuilder, private service: GastosService, private router: Router, private toast: ToastController) {}
  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.guardando = true; this.error = '';
    const value = this.form.getRawValue();
    this.service.crear({ descripcion: value.descripcion!, categoria: value.categoria!, monto: Number(value.monto), fecha: value.fecha! }).subscribe({
      next: async () => {
        this.guardando = false;
        const t = await this.toast.create({ message: 'Gasto guardado correctamente', duration: 1800, color: 'success' }); await t.present();
        this.form.reset({ descripcion: '', categoria: '', monto: null, fecha: fechaLocalISO() });
        this.router.navigateByUrl('/gastos');
      },
      error: () => { this.guardando = false; this.error = 'No se pudo guardar. Revisá que la API esté funcionando.'; }
    });
  }
}