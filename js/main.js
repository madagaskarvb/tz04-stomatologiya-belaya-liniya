(function () {
  'use strict';

  // Мобильное меню
  var toggle = document.querySelector('[data-menu-toggle]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Копирование промокода
  var promoBtn = document.getElementById('promo-copy');
  if (promoBtn) {
    promoBtn.addEventListener('click', function () {
      var done = function () {
        if (window.blAnalytics) window.blAnalytics.track('promo_copy', { promo_code: 'CHECK500' });
        promoBtn.textContent = 'Скопировано';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('CHECK500').then(done, done);
      } else {
        done();
      }
    });
  }

  // Поиск по прайсу (debounce 1 сек)
  var priceInput = document.getElementById('price-search');
  if (priceInput) {
    var pRows = document.querySelectorAll('#price-table tbody tr');
    var timer;
    priceInput.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var term = priceInput.value.trim().toLowerCase();
        var count = 0;
        pRows.forEach(function (r) {
          var m = !term || r.textContent.toLowerCase().indexOf(term) !== -1;
          r.style.display = m ? '' : 'none';
          if (m) count++;
        });
        if (window.blAnalytics) {
          window.blAnalytics.track('price_search', {
            search_term: priceInput.value.trim(),
            results_count: String(count)
          });
        }
      }, 1000);
    });
  }

  // Фильтр врачей
  var dfilter = document.getElementById('doctor-filter');
  if (dfilter) {
    var dcards = document.querySelectorAll('[data-doctor-specialty]');
    dfilter.addEventListener('change', function () {
      var spec = dfilter.value;
      dcards.forEach(function (c) {
        c.style.display = (!spec || c.dataset.doctorSpecialty === spec) ? '' : 'none';
      });
      if (window.blAnalytics) {
        window.blAnalytics.track('doctor_filter', { specialty: spec || 'all' });
      }
    });
  }

  // Выбор услуги -> переход к форме
  document.querySelectorAll('.js-select-service').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.getAttribute('data-service-code') || '';
      window.location.href = 'contacts.html?service=' + encodeURIComponent(code) + '#booking';
    });
  });

  // thanks.html: номер заявки
  var requestIdEl = document.getElementById('request-id');
  if (requestIdEl) {
    var params = new URLSearchParams(window.location.search);
    requestIdEl.textContent = params.get('request_id') || 'REQ-—';
  }

  // ---- Форма записи ----
  var form = document.getElementById('booking-form');
  if (!form) return;

  var statusEl = document.getElementById('form-status');
  var submitBtn = document.getElementById('booking-submit');
  var phoneInput = document.getElementById('field-phone');
  var emailInput = document.getElementById('field-email');
  var serviceSelect = document.getElementById('field-service');

  var RECEIVER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxkgg9Aw9Buf__WxxSDpzSl4zCHcGlMay0uDLZ89SfIoiCa8izrXEVBhA9wmrztNiul/exec';

  function generateRequestId() {
    if (window.crypto && crypto.randomUUID) return 'REQ-' + crypto.randomUUID();
    return 'REQ-' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Заполнить скрытые UTM из сохранённой атрибуции с дефолтами
  function fillAttribution() {
    var saved = {};
    if (window.blAnalytics && typeof window.blAnalytics.getAttribution === 'function') {
      saved = window.blAnalytics.getAttribution() || {};
    } else {
      try {
        saved = JSON.parse(sessionStorage.getItem('bl_attribution') || '{}') || {};
      } catch (e) { saved = {}; }
      if (!saved.utm_source) {
        try {
          var ls = JSON.parse(localStorage.getItem('bl_attribution') || '{}');
          if (ls && ls.utm_source) saved = ls;
        } catch (e) {}
      }
    }

    var set = function (id, key, def) {
      var el = document.getElementById(id);
      if (el) el.value = (saved[key] && saved[key] !== '') ? saved[key] : def;
    };

    set('field-utm-source',   'utm_source',   'direct');
    set('field-utm-medium',   'utm_medium',   'none');
    set('field-utm-campaign', 'utm_campaign', 'not_set');
    set('field-utm-content',  'utm_content',  'not_set');

    console.info('[form] attribution filled:', {
      utm_source:   document.getElementById('field-utm-source')   ? document.getElementById('field-utm-source').value   : null,
      utm_medium:   document.getElementById('field-utm-medium')   ? document.getElementById('field-utm-medium').value   : null,
      utm_campaign: document.getElementById('field-utm-campaign') ? document.getElementById('field-utm-campaign').value : null,
      utm_content:  document.getElementById('field-utm-content')  ? document.getElementById('field-utm-content').value  : null
    });
  }

  // Предзаполнение услуги из URL
  if (serviceSelect) {
    var urlService = new URLSearchParams(window.location.search).get('service');
    if (urlService) {
      var has = Array.prototype.some.call(serviceSelect.options, function (o) { return o.value === urlService; });
      if (has) serviceSelect.value = urlService;
    }
  }

  // request_id и UTM — один раз на странице
  var reqIdField = document.getElementById('field-request-id');
  if (reqIdField) reqIdField.value = generateRequestId();
  fillAttribution();

  // Маска телефона +7 (XXX) XXX-XX-XX
  if (phoneInput) {
    phoneInput.addEventListener('input', function () {
      var d = phoneInput.value.replace(/\D/g, '').slice(0, 11);
      if (d.length && d[0] === '8') {
        d = '7' + d.slice(1);
      } else if (d.length && d[0] !== '7') {
        d = '7' + d.slice(0, 10);
      }
      var out = '';
      if (d.length) out = '+' + d[0];
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 5) out += ') ' + d.slice(4, 7);
      if (d.length >= 8) out += '-' + d.slice(7, 9);
      if (d.length >= 10) out += '-' + d.slice(9, 11);
      phoneInput.value = out;
    });
  }

  function showError(fieldId, message) {
    var input = document.getElementById(fieldId);
    var err = form.querySelector('[data-error-for="' + fieldId + '"]');
    if (input) input.classList.add('is-invalid');
    if (err) err.textContent = message;
  }

  function clearErrors() {
    ['field-name', 'field-phone', 'field-email', 'field-service', 'field-time', 'field-consent'].forEach(function (id) {
      var input = document.getElementById(id);
      var err = form.querySelector('[data-error-for="' + id + '"]');
      if (input) input.classList.remove('is-invalid');
      if (err) err.textContent = '';
    });
  }

  function validate() {
    var errors = [];
    var name = document.getElementById('field-name');
    var phone = document.getElementById('field-phone');
    var email = document.getElementById('field-email');
    var service = document.getElementById('field-service');
    var time = document.getElementById('field-time');
    var consent = document.getElementById('field-consent');

    if (!name.value.trim() || name.value.trim().length < 2) {
      errors.push({ id: 'field-name', field: 'name', type: 'empty', message: 'Укажите имя (минимум 2 символа).' });
    }

    var digits = phone.value.replace(/\D/g, '');
    if (!digits) {
      errors.push({ id: 'field-phone', field: 'phone', type: 'empty', message: 'Укажите телефон.' });
    } else if (!/^7\d{10}$/.test(digits)) {
      errors.push({ id: 'field-phone', field: 'phone', type: 'invalid_phone', message: 'Введите телефон в формате +7 (900) 000-00-00.' });
    }

    if (email.value.trim() && !/^\S+@\S+\.\S+$/.test(email.value.trim())) {
      errors.push({ id: 'field-email', field: 'email', type: 'invalid_email', message: 'Проверьте e-mail.' });
    }

    if (!service.value) {
      errors.push({ id: 'field-service', field: 'service', type: 'empty', message: 'Выберите услугу.' });
    }

    if (!time.value) {
      errors.push({ id: 'field-time', field: 'preferred_time', type: 'empty', message: 'Выберите удобное время.' });
    }

    if (!consent.checked) {
      errors.push({ id: 'field-consent', field: 'consent', type: 'no_consent', message: 'Нужно согласие на обработку персональных данных.' });
    }

    return errors;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearErrors();

    var errors = validate();
    if (errors.length) {
      errors.forEach(function (err) {
        showError(err.id, err.message);
        if (window.blAnalytics) {
          window.blAnalytics.track('form_error', { field_name: err.field, error_type: err.type });
        }
      });
      var first = document.getElementById(errors[0].id);
      if (first) first.focus();
      if (statusEl) statusEl.textContent = 'Проверьте выделенные поля.';
      return;
    }

    var payload = {
      request_id:     document.getElementById('field-request-id').value,
      name:           document.getElementById('field-name').value.trim(),
      phone:          document.getElementById('field-phone').value.trim(),
      email:          document.getElementById('field-email').value.trim(),
      service:        document.getElementById('field-service').value,
      preferred_time: document.getElementById('field-time').value,
      utm_source:     document.getElementById('field-utm-source').value,
      utm_medium:     document.getElementById('field-utm-medium').value,
      utm_campaign:   document.getElementById('field-utm-campaign').value,
      utm_content:    document.getElementById('field-utm-content').value,
      consent:        true
    };

    console.info('[form] payload:', payload);

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.dataset.text = submitBtn.textContent;
      submitBtn.textContent = 'Отправляем…';
    }
    if (statusEl) statusEl.textContent = '';

    fetch(RECEIVER_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
    .then(function (r) { return r.json(); })
    .then(function (result) {
      if (result && result.ok === true) {
        if (window.blAnalytics) {
          window.blAnalytics.track('generate_lead', {
            lead_service: payload.service,
            lead_source:  payload.utm_source
          });
        }
        setTimeout(function () {
          window.location.href = 'thanks.html?request_id=' +
            encodeURIComponent(result.request_id || payload.request_id);
        }, 400);
      } else {
        throw new Error((result && result.error) || 'receiver_not_ok');
      }
    })
    .catch(function () {
      if (window.blAnalytics) {
        window.blAnalytics.track('form_error', { field_name: 'form', error_type: 'server' });
      }
      if (statusEl) statusEl.textContent = 'Не удалось отправить заявку. Позвоните: +7 (900) 404-04-40.';
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.dataset.text || 'Записаться на приём';
      }
    });
  });
})();