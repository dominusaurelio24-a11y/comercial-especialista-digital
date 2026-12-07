# Especialista Comercial V1 — prospección saliente, demo viva con IA real (DOMINUS)

**El Especialista Comercial V1** es el sistema de prospección saliente de DOMINUS, trabajando para un negocio ficticio de Miami («Clínica Dental Sonrisa Miami»): encuentra negocios, los investiga con información pública, los califica con scoring, les escribe un mensaje personalizado, clasifica sus respuestas, les hace seguimiento y aprende de cada resultado — en 11 pasos visibles.

Es el Especialista Digital #2 del catálogo **DOMINUS** según su arquitectura original V1 (13 sep 2026). **No es DOM-06**: DOM-06 es un chat entrante en la web del negocio (otro producto, con otro nombre). La misma plantilla (catálogo + motor + consola) se convierte en el comercial de cualquier negocio cambiando solo el archivo de datos: el segundo negocio de demo es «Limpieza Total Miami». Está construido sobre la plantilla de **Aura** (especialista #1) y reutiliza la técnica de DOM-06 (diagnóstico, microresultado, selección de oferta, seguimiento, panel, backend Node/Express + Gemini, tests), no su posicionamiento.

> **Fuente de verdad:** «DOMINUS — ESPECIALISTA COMERCIAL — ARQUITECTURA V1.pdf» (Drive, 13 sep 2026, 8 págs.) + matriz 04-MATRIZ_ESPECIALISTAS_DIGITALES.md §2.2. El PDF original está en Drive y no es accesible desde el entorno de construcción: la tarea DOM-15 del tablero es la fuente de verdad usada aquí y su resumen de la arquitectura V1 es fiel. Si algo no cuadra con el PDF, manda el PDF.

---

## Demo

🌐 **URL pública:** _(pendiente de despliegue por el Supervisor — el repo aún no existe)_

📹 **Video demo:** _(pendiente de grabación tras el despliegue — ver VIDEO-GUION.md)_

---

## ¿Qué hace el Comercial V1?

| Función | Descripción |
|---|---|
| 11 pasos | Descubrimiento, Investigación, Diagnóstico, Priorización, Selección de oferta, Microresultado, Contacto, Clasificación, Seguimiento, Aprendizaje, Optimización — todos visibles |
| Descubrimiento | Candidatos del directorio de demo (Maps / Search / directorios en producción), por nicho y ciudad |
| Investigación | Información pública verificable; lo que falta es un hueco, nunca un dato inventado |
| Diagnóstico | Problema → evidencia → impacto; sin evidencia no hay diagnóstico |
| Priorización | Scoring con 10 factores, niveles A (≥80) / B / C / D (<40, descartado) |
| Selección de oferta | El problema de mayor severidad decide el servicio del catálogo |
| Microresultado | Estimación de demo de lo que el prospecto pierde al mes (siempre etiquetada) |
| Contacto | Mensaje personalizado (observación + problema + valor + microresultado + CTA), solo tras aprobación del operador |
| Clasificación | 12 estados, con clasificación de respuestas EN/ES |
| Seguimiento | Próximo día hábil 9:00 AM, un ángulo distinto cada vez — nunca el mismo mensaje |
| CRM | Ficha completa por prospecto + pipeline + prioridad + score + próxima acción + historial + objeciones + motivo de pérdida + ventas/ingresos |
| Métricas | Descubiertos, calificados, contactos, respuestas, interesados, demos, propuestas, ventas, ingresos, ticket promedio, tasas de respuesta/demo/cierre, tiempo medio de cierre |
| Duplicados | Por teléfono, web o nombre+ciudad (normalizados) |
| No contactar | Lista de no contactar que bloquea el descubrimiento |
| Human-in-the-loop | Editar / aprobar / pausar / tomar control por prospecto |
| Bilingüe | Consola completa EN/ES |
| IA en vivo | Gemini refina los mensajes de contacto (el borrador por reglas es el fallback) |
| WhatsApp demo | Canal simulado etiquetado «demo», sin WhatsApp real |

---

## Cómo correrlo localmente

### Solo frontend (sin IA en vivo)

```bash
# No requiere instalación — abre directamente en el navegador
open public/index.html
```

### Con backend (IA en vivo via Gemini)

```bash
cd server
npm install
cp .env.example .env
# Agrega tu GEMINI_API_KEY de Google AI Studio en .env
node server.js
```

Luego abre `public/index.html` en el navegador. El frontend usa el backend cuando está disponible y el motor por reglas cuando no.

### Tests

```bash
node --test
```

### Variables de entorno

| Variable | Descripción |
|---|---|
| `GEMINI_API_KEY` | Clave gratuita de [Google AI Studio](https://aistudio.google.com) |
| `GEMINI_MODEL` | Modelo Gemini (default: `gemini-flash-lite-latest`) |
| `PORT` | Puerto del servidor (default: 3000) |

---

## Estructura del proyecto

```
comercial-especialista-digital-v1/
├── .kiro/
│   ├── specs/comercial-v1/              # requirements, design, tasks
│   ├── steering/                        # product.md, tech.md, structure.md
│   ├── hooks/                           # run-tests.json
│   └── settings/mcp.json               # MCP server comercial-catalogue
├── public/
│   ├── index.html                       # Consola de prospección + CRM + métricas
│   ├── dashboard.html                   # Panel de métricas
│   ├── css/                             # Estilos (comercial, limpio)
│   ├── js/                              # catalog, catalog-limpieza, prospeccion, demo-data, console, dashboard, i18n
│   └── i18n/                            # Diccionarios EN/ES
├── server/
│   ├── server.js                        # Express + Gemini (12 endpoints)
│   └── mcp-comercial.js                 # MCP server (stdio)
├── tests/                               # 13 archivos, node --test
│   ├── scoring.test.js
│   ├── pipeline.test.js
│   ├── clasificacion.test.js
│   ├── duplicados.test.js
│   ├── metricas.test.js
│   ├── microresultado.test.js
│   ├── seguimiento.test.js
│   ├── i18n.test.js
│   ├── catalogos.test.js
│   ├── demo-data.test.js
│   ├── console.test.js
│   ├── server.test.js
│   └── mcp.test.js
├── VIDEO-GUION.md                       # Guion del vídeo demo (<3 min)
├── LICENSE
└── README.md
```

---

## Precio

**No hay precio en este bundle.** La propuesta de la ronda 2 (US$1.990 setup + US$397/mes) es una PROPUESTA SIN APROBAR: no aparece en el código ni en la demo; David decide. Los precios que aparecen (US$249 setup / US$99 mensual en el catálogo) son precios de demo de la plantilla, no precios reales ni esa propuesta.

## Despliegue

- **Nunca push desde la VM compartida:** bundle → scp al Asus → verificar hooks → push desde el Asus. El despliegue lo hace el Supervisor.
- **Clave Gemini:** se recupera en AI Studio al desplegar y se pone directo en el env de Render. Nunca se escribe su valor en el repo, el tablero ni el chat.
