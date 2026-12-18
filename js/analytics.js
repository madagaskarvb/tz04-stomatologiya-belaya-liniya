(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }

  var MAX_VALUE_LENGTH = 100;
  var ATTR_KEY = 'bl_attribution';
  var ATTR_TTL_MS = 24 * 60 * 60 * 1000; // резервный localStorage живёт 24 часа

  function cleanValue(value) {
    if (value === null || value === undefined) return '';
    var str = String(value).trim();
    return str.length > MAX_VALUE_LENGTH ? str.slice(0, MAX_VALUE_LENGTH) : str;
  }

  function track(eventName, params) {
    if (!eventName || typeof eventName !== 'string') return;
    var safeParams = {};
    if (params) {
      Object.keys(params).forEach(function (key) {
        if (/^[a-z][a-z0-9_]{0,39}$/.test(key)) {
          safeParams[key] = cleanValue(params[key]);
        }
      });
    }
    window.gtag('event', eventName, safeParams);
    console.info('[GA4]', eventName, safeParams);
  }

  // ---------- Атрибуция (UTM) ----------

  function readAttribution() {
    // 1. sessionStorage — приоритет
    try {
      var raw = sessionStorage.getItem(ATTR_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && typeof data === 'object') return data;
      }
    } catch (e) {}

    // 2. localStorage — резерв, только если не старше TTL
    try {
      var raw2 = localStorage.getItem(ATTR_KEY);
      if (raw2) {
        var data2 = JSON.parse(raw2);
        if (data2 && typeof data2 === 'object') {
          var ts = Number(data2.__ts || 0);
          if (Date.now() - ts <= ATTR_TTL_MS) return data2;
        }
      }
    } catch (e) {}

    return {};
  }

  function writeAttribution(data) {
    try {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(data));
    } catch (e) {}

    try {
      var forLocal = {};
      Object.keys(data).forEach(function (k) {
        if (k !== '__ts') forLocal[k] = data[k];
      });
      forLocal.__ts = Date.now();
      localStorage.setItem(ATTR_KEY, JSON.stringify(forLocal));
    } catch (e) {}
  }

  function saveAttribution() {
    try {
      var urlParams = new URLSearchParams(window.location.search);
      var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
      var saved = readAttribution();
      var changed = false;

      keys.forEach(function (key) {
        var val = urlParams.get(key);
        if (val) {
          saved[key] = cleanValue(val);
          changed = true;
        }
      });

      // Referrer как источник — только если UTM ещё не было
      if (!saved.utm_source && document.referrer) {
        try {
          var refHost = new URL(document.referrer).hostname;
          if (refHost && refHost !== window.location.hostname) {
            saved.referrer = cleanValue(refHost);
            changed = true;
          }
        } catch (e) {}
      }

      if (changed) {
        writeAttribution(saved);
        console.info('[GA4] attribution saved:', saved);
      } else {
        console.info('[GA4] attribution kept:', saved);
      }
    } catch (e) {
      console.warn('[GA4] attribution error:', e);
    }
  }

  window.blAnalytics = {
    track: track,
    getAttribution: function () { return readAttribution(); },
    getSource: function () {
      var a = readAttribution();
      if (a.utm_source) return a.utm_source;
      if (a.referrer) return a.referrer;
      return 'direct';
    }
  };

  var PARAM_MAP = {
    'data-button-name': 'button_name',
    'data-page-section': 'page_section',
    'data-service-name': 'service_name',
    'data-price-from': 'price_from',
    'data-doctor-id': 'doctor_id',
    'data-specialty': 'specialty',
    'data-contact-type': 'contact_type',
    'data-messenger': 'messenger',
    'data-network': 'network',
    'data-map-service': 'map_service',
    'data-promo-code': 'promo_code',
    'data-field-name': 'field_name',
    'data-error-type': 'error_type'
  };

  function paramsFromElement(el) {
    var params = {};
    Object.keys(PARAM_MAP).forEach(function (attr) {
      if (el.hasAttribute(attr)) {
        params[PARAM_MAP[attr]] = el.getAttribute(attr);
      }
    });
    return params;
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-event]');
    if (!el) return;
    var name = el.getAttribute('data-event');
    if (!name) return;
    if (name === 'generate_lead' || name === 'form_error') return;
    track(name, paramsFromElement(el));
  });

  saveAttribution();
})();