# Product — Especialista Comercial V1, prospección saliente (DOM-15)

## Qué es el Comercial V1

El Especialista Comercial V1 es un sistema de **prospección saliente** que trabaja para DOMINUS (y como servicio, para el negocio cliente): encuentra negocios, los investiga con información pública, los califica, les escribe, clasifica sus respuestas, les hace seguimiento y aprende de cada resultado. Investigador y estratega comercial, no un generador de contactos. Principio: evidencia antes que suposiciones; problema → evidencia → impacto → solución → oferta; más prospectos ≠ más resultados.

Es el **Especialista Digital #2** del catálogo de DOMINUS según su arquitectura original V1 (13 sep 2026). **No es DOM-06**: DOM-06 es un chat entrante en la web del negocio (el servicio de asistente IA en web, premium y separado de Aura) y se le va a cambiar el nombre. El Comercial V1 es prospección saliente con los 11 pasos obligatorios, todos visibles en la demo:

1. Descubrimiento · 2. Investigación · 3. Diagnóstico · 4. Priorización (scoring, 10 factores, niveles A/B/C/D) · 5. Selección de oferta · 6. Microresultado · 7. Contacto · 8. Clasificación (12 estados) · 9. Seguimiento · 10. Aprendizaje · 11. Optimización.

Fuente de verdad: «DOMINUS — ESPECIALISTA COMERCIAL — ARQUITECTURA V1.pdf» (Drive, 13 sep 2026, 8 págs.) + matriz 04-MATRIZ_ESPECIALISTAS_DIGITALES.md §2.2 (20 nov 2026). El PDF original está en Drive y no es accesible desde el entorno de construcción: la tarea DOM-15 del tablero es la fuente de verdad que se usó aquí, y su resumen de la arquitectura V1 es fiel. Si algo no cuadra con el PDF, manda el PDF.

## A quién sirve

- **El negocio cliente** (en la demo: una clínica dental ficticia de Miami) — quiere pacientes/clientes nuevos sin contratar un equipo comercial.
- **Operador / Publicación** — quiere ver el pipeline, los prospectos calificados (A/B/C/D), los mensajes pendientes de aprobación, los seguimientos y las métricas, todo en una sola pantalla, con control humano (editar / aprobar / pausar / tomar control).
- **Supervisor / revisor** — quiere ver un producto real, bilingüe, con IA en vivo y evidencia de que la plantilla es reutilizable (segundo negocio cambiando solo los datos).

## Propuesta de valor central

> Encontrar negocios, no solo contactos: investigar con evidencia, calificar con scoring, escribir con un mensaje personalizado y no dejar que ninguna conversación muera.

## Tono y voz

- Directo, profesional, sin rodeos. Dice lo que el prospecto pierde y lo que toca hacer.
- El mensaje de contacto es: observación + problema + valor + microresultado + llamada a la acción. Breve, sin spam, buscando conversación, no cierre inmediato.
- Se presenta siempre como el asistente comercial digital — nunca finge ser humano.
- Responde en el idioma del operador (EN/ES).
- El microresultado se etiqueta siempre como estimación de demo, nunca como dato real del prospecto. Un problema sin evidencia observable no se presenta como hecho: es un hueco, no un dato.

## Lo que el Comercial V1 NO hace

- No procesa pagos.
- No envía SMS, emails ni WhatsApp reales (el canal WhatsApp es simulado y está etiquetado como «demo»).
- No inventa precios, fechas, URLs ni testimonios. La propuesta de la ronda 2 (US$1.990 setup + US$397/mes) es una PROPUESTA SIN APROBAR: no aparece en este bundle; David decide.
- No contacta prospectos reales desde la demo (todos los negocios y datos son ficticios y etiquetados como demo).
- No es un chat entrante en la web del negocio (eso es DOM-06, otro producto).

## CRM (obligatorio en la demo)

Ficha por prospecto (ID, negocio, contacto, teléfono, WhatsApp, web, Maps, ciudad, país, nicho, fuente, fecha de descubrimiento) + pipeline (Descubierto → Calificado → Contactado → Respondió → Interesado → Demostración → Propuesta → Negociación → Ganado/Perdido → Seguimiento/Expansión) + prioridad + score dinámico + próxima acción + fecha + historial + objeciones + motivo de pérdida + ventas e ingresos. Panel de métricas: descubiertos, calificados, contactos, respuestas, interesados, demos, propuestas, ventas, ingresos, ticket promedio, tasas de respuesta/demo/cierre, tiempo medio de cierre. Detección de duplicados. Lista de no contactar. Human-in-the-loop.

## Negocio ficticio principal: Clínica Dental Sonrisa Miami

- **Nombre:** Clínica Dental Sonrisa Miami
- **Ciudad:** Miami, FL (ficticio)
- **Dirección:** 820 SW 8th Street, Miami, FL 33130 (ficticia)
- **Teléfono:** (305) 555-0173 (ficticio)
- **Horario:** lunes a sábado, 8:00–18:00
- **Servicios de demo:** plan dental corporativo, jornada de revisión en la empresa, blanqueamiento en grupo (ver catálogo completo en `js/catalog.js`)
- **Prospectos de demo:** empresas locales de Miami (empleadores) a las que ofrecer planes dentales corporativos.

## Segundo negocio (prueba de plantilla): Limpieza Total Miami

- **Nombre:** Limpieza Total Miami
- **Ciudad:** Miami, FL (ficticio)
- **Servicios de demo:** plan de limpieza recurrente para oficinas, visita de limpieza profunda, limpieza para restaurantes (ver `js/catalog-limpieza.js`)
- **Prospectos de demo:** oficinas, restaurantes y hoteles de Miami.
