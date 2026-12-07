# Tasks — Especialista Comercial V1 (DOM-15)

Build realizado directamente por el agente (Kiro sin créditos), siguiendo el patrón DOM-06/Aura. Estado: todas completas en el bundle.

- [x] 1. Copiar la estructura de DOM-06 como base (patrón Aura: spec .kiro, steering, frontend estático bilingüe, backend Node/Express + Gemini, tests con node --test)
- [x] 2. Motor de prospección `public/js/prospeccion.js`: 11 pasos, scoring 10 factores + niveles A/B/C/D, pipeline 12 estados con transiciones, clasificación 12 estados, duplicados, no-contactar, diagnóstico con evidencia, selección de oferta, microresultado, contacto con puerta de aprobación, seguimiento con ángulos, métricas, aprendizaje por nicho, human-in-the-loop
- [x] 3. Catálogos como dato puro: `catalog.js` (Clínica Dental Sonrisa Miami) y `catalog-limpieza.js` (Limpieza Total Miami), mismo shape
- [x] 4. Datos semilla ficticios `demo-data.js`: 6 prospectos en todo el pipeline, 2 seguimientos, 1 no-contactar, directorio de 8 candidatos
- [x] 5. Frontend bilingüe EN/ES: `index.html` (consola de prospección + CRM + métricas) y `dashboard.html` (panel de métricas), `console.js`, `dashboard.js`, `i18n.js`, `css/main.css`
- [x] 6. Backend `server/server.js`: 12 endpoints (descubrir, investigar, diagnosticar, priorizar, contacto con Gemini/503, clasificar, seguimiento, seguimientos, crm, metricas, aprendizaje) + `mcp-comercial.js` (list_offers, list_followups, list_metrics)
- [x] 7. Tests: 13 archivos, objetivo ≥100, todos en verde (`node --test`; en Node 24 de este entorno `node --test tests/` falla tratando `tests/` como módulo, por eso se usa el descubrimiento automático)
- [x] 8. Specs y steering actualizados a DOM-15 (requirements/design/tasks, product/structure/tech)
- [x] 9. README.md, VIDEO-GUION.md, render.yaml, .env.example, LICENSE (MIT), .gitignore
- [ ] 10. Despliegue (lo hace el Supervisor): repo público + Pages en vivo + backend Render con Gemini real + QA en vivo + vídeo demo <3 min
