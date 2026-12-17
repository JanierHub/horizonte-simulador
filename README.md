![Horizonte](https://raw.githubusercontent.com/JanierHub/JanierHub/main/assets/horizonte.svg)

# Horizonte · Simulador de ahorro y cesantías

Prototipo web que le muestra a una persona cuánto puede acumular con su ahorro voluntario y sus cesantías, cuánto debe ahorrar al mes para una meta y cuánto le corresponde de cesantías en el año. Es una propuesta de proyecto de **Janier Farid Quiñones Quiñones** (Ingeniería de Sistemas, Fundación Universitaria Konrad Lorenz).

> Prototipo con fines de demostración. Las rentabilidades son supuestos editables y no representan resultados de ninguna administradora de fondos. No es un producto oficial de ninguna entidad.

**Demo:** https://janierhub.github.io/horizonte-simulador/

## Funcionalidades

| Módulo | Qué hace |
| --- | --- |
| Proyección | Proyecta el ahorro mes a mes en 3 perfiles (conservador, moderado, mayor riesgo), con aumento anual del aporte y valor en pesos de hoy. Gráfico interactivo. |
| Mi meta | Calcula el aporte mensual necesario para llegar a una meta en un plazo, y lo compara con ahorrar sin rentabilidad. |
| Cesantías | Liquida cesantías e intereses del año con salario mínimo y auxilio de transporte 2026, y permite proyectarlas como ahorro. |
| Contacto con asesor | Simulado: muestra cómo se enviaría la simulación a un CRM con autorización de datos (Ley 1581 de 2012). No envía ni guarda datos. |

## Arquitectura

```
index.html            Estructura y accesibilidad (pestañas ARIA, aria-live)
css/styles.css        Estilos, diseño responsive (mobile first)
src/config/           Parámetros de negocio y legales (salario mínimo, tasas, límites)
src/core/             Motor de cálculo puro: sin DOM, sin estado, 100 % probado
  finanzas.js         Tasa mensual, proyección, aporte para meta, pesos de hoy
  cesantias.js        Liquidación de cesantías e intereses
src/ui/               Presentación: formato de moneda y gráfico SVG propio
src/app.js            Orquestador: lee el formulario, llama al motor, pinta resultados
tests/                Pruebas unitarias con node:test (21 casos)
```

**Por qué escala:**

- **Motor separado de la interfaz.** `src/core` no conoce el navegador, así que se puede mover tal cual a un backend (Node, una función serverless o un microservicio) o reutilizar en una app móvil.
- **Parámetros fuera del código.** Cambiar el salario mínimo, una tasa o un perfil se hace en `src/config/parametros.js`. En producción ese objeto vendría de una API administrable sin desplegar de nuevo.
- **Perfiles dinámicos.** La interfaz, el gráfico y la leyenda se generan desde la lista de perfiles: agregar un cuarto perfil no requiere tocar la UI.
- **Sin dependencias.** HTML, CSS y JavaScript estándar con módulos ES. Carga rápida y nada que actualizar por seguridad.

## Ejecutar

```bash
npm test          # 21 pruebas unitarias
npx serve .       # o cualquier servidor estático; abrir http://localhost:3000
```

Los módulos ES necesitan servirse por HTTP (no abrir el archivo con doble clic).

## Fórmulas

- Tasa mensual: `i = (1 + EA)^(1/12) − 1`
- Proyección: cada mes `saldo = saldo × (1 + i) + aporte`; el aporte sube una vez al año.
- Aporte para meta: `A = (Meta − P × (1 + i)^n) × i / ((1 + i)^n − 1)`
- Pesos de hoy: `valor / (1 + inflación)^años`
- Cesantías: `(salario + auxilio si gana hasta 2 SMMLV) × días / 360`; intereses: `cesantías × 12 % × días / 360`

## Hoja de ruta

1. Validar supuestos con el área financiera y conectar rentabilidades históricas reales.
2. Formulario de contacto con consentimiento y envío al CRM.
3. Analítica de uso (embudo: simulación → contacto → afiliación).
4. API de parámetros administrable y pruebas de interfaz automatizadas.

## Licencia

MIT
