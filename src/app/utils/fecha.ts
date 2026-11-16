/**
 * Devuelve una fecha en formato `YYYY-MM-DD` usando la zona horaria local.
 *
 * No se usa `toISOString()` porque convierte a UTC: en Argentina (UTC-3),
 * a partir de las 21:00 devuelve el día siguiente. Con este helper la fecha
 * del formulario siempre coincide con la fecha del dispositivo.
 */
export function fechaLocalISO(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
