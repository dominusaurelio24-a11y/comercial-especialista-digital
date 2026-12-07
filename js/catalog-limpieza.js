/**
 * catalog-limpieza.js — Limpieza Total Miami data (DOM-15, business 2)
 *
 * The SECOND business of the catalogue-as-pure-data pattern: the
 * same prospection engine, CRM and dashboard work for this cleaning
 * company with no code change — only this data file is swapped.
 * Same shape as public/js/catalog.js.
 *
 * All data here is FICTIONAL demo data for the fictional business
 * "Limpieza Total Miami". Prices are demo prices, the address and
 * phone are fictional. The Comercial works FOR this company: it
 * prospects local businesses (offices, restaurants, hotels) to
 * offer them cleaning services.
 *
 * Used by: browser (script tag) and Node backend (require).
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ComercialCatalogLimpieza = factory();   // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  var BUSINESS = {
    name:    'Limpieza Total Miami',
    nameEs:  'Limpieza Total Miami',
    address: '2330 NW 36th Street, Miami, FL 33142',
    phone:   '(305) 555-0191',
    city:    'Miami, FL',
    type:    'cleaning_company',
  };

  var HOURS = {
    openDays:  [1, 2, 3, 4, 5, 6],
    closedDays:[0],
    openTime:  '07:00',
    closeTime: '19:00',
    label: {
      en: 'Monday – Saturday, 7:00 AM – 7:00 PM. Closed Sunday.',
      es: 'Lunes – Sábado, 7:00 AM – 7:00 PM. Cerrado domingo.',
    },
  };

  // Service ids reuse the same offer-selection map as business 1
  // (plan-corporativo → recurring cleaning plan, jornada-revision
  // → on-site cleaning visit), so selectOffer works unchanged.
  var SERVICES = [
    {
      id:          'plan-corporativo',
      icon:        '🧹',
      durationMin: 0,
      priceUSD:    149,
      name: {
        en: 'Recurring Office Cleaning Plan',
        es: 'Plan de Limpieza Recurrente para Oficinas',
      },
      description: {
        en: 'Scheduled cleaning for offices: weekly or monthly, from US$149 per visit (demo price).',
        es: 'Limpieza programada para oficinas: semanal o mensual, desde US$149 por visita (precio de demo).',
      },
    },
    {
      id:          'jornada-revision',
      icon:        '🧽',
      durationMin: 240,
      priceUSD:    289,
      name: {
        en: 'On-site Deep Cleaning Visit',
        es: 'Visita de Limpieza Profunda en el Local',
      },
      description: {
        en: 'A cleaning team visits the premises for a deep clean, from US$289 per visit (demo price).',
        es: 'Un equipo de limpieza visita el local para una limpieza profunda, desde US$289 por visita (precio de demo).',
      },
    },
    {
      id:          'blanqueamiento-grupo',
      icon:        '✨',
      durationMin: 120,
      priceUSD:    199,
      name: {
        en: 'Restaurant Cleaning',
        es: 'Limpieza para Restaurantes',
      },
      description: {
        en: 'Kitchen and dining-room cleaning for restaurants, from US$199 per visit (demo price).',
        es: 'Limpieza de cocina y salón para restaurantes, desde US$199 por visita (precio de demo).',
      },
    },
  ];

  var OFFERS = [
    {
      id:       'audit',
      priceUSD: 0,
      priceNote: { en: 'Free demo audit', es: 'Auditoría de demo gratuita' },
      name: { en: 'Free Audit', es: 'Auditoría Gratuita' },
      description: {
        en: 'We review how the business answers its customers today and show what it loses by not answering on time.',
        es: 'Revisamos cómo atiende hoy el negocio a sus clientes y mostramos lo que pierde por no contestar a tiempo.',
      },
    },
    {
      id:       'setup',
      priceUSD: 249,
      priceNote: { en: 'One-time demo price', es: 'Precio de demo, pago único' },
      name: { en: 'Setup', es: 'Puesta en Marcha' },
      description: {
        en: 'We set up the digital commercial specialist with the catalogue, hours and follow-up flow.',
        es: 'Configuramos el especialista comercial digital con el catálogo, horarios y flujo de seguimiento.',
      },
    },
    {
      id:       'monthly',
      priceUSD: 99,
      priceNote: { en: 'Per month, demo price', es: 'Por mes, precio de demo' },
      name: { en: 'Monthly Follow-up', es: 'Seguimiento Mensual' },
      description: {
        en: 'The specialist keeps prospecting and following up every month, so no conversation dies.',
        es: 'El especialista sigue prospectando y haciendo seguimiento cada mes, para que ninguna conversación muera.',
      },
    },
  ];

  // DEMO ASSUMPTION, not real data: average gross value of one
  // converted missed contact for a small cleaning company.
  var DEMO = {
    conversionValueUSD: 180,
    workingDaysPerMonth: 22,
  };

  function getService(id) {
    for (var i = 0; i < SERVICES.length; i++) {
      if (SERVICES[i].id === id) return SERVICES[i];
    }
    return null;
  }

  function getOffer(id) {
    for (var i = 0; i < OFFERS.length; i++) {
      if (OFFERS[i].id === id) return OFFERS[i];
    }
    return null;
  }

  function listServices() { return SERVICES.slice(); }
  function listOffers()   { return OFFERS.slice(); }

  return {
    BUSINESS: BUSINESS,
    HOURS: HOURS,
    SERVICES: SERVICES,
    OFFERS: OFFERS,
    DEMO: DEMO,
    getService: getService,
    getOffer: getOffer,
    listServices: listServices,
    listOffers: listOffers,
  };
}));
