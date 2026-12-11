/**
 * Parámetros del simulador.
 * Todo valor que cambie con el tiempo o con la decisión de negocio vive aquí,
 * no en la lógica. En producción, este objeto vendría de una API administrable.
 */
export const PARAMETROS = Object.freeze({
  anioVigencia: 2026,

  // Decreto 1470 de 2025 (salario mínimo) y decreto de auxilio de transporte 2026.
  salarioMinimo: 1750905,
  auxilioTransporte: 249095,

  // Intereses sobre cesantías: 12 % anual (Ley 52 de 1975).
  tasaInteresCesantias: 0.12,

  // Supuestos de rentabilidad efectiva anual. NO son cifras de ninguna administradora:
  // son valores de ejemplo, editables por el usuario.
  perfiles: Object.freeze([
    Object.freeze({ id: 'conservador', nombre: 'Conservador', ea: 0.06 }),
    Object.freeze({ id: 'moderado', nombre: 'Moderado', ea: 0.08 }),
    Object.freeze({ id: 'mayor-riesgo', nombre: 'Mayor riesgo', ea: 0.10 }),
  ]),

  inflacionSupuesta: 0.045,

  limites: Object.freeze({
    edadMinima: 18,
    edadMaxima: 80,
    plazoMaximoAnios: 50,
    diasMaximosCesantias: 360,
  }),
});

export const perfilPorId = (id) =>
  PARAMETROS.perfiles.find((p) => p.id === id) ?? PARAMETROS.perfiles[1];
