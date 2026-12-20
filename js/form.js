/* Заявки с сайта: валидация полей и отправка в Telegram.
 *
 * Два способа доставки (приоритет — у воркера):
 *  1) ENDPOINT — адрес Cloudflare Worker (см. worker/README.md). Рекомендуется:
 *     токен бота хранится на сервере, а не в коде сайта.
 *  2) Прямая отправка через Telegram API из браузера (без настроек).
 *
 * ВАЖНО: TELEGRAM_TOKEN виден посетителям в коде сайта. Используйте бота
 * только для уведомлений о заявках и не переписывайте в нём с клиентами.
 * При желании перевыпустите токен у @BotFather (/revoke) и подключите воркер.
 */
(function () {
  'use strict';

  var TELEGRAM_TOKEN = '9297971602:AAHzQ6yn0MjnfrqkKdcB_0Mqk24nwkybnMk';
  var TELEGRAM_CHAT_ID = ''; /* ← сюда ваш chat_id (см. worker/README.md, шаг 2) */
  var ENDPOINT = ''; /* ← опционально: URL воркера, напр. https://vastep-form.xxxx.workers.dev */

  var form = document.getElementById('lead-form');
  if (!form) return;

  var nameInput = form.querySelector('[name="name"]');
  var phoneInput = form.querySelector('[name="phone"]');
  var taskInput = form.querySelector('[name="task"]');
  var hpInput = form.querySelector('[name="company"]');
  var submitBtn = form.querySelector('button[type="submit"]');
  var statusEl = form.querySelector('.form-status');

  var NAME_RE = /^[\p{L}](?:[\p{L}\s\-]{0,48}[\p{L}])?$/u; /* только буквы, пробел и дефис */
  var LETTERS_RE = /[^\p{L}\s\-]/gu; /* всё, кроме букв, пробела и дефиса */

  function digitsOf(v) { return v.replace(/\D/g, ''); }

  /* Маска телефона: +7 (999) 123-45-67 */
  function formatPhone(v) {
    var d = digitsOf(v);
    if (!d) return '';
    if (d.charAt(0) === '8') d = '7' + d.slice(1);
    if (d.charAt(0) !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var x = d.slice(1);
    var out = '+7';
    if (x.length) out += ' (' + x.slice(0, 3);
    if (x.length >= 3) out += ')';
    if (x.length > 3) out += ' ' + x.slice(3, 6);
    if (x.length > 6) out += '-' + x.slice(6, 8);
    if (x.length > 8) out += '-' + x.slice(8, 10);
    return out;
  }

  /* Имя: ввод только букв */
  nameInput.addEventListener('input', function () {
    var clean = nameInput.value.replace(LETTERS_RE, '');
    if (clean !== nameInput.value) nameInput.value = clean;
    clearError(nameInput);
  });

  /* Телефон: ввод только цифр, автоматическая маска */
  phoneInput.addEventListener('input', function () {
    phoneInput.value = formatPhone(phoneInput.value);
    clearError(phoneInput);
  });

  function setError(input, errId, message) {
    var err = document.getElementById(errId);
    input.classList.add('invalid');
    input.setAttribute('aria-invalid', 'true');
    if (err) { err.textContent = message; err.hidden = false; }
  }

  function clearError(input) {
    input.classList.remove('invalid');
    input.removeAttribute('aria-invalid');
    var err = document.getElementById('err-' + input.name);
    if (err) { err.hidden = true; err.textContent = ''; }
  }

  function validate() {
    var ok = true;
    var name = nameInput.value.trim();
    if (!NAME_RE.test(name) || name.length < 2) {
      setError(nameInput, 'err-name', 'Имя может содержать только буквы (минимум 2).');
      ok = false;
    } else clearError(nameInput);

    if (digitsOf(phoneInput.value).length !== 11) {
      setError(phoneInput, 'err-phone', 'Введите телефон в формате +7 (999) 123-45-67.');
      ok = false;
    } else clearError(phoneInput);

    return ok;
  }

  function setStatus(message, kind) {
    statusEl.textContent = message;
    statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
  }

  function messageText(data) {
    return 'Заявка с сайта vastep.ru\n' +
      'Имя: ' + data.name + '\n' +
      'Телефон: ' + data.phone + '\n' +
      'Задача: ' + (data.task || '—');
  }

  /* Вариант 1: воркер (токен на сервере) */
  function sendViaWorker(data) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        return res.ok && j.ok;
      });
    });
  }

  /* Вариант 2: напрямую в Telegram API из браузера (form-urlencoded, без preflight) */
  function sendViaTelegram(data) {
    var body = new URLSearchParams();
    body.set('chat_id', TELEGRAM_CHAT_ID);
    body.set('text', messageText(data));
    return fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
      method: 'POST',
      body: body
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        return res.ok && j.ok;
      });
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validate()) {
      var firstBad = form.querySelector('.invalid');
      if (firstBad) firstBad.focus();
      return;
    }

    if (hpInput && hpInput.value) return; /* honeypot: молча игнорируем ботов */

    if (!ENDPOINT && !TELEGRAM_CHAT_ID) {
      setStatus('Приём заявок ещё не подключён: не задан chat_id в js/form.js.', 'err');
      return;
    }

    var payload = {
      name: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      task: taskInput.value.trim().slice(0, 1000),
      company: hpInput ? hpInput.value : ''
    };

    submitBtn.disabled = true;
    setStatus('Отправляем…');

    (ENDPOINT ? sendViaWorker(payload) : sendViaTelegram(payload))
      .then(function (ok) {
        if (ok) {
          form.reset();
          setStatus('Спасибо! Заявка отправлена — мы свяжемся с вами в ближайшее время.', 'ok');
        } else {
          setStatus('Не получилось отправить заявку. Напишите нам в Telegram: @saint_webdesign', 'err');
        }
      })
      .catch(function () {
        setStatus('Не получилось отправить заявку. Напишите нам в Telegram: @saint_webdesign', 'err');
      })
      .then(function () {
        submitBtn.disabled = false;
      });
  });
})();
