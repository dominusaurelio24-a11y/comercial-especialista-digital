# Tech — Decisiones de arquitectura (DOM-15)

## Stack

| Capa | Tecnología | Razón |
|---|---|---|
| Frontend | HTML + CSS + JS vanilla | Sin framework, sin build step — corre en GitHub Pages con cero instalación |
| Backend | Node.js + Express | Solo para proteger la API key de Gemini; sin ORM, sin base de datos |
| IA en vivo | Gemini free tier (Google AI Studio) | Gratuito, no requiere tarjeta, disponible desde Colombia |
| Datos | In-memory + localStorage | Demo; no requiere base de datos |
| Deploy frontend | GitHub Pages | Gratis, URL pública inmediata |
| Deploy backend | Render free tier | Gratis, suficiente para el demo |

## Reglas que no cambian

1. **Sin framework de JS** (no React, no Vue, no Svelte). El revisor debe poder abrir `index.html` y ver la consola funcionar.
2. **Sin build step**. No hay webpack, vite ni compiladores. Los archivos `.js` y `.css` se sirven directamente.
3. **La API key de Gemini nunca toca el browser ni el repositorio.** Vive en `process.env.GEMINI_API_KEY` en el backend (Render). En desarrollo local, en un archivo `.env` que está en `.gitignore`. La recupera el Supervisor en AI Studio al desplegar; nunca se escribe su valor en el tablero, el chat ni el repo.
4. **El agente por reglas es el fallback, no el demo.** El path principal usa Gemini para refinar los mensajes de contacto. El fallback garantiza que la demo no se rompa si el backend está caído (el borrador por reglas siempre está disponible).
5. **Un solo catálogo de datos.** `catalog.js` es el único archivo que cambia para servir un segundo negocio. El motor, el CRM y el panel no cambian.
6. **Nunca push desde la VM compartida.** Bundle → scp al Asus → verificar hooks → push desde el Asus. El despliegue lo hace el Supervisor.
7. **Kiro sin créditos: el build lo hace el agente directamente, no Kiro.** El patrón `.kiro` (specs, steering, hooks, MCP) se mantiene como estándar de demo de DOMINUS, probado por Aura.
8. **DOM-15 no es DOM-06.** No hay chat entrante de visitante en este repo. La consola es de prospección saliente para el operador.
9. **Nunca inventar datos.** Todo número del microresultado y de las métricas se calcula con el motor desde los datos del prospecto; todo problema de diagnóstico lleva evidencia observable; lo que falta es un hueco, no un dato.

## Estructura de archivos relevante para tech

```
public/
  index.html          ← consola de prospección (sin scripts de build)
  dashboard.html      ← panel de métricas
  css/
    main.css          ← variables CSS para el sistema visual (comercial, limpio)
  js/
    catalog.js        ← datos del negocio 1 (el único archivo que cambia por negocio)
    catalog-limpieza.js ← datos del negocio 2 (mismo shape)
    prospeccion.js    ← motor de prospección (puro, sin DOM)
    demo-data.js      ← datos semilla ficticios
    console.js        ← consola (render + cableado DOM)
    dashboard.js      ← panel de métricas (render + cableado DOM)
    i18n.js           ← diccionario EN/ES + toggle
server/
  server.js           ← Express: /api/descubrir, /api/investigar, /api/diagnosticar, /api/priorizar, /api/contacto, /api/clasificar, /api/seguimiento, /api/seguimientos, /api/crm, /api/metricas, /api/aprendizaje
  mcp-comercial.js    ← MCP server stdio (list_offers, list_followups, list_metrics)
  package.json
  .env.example        ← GEMINI_API_KEY=your_key_here
tests/                ← 13 archivos, node --test
```

## Convenciones de código

- Vanilla JS: funciones nombradas, sin clases innecesarias, sin `this` si se puede evitar.
- CSS: variables en `:root`, BEM para nombres de clases.
- Sin comentarios obvios. Comentar solo decisiones no evidentes.
- Accesibilidad básica: contraste WCAG AA, `alt` en imágenes, `aria-label` en botones de icono.
- Tests: `node:test` + `node:assert/strict`, sin framework externo. Se corren con `node --test` (descubrimiento automático; en Node 24 de este entorno, `node --test tests/` falla tratando `tests/` como módulo, por eso el hook y el README usan `node --test`).
