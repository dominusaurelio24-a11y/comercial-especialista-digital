# Structure — Layout del repositorio (DOM-15)

Referencia canónica del layout de archivos. Toda sesión debe respetar esta estructura y no crear archivos fuera de ella sin actualizar este documento.

```
comercial-especialista-digital-v1/
│
├── .kiro/
│   ├── specs/
│   │   └── comercial-v1/
│   │       ├── requirements.md        ← criterios de aceptación por requisito
│   │       ├── design.md              ← arquitectura, componentes, decisiones
│   │       └── tasks.md               ← tareas por sesión con estado [x]/[ ]
│   ├── steering/
│   │   ├── product.md                 ← qué es el Comercial V1, a quién sirve, tono
│   │   ├── tech.md                    ← stack, reglas que no cambian, convenciones
│   │   └── structure.md               ← este archivo
│   ├── hooks/
│   │   └── run-tests.json             ← hook: corre tests al guardar js/tests
│   └── settings/
│       └── mcp.json                   ← MCP server comercial-catalogue
│
├── public/
│   ├── index.html                     ← consola de prospección (11 pasos + CRM + métricas)
│   ├── dashboard.html                 ← panel de métricas
│   ├── css/
│   │   └── main.css                   ← variables, reset, tipografía, layout, consola
│   ├── js/
│   │   ├── catalog.js                 ← datos del negocio 1 (el único archivo que cambia por negocio)
│   │   ├── catalog-limpieza.js        ← datos del negocio 2 (mismo shape)
│   │   ├── prospeccion.js             ← motor de prospección: scoring, pipeline, clasificación, seguimiento, métricas (sin DOM)
│   │   ├── demo-data.js               ← datos semilla ficticios (sin DOM)
│   │   ├── console.js                 ← consola de prospección (render + cableado)
│   │   ├── dashboard.js               ← panel de métricas (render + cableado)
│   │   └── i18n.js                    ← toggle EN/ES + diccionario
│   └── i18n/
│       ├── en.json                    ← strings EN
│       └── es.json                    ← strings ES
│
├── server/
│   ├── server.js                      ← Express: /api/descubrir, /api/investigar, /api/diagnosticar, /api/priorizar, /api/contacto, /api/clasificar, /api/seguimiento, /api/seguimientos, /api/crm, /api/metricas, /api/aprendizaje
│   ├── mcp-comercial.js               ← MCP server stdio
│   ├── package.json
│   └── .env.example                   ← GEMINI_API_KEY=your_key_here
│
├── tests/
│   ├── scoring.test.js                ← scoring 10 factores, niveles A/B/C/D
│   ├── pipeline.test.js               ← creación de prospecto, transiciones, human-in-the-loop
│   ├── clasificacion.test.js          ← 12 estados, clasificación de respuestas EN/ES
│   ├── duplicados.test.js             ← duplicados, lista de no contactar
│   ├── metricas.test.js               ← panel de métricas, aprendizaje por nicho
│   ├── microresultado.test.js         ← diagnóstico, oferta, microresultado, contacto
│   ├── seguimiento.test.js            ← seguimiento: ángulos, nunca repetir mensaje
│   ├── i18n.test.js                   ← diccionario EN/ES
│   ├── catalogos.test.js              ← catálogo como dato puro (2 negocios)
│   ├── demo-data.test.js              ← datos semilla
│   ├── console.test.js                ← render de la consola
│   ├── server.test.js                 ← endpoints HTTP, 503 sin clave Gemini
│   └── mcp.test.js                    ← MCP server (JSON-RPC)
│
├── VIDEO-GUION.md                     ← guion del vídeo demo (<3 min)
├── .gitignore                         ← node_modules, .env — NUNCA .kiro
├── LICENSE                            ← MIT
└── README.md                          ← qué es, cómo correr, URL demo, cómo se usó la plantilla
```

## Reglas de estructura

- `.kiro/` **nunca** va en `.gitignore`. Es parte del estándar de demo de DOMINUS.
- `server/.env` **siempre** va en `.gitignore`. La key de Gemini no toca el repo.
- `public/js/catalog.js` es el único archivo de datos del negocio. El motor lo importa; el backend también lo usa (mismo módulo). Para el segundo negocio se usa `catalog-limpieza.js` en su lugar — sin tocar nada más.
- Todos los archivos JS del frontend son scripts clásicos (no ES modules), cargados con `<script src="...">` en orden en el HTML. Sin `import`/`export` en el browser.
- `public/js/prospeccion.js` es lógica pura (sin DOM): el navegador, el backend y los tests la importan igual.
