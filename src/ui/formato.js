const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const compacto = new Intl.NumberFormat('es-CO', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const formatoPesos = (valor) => pesos.format(Math.round(valor));
export const formatoCompacto = (valor) => `$${compacto.format(valor)}`;
export const formatoPorcentaje = (tasa) => `${(tasa * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })} %`;

/** Lee "1.500.000", "1500000" o "$ 1.500.000" y devuelve 1500000. */
export function leerPesos(texto) {
  const limpio = String(texto).replace(/[^\d]/g, '');
  return limpio === '' ? 0 : Number(limpio);
}

/** Lee "8", "8,5" o "8.5" (porcentaje) y devuelve 0.085. */
export function leerPorcentaje(texto) {
  const n = Number(String(texto).replace(',', '.').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n / 100 : 0;
}

/** Da formato de miles mientras la persona escribe. */
export function formatoMientrasEscribe(input) {
  const valor = leerPesos(input.value);
  input.value = valor === 0 ? '' : valor.toLocaleString('es-CO');
}
