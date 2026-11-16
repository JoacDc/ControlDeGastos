import { fechaLocalISO } from './fecha';

describe('fechaLocalISO', () => {
  it('devuelve la fecha local con día y mes rellenados a dos dígitos', () => {
    expect(fechaLocalISO(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('no adelanta el día cuando en UTC ya es el día siguiente', () => {
    // 16/11/2026 a las 23:30 en la zona horaria local. En Argentina (UTC-3)
    // toISOString() devolvería ya el 17/11, que es el bug que se corrige.
    expect(fechaLocalISO(new Date(2026, 10, 16, 23, 30))).toBe('2026-11-16');
  });

  it('usa la fecha actual por defecto', () => {
    const ahora = new Date();
    const esperado = [
      ahora.getFullYear(),
      String(ahora.getMonth() + 1).padStart(2, '0'),
      String(ahora.getDate()).padStart(2, '0')
    ].join('-');
    expect(fechaLocalISO()).toBe(esperado);
  });
});
