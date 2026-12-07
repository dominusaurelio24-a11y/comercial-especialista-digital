# Requirements — Especialista Comercial V1 (DOM-15)

Fuente de verdad: «DOMINUS — ESPECIALISTA COMERCIAL — ARQUITECTURA V1.pdf» (Drive, 13 sep 2026) + matriz 04-MATRIZ_ESPECIALISTAS_DIGITALES.md §2.2. El PDF no es accesible desde el entorno de construcción; la tarea DOM-15 del tablero es la fuente de verdad usada aquí y su resumen de la arquitectura V1 es fiel. Si algo no cuadra con el PDF, manda el PDF.

## 1. Prospección saliente en 11 pasos visibles

**1.1** La consola muestra los 11 pasos V1: Descubrimiento, Investigación, Diagnóstico, Priorización, Selección de oferta, Microresultado, Contacto, Clasificación, Seguimiento, Aprendizaje, Optimización.
**1.2** El sistema es SALIENTE: encuentra negocios, los investiga, les escribe. No es un chat entrante de visitante (eso es DOM-06, otro producto).

## 2. Descubrimiento e investigación

**2.1** Descubrimiento desde un directorio simulado (Maps / Search / directorios en producción): filtra por nicho, ciudad y fuente.
**2.2** Investigación recopila información pública verificable: nombre, nicho, ubicación, web, reseñas, calificación, contacto, redes, servicios, señales de problema/necesidad/capacidad económica.
**2.3** Un campo público que falta es un HUECO reportado, nunca un dato inventado.

## 3. Diagnóstico

**3.1** Cada problema lleva evidencia observable (problema → evidencia → impacto → solución → oferta).
**3.2** Un problema sin evidencia se rechaza y se cuenta como rechazado; nunca se presenta una inferencia como hecho.

## 4. Priorización (scoring)

**4.1** Scoring con los 10 factores V1: intensidad del problema, evidencia, valor económico, urgencia, capacidad de compra, facilidad de demostración, facilidad de entrega, compatibilidad, potencial de recurrencia, potencial de expansión.
**4.2** Niveles: A (≥80, máxima), B (60–79), C (40–59), D (<40, descartado).
**4.3** Factores que faltan cuentan como 0 y se listan; el score nunca es silencioso.

## 5. Selección de oferta y microresultado

**5.1** La oferta es la solución con mayor probabilidad según el problema detectado (no vender siempre lo mismo): el problema de mayor severidad decide el servicio del catálogo.
**5.2** El microresultado es una mini auditoría calculada solo desde las señales públicas del prospecto y el valor de conversión de demo del catálogo; siempre se etiqueta «estimación de demo».

## 6. Contacto

**6.1** Mensaje personalizado: observación + problema + valor + microresultado + llamada a la acción. Breve, sin spam, buscando conversación, no cierre inmediato.
**6.2** El canal es WhatsApp SIMULADO, etiquetado «demo» en todas partes. Sin WhatsApp real.
**6.3** Human-in-the-loop: el mensaje solo se envía tras la aprobación del operador. El operador puede editar, aprobar, pausar o tomar control del prospecto.

## 7. Clasificación

**7.1** 12 estados: Sin contactar, Contactado, Respondió, Interesado, No interesado, Solicita información, Solicita demostración, Solicita precio, Negociación, Cerrado, Perdido, Seguimiento futuro.
**7.2** La clasificación de una respuesta se hace por reglas EN/ES; los negativos («no me interesa», «no ahora») nunca clasifican como interesados.

## 8. Seguimiento

**8.1** Próximo día hábil (se salta el domingo, cerrado), 9:00 AM.
**8.2** Cada intento usa un ángulo distinto (dato nuevo → ejemplo → pregunta → último toque); el mismo mensaje nunca se repite.
**8.3** Próxima acción + fecha siempre definidas en la ficha del prospecto.

## 9. CRM

**9.1** Ficha por prospecto: ID, negocio, contacto, teléfono, WhatsApp, web, Maps, ciudad, país, nicho, fuente, fecha de descubrimiento.
**9.2** Pipeline: Descubierto → Calificado → Contactado → Respondió → Interesado → Demostración → Propuesta → Negociación → Ganado/Perdido → Seguimiento/Expansión, con transiciones válidas e inválidas.
**9.3** Prioridad + score dinámico + próxima acción + fecha + historial + objeciones + motivo de pérdida + ventas e ingresos (esperado/propuesto/ganado/cobrado/recurrente).
**9.4** Detección de duplicados (teléfono, web, nombre+ciudad, con normalización) y lista de no contactar.

## 10. Métricas y aprendizaje

**10.1** Panel: descubiertos, calificados, contactos, respuestas, interesados, demos, propuestas, ventas, ingresos, ticket promedio, tasas de respuesta/demo/cierre, tiempo medio de cierre.
**10.2** Aprendizaje: patrones por nicho (tasa de respuesta, tasa de interés, score promedio, oferta más elegida), calculados desde los prospectos, sin causalidad inventada.

## 11. Bilingüe y demo

**11.1** Interfaz bilingüe EN/ES completa.
**11.2** Catálogo como dato puro: el mismo sistema trabaja para un segundo negocio ficticio cambiando solo los datos (clínica dental → empresa de limpieza).
**11.3** Todos los negocios y datos de la demo son ficticios y etiquetados como demo.

## 12. Backend con IA real

**12.1** Node/Express + Gemini vía `GEMINI_API_KEY` en env; 503 en `/api/contacto` sin clave (como Aura/DOM-06).
**12.2** El borrador por reglas es el fallback; Gemini refina la redacción sin cambiar ningún hecho ni número.
**12.3** Sin clave Gemini en el repo (ni valor real ni falso); `.env.example` solo con el nombre de la variable.

## 13. Tests y vídeo

**13.1** Tests automatizados con `node --test`, objetivo ≥100, todos en verde.
**13.2** Vídeo demo <3 min con guion (ver VIDEO-GUION.md): descubrimiento → investigación → scoring → contacto → clasificación → seguimiento → CRM.

## 14. Reglas duras

**14.1** No inventar precios, fechas, URLs ni testimonios. La propuesta US$1.990 setup + US$397/mes es PROPUESTA SIN APROBAR: no aparece en el bundle; David decide.
**14.2** Sin pagos reales, sin WhatsApp real, sin contactar prospectos reales.
**14.3** No copiar el nombre/posicionamiento de DOM-06 como «chat entrante»; DOM-15 es el Comercial V1 saliente.
