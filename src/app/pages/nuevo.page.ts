import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent,
  IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton,
  IonText, IonModal, IonSpinner, ToastController, IonIcon
} from '@ionic/angular/standalone';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { addIcons } from 'ionicons';
import { addCircleOutline, cameraOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';
import { GastosService } from '../services/gastos.service';
import {
  CATEGORIAS_PREDETERMINADAS,
  CategoriasService,
} from '../services/categorias.service';
import { Categoria } from '../models/categoria';
import { fechaLocalISO } from '../utils/fecha';
import { CapacitorPluginMlKitTextRecognition } from "@pantrist/capacitor-plugin-ml-kit-text-recognition";
import { TicketOcrService } from "../services/ticket_ocr.service";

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
  textoTicket = '';
  procesadorOCR = false;
  errorEscaneo = '';
  categoriaSugerida = '';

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
    private toast: ToastController,
    private ticketOcrService: TicketOcrService,
  ) {
    addIcons({ cameraOutline, addCircleOutline });
  }

  ngOnInit(): void {
    this.cargarCategorias();
  }

  async escanearTicket(): Promise<void> {
    // Evita abrir la cámara dos veces si se toca el botón repetidamente.
    if (this.procesadorOCR) {
      return;
    }

    // El reconocimiento de texto (ML Kit) solo existe en Android/iOS.
    if (!Capacitor.isNativePlatform()) {
      this.textoTicket = '';
      this.errorEscaneo = 'El escaneo de tickets está disponible solo en la app del teléfono.';
      return;
    }

    this.procesadorOCR = true;
    this.textoTicket = '';
    this.errorEscaneo = '';

    try {
      const foto = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera
      });

      if (!foto.base64String) {
        throw new Error('No se pudo obtener la imagen');
      }

      const resultado = await CapacitorPluginMlKitTextRecognition.detectText({
        base64Image: foto.base64String,
        rotation: 0
      });

      this.textoTicket = (resultado?.text ?? '').trim();

      if (!this.textoTicket) {
        this.errorEscaneo = 'No se pudo reconocer el texto. Tomá otra imagen.';
      }

      const ticket = this.ticketOcrService.analizar(this.textoTicket);

      this.form.patchValue({
        descripcion: ticket.descripcion,
        monto: ticket.monto,
        fecha: ticket.fecha ?? this.form.controls.fecha.value
      });

// Guarda la categoría sugerida.
      this.categoriaSugerida = ticket.categoriaSugerida;

// Busca si la categoría sugerida existe en el selector.
      const categoriaExistente = this.categorias.find(
          categoria => categoria.name.toLowerCase() === ticket.categoriaSugerida.toLowerCase()
      );

      if (categoriaExistente) {
        this.form.controls.categoria.setValue(categoriaExistente.name);
        this.categoriaAnterior = categoriaExistente.name;
      }

    } catch (error) {
      // Cerrar la cámara sin sacar la foto no es un error para el usuario.
      if (this.esCancelacionDeCamara(error)) {
        return;
      }

      console.error('Error al escanear el ticket:', error);
      this.errorEscaneo = this.esErrorDePermiso(error)
        ? 'Necesitás dar permiso de cámara para escanear tickets.'
        : 'Ocurrió un error al procesar el ticket.';
    } finally {
      this.procesadorOCR = false;
    }
  }

  /** Indica si el error corresponde a que el usuario cerró la cámara. */
  private esCancelacionDeCamara(error: unknown): boolean {
    return /cancell?ed|cancelad/i.test(this.mensajeDeError(error));
  }

  /** Indica si el error corresponde a permisos de cámara denegados. */
  private esErrorDePermiso(error: unknown): boolean {
    return /permission|permiso|denied|denegad/i.test(this.mensajeDeError(error));
  }

  private mensajeDeError(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    const mensaje = (error as { message?: unknown } | null)?.message;
    return typeof mensaje === 'string' ? mensaje : '';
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
    // Recuerda la categoría visible para restaurarla si se cancela el modal,
    // tanto si se abrió desde el selector como desde el botón.
    const actual = this.form.controls.categoria.value;
    if (actual && actual !== OPCION_NUEVA_CATEGORIA) {
      this.categoriaAnterior = actual;
    }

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

    let creada: Categoria;
    try {
      creada = await firstValueFrom(
        this.categoriasService.crearCategoria({ name: nombre, isDefault: false })
      );
    } catch {
      this.guardandoCategoria = false;
      this.errorCategoria = 'No se pudo guardar la categoría en el teléfono. Intentá de nuevo.';
      return;
    }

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

    // La categoría ya quedó guardada: un fallo al mostrar el aviso no debe
    // hacer creer al usuario que la operación no se completó.
    try {
      const notificacion = await this.toast.create({
        message: `Categoría "${creada.name}" creada correctamente`,
        duration: 1800,
        color: 'success'
      });
      await notificacion.present();
    } catch {
      // Sin acción: el guardado fue exitoso.
    }
  }


  guardar(): void {
    // Evita guardar dos veces si se envía con Enter mientras se procesa.
    if (this.guardando) {
      return;
    }

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.guardando = true;
    this.error = '';
    const value = this.form.getRawValue();
    console.log('GASTO QUE SE VA A GUARDAR:', {
      descripcion: value.descripcion,
      categoria: value.categoria,
      monto: value.monto,
      fecha: value.fecha
    });
    this.service.crear({
      descripcion: value.descripcion!,
      categoria: value.categoria!,
      monto: Number(value.monto),
      fecha: value.fecha!
    }).subscribe({
      next: async () => {
        this.guardando = false;
        this.limpiarFormulario();

        // Un fallo al mostrar el aviso no debe impedir volver a la lista.
        try {
          const t = await this.toast.create({ message: 'Gasto guardado correctamente', duration: 1800, color: 'success' });
          await t.present();
        } catch {
          // Sin acción: el gasto ya fue guardado.
        }

        await this.router.navigateByUrl('/gastos');
      },
      error: () => {
        this.guardando = false;
        this.error = 'No se pudo guardar el gasto. Intentá de nuevo.';
      }
    });
  }

  /**
   * Deja limpio el formulario de gasto para poder cargar otro registro.
   * Incluye los datos que se completaron al escanear un ticket y los mensajes
   * de error, además de los campos del formulario reactivo.
   */
  private limpiarFormulario(): void {
    this.form.reset({ descripcion: '', categoria: '', monto: null, fecha: fechaLocalISO() });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.categoriaAnterior = '';
    this.error = '';
    this.textoTicket = '';
    this.errorEscaneo = '';
    this.categoriaSugerida = '';
    this.conservarSeleccion = false;
  }

  /** Devuelve el mensaje de validación o una cadena vacía si el nombre es válido. */
  private validarNombreCategoria(nombre: string): string {
    if (!nombre) {
      return 'Ingresá el nombre de la categoría.';
    }
    if (nombre.length < 3) {
      return 'El nombre debe tener al menos 3 caracteres.';
    }
    if (nombre.length > 40) {
      return 'El nombre no puede superar los 40 caracteres.';
    }
    if (this.categoriasService.existeCategoria(nombre, this.categorias)) {
      return 'Ya existe una categoría con ese nombre.';
    }
    return '';
  }



}
