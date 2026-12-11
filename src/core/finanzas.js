/**
 * Motor financiero puro: sin DOM, sin estado global.
 * Cada función recibe números y devuelve números u objetos simples,
 * para poder probarla sola y reutilizarla en un backend.
 */

/** Convierte una tasa efectiva anual en tasa efectiva mensual equivalente. */
export function tasaMensual(efectivaAnual) {
  validarNumero(efectivaAnual, 'efectivaAnual', -0.99);
  return Math.pow(1 + efectivaAnual, 1 / 12) - 1;
}

/**
 * Proyecta un ahorro mes a mes.
 * Los aportes se hacen al final de cada mes y suben una vez al año
 * según `incrementoAnual` (por ejemplo, cuando sube el salario).
 * @returns {{ anio:number, saldo:number, aportado:number }[]} un punto por año, incluido el año 0.
 */
export function proyectarAhorro({ saldoInicial = 0, aporteMensual = 0, incrementoAnual = 0, anios, efectivaAnual }) {
  validarNumero(saldoInicial, 'saldoInicial', 0);
  validarNumero(aporteMensual, 'aporteMensual', 0);
  validarNumero(incrementoAnual, 'incrementoAnual', -0.5);
  validarEntero(anios, 'anios', 1, 60);

  const i = tasaMensual(efectivaAnual);
  let saldo = saldoInicial;
  let aportado = saldoInicial;
  let aporte = aporteMensual;
  const serie = [{ anio: 0, saldo, aportado }];

  for (let anio = 1; anio <= anios; anio++) {
    for (let mes = 0; mes < 12; mes++) {
      saldo = saldo * (1 + i) + aporte;
      aportado += aporte;
    }
    serie.push({ anio, saldo, aportado });
    aporte *= 1 + incrementoAnual;
  }
  return serie;
}

/** Resume una serie: saldo final, total aportado y rendimientos. */
export function resumir(serie) {
  const ultimo = serie.at(-1);
  return {
    saldoFinal: ultimo.saldo,
    totalAportado: ultimo.aportado,
    rendimientos: ultimo.saldo - ultimo.aportado,
  };
}

/**
 * Aporte mensual fijo necesario para llegar a una meta.
 * Fórmula de anualidad vencida: A = (Meta − P·(1+i)^n) · i / ((1+i)^n − 1)
 */
export function aporteParaMeta({ meta, saldoInicial = 0, anios, efectivaAnual }) {
  validarNumero(meta, 'meta', 0);
  validarNumero(saldoInicial, 'saldoInicial', 0);
  validarEntero(anios, 'anios', 1, 60);

  const i = tasaMensual(efectivaAnual);
  const n = anios * 12;
  const factor = Math.pow(1 + i, n);
  const faltante = meta - saldoInicial * factor;
  if (faltante <= 0) return 0;
  if (i === 0) return faltante / n;
  return (faltante * i) / (factor - 1);
}

/** Lleva un valor futuro a pesos de hoy descontando la inflación. */
export function aPesosDeHoy(valorFuturo, inflacionAnual, anios) {
  validarNumero(inflacionAnual, 'inflacionAnual', -0.5);
  return valorFuturo / Math.pow(1 + inflacionAnual, anios);
}

function validarNumero(valor, nombre, minimo) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new TypeError(`${nombre} debe ser un número válido`);
  }
  if (valor < minimo) throw new RangeError(`${nombre} no puede ser menor que ${minimo}`);
}

function validarEntero(valor, nombre, minimo, maximo) {
  if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
    throw new RangeError(`${nombre} debe ser un entero entre ${minimo} y ${maximo}`);
  }
}
