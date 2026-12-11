import { formatoCompacto, formatoPesos } from './formato.js';

const NS = 'http://www.w3.org/2000/svg';
const M = { izq: 60, der: 16, arr: 16, aba: 32 };

/**
 * Dibuja la proyección en SVG, sin librerías externas.
 * @param {SVGElement} svg
 * @param {{ id:string, nombre:string, serie:{anio:number,saldo:number,aportado:number}[] }[]} lineas
 * @param {string} idResaltado perfil elegido por la persona
 * @param {HTMLElement} tooltip
 */
export function dibujarProyeccion(svg, lineas, idResaltado, tooltip) {
  svg.replaceChildren();
  // El viewBox sigue el ancho real para que el texto se lea igual en celular y en computador.
  const ANCHO = Math.round(Math.min(760, Math.max(300, svg.parentElement.clientWidth || 640)));
  const ALTO = Math.round(Math.max(220, Math.min(320, ANCHO * 0.5)));
  svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);

  const anios = lineas[0].serie.length - 1;
  const maximo = Math.max(...lineas.flatMap((l) => l.serie.map((p) => p.saldo))) || 1;
  const pasoY = pasoBonito(maximo / 4);
  const topeY = Math.ceil(maximo / pasoY) * pasoY;

  const x = (anio) => M.izq + (anio / anios) * (ANCHO - M.izq - M.der);
  const y = (valor) => ALTO - M.aba - (valor / topeY) * (ALTO - M.arr - M.aba);

  // Cuadrícula y eje Y
  for (let v = 0; v <= topeY + 1; v += pasoY) {
    svg.append(el('line', { x1: M.izq, x2: ANCHO - M.der, y1: y(v), y2: y(v), class: 'g-rejilla' }));
    svg.append(texto(formatoCompacto(v), M.izq - 8, y(v) + 4, 'g-eje', 'end'));
  }
  // Eje X: hasta 6 marcas
  const marcasX = ANCHO < 480 ? 4 : 6;
  const pasoX = Math.max(1, Math.ceil(anios / marcasX));
  for (let a = 0; a <= anios; a += pasoX) {
    const cercaDelBorde = x(a) + 24 > ANCHO;
    svg.append(texto(a === 0 ? 'Hoy' : `Año ${a}`, cercaDelBorde ? ANCHO - 2 : x(a), ALTO - 12, 'g-eje', cercaDelBorde ? 'end' : 'middle'));
  }

  // Línea de lo aportado (igual para todos los perfiles)
  const aportado = lineas[0].serie;
  svg.append(el('path', { d: trazo(aportado, x, y, 'aportado'), class: 'g-aportado' }));

  // Líneas por perfil: la elegida va al final para quedar encima
  const orden = [...lineas].sort((a, b) => (a.id === idResaltado) - (b.id === idResaltado));
  for (const linea of orden) {
    const activa = linea.id === idResaltado;
    svg.append(el('path', {
      d: trazo(linea.serie, x, y, 'saldo'),
      class: `g-linea g-${linea.id}${activa ? ' g-activa' : ''}`,
    }));
    const fin = linea.serie.at(-1);
    svg.append(el('circle', { cx: x(fin.anio), cy: y(fin.saldo), r: activa ? 5 : 3.5, class: `g-punto g-${linea.id}` }));
  }

  // Interacción: guía vertical + tooltip con los valores del año
  const guia = el('line', { y1: M.arr, y2: ALTO - M.aba, class: 'g-guia', visibility: 'hidden' });
  svg.append(guia);
  const zona = el('rect', { x: M.izq, y: M.arr, width: ANCHO - M.izq - M.der, height: ALTO - M.arr - M.aba, class: 'g-zona' });
  svg.append(zona);

  const mostrar = (evento) => {
    const caja = svg.getBoundingClientRect();
    const px = ((evento.clientX - caja.left) / caja.width) * ANCHO;
    const anio = Math.min(anios, Math.max(0, Math.round(((px - M.izq) / (ANCHO - M.izq - M.der)) * anios)));
    guia.setAttribute('x1', x(anio));
    guia.setAttribute('x2', x(anio));
    guia.setAttribute('visibility', 'visible');
    const filas = lineas
      .map((l) => `<div class="t-fila"><span class="t-marca g-${l.id}"></span>${l.nombre}<b>${formatoPesos(l.serie[anio].saldo)}</b></div>`)
      .join('');
    tooltip.innerHTML = `<div class="t-titulo">${anio === 0 ? 'Hoy' : `Año ${anio}`}</div>${filas}<div class="t-fila t-suave">Aportado<b>${formatoPesos(aportado[anio].aportado)}</b></div>`;
    tooltip.hidden = false;
    // El tooltip se pone del lado contrario a la guía para no tapar las líneas.
    const izquierda = (x(anio) / ANCHO) * caja.width;
    const deseada = anio > anios / 2 ? izquierda - tooltip.offsetWidth - 12 : izquierda + 12;
    tooltip.style.left = `${Math.min(caja.width - tooltip.offsetWidth - 4, Math.max(4, deseada))}px`;
  };
  const ocultar = () => {
    guia.setAttribute('visibility', 'hidden');
    tooltip.hidden = true;
  };
  zona.addEventListener('pointermove', mostrar);
  zona.addEventListener('pointerdown', mostrar);
  zona.addEventListener('pointerleave', ocultar);
}

function trazo(serie, x, y, campo) {
  return serie.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(p.anio).toFixed(1)} ${y(p[campo]).toFixed(1)}`).join('');
}

function pasoBonito(bruto) {
  const potencia = Math.pow(10, Math.floor(Math.log10(bruto)));
  const fraccion = bruto / potencia;
  const bonito = fraccion <= 1 ? 1 : fraccion <= 2 ? 2 : fraccion <= 5 ? 5 : 10;
  return bonito * potencia;
}

function el(nombre, atributos) {
  const nodo = document.createElementNS(NS, nombre);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
  return nodo;
}

function texto(contenido, x, y, clase, ancla) {
  const nodo = el('text', { x, y, class: clase, 'text-anchor': ancla });
  nodo.textContent = contenido;
  return nodo;
}
