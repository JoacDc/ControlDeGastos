/**
 * Categoría de gasto.
 *
 * Las cuatro categorías históricas de la aplicación se identifican con
 * `isDefault: true`; las creadas por el usuario usan `isDefault: false`.
 */
export interface Categoria {
  id: string;
  name: string;
  isDefault: boolean;
}

/** Datos necesarios para crear una categoría (el id lo asigna JSON Server). */
export type CategoriaNueva = Omit<Categoria, 'id'>;
