/* Cloudflare Worker: приём заявок с сайта vastep.ru и отправка в Telegram.
 *
 * Переменные окружения (Worker → Settings → Variables and Secrets):
 *   TELEGRAM_TOKEN   — токен бота от @BotFather (Secret)
 *   TELEGRAM_CHAT_ID — ваш chat_id или id группы (Secret)
 *
 * Пошаговая инструкция по настройке: worker/README.md
 */

var ALLOWED_ORIGINS = [
  'https://vastep.ru',
  'https://www.vastep.ru',
  'https://saintcoder111.github.io',
  'http://localhost:8080'
];

/* Простое ограничение частоты: не более 5 заявок с одного IP за 10 минут */
var RATE = new Map();
function rateLimited(ip) {
  var now = Date.now();
  var hits = (RATE.get(ip) || []).filter(function (t) { return now - t < 10 * 60 * 1000; });
  if (hits.length >= 5) { RATE.set(ip, hits); return true; }
  hits.push(now);
  RATE.set(ip, hits);
  return false;
}

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Origin'
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(origin))
  });
}

/* Только буквы, пробел и дефис; от 2 до 50 символов */
var NAME_RE = /^[\p{L}](?:[\p{L}\s\-]{0,48}[\p{L}])?$/u;

export default {
  async fetch(request, env) {
    var origin = request.headers.get('Origin') || '';

    /* Запросы с чужих сайтов (браузерные) — отклоняем: форма живёт только на vastep.ru */
    if (origin && ALLOWED_ORIGINS.indexOf(origin) === -1) {
      return json({ ok: false, error: 'forbidden' }, 403, '');
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors(origin) });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method' }, 405, origin);
    }

    var ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (rateLimited(ip)) {
      return json({ ok: false, error: 'rate' }, 429, origin);
    }

    var data;
    try {
      data = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'bad json' }, 400, origin);
    }

    /* honeypot: боты заполняют скрытое поле — молча принимаем, но не шлём */
    if (data && data.company) {
      return json({ ok: true }, 200, origin);
    }

    var name = String((data && data.name) || '').trim();
    var phone = String((data && data.phone) || '').trim();
    var task = String((data && data.task) || '').trim().slice(0, 1000);

    if (!NAME_RE.test(name)) {
      return json({ ok: false, error: 'bad name' }, 422, origin);
    }
    if (phone.replace(/\D/g, '').length !== 11) {
      return json({ ok: false, error: 'bad phone' }, 422, origin);
    }

    /* Капча Turnstile: проверяем, если задан секрет TURNSTILE_SECRET (см. worker/README.md) */
    if (env.TURNSTILE_SECRET) {
      var captcha = String((data && data.turnstile) || '');
      if (!captcha) {
        return json({ ok: false, error: 'captcha required' }, 422, origin);
      }
      var vr = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: captcha, remoteip: ip })
      });
      var vj = await vr.json().catch(function () { return {}; });
      if (!vj.success) {
        return json({ ok: false, error: 'captcha failed' }, 422, origin);
      }
    }
    if (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json({ ok: false, error: 'not configured' }, 500, origin);
    }

    var text = 'Заявка с сайта vastep.ru\n' +
      'Имя: ' + name + '\n' +
      'Телефон: ' + phone + '\n' +
      'Задача: ' + (task || '—');

    var tg = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text })
    });

    if (!tg.ok) {
      return json({ ok: false, error: 'telegram' }, 502, origin);
    }
    return json({ ok: true }, 200, origin);
  }
};
