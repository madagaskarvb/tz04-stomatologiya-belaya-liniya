/**
 * Приёмник заявок сайта «Белая линия».
 * Развёртка: Extensions → Apps Script → Deploy → Web app,
 *   Execute as: Me, Who has access: Anyone.
 */

const SHEET_ID   = '1N0lD_YTxQ9NJGSm7wdRz5Zsoh13a_lOhRP-bAMv2f_Y';
const SHEET_NAME = 'leads2';

const ALLOWED = {
  service:        ['consult', 'hygiene', 'treatment', 'implant', 'braces', 'kids'],
  preferred_time: ['morning', 'day', 'evening', 'weekend']
};

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'empty_body' });
    }

    var data = JSON.parse(e.postData.contents);

    if (typeof data.name === 'string') data.name = data.name.trim();
    if (typeof data.email === 'string') data.email = data.email.trim();

    // ---- Валидация ----
    var errors = [];

    if (typeof data.request_id !== 'string' || !/^REQ-[0-9a-f-]{36}$/i.test(data.request_id)) {
      errors.push('request_id');
    }

    if (typeof data.name !== 'string' || data.name.length < 2 || data.name.length > 60) {
      errors.push('name');
    }

    var phone = normalizePhone(data.phone);
    if (!/^\+7\d{10}$/.test(phone)) errors.push('phone');

    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) errors.push('email');

    if (ALLOWED.service.indexOf(data.service) === -1) errors.push('service');
    if (ALLOWED.preferred_time.indexOf(data.preferred_time) === -1) errors.push('preferred_time');

    if (data.consent !== true) errors.push('consent');

    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (key) {
      if (data[key] != null && String(data[key]).length > 200) errors.push(key);
    });

    ['request_id', 'name', 'email', 'service', 'preferred_time'].forEach(function (key) {
      if (data[key] != null && String(data[key]).length > 200) errors.push(key + '_too_long');
    });

    if (errors.length) {
      return json({ ok: false, error: 'invalid: ' + errors.join(',') });
    }

    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) return json({ ok: false, error: 'sheet_not_found' });

    // Формат столбца D — текст, чтобы +7 не терялся
    sheet.getRange('D2:D').setNumberFormat('@');

    // ---- Дедупликация по request_id ----
    var values = sheet.getDataRange().getValues();
    for (var i = 1; i < values.length; i++) {
      if (values[i][0] === data.request_id) {
        return json({ ok: true, request_id: data.request_id, duplicate: true });
      }
    }

    // ---- Запись строки. status и created_at ставит приёмник. ----
    sheet.appendRow([
      data.request_id,
      new Date(),
      data.name,
      phone,
      data.email || '',
      data.service,
      data.preferred_time,
      data.utm_source   || 'direct',
      data.utm_medium   || 'none',
      data.utm_campaign || 'not_set',
      data.utm_content  || 'not_set',
      'new'
    ]);

    // Дополнительно фиксируем формат и значение телефона в новой строке
    var row = sheet.getLastRow();
    sheet.getRange(row, 4).setNumberFormat('@').setValue(phone);

    return json({ ok: true, request_id: data.request_id });
  } catch (err) {
    return json({ ok: false, error: 'server: ' + err.message });
  }
}

function normalizePhone(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '7') return '+' + d;
  if (d.length === 11 && d[0] === '8') return '+7' + d.slice(1);
  if (d.length === 10) return '+7' + d;
  return raw;
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}