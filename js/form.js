/* Заявки с сайта: валидация полей и отправка в Telegram через Cloudflare Worker.
 *
 * Воркер (worker/telegram-relay.js) принимает POST {name, phone, task} и шлёт
 * сообщение в Telegram-бот. Токен бота хранится в Cloudflare (Secret
 * TELEGRAM_TOKEN) и не светится в коде сайта. Настройка: worker/README.md.
 */
(function () {
  'use strict';

  var ENDPOINT = 'https://vastera-site.sergiopetrosian.workers.dev';
  /* Капча Turnstile: включается вписанием Site Key (Cloudflare → Turnstile).
     Пока строка пуста — форма работает без капчи. */
  var TURNSTILE_SITEKEY = '0x4AAAAAAG7E7ZTNHjHWGDMw';

  var form = document.getElementById('lead-form');
  if (!form) return;

  var nameInput = form.querySelector('[name="name"]');
  var phoneInput = form.querySelector('[name="phone"]');
  var taskInput = form.querySelector('[name="task"]');
  var hpInput = form.querySelector('[name="company"]');
  var submitBtn = form.querySelector('button[type="submit"]');
  var statusEl = form.querySelector('.form-status');

  /* Рендерим капчу Turnstile только если задан ключ */
  if (TURNSTILE_SITEKEY) {
    var tsBox = document.createElement('div');
    tsBox.className = 'cf-turnstile';
    tsBox.setAttribute('data-sitekey', TURNSTILE_SITEKEY);
    form.insertBefore(tsBox, submitBtn);
    var tsScript = document.createElement('script');
    tsScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    tsScript.async = true;
    document.head.appendChild(tsScript);
  }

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

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validate()) {
      var firstBad = form.querySelector('.invalid');
      if (firstBad) firstBad.focus();
      return;
    }

    if (hpInput && hpInput.value) return; /* honeypot: молча игнорируем ботов */

    var captcha = (window.turnstile && window.turnstile.getResponse) ? window.turnstile.getResponse() : '';
    if (TURNSTILE_SITEKEY && !captcha) {
      setStatus('Подтвердите, что вы не робот — отметка ниже.', 'err');
      return;
    }

    submitBtn.disabled = true;
    setStatus('Отправляем…');

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        task: taskInput.value.trim().slice(0, 1000),
        company: hpInput ? hpInput.value : '',
        turnstile: captcha
      })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return res.ok && data.ok;
        });
      })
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
