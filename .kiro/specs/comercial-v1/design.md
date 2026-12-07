# Design — Especialista Comercial V1 (DOM-15)

## Arquitectura

```
┌──────────────────────────────┐   ┌──────────────────────────────┐
│  GitHub Pages (estático)     │   │  Render (Node/Express)       │
│  public/index.html           │   │  server/server.js            │
│  public/dashboard.html       │   │  GEMINI_API_KEY (env)        │
│  public/js/prospeccion.js ───┼──▶│  /api/descubrir … /api/       │
│  public/js/catalog*.js       │   │  contacto (Gemini refine)    │
│  public/js/demo-data.js      │   └──────────────────────────────┘
│  public/js/console.js        │
│  public/js/dashboard.js      │
│  public/js/i18n.js           │
└──────────────────────────────┘
```

El motor (`prospeccion.js`) es lógica pura sin DOM y se comparte entre navegador, backend y tests (patrón UMD, como DOM-06). El catálogo es dato puro: cambiar de negocio = cambiar `catalog.js` por `catalog-limpieza.js`.

## Componentes

### prospeccion.js — motor (sin DOM)
- `FLOW_STEPS`: los 11 pasos con etiquetas EN/ES.
- `SCORING_FACTORS`: 10 factores con pesos que suman 100; `scoreProspect()` → `{ score 0–100, level A/B/C/D, detail, missingFactors }`.
- `PIPELINE_STAGES` + `PIPELINE_TRANSITIONS`: 12 estados, transiciones hacia adelante; `movePipeline()` rechaza lo inválido y registra `maxStageIndex` (el mayor estado alcanzado) para que un prospecto perdido nunca cuente como demo/propuesta en el funnel.
- `CLASSIFICATION_STATES` (12) + `classifyReply()`: reglas por palabras clave EN/ES, con orden que protege los negativos.
- `createProspect()` / `editProspect()` / `recordObjection()` / `recordLoss()` / `recordSale()`: ficha CRM completa.
- `findDuplicate()` / `duplicateKey()`: normalización de teléfono (dígitos, sin +1), web (sin protocolo/www/barra) y nombre+ciudad (sin acentos).
- `createDoNotContactList()` / `isDoNotContact()`: bloqueo por teléfono, web o nombre+ciudad.
- `discoverCandidates()`: filtra el directorio de demo por nicho/ciudad/fuente y excluye duplicados y no-contactar.
- `investigateProspect()`: huecos de campos públicos (nunca inventa).
- `diagnoseProspect()`: problema → evidencia → impacto; rechaza sin evidencia.
- `selectOffer()`: el problema de mayor severidad decide el servicio del catálogo (mapa `OFFER_BY_PROBLEM_TYPE`).
- `buildMicroResult()`: `missed = searches × noAnswerRate`; `loss = missed × DEMO.conversionValueUSD`; siempre «estimación de demo».
- `composeContact()` / `approveContact()` / `sendContact()`: mensaje (observación + problema + valor + microresultado + CTA) con puerta de aprobación del operador.
- `createFollowup()` / `followupMessage()`: próximo día hábil 9:00 AM; ángulos que rotan (dato-nuevo → ejemplo → pregunta → último toque), nunca el mismo mensaje.
- `computeMetrics()`: funnel por `maxStageIndex`, ventas/ingresos/ticket, tasas y tiempo medio de cierre.
- `patternsByNiche()`: aprendizaje por nicho.
- Human-in-the-loop: `pauseProspect()` / `resumeProspect()` / `takeControl()` / `releaseControl()`.

### catalog.js / catalog-limpieza.js — dato puro
Mismo shape: `BUSINESS`, `HOURS`, `SERVICES` (con `priceUSD` de demo), `OFFERS` (auditoría gratuita, setup y mensual de demo), `DEMO.conversionValueUSD`. Negocio 1: Clínica Dental Sonrisa Miami (prospecta empleadores para planes dentales). Negocio 2: Limpieza Total Miami (prospecta oficinas/restaurantes).

### demo-data.js — semilla ficticia
6 prospectos construidos con el motor real (no números hardcodeados): 1 ganado (US$1.490, cierre en 4 días), 1 interesado que pide precio, 1 contactado sin respuesta, 1 calificado esperando aprobación, 1 perdido con motivo y objeción, 1 recién descubierto con hueco (sin web). 2 seguimientos pendientes, 1 entrada de no contactar, directorio de 8 candidatos ficticios.

### console.js / dashboard.js — vistas
`console.js` renderiza los 11 pasos, el CRM, las métricas, los seguimientos, la cola de aprobación, la lista de no contactar y el aprendizaje; el botón Descubrir añade candidatos del directorio. `dashboard.js` es el panel de métricas (aprobación primero, prospectos por prioridad, pipeline, seguimientos, aprendizaje). Render puro (strings) + cableado DOM; persistencia de demo en localStorage.

### server.js — backend
Express + Gemini. `/api/contacto` con `rules=true` devuelve el borrador por reglas (200); sin `rules`, Gemini refina el borrador (503 sin clave, 502 si falla Gemini). Resto de endpoints 100% por reglas. Estado en memoria sembrado con `demo-data.js`.

### mcp-comercial.js — MCP stdio
Herramientas de solo lectura: `list_offers`, `list_followups`, `list_metrics`.

## Decisiones

- **Sin framework, sin build step** (estándar DOMINUS/Aura).
- **Funnel por `maxStageIndex`, no por estado actual**: un prospecto perdido en «contactado» no infla demos/propuestas.
- **El envío exige aprobación**: `sendContact()` falla sin `approveContact()`; pausado o bajo control humano también bloquea.
- **El seguimiento nunca repite**: el ángulo rota por intento y el texto incluye el intento; el test verifica 8 intentos consecutivos distintos.
- **La propuesta US$1.990 + US$397/mes no existe en el bundle**: los precios de demo del catálogo (US$249 setup / US$99 mensual, patrón DOM-06) son precios de demo de la plantilla, no esa propuesta.
