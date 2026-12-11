import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liquidarCesantias } from '../src/core/cesantias.js';
import { PARAMETROS } from '../src/config/parametros.js';

const liquidar = (salarioMensual, diasTrabajados) =>
  liquidarCesantias({ salarioMensual, diasTrabajados, parametros: PARAMETROS });

test('salario mínimo, año completo: base incluye auxilio', () => {
  const r = liquidar(1_750_905, 360);
  assert.equal(r.recibeAuxilio, true);
  assert.equal(r.base, 2_000_000);
  assert.equal(r.cesantias, 2_000_000);
  assert.equal(r.intereses, 240_000);
});

test('medio año: cesantías e intereses proporcionales', () => {
  const r = liquidar(1_750_905, 180);
  assert.equal(r.cesantias, 1_000_000);
  assert.equal(r.intereses, 60_000);
});

test('justo 2 salarios mínimos todavía recibe auxilio', () => {
  assert.equal(liquidar(2 * 1_750_905, 360).recibeAuxilio, true);
});

test('más de 2 salarios mínimos no incluye auxilio', () => {
  const r = liquidar(4_000_000, 360);
  assert.equal(r.recibeAuxilio, false);
  assert.equal(r.cesantias, 4_000_000);
  assert.equal(r.intereses, 480_000);
});

test('advierte si el salario es menor que el mínimo', () => {
  assert.ok(liquidar(1_000_000, 360).advertencia);
});

test('rechaza días o salario fuera de rango', () => {
  assert.throws(() => liquidar(2_000_000, 0), RangeError);
  assert.throws(() => liquidar(2_000_000, 361), RangeError);
  assert.throws(() => liquidar(0, 360), RangeError);
  assert.throws(() => liquidar(2_000_000, 10.5), RangeError);
});
