import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent,
  IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton,
  IonText, IonModal, IonSpinner, ToastController, IonIcon
} from '@ionic/angular/standalone';
import {Camera, CameraResultType, CameraSource} from '@capacitor/camera';
import { firstValueFrom } from 'rxjs';
import { GastosService } from '../services/gastos.service';
import {
  CATEGORIAS_PREDETERMINADAS,
  CategoriasService,
} from '../services/categorias.service';
import { Categoria } from '../models/categoria';
import { fechaLocalISO } from '../utils/fecha';

/**
 * Valor reservado del selector que dispara la creación de una categoría.
 * No se envía nunca como categoría del gasto.
 */
export const OPCION_NUEVA_CATEGORIA = '__agregar_nueva_categoria__';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule, NgIf, NgFor,
    IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent,
    IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton,
    IonText, IonModal, IonSpinner, IonIcon
  ],
  templateUrl: './nuevo.page.html',
})
export class NuevoPage implements OnInit {
  readonly opcionNuevaCategoria = OPCION_NUEVA_CATEGORIA;

  guardando = false;
  error = '';
  fotoTicket: string | undefined;

  /** Categorías visibles en el selector (predeterminadas + personalizadas). */
  categorias: Categoria[] = CATEGORIAS_PREDETERMINADAS.map((categoria) => ({ ...categoria }));

  modalCategoriaAbierto = false;
  guardandoCategoria = false;
  errorCategoria = '';

  /** Formulario del modal, independiente del formulario de gasto. */
  categoriaForm = this.fb.nonNullable.group({
    nombre: [''],
  });



  form = this.fb.group({
    descripcion: ['', [Validators.required, Validators.minLength(3)]],
    categoria: ['', Validators.required],
    monto: [null as number | null, [Validators.required, Validators.min(1)]],
    fecha: [fechaLocalISO(), Validators.required]
  });

  /** Última categoría real elegida, para restaurarla si el usuario cancela. */
  private categoriaAnterior = '';

  /** Evita restaurar la selección cuando el modal se cierra por una creación exitosa. */
  private conservarSeleccion = false;

  constructor(
    private fb: FormBuilder,
    private service: GastosService,
    private categoriasService: CategoriasService,
    private router: Router,
    private toast: ToastController
  ) {}

  ngOnInit(): void {

    this.cargarCategorias();
  }

  async escanearTicket(): Promise<void> {
    try {
      const foto = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera
      });

      this.fotoTicket = foto.webPath;

    } catch (error) {
      console.error('Error al tomar la fotografía:', error);
    }
  }


  private ordenarCategorias(categorias: Categoria[]): Categoria[] {
    return [...categorias].sort((a, b) => {
      if (a.name.toLowerCase() === 'otros') return 1;
      if (b.name.toLowerCase() === 'otros') return -1;
      return 0;
    });
  }

  /** Recupera las categorías de JSON Server; el servicio mantiene un respaldo local. */
  cargarCategorias(): void {
    this.categoriasService.obtenerCategorias().subscribe({
      next: (categorias) => {
        this.categorias = this.ordenarCategorias(categorias);
      }
    });
  }

  /**
   * Gestiona el selector: si se elige la opción especial se restaura la
   * categoría anterior y se abre el modal de creación.
   */
  alCambiarCategoria(evento: Event): void {
    const valor = (evento as CustomEvent<{ value?: string | null }>).detail?.value ?? '';

    if (valor === OPCION_NUEVA_CATEGORIA) {
      this.form.controls.categoria.setValue(this.categoriaAnterior);
      this.abrirModalCategoria();
      return;
    }

    this.categoriaAnterior = valor;
  }

  abrirModalCategoria(): void {
    this.categoriaForm.reset({ nombre: '' });
    this.errorCategoria = '';
    this.conservarSeleccion = false;
    this.modalCategoriaAbierto = true;
  }

  /**
   * Cierra el modal por una acción del usuario. No persiste nada y conserva
   * la categoría que estaba seleccionada antes de elegir "Agregar nueva".
   */
  cancelarNuevaCategoria(): void {
    if (this.guardandoCategoria) {
      return;
    }
    this.modalCategoriaAbierto = false;
    this.categoriaForm.reset({ nombre: '' });
    this.errorCategoria = '';
    this.form.controls.categoria.setValue(this.categoriaAnterior);
  }

  /** Se dispara también con el botón atrás o al tocar fuera del modal. */
  alCerrarModalCategoria(): void {
    if (this.conservarSeleccion) {
      this.conservarSeleccion = false;
      return;
    }
    this.cancelarNuevaCategoria();
  }


  /** Valida y persiste la nueva categoría en JSON Server. */
  async guardarCategoria(): Promise<void> {
    if (this.guardandoCategoria) {
      return;
    }

    this.errorCategoria = '';
    const nombre = this.categoriaForm.controls.nombre.value.trim();
    const errorValidacion = this.validarNombreCategoria(nombre);

    if (errorValidacion) {
      this.errorCategoria = errorValidacion;
      return;
    }

    this.guardandoCategoria = true;

    try {
      const creada = await firstValueFrom(
        this.categoriasService.crearCategoria({ name: nombre, isDefault: false })
      );

      this.guardandoCategoria = false;
      this.conservarSeleccion = true;
      this.modalCategoriaAbierto = false;
      this.categoriaForm.reset({ nombre: '' });
      this.errorCategoria = '';

      if (!this.categorias.some((categoria) => categoria.id === creada.id)) {
        this.categorias = this.ordenarCategorias([...this.categorias, creada]);
      }

      this.form.controls.categoria.setValue(creada.name);
      this.categoriaAnterior = creada.name;

      const notificacion = await this.toast.create({
        message: `Categoría "${creada.name}" creada correctamente`,
        duration: 1800,
        color: 'success'
      });
      await notificacion.present();
    } catch {
      this.guardandoCategoria = false;
      this.errorCategoria = 'No se pudo guardar la categoría en el teléfono. Intentá de nuevo.';
    }
  }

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
        this.categoriaAnterior = '';
        this.router.navigateByUrl('/gastos');
      },
      error: () => { this.guardando = false; this.error = 'No se pudo guardar. Revisá que la API esté funcionando.'; }
    });
  }

  /** Devuelve el mensaje de validación o una cadena vacía si el nombre es válido. */
  private validarNombreCategoria(nombre: string): string {
    if (!nombre) {
      return 'Ingresá el nombre de la categoría.';
    }
    if (nombre.length < 3) {
      return 'El nombre debe tener al menos 3 caracteres.';
    }
    if (this.categoriasService.existeCategoria(nombre, this.categorias)) {
      return 'Ya existe una categoría con ese nombre.';
    }
    return '';
  }



}
