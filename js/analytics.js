(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }

  var MAX_VALUE_LENGTH = 100;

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

  window.blAnalytics = {
    track: track,
    getSource: function () {
      try {
        var saved = JSON.parse(sessionStorage.getItem('bl_attribution') || '{}');
        if (saved.utm_source) return saved.utm_source;
        if (saved.referrer) return saved.referrer;
      } catch (e) {}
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
    // generate_lead и form_error отправляются только из main.js
    if (name === 'generate_lead' || name === 'form_error') return;
    track(name, paramsFromElement(el));
  });

  // Сохранение UTM / referrer без персональных данных
    (function saveAttribution() {
    try {
        var urlParams = new URLSearchParams(window.location.search);
        var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
        var saved = {};
        try { saved = JSON.parse(sessionStorage.getItem('bl_attribution') || '{}'); } catch (e) {}
        var changed = false;
        keys.forEach(function (k) {
        var v = urlParams.get(k);
        if (v) { saved[k] = cleanValue(v); changed = true; }
        });
        // referrer как источник только если utm_source ещё не задан
        if (!saved.utm_source && document.referrer) {
        try {
            var host = new URL(document.referrer).hostname;
            if (host && host !== window.location.hostname) {
            saved.referrer = cleanValue(host);
            }
        } catch (e) {}
        }
        if (changed) sessionStorage.setItem('bl_attribution', JSON.stringify(saved));
    } catch (e) {}
    })();
})();