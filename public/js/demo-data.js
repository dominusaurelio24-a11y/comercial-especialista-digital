/**
 * demo-data.js — Seed demo data for the Comercial V1 (DOM-15)
 *
 * Builds the prospection console's starting state: 6 fictional
 * Miami prospects across the pipeline (1 won, 1 interested asking
 * for a price, 1 contacted without reply, 1 qualified awaiting
 * operator approval, 1 lost, 1 just discovered), 2 pending
 * follow-ups, a do-not-contact entry and a discovery pool of
 * fictional candidates.
 *
 * Every number is computed with the real engine (prospeccion.js)
 * from the prospects' own data — never hard-coded — so the seed
 * cannot drift from the rules. All businesses, people, phones,
 * websites and numbers are FICTIONAL demo data for the fictional
 * client business (Clínica Dental Sonrisa Miami); the WhatsApp
 * channel is SIMULATED and labelled «demo» everywhere.
 *
 * UMD like the other public/js modules: in the browser it reads
 * the globals ComercialCatalog / ComercialProspeccion; in Node it
 * requires them. seedDemoData(catalog, prospeccion, now) takes an
 * explicit `now` so tests are deterministic.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./catalog.js'),
      require('./prospeccion.js')
    );
  } else {
    root.ComercialDemoData = factory(
      root.ComercialCatalog,
      root.ComercialProspeccion
    );
  }
}(typeof self !== 'undefined' ? self : this, function (catalog, prospeccion) {

  'use strict';

  // ── Discovery pool (simulated public directory) ──────────────
  // Fictional Miami businesses the Comercial can discover. In
  // production this pool comes from Maps/Search/directories
  // (V1 step 1); the demo never invents a business — every
  // candidate is listed here.

  var DISCOVERY_POOL = [
    { business: 'Café Aroma Coral Gables', contact: 'Lucía Méndez', phone: '(305) 555-0111', whatsapp: '(305) 555-0111', web: 'https://cafearoma-demo.example.com', maps: 'https://maps.example.com/cafearoma', city: 'Coral Gables', country: 'Estados Unidos', niche: 'restaurante', source: 'google-maps' },
    { business: 'Gimnasio Fuerza Norte', contact: 'Carlos Ruiz', phone: '(305) 555-0122', whatsapp: '(305) 555-0122', web: 'https://fuerzanorte-demo.example.com', maps: 'https://maps.example.com/fuerzanorte', city: 'Miami', country: 'Estados Unidos', niche: 'gimnasio', source: 'google-maps' },
    { business: 'Oficinas Contables Pérez & Asociados', contact: 'Ana Pérez', phone: '(305) 555-0133', whatsapp: '(305) 555-0133', web: 'https://perez-asociados-demo.example.com', maps: 'https://maps.example.com/perez', city: 'Miami', country: 'Estados Unidos', niche: 'contabilidad', source: 'google-search' },
    { business: 'Hotel Brisa del Mar', contact: 'Jorge Torres', phone: '(305) 555-0144', whatsapp: '(305) 555-0144', web: null, maps: 'https://maps.example.com/brisa', city: 'Miami Beach', country: 'Estados Unidos', niche: 'hotel', source: 'directorio' },
    { business: 'Taller Auto Rápido Kendall', contact: 'Miguel Soto', phone: '(305) 555-0155', whatsapp: '(305) 555-0155', web: 'https://autorapido-demo.example.com', maps: 'https://maps.example.com/autorapido', city: 'Kendall', country: 'Estados Unidos', niche: 'taller', source: 'google-maps' },
    { business: 'Panadería Dulce Hogar', contact: 'Rosa Díaz', phone: '(305) 555-0166', whatsapp: '(305) 555-0166', web: 'https://dulcehogar-demo.example.com', maps: 'https://maps.example.com/dulcehogar', city: 'Hialeah', country: 'Estados Unidos', niche: 'panaderia', source: 'google-search' },
    { business: 'Farmacia Salud Total', contact: 'Pedro León', phone: '(305) 555-0177', whatsapp: '(305) 555-0177', web: 'https://saludtotal-demo.example.com', maps: 'https://maps.example.com/saludtotal', city: 'Miami', country: 'Estados Unidos', niche: 'farmacia', source: 'directorio' },
    { business: 'Estudio Yoga Luna', contact: 'Carmen Vega', phone: '(305) 555-0188', whatsapp: '(305) 555-0188', web: 'https://yogaluna-demo.example.com', maps: 'https://maps.example.com/yogaluna', city: 'Coral Gables', country: 'Estados Unidos', niche: 'yoga', source: 'google-maps' },
  ];

  // ── Builders ─────────────────────────────────────────────────

  function buildProspect(data, now) {
    var res = prospeccion.createProspect(data, now);
    if (!res.ok) throw new Error('seed prospect invalid: ' + res.error);
    return res.prospect;
  }

  // Full flow for one prospect: research → diagnosis → scoring →
  // offer → micro-result. Returns the prospect.
  function qualify(prospect, problems, factors, signals) {
    prospeccion.investigateProspect(prospect);
    prospeccion.diagnoseProspect(prospect, problems);
    var scored = prospeccion.scoreProspect(factors);
    prospect.score = scored.score;
    prospect.priority = scored.level;
    prospect.scoreDetail = scored;
    var sel = prospeccion.selectOffer(prospect, catalog);
    if (!sel.ok) throw new Error('seed offer failed: ' + sel.error);
    prospeccion.buildMicroResult(prospect, catalog, signals);
    return prospect;
  }

  function moveTo(prospect, stage) {
    var r = prospeccion.movePipeline(prospect, stage);
    if (!r.ok) throw new Error('seed pipeline failed: ' + r.error);
    return prospect;
  }

  // ── Seed ─────────────────────────────────────────────────────

  function seedDemoData(now) {
    var base = now ? new Date(now.getTime()) : new Date();
    var d = function (iso) { return new Date(iso); };
    var prospects = [];

    // P1. Interested, asks for a price (restaurante, level A).
    var p1 = buildProspect({
      id: 'pros-cafe-aroma', business: 'Café Aroma Coral Gables', contact: 'Lucía Méndez',
      phone: '(305) 555-0111', whatsapp: '(305) 555-0111',
      web: 'https://cafearoma-demo.example.com', maps: 'https://maps.example.com/cafearoma',
      city: 'Coral Gables', country: 'Estados Unidos', niche: 'restaurante',
      source: 'google-maps', discoveredAt: d('2026-12-05T10:00:00Z').toISOString(),
    }, base);
    qualify(p1, [
      { problem: 'El equipo no tiene cobertura dental', problemEn: 'The team has no dental coverage', evidence: 'La web del café no menciona beneficios para empleados y tiene 12 empleados según su perfil público', evidenceEn: 'The café website mentions no employee benefits, and its public profile lists 12 employees', impact: 'Rotación y ausencias por urgencias dentales', impactEn: 'Turnover and absences due to dental emergencies', severity: 5, type: 'sin_cobertura' },
      { problem: 'No responden mensajes fuera de horario', problemEn: 'They do not answer messages outside business hours', evidence: 'Su perfil de Google muestra respuestas solo en horario comercial', evidenceEn: 'Their Google profile shows replies only during business hours', impact: 'Clientes y candidatos sin respuesta', impactEn: 'Customers and candidates left unanswered', severity: 3, type: 'sin_respuesta' },
    ], { intensidad: 9, evidencia: 9, valor: 8, urgencia: 8, capacidad: 9, facilidad_demo: 8, facilidad_entrega: 8, compatibilidad: 9, recurrencia: 9, expansion: 7 },
    { monthlySearches: 120, noAnswerRate: 0.35 });
    moveTo(p1, 'calificado');
    var c1 = prospeccion.composeContact(p1, 'es');
    if (!c1.ok) throw new Error('seed contact failed: ' + c1.error);
    prospeccion.approveContact(p1);
    prospeccion.sendContact(p1); // → contactado
    var reply1 = prospeccion.classifyReply('Me interesa, ¿cuánto cuesta el plan?');
    prospeccion.setClassification(p1, reply1.state, 'reply: «Me interesa, ¿cuánto cuesta el plan?»');
    moveTo(p1, 'respondio');
    moveTo(p1, 'interesado');
    prospects.push(p1);

    // P2. Contacted, no reply yet (gimnasio, level B).
    var p2 = buildProspect({
      id: 'pros-fuerza-norte', business: 'Gimnasio Fuerza Norte', contact: 'Carlos Ruiz',
      phone: '(305) 555-0122', whatsapp: '(305) 555-0122',
      web: 'https://fuerzanorte-demo.example.com', maps: 'https://maps.example.com/fuerzanorte',
      city: 'Miami', country: 'Estados Unidos', niche: 'gimnasio',
      source: 'google-maps', discoveredAt: d('2026-12-05T11:30:00Z').toISOString(),
    }, base);
    qualify(p2, [
      { problem: 'Los entrenadores no tienen cobertura dental', problemEn: 'The trainers have no dental coverage', evidence: 'La web del gimnasio lista 8 entrenadores sin beneficios publicados', evidenceEn: 'The gym website lists 8 trainers with no published benefits', impact: 'Dificultad para retener entrenadores', impactEn: 'Hard to retain trainers', severity: 4, type: 'sin_cobertura' },
    ], { intensidad: 7, evidencia: 7, valor: 7, urgencia: 6, capacidad: 7, facilidad_demo: 7, facilidad_entrega: 7, compatibilidad: 7, recurrencia: 6, expansion: 6 },
    { monthlySearches: 80, noAnswerRate: 0.30 });
    moveTo(p2, 'calificado');
    var c2 = prospeccion.composeContact(p2, 'es');
    if (!c2.ok) throw new Error('seed contact failed: ' + c2.error);
    prospeccion.approveContact(p2);
    prospeccion.sendContact(p2); // → contactado
    prospects.push(p2);

    // P3. Qualified, contact composed but NOT approved — the
    // operator must approve it (human-in-the-loop, contabilidad, A).
    var p3 = buildProspect({
      id: 'pros-perez', business: 'Oficinas Contables Pérez & Asociados', contact: 'Ana Pérez',
      phone: '(305) 555-0133', whatsapp: '(305) 555-0133',
      web: 'https://perez-asociados-demo.example.com', maps: 'https://maps.example.com/perez',
      city: 'Miami', country: 'Estados Unidos', niche: 'contabilidad',
      source: 'google-search', discoveredAt: d('2026-12-06T09:00:00Z').toISOString(),
    }, base);
    qualify(p3, [
      { problem: 'El equipo no tiene cobertura dental', problemEn: 'The team has no dental coverage', evidence: 'La web de la firma no menciona beneficios y tiene 15 empleados según su perfil público', evidenceEn: 'The firm website mentions no benefits, and its public profile lists 15 employees', impact: 'Coste de rotación en un equipo pequeño', impactEn: 'Turnover cost in a small team', severity: 5, type: 'sin_cobertura' },
      { problem: 'No hay citas en línea', problemEn: 'There is no online appointment booking', evidence: 'Su web no ofrece reserva de citas en línea', evidenceEn: 'Their website offers no online appointment booking', impact: 'Primer contacto lento', impactEn: 'Slow first contact', severity: 3, type: 'sin_citas' },
    ], { intensidad: 9, evidencia: 8, valor: 9, urgencia: 9, capacidad: 8, facilidad_demo: 8, facilidad_entrega: 7, compatibilidad: 8, recurrencia: 8, expansion: 8 },
    { monthlySearches: 200, noAnswerRate: 0.25 });
    moveTo(p3, 'calificado');
    var c3 = prospeccion.composeContact(p3, 'es');
    if (!c3.ok) throw new Error('seed contact failed: ' + c3.error);
    // Deliberately NOT approved: the operator decides.
    prospects.push(p3);

    // P4. Just discovered; research found a gap (no website).
    var p4 = buildProspect({
      id: 'pros-brisa', business: 'Hotel Brisa del Mar', contact: 'Jorge Torres',
      phone: '(305) 555-0144', whatsapp: '(305) 555-0144',
      web: null, maps: 'https://maps.example.com/brisa',
      city: 'Miami Beach', country: 'Estados Unidos', niche: 'hotel',
      source: 'directorio', discoveredAt: d('2026-12-06T10:15:00Z').toISOString(),
    }, base);
    var inv4 = prospeccion.investigateProspect(p4);
    p4.researchGaps = inv4.gaps;
    prospects.push(p4);

    // P5. Lost: replied «no me interesa» (taller, level C).
    var p5 = buildProspect({
      id: 'pros-autorapido', business: 'Taller Auto Rápido Kendall', contact: 'Miguel Soto',
      phone: '(305) 555-0155', whatsapp: '(305) 555-0155',
      web: 'https://autorapido-demo.example.com', maps: 'https://maps.example.com/autorapido',
      city: 'Kendall', country: 'Estados Unidos', niche: 'taller',
      source: 'google-maps', discoveredAt: d('2026-12-04T14:00:00Z').toISOString(),
    }, base);
    qualify(p5, [
      { problem: 'El equipo no tiene cobertura dental', problemEn: 'The team has no dental coverage', evidence: 'La web del taller no menciona beneficios para sus 6 mecánicos', evidenceEn: 'The workshop website mentions no benefits for its 6 mechanics', impact: 'Rotación en un oficio escaso', impactEn: 'Turnover in a scarce trade', severity: 3, type: 'sin_cobertura' },
    ], { intensidad: 5, evidencia: 5, valor: 4, urgencia: 4, capacidad: 5, facilidad_demo: 5, facilidad_entrega: 5, compatibilidad: 5, recurrencia: 4, expansion: 4 },
    { monthlySearches: 60, noAnswerRate: 0.20 });
    moveTo(p5, 'calificado');
    var c5 = prospeccion.composeContact(p5, 'es');
    if (!c5.ok) throw new Error('seed contact failed: ' + c5.error);
    prospeccion.approveContact(p5);
    prospeccion.sendContact(p5);
    var reply5 = prospeccion.classifyReply('No me interesa, gracias');
    prospeccion.setClassification(p5, reply5.state, 'reply: «No me interesa, gracias»');
    moveTo(p5, 'respondio'); // the reply counts: it reached «respondio» before being lost
    prospeccion.recordObjection(p5, 'Ya tenemos seguro dental');
    prospeccion.recordLoss(p5, 'Ya tiene cobertura dental con otro proveedor');
    prospects.push(p5);

    // P6. Won (panaderia): full chain to «ganado», demo deal value.
    var p6 = buildProspect({
      id: 'pros-dulcehogar', business: 'Panadería Dulce Hogar', contact: 'Rosa Díaz',
      phone: '(305) 555-0166', whatsapp: '(305) 555-0166',
      web: 'https://dulcehogar-demo.example.com', maps: 'https://maps.example.com/dulcehogar',
      city: 'Hialeah', country: 'Estados Unidos', niche: 'panaderia',
      source: 'google-search', discoveredAt: d('2026-12-02T09:00:00Z').toISOString(),
    }, base);
    qualify(p6, [
      { problem: 'El equipo no tiene cobertura dental', problemEn: 'The team has no dental coverage', evidence: 'La web de la panadería no menciona beneficios para sus 10 empleados', evidenceEn: 'The bakery website mentions no benefits for its 10 employees', impact: 'Ausencias por urgencias dentales en producción', impactEn: 'Absences due to dental emergencies in production', severity: 5, type: 'sin_cobertura' },
    ], { intensidad: 8, evidencia: 8, valor: 8, urgencia: 7, capacidad: 8, facilidad_demo: 8, facilidad_entrega: 8, compatibilidad: 8, recurrencia: 8, expansion: 7 },
    { monthlySearches: 150, noAnswerRate: 0.40 });
    moveTo(p6, 'calificado');
    var c6 = prospeccion.composeContact(p6, 'es');
    if (!c6.ok) throw new Error('seed contact failed: ' + c6.error);
    prospeccion.approveContact(p6);
    prospeccion.sendContact(p6);
    var reply6 = prospeccion.classifyReply('Me interesa, quiero una demostración');
    prospeccion.setClassification(p6, reply6.state, 'reply: «Me interesa, quiero una demostración»');
    moveTo(p6, 'respondio');
    moveTo(p6, 'interesado');
    moveTo(p6, 'demostracion');
    moveTo(p6, 'propuesta');
    prospeccion.recordSale(p6, { expected: 1800, proposed: 1490, won: 1490, collected: 490, recurring: 99 });
    moveTo(p6, 'negociacion');
    moveTo(p6, 'ganado');
    p6.closedAt = d('2026-12-06T09:00:00Z').toISOString(); // 4 days after discovery
    prospeccion.setClassification(p6, 'cerrado', 'deal closed (demo)');
    p6.nextAction = 'seguimiento';
    p6.nextActionDate = prospeccion.nextBusinessDay(base).toISOString();
    prospects.push(p6);

    // Pending follow-ups: one per contacted prospect without a
    // reply (P2) and one for the interested prospect (P1).
    var followups = [];
    followups.push(prospeccion.createFollowup(p2, base));
    followups.push(prospeccion.createFollowup(p1, base));

    // Do-not-contact list: one entry (demo request).
    var doNotContact = prospeccion.createDoNotContactList();
    prospeccion.addDoNotContact(doNotContact, {
      business: 'Farmacia Salud Total', phone: '(305) 555-0177',
      web: 'https://saludtotal-demo.example.com', city: 'Miami',
    }, 'Pidió no ser contactada (demo)');

    return {
      seededAt: base.toISOString(),
      business: catalog.BUSINESS,
      prospects: prospects,
      followups: followups,
      doNotContact: doNotContact,
      pool: DISCOVERY_POOL,
      metrics: prospeccion.computeMetrics(prospects),
      patterns: prospeccion.patternsByNiche(prospects),
    };
  }

  function pendingFollowups(data) {
    return (data.followups || []).filter(function (f) { return f.status === 'pending'; });
  }

  function awaitingApproval(data) {
    return (data.prospects || []).filter(function (p) {
      return p.contactMessage && !p.contactApproved && p.pipeline === 'calificado';
    });
  }

  return {
    DISCOVERY_POOL: DISCOVERY_POOL,
    seedDemoData: seedDemoData,
    pendingFollowups: pendingFollowups,
    awaitingApproval: awaitingApproval,
  };
}));
