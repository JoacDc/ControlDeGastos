import { Injectable } from '@angular/core';

export interface ticketDetectado {
    descripcion: string;
    monto: number | null;
    fecha: string | null;
    categoriaSugerida: string;
}

@Injectable({ providedIn: 'root' })
export class TicketOcrService {

    analizar(texto: string): ticketDetectado {
        const lineas = texto
            .split('\n')
            .map(linea => linea.trim())
            .filter(linea => linea.length > 0);

        return {
            descripcion: this.detectarDescripcion(lineas),
            monto: this.detectarTotal(lineas),
            fecha: this.detectarFecha(texto),
            categoriaSugerida: this.sugerirCategoria(texto)
        };
    }

    // Busca una descripción o nombre del comercio.
    private detectarDescripcion(lineas: string[]): string {
        const ignorar = /ticket|factura|recibo|documento fiscal|documento no fiscal|fecha|hora|cuit|ingresos brutos|domicilio|tel[eé]fono|cliente|vendedor|condici[oó]n frente al iva/i;

        for (const linea of lineas.slice(0, 10)) {
            if (ignorar.test(linea)) continue;
            if (/^[\d\s.,/$-]+$/.test(linea)) continue;
            if (/\d{2}[/.-]\d{2}[/.-]\d{2,4}/.test(linea)) continue;
            if (linea.length < 3 || linea.length > 55) continue;

            return `Compra en ${linea}`;
        }

        return 'Compra';
    }

    // Busca el importe final del ticket.
    private detectarTotal(lineas: string[]): number | null {
        const etiquetasTotal = /total(?:\s+a\s+pagar)?|importe\s+total|total\s+general|total\s+final|monto\s+total/i;

        const etiquetasExcluir = /sub\s*total|total\s+descuento|total\s+ahorro|total\s+pagado/i;

        // Primero busca el importe junto a una etiqueta de total.
        for (let i = lineas.length - 1; i >= 0; i--) {
            const linea = lineas[i];

            if (etiquetasExcluir.test(linea)) continue;

            if (etiquetasTotal.test(linea)) {
                const importe = this.extraerImporte(linea.replace(etiquetasTotal, ''));

                if (importe !== null) return importe;

                // A veces el importe aparece debajo de la palabra TOTAL.
                for (let j = i + 1; j < Math.min(i + 3, lineas.length); j++) {
                    const importeSiguiente = this.extraerImporte(lineas[j]);

                    if (importeSiguiente !== null) return importeSiguiente;
                }
            }
        }

        // Si no encuentra TOTAL, busca importes monetarios.
        const candidatos: number[] = [];

        for (const linea of lineas) {
            if (etiquetasExcluir.test(linea)) continue;

            const importe = this.extraerImporte(linea);

            if (importe !== null) {
                candidatos.push(importe);
            }
        }

        // Como último recurso, utiliza el importe mayor.
        return candidatos.length ? Math.max(...candidatos) : null;
    }

    // Interpreta importes argentinos y formatos internacionales.
    private extraerImporte(texto: string): number | null {
        const coincidencia = texto.match(
            /(?:ARS\s*)?\$?\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?)/i
        );

        if (!coincidencia) return null;

        let numero = coincidencia[1];

        if (numero.includes(',') && numero.includes('.')) {
            if (numero.lastIndexOf(',') > numero.lastIndexOf('.')) {
                numero = numero.replace(/\./g, '').replace(',', '.');
            } else {
                numero = numero.replace(/,/g, '');
            }
        } else if (numero.includes(',')) {
            numero = numero.replace(/\./g, '').replace(',', '.');
        } else if (numero.includes('.')) {
            const partes = numero.split('.');

            if (partes[partes.length - 1].length !== 2) {
                numero = numero.replace(/\./g, '');
            }
        }

        const importe = Number(numero);

        return Number.isFinite(importe) && importe > 0
            ? importe
            : null;
    }

    // Reconoce diferentes formatos de fecha.
    private detectarFecha(texto: string): string | null {
        const fechaNumerica = texto.match(
            /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/
        );

        if (fechaNumerica) {
            const dia = Number(fechaNumerica[1]);
            const mes = Number(fechaNumerica[2]);
            let anio = Number(fechaNumerica[3]);

            if (anio < 100) anio += 2000;

            return this.validarFecha(anio, mes, dia);
        }

        const fechaISO = texto.match(
            /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/
        );

        if (fechaISO) {
            return this.validarFecha(
                Number(fechaISO[1]),
                Number(fechaISO[2]),
                Number(fechaISO[3])
            );
        }

        const meses: Record<string, string> = {
            enero: '01', ene: '01',
            febrero: '02', feb: '02',
            marzo: '03', mar: '03',
            abril: '04', abr: '04',
            mayo: '05', may: '05',
            junio: '06', jun: '06',
            julio: '07', jul: '07',
            agosto: '08', ago: '08',
            septiembre: '09', sep: '09',
            octubre: '10', oct: '10',
            noviembre: '11', nov: '11',
            diciembre: '12', dic: '12'
        };

        const fechaTexto = texto.match(
            /\b(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})\b/i
        );

        if (fechaTexto) {
            const mes = meses[fechaTexto[2].toLowerCase()];

            if (mes) {
                return this.validarFecha(
                    Number(fechaTexto[3]),
                    Number(mes),
                    Number(fechaTexto[1])
                );
            }
        }

        return null;
    }

    private validarFecha(anio: number, mes: number, dia: number): string | null {
        const fecha = new Date(anio, mes - 1, dia);

        if (
            fecha.getFullYear() !== anio ||
            fecha.getMonth() !== mes - 1 ||
            fecha.getDate() !== dia
        ) {
            return null;
        }

        return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    }

    // Sugiere una categoría según los productos o servicios encontrados.
    private sugerirCategoria(texto: string): string {
        const contenido = texto.toLowerCase();

        const categorias = [
            {
                nombre: 'Alimentación',
                palabras: /alimento|supermercado|verduler[ií]a|carnicer[ií]a|panader[ií]a|queso|carne|leche|bebida|gaseosa|fruta|verdura|restaurante|comida|kiosco/
            },
            {
                nombre: 'Salud',
                palabras: /farmacia|medicamento|remedio|hospital|cl[ií]nica|consulta m[eé]dica/
            },
            {
                nombre: 'Transporte',
                palabras: /combustible|nafta|gasoil|estacionamiento|peaje|colectivo|taxi/
            },
            {
                nombre: 'Hogar',
                palabras: /ferreter[ií]a|mueble|electrodom[eé]stico|limpieza|art[ií]culos del hogar/
            },
            {
                nombre: 'Educación',
                palabras: /librer[ií]a|papeler[ií]a|colegio|universidad|libro|cuaderno/
            },
            {
                nombre: 'Entretenimiento',
                palabras: /cine|teatro|jugueter[ií]a|videojuego/
            },
            {
                nombre: 'Ropa',
                palabras: /indumentaria|ropa|calzado|zapatilla|vestimenta/
            }
        ];

        for (const categoria of categorias) {
            if (categoria.palabras.test(contenido)) {
                return categoria.nombre;
            }
        }

        return 'Otros';
    }
}