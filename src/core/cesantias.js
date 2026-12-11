/**
 * Liquidación de cesantías e intereses (Código Sustantivo del Trabajo, art. 249,
 * y Ley 52 de 1975). Función pura: los parámetros legales se reciben como argumento.
 */
export function liquidarCesantias({ salarioMensual, diasTrabajados, parametros }) {
  const { salarioMinimo, auxilioTransporte, tasaInteresCesantias, limites } = parametros;

  if (typeof salarioMensual !== 'number' || !Number.isFinite(salarioMensual) || salarioMensual <= 0) {
    throw new RangeError('El salario debe ser mayor que cero');
  }
  if (!Number.isInteger(diasTrabajados) || diasTrabajados < 1 || diasTrabajados > limites.diasMaximosCesantias) {
    throw new RangeError(`Los días deben estar entre 1 y ${limites.diasMaximosCesantias}`);
  }

  // El auxilio de transporte se incluye en la base si el salario es de hasta 2 mínimos.
  const recibeAuxilio = salarioMensual <= 2 * salarioMinimo;
  const base = salarioMensual + (recibeAuxilio ? auxilioTransporte : 0);

  const cesantias = (base * diasTrabajados) / 360;
  const intereses = (cesantias * tasaInteresCesantias * diasTrabajados) / 360;

  return {
    recibeAuxilio,
    base,
    cesantias,
    intereses,
    total: cesantias + intereses,
    advertencia: salarioMensual < salarioMinimo
      ? 'El salario es menor que el mínimo legal; revisa si es medio tiempo o por días.'
      : null,
  };
}
