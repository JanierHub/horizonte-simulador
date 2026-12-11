import { PARAMETROS, perfilPorId } from './config/parametros.js';
import { proyectarAhorro, resumir, aporteParaMeta, aPesosDeHoy } from './core/finanzas.js';
import { liquidarCesantias } from './core/cesantias.js';
import { dibujarProyeccion } from './ui/grafico.js';
import { formatoPesos, leerPesos, leerPorcentaje, formatoMientrasEscribe, formatoPorcentaje } from './ui/formato.js';

const $ = (id) => document.getElementById(id);

// Estado: las rentabilidades arrancan desde los parámetros y la persona puede ajustarlas.
const estado = {
  ea: Object.fromEntries(PARAMETROS.perfiles.map((p) => [p.id, p.ea])),
  perfilProyeccion: 'moderado',
  perfilMeta: 'moderado',
  ultimoResumen: '',
};

/* ---------- Pestañas accesibles ---------- */
const pestanas = [...document.querySelectorAll('[role="tab"]')];
function activarPestana(tab) {
  for (const t of pestanas) {
    const activa = t === tab;
    t.setAttribute('aria-selected', activa);
    t.tabIndex = activa ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !activa;
  }
  tab.focus();
}
pestanas.forEach((tab, i) => {
  tab.addEventListener('click', () => activarPestana(tab));
  tab.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (paso) activarPestana(pestanas.at((i + paso) % pestanas.length));
  });
});

/* ---------- Selectores de perfil ---------- */
function crearSelectorPerfil(contenedor, clave, alCambiar) {
  for (const perfil of PARAMETROS.perfiles) {
    const id = `${contenedor.id}-${perfil.id}`;
    contenedor.insertAdjacentHTML('beforeend',
      `<input type="radio" name="${contenedor.id}" id="${id}" value="${perfil.id}" ${perfil.id === estado[clave] ? 'checked' : ''}>
       <label for="${id}"><span class="t-marca g-${perfil.id}"></span>${perfil.nombre}<small data-ea="${perfil.id}"></small></label>`);
  }
  contenedor.addEventListener('change', (e) => {
    estado[clave] = e.target.value;
    alCambiar();
  });
}

function pintarRentabilidades() {
  for (const nodo of document.querySelectorAll('[data-ea]')) {
    nodo.textContent = `${formatoPorcentaje(estado.ea[nodo.dataset.ea])} EA`;
  }
}

/* ---------- Supuestos editables ---------- */
const contenedorEA = $('supuestos-ea');
for (const perfil of PARAMETROS.perfiles) {
  contenedorEA.insertAdjacentHTML('beforeend',
    `<label>${perfil.nombre}<input inputmode="decimal" data-supuesto="${perfil.id}" value="${(perfil.ea * 100).toLocaleString('es-CO')}"><span class="unidad">% EA</span></label>`);
}
contenedorEA.addEventListener('input', (e) => {
  const id = e.target.dataset.supuesto;
  if (!id) return;
  estado.ea[id] = Math.min(0.3, Math.max(0, leerPorcentaje(e.target.value)));
  pintarRentabilidades();
  calcularProyeccion();
  calcularMeta();
});

/* ---------- Proyección ---------- */
function calcularProyeccion() {
  const error = $('p-error');
  try {
    const edad = Number($('p-edad').value);
    const edadMeta = Number($('p-edad-meta').value);
    const { edadMinima, edadMaxima } = PARAMETROS.limites;
    if (!Number.isInteger(edad) || edad < edadMinima || edad >= edadMaxima) throw new RangeError(`Tu edad debe estar entre ${edadMinima} y ${edadMaxima - 1} años.`);
    if (!Number.isInteger(edadMeta) || edadMeta <= edad || edadMeta > edadMaxima) throw new RangeError('La edad meta debe ser mayor que tu edad y como máximo 80 años.');

    const anios = edadMeta - edad;
    const base = {
      saldoInicial: leerPesos($('p-saldo').value),
      aporteMensual: leerPesos($('p-aporte').value),
      incrementoAnual: leerPorcentaje($('p-incremento').value),
      anios,
    };
    const inflacion = leerPorcentaje($('p-inflacion').value);

    const lineas = PARAMETROS.perfiles.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      serie: proyectarAhorro({ ...base, efectivaAnual: estado.ea[p.id] }),
    }));
    const elegida = lineas.find((l) => l.id === estado.perfilProyeccion);
    const r = resumir(elegida.serie);

    $('r-rotulo').textContent = `Tendrías a los ${edadMeta} años (perfil ${perfilPorId(estado.perfilProyeccion).nombre.toLowerCase()})`;
    $('r-saldo').textContent = formatoPesos(r.saldoFinal);
    $('r-hoy').textContent = `Equivale a ${formatoPesos(aPesosDeHoy(r.saldoFinal, inflacion, anios))} en pesos de hoy`;
    $('r-aportado').textContent = formatoPesos(r.totalAportado);
    $('r-rendimientos').textContent = formatoPesos(r.rendimientos);

    dibujarProyeccion($('grafico'), lineas, estado.perfilProyeccion, $('tooltip'));
    $('leyenda').innerHTML = lineas
      .map((l) => `<span class="${l.id === estado.perfilProyeccion ? 'activa' : ''}"><i class="t-marca g-${l.id}"></i>${l.nombre} · ${formatoPesos(l.serie.at(-1).saldo)}</span>`)
      .join('') + '<span><i class="t-marca g-aportado-marca"></i>Solo lo aportado</span>';

    estado.ultimoResumen = `Proyección a ${anios} años, perfil ${perfilPorId(estado.perfilProyeccion).nombre}: aporte de ${formatoPesos(base.aporteMensual)} al mes, saldo estimado de ${formatoPesos(r.saldoFinal)}.`;
    error.hidden = true;
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  }
}

/* ---------- Meta ---------- */
function calcularMeta() {
  const error = $('m-error');
  try {
    const anios = Number($('m-anios').value);
    if (!Number.isInteger(anios) || anios < 1 || anios > PARAMETROS.limites.plazoMaximoAnios) throw new RangeError('El plazo debe estar entre 1 y 50 años.');
    const meta = leerPesos($('m-meta').value);
    if (meta <= 0) throw new RangeError('Escribe cuánto necesitas.');
    const saldoInicial = leerPesos($('m-saldo').value);
    const ea = estado.ea[estado.perfilMeta];

    const cuota = aporteParaMeta({ meta, saldoInicial, anios, efectivaAnual: ea });
    const r = resumir(proyectarAhorro({ saldoInicial, aporteMensual: cuota, anios, efectivaAnual: ea }));

    $('m-cuota').textContent = cuota === 0 ? '¡Ya la alcanzas!' : formatoPesos(cuota);
    $('m-nota').textContent = cuota === 0
      ? 'Con lo que tienes y la rentabilidad supuesta, llegas a la meta sin aportes nuevos.'
      : `Durante ${anios * 12} meses, para llegar a ${formatoPesos(meta)}`;
    $('m-aportado').textContent = formatoPesos(r.totalAportado);
    $('m-rendimientos').textContent = formatoPesos(Math.max(0, r.rendimientos));

    const sinRentabilidad = Math.max(0, (meta - saldoInicial) / (anios * 12));
    $('m-comparacion').textContent = cuota === 0 ? '' :
      `Sin rentabilidad tendrías que guardar ${formatoPesos(sinRentabilidad)} al mes: invertir te ahorra ${formatoPesos(sinRentabilidad - cuota)} cada mes.`;

    estado.ultimoResumen = `Meta de ${formatoPesos(meta)} en ${anios} años (${$('m-motivo').selectedOptions[0].text}): aporte necesario de ${formatoPesos(cuota)} al mes, perfil ${perfilPorId(estado.perfilMeta).nombre}.`;
    error.hidden = true;
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  }
}

/* ---------- Cesantías ---------- */
let ultimaLiquidacion = null;
function calcularCesantias() {
  const error = $('c-error');
  try {
    const resultado = liquidarCesantias({
      salarioMensual: leerPesos($('c-salario').value),
      diasTrabajados: Number($('c-dias').value),
      parametros: PARAMETROS,
    });
    ultimaLiquidacion = resultado;
    $('c-cesantias').textContent = formatoPesos(resultado.cesantias);
    $('c-auxilio').textContent = resultado.advertencia ?? (resultado.recibeAuxilio
      ? `Incluye el auxilio de transporte en la base (${formatoPesos(resultado.base)})`
      : 'Tu salario supera 2 mínimos: el auxilio de transporte no entra en la base');
    $('c-intereses').textContent = formatoPesos(resultado.intereses);
    $('c-total').textContent = formatoPesos(resultado.total);
    error.hidden = true;
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  }
}

$('c-proyectar').addEventListener('click', () => {
  if (!ultimaLiquidacion) return;
  $('p-saldo').value = Math.round(ultimaLiquidacion.cesantias).toLocaleString('es-CO');
  $('p-aporte').value = '0';
  calcularProyeccion();
  activarPestana($('tab-proyeccion'));
});

/* ---------- Contacto con asesor (simulado) ---------- */
for (const boton of document.querySelectorAll('[data-asesor]')) {
  boton.addEventListener('click', () => {
    $('resumen-asesor').textContent = estado.ultimoResumen;
    $('dialogo-asesor').showModal();
  });
}

/* ---------- Arranque ---------- */
for (const input of document.querySelectorAll('input.pesos')) {
  input.addEventListener('input', () => formatoMientrasEscribe(input));
}
crearSelectorPerfil($('p-perfil'), 'perfilProyeccion', calcularProyeccion);
crearSelectorPerfil($('m-perfil'), 'perfilMeta', calcularMeta);
pintarRentabilidades();

$('form-proyeccion').addEventListener('input', calcularProyeccion);
$('form-meta').addEventListener('input', calcularMeta);
$('form-cesantias').addEventListener('input', calcularCesantias);
for (const f of document.querySelectorAll('form.formulario')) f.addEventListener('submit', (e) => e.preventDefault());

$('anio-vigencia').textContent = PARAMETROS.anioVigencia;
$('c-parametros').textContent = `Valores ${PARAMETROS.anioVigencia}: salario mínimo ${formatoPesos(PARAMETROS.salarioMinimo)}, auxilio de transporte ${formatoPesos(PARAMETROS.auxilioTransporte)}.`;

let redibujo;
window.addEventListener('resize', () => {
  clearTimeout(redibujo);
  redibujo = setTimeout(calcularProyeccion, 150);
});

calcularProyeccion();
calcularMeta();
calcularCesantias();
