import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasaMensual, proyectarAhorro, resumir, aporteParaMeta, aPesosDeHoy } from '../src/core/finanzas.js';

const cerca = (real, esperado, tolerancia = 1) =>
  assert.ok(Math.abs(real - esperado) <= tolerancia, `esperado ≈ ${esperado}, obtenido ${real}`);

test('tasa mensual equivalente de 12 % EA', () => {
  cerca(tasaMensual(0.12), 0.0094887929, 1e-9);
});

test('tasa mensual de 0 % es 0', () => {
  assert.equal(tasaMensual(0), 0);
});

test('12 meses de la tasa mensual reconstruyen la EA', () => {
  cerca(Math.pow(1 + tasaMensual(0.08), 12) - 1, 0.08, 1e-12);
});

test('sin aportes, el saldo crece exactamente a la EA', () => {
  const serie = proyectarAhorro({ saldoInicial: 1_000_000, anios: 1, efectivaAnual: 0.1 });
  cerca(serie.at(-1).saldo, 1_100_000, 0.01);
});

test('con rentabilidad 0, el saldo es lo aportado', () => {
  const serie = proyectarAhorro({ saldoInicial: 500_000, aporteMensual: 100_000, anios: 2, efectivaAnual: 0 });
  assert.equal(serie.at(-1).saldo, 500_000 + 100_000 * 24);
  assert.equal(serie.at(-1).aportado, 500_000 + 100_000 * 24);
});

test('anualidad vencida coincide con la fórmula cerrada', () => {
  const i = tasaMensual(0.08);
  const n = 120;
  const esperado = 200_000 * ((Math.pow(1 + i, n) - 1) / i);
  const serie = proyectarAhorro({ aporteMensual: 200_000, anios: 10, efectivaAnual: 0.08 });
  cerca(serie.at(-1).saldo, esperado, 0.01);
});

test('la serie tiene un punto por año más el año 0', () => {
  assert.equal(proyectarAhorro({ aporteMensual: 1, anios: 20, efectivaAnual: 0.05 }).length, 21);
});

test('el aporte sube una vez al año según el incremento', () => {
  const serie = proyectarAhorro({ aporteMensual: 100_000, incrementoAnual: 0.1, anios: 2, efectivaAnual: 0 });
  assert.equal(serie[1].aportado, 1_200_000);
  cerca(serie[2].aportado, 1_200_000 + 1_320_000, 0.001);
});

test('resumir separa aportes y rendimientos', () => {
  const r = resumir(proyectarAhorro({ saldoInicial: 1_000_000, anios: 1, efectivaAnual: 0.1 }));
  cerca(r.rendimientos, 100_000, 0.01);
  assert.equal(r.totalAportado, 1_000_000);
});

test('mayor rentabilidad da mayor saldo', () => {
  const base = { aporteMensual: 300_000, anios: 20 };
  const bajo = resumir(proyectarAhorro({ ...base, efectivaAnual: 0.06 })).saldoFinal;
  const alto = resumir(proyectarAhorro({ ...base, efectivaAnual: 0.1 })).saldoFinal;
  assert.ok(alto > bajo);
});

test('el aporte para la meta realmente alcanza la meta', () => {
  const datos = { meta: 60_000_000, saldoInicial: 5_000_000, anios: 5, efectivaAnual: 0.08 };
  const cuota = aporteParaMeta(datos);
  const saldo = resumir(proyectarAhorro({ ...datos, aporteMensual: cuota })).saldoFinal;
  cerca(saldo, 60_000_000, 1);
});

test('sin rentabilidad, la cuota es lo que falta dividido en los meses', () => {
  cerca(aporteParaMeta({ meta: 12_000_000, anios: 1, efectivaAnual: 0 }), 1_000_000, 1e-6);
});

test('si el saldo ya alcanza la meta, la cuota es 0', () => {
  assert.equal(aporteParaMeta({ meta: 1_000_000, saldoInicial: 2_000_000, anios: 1, efectivaAnual: 0.05 }), 0);
});

test('pesos de hoy descuenta la inflación compuesta', () => {
  cerca(aPesosDeHoy(1_102_500, 0.05, 2), 1_000_000, 0.01);
});

test('rechaza datos inválidos', () => {
  assert.throws(() => proyectarAhorro({ aporteMensual: -1, anios: 5, efectivaAnual: 0.05 }), RangeError);
  assert.throws(() => proyectarAhorro({ aporteMensual: 1, anios: 0, efectivaAnual: 0.05 }), RangeError);
  assert.throws(() => proyectarAhorro({ aporteMensual: 1, anios: 2.5, efectivaAnual: 0.05 }), RangeError);
  assert.throws(() => tasaMensual(Number.NaN), TypeError);
});
