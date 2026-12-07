/**
 * catalog.js — Clínica Dental Sonrisa Miami data (DOM-15, business 1)
 *
 * This is the ONLY file that changes when the template is used
 * for a different business. The prospection engine, the scoring,
 * the CRM and the dashboard never import business-specific data
 * from anywhere else.
 * (Second business: public/js/catalog-limpieza.js — same shape.)
 *
 * All data here is FICTIONAL demo data for the fictional business
 * "Clínica Dental Sonrisa Miami" (see .kiro/steering/product.md).
 * Prices are demo prices ("from" price shown in the console), the
 * address and phone are fictional. Nothing here is real-business
 * data. The Comercial works FOR this clinic: it prospects local
 * businesses (employers) to offer them corporate dental plans and
 * on-site check-up days for their teams.
 *
 * The round-2 commercial proposal (US$1,990 setup + US$397/month)
 * is an UNAPPROVED proposal — it appears nowhere in this file and
 * nowhere in the bundle; David decides. No price in this file is
 * a real price: every price is labelled demo.
 *
 * Used by: browser (script tag) and Node backend (require).
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ComercialCatalog = factory();   // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  // ── Business info ────────────────────────────────────────────
  // Fictional business (demo). Address and phone are fictional.
  var BUSINESS = {
    name:    'Clínica Dental Sonrisa Miami',
    nameEs:  'Clínica Dental Sonrisa Miami',
    address: '820 SW 8th Street, Miami, FL 33130',
    phone:   '(305) 555-0173',
    city:    'Miami, FL',
    type:    'dental_clinic',
  };

  // ── Hours ────────────────────────────────────────────────────
  // openDays: 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
  var HOURS = {
    openDays:  [1, 2, 3, 4, 5, 6],   // Mon–Sat
    closedDays:[0],                   // Sun
    openTime:  '08:00',
    closeTime: '18:00',
    label: {
      en: 'Monday – Saturday, 8:00 AM – 6:00 PM. Closed Sunday.',
      es: 'Lunes – Sábado, 8:00 AM – 6:00 PM. Cerrado domingo.',
    },
  };

  // ── Services ─────────────────────────────────────────────────
  // priceUSD is the demo "from" price shown in the console.
  // Service ids are the ones the offer-selection map in
  // prospeccion.js points to (plan-corporativo, jornada-revision).
  var SERVICES = [
    {
      id:          'plan-corporativo',
      icon:        '🦷',
      durationMin: 0,
      priceUSD:    49,
      name: {
        en: 'Corporate Dental Plan',
        es: 'Plan Dental Corporativo',
      },
      description: {
        en: 'Dental coverage for a company team: check-ups, cleanings and emergency care, from US$49 per employee per month (demo price).',
        es: 'Cobertura dental para el equipo de una empresa: revisiones, limpiezas y urgencias, desde US$49 por empleado al mes (precio de demo).',
      },
    },
    {
      id:          'jornada-revision',
      icon:        '🩺',
      durationMin: 240,
      priceUSD:    299,
      name: {
        en: 'On-site Check-up Day',
        es: 'Jornada de Revisión en la Empresa',
      },
      description: {
        en: 'A dental team visits the company for a day: check-ups and cleanings on site, from US$299 per day (demo price).',
        es: 'Un equipo dental visita la empresa por un día: revisiones y limpiezas en el lugar, desde US$299 por jornada (precio de demo).',
      },
    },
    {
      id:          'blanqueamiento-grupo',
      icon:        '✨',
      durationMin: 60,
      priceUSD:    99,
      name: {
        en: 'Group Whitening',
        es: 'Blanqueamiento en Grupo',
      },
      description: {
        en: 'Whitening sessions for teams of 5 or more, from US$99 per person (demo price).',
        es: 'Sesiones de blanqueamiento para grupos de 5 o más, desde US$99 por persona (precio de demo).',
      },
    },
  ];

  // ── Commercial offers (the DOMINUS package, demo prices) ─────
  // audit: free demo audit. setup / monthly: demo prices of the
  // DOM-06 pattern — these are DEMO prices of the template, not
  // the unapproved round-2 proposal (US$1,990 + US$397/month),
  // which is deliberately absent from this bundle.
  var OFFERS = [
    {
      id:       'audit',
      priceUSD: 0,
      priceNote: {
        en: 'Free demo audit',
        es: 'Auditoría de demo gratuita',
      },
      name: {
        en: 'Free Audit',
        es: 'Auditoría Gratuita',
      },
      description: {
        en: 'We review how the business answers its customers today and show what it loses by not answering on time.',
        es: 'Revisamos cómo atiende hoy el negocio a sus clientes y mostramos lo que pierde por no contestar a tiempo.',
      },
    },
    {
      id:       'setup',
      priceUSD: 249,
      priceNote: {
        en: 'One-time demo price',
        es: 'Precio de demo, pago único',
      },
      name: {
        en: 'Setup',
        es: 'Puesta en Marcha',
      },
      description: {
        en: 'We set up the digital commercial specialist with the catalogue, hours and follow-up flow.',
        es: 'Configuramos el especialista comercial digital con el catálogo, horarios y flujo de seguimiento.',
      },
    },
    {
      id:       'monthly',
      priceUSD: 99,
      priceNote: {
        en: 'Per month, demo price',
        es: 'Por mes, precio de demo',
      },
      name: {
        en: 'Monthly Follow-up',
        es: 'Seguimiento Mensual',
      },
      description: {
        en: 'The specialist keeps prospecting and following up every month, so no conversation dies.',
        es: 'El especialista sigue prospectando y haciendo seguimiento cada mes, para que ninguna conversación muera.',
      },
    },
  ];

  // ── Demo economics (for the micro-result estimate) ───────────
  // DEMO ASSUMPTION, not real data: average gross value of one
  // converted missed contact for a small dental clinic. Used ONLY
  // to compute the "demo estimate" micro-result, which is always
  // labelled as an estimate, never as the prospect's real numbers.
  var DEMO = {
    conversionValueUSD: 120,
    workingDaysPerMonth: 22,
  };

  // ── Lookups ──────────────────────────────────────────────────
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
