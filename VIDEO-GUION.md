# VIDEO-GUION — Especialista Comercial V1 (demo, <3 min)

**Formato:** grabación de pantalla de la consola pública (GitHub Pages) + voz en off en español. Duración total objetivo: **2:40**. Todos los negocios y datos que aparecen son ficticios y están etiquetados como demo. El canal WhatsApp es simulado. La grabación se hace tras el despliegue (repo + Pages + Render con Gemini real); si el backend está caído, el guion indica la ruta por reglas.

## Escena 1 — Qué es el Comercial V1 (0:00–0:20, 20 s)

- **Pantalla:** `index.html`, hero + los 11 pasos.
- **Voz:** «Este es el Especialista Comercial V1 de DOMINUS. No es un chat que espera visitantes: es prospección saliente. Encuentra negocios, los investiga, los califica, les escribe, clasifica sus respuestas y les hace seguimiento. Todo en 11 pasos visibles.»
- **Nota en pantalla:** «Demo — negocios ficticios».

## Escena 2 — Descubrimiento (0:20–0:45, 25 s)

- **Pantalla:** sección «Descubrir prospectos». Escribir nicho «yoga», ciudad «Coral Gables», pulsar Descubrir.
- **Voz:** «Primero, descubrimiento: buscamos por nicho y ciudad en el directorio. Aparece Estudio Yoga Luna, un negocio ficticio de Coral Gables. El sistema excluye duplicados y la lista de no contactar antes de mostrar nada.»
- **Acción:** el nuevo prospecto aparece en el CRM en estado Descubierto.

## Escena 3 — Investigación y diagnóstico (0:45–1:10, 25 s)

- **Pantalla:** ficha del prospecto; señalar los campos públicos (web, Maps, teléfono) y el hueco si falta algo.
- **Voz:** «Investigación: solo información pública verificable. Y diagnóstico con evidencia: cada problema lleva su evidencia observable. Un problema sin evidencia no se presenta como hecho: es un hueco, no un dato.»
- **Acción:** mostrar un problema diagnosticado con su evidencia.

## Escena 4 — Scoring y selección de oferta (1:10–1:35, 25 s)

- **Pantalla:** score del prospecto (número + nivel A/B/C) y la oferta seleccionada.
- **Voz:** «Priorización: scoring con 10 factores — intensidad, evidencia, valor, urgencia, capacidad de compra y cinco más. Nivel A, máxima prioridad. Y la oferta no es siempre la misma: la decide el problema detectado, en este caso el plan dental corporativo.»
- **Acción:** señalar el desglose de los 10 factores y el servicio elegido.

## Escena 5 — Microresultado y contacto (1:35–2:05, 30 s)

- **Pantalla:** microresultado («Estimación de demo: X contactos perdidos al mes, US$Y») y el mensaje de contacto compuesto.
- **Voz:** «El microresultado es una mini auditoría, siempre etiquetada como estimación de demo. Y el contacto es personalizado: observación, problema, valor, microresultado y llamada a la acción. Pero ojo: nada se envía solo. El operador lo revisa y lo aprueba.»
- **Acción:** pulsar «Aprobar y enviar» en la cola de aprobación; el prospecto pasa a Contactado. Mostrar la etiqueta «WhatsApp simulado — demo».

## Escena 6 — Clasificación y seguimiento (2:05–2:25, 20 s)

- **Pantalla:** respuesta simulada «Me interesa, ¿cuánto cuesta el plan?» clasificada como «Solicita precio»; seguimiento programado con ángulo «dato nuevo».
- **Voz:** «Llega una respuesta y el sistema la clasifica: solicita precio. El seguimiento queda programado para el próximo día hábil, con un ángulo nuevo cada vez — nunca se repite el mismo mensaje.»

## Escena 7 — CRM y métricas (2:25–2:40, 15 s)

- **Pantalla:** CRM con el pipeline y el panel de métricas (descubiertos, respuestas, ventas, ingresos, tasas).
- **Voz:** «Y todo queda en el CRM: pipeline, historial, objeciones y ventas. Con métricas reales del trabajo: respuestas, demos, cierres. Eso es el Comercial V1: encontrar negocios, no solo contactos.»
- **Cierre en pantalla:** «Especialista Comercial V1 — DOMINUS (demo)».

## Notas de producción

- Grabar en escritorio (1280×720 mínimo) y revisar también en móvil (la consola es responsive).
- Ruta IA real primero: el mensaje de contacto debe venir refinado por Gemini (vía `/api/contacto`). Si el backend está caído, grabar la escena 5 con el borrador por reglas y decirlo en la voz («sin backend, borrador por reglas»).
- No mostrar nunca la clave Gemini, ni precios reales, ni la propuesta sin aprobar (US$1.990 + US$397/mes). Los precios visibles son precios de demo del catálogo.
- Verificar antes de grabar: `node --test tests/` en verde y la consola cargando sin errores en la consola del navegador.
