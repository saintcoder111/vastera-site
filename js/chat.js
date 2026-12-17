(function () {
  var chat = document.getElementById('chat');
  if (!chat) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var tree = {
    start: {
      say: 'Здравствуйте! Чем помочь?',
      options: [['apply', 'Оставить заявку'], ['services', 'Узнать про услуги'], ['process', 'Как идёт работа']]
    },
    apply: {
      say: 'Как вас зовут и как с вами связаться?',
      options: [['applied', 'Анна, @anna_example']]
    },
    applied: {
      say: 'Спасибо, Анна. Передали заявку менеджеру.',
      options: [['start', 'Начать заново']]
    },
    services: {
      say: 'Что вас интересует?',
      options: [['site', 'Сайт'], ['shop', 'Интернет-магазин'], ['bot', 'Telegram-бот']]
    },
    site: {
      say: 'Лендинг или корпоративный сайт. Покажем макеты и запустим под ключ.',
      options: [['apply', 'Оставить заявку'], ['services', 'Другие услуги']]
    },
    shop: {
      say: 'Каталог, корзина и приём заявок. Подключим формы и аналитику.',
      options: [['apply', 'Оставить заявку'], ['services', 'Другие услуги']]
    },
    bot: {
      say: 'Бот принимает заявки, отвечает на частые вопросы и присылает уведомления вам.',
      options: [['apply', 'Оставить заявку'], ['services', 'Другие услуги']]
    },
    process: {
      say: 'Бриф, структура и дизайн, разработка, проверка, запуск. Шаги описаны выше на странице.',
      options: [['apply', 'Оставить заявку'], ['services', 'Узнать про услуги']]
    }
  };

  var busy = false;
  var timers = [];

  function later(fn, ms) {
    if (reduce) { fn(); return; }
    timers.push(window.setTimeout(fn, ms));
  }

  function addMsg(text, who) {
    var el = document.createElement('div');
    el.className = 'msg ' + who + ' msg-in';
    el.textContent = text;
    chat.appendChild(el);
    trim();
    return el;
  }

  function trim() {
    var msgs = chat.querySelectorAll('.msg');
    while (msgs.length > 8) {
      msgs[0].parentNode.removeChild(msgs[0]);
      msgs = chat.querySelectorAll('.msg');
    }
  }

  function addTyping() {
    var el = document.createElement('div');
    el.className = 'msg bot typing msg-in';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span></span><span></span><span></span>';
    chat.appendChild(el);
    return el;
  }

  function removeOptions() {
    var old = chat.querySelector('.chips');
    if (old) old.parentNode.removeChild(old);
  }

  function showOptions(opts) {
    var wrap = document.createElement('div');
    wrap.className = 'chips msg-in';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Варианты ответа');
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = o[1];
      b.setAttribute('data-to', o[0]);
      wrap.appendChild(b);
    });
    chat.appendChild(wrap);
    busy = false;
  }

  function botSays(key) {
    var node = tree[key];
    busy = true;
    var dots = reduce ? null : addTyping();
    later(function () {
      if (dots && dots.parentNode) dots.parentNode.removeChild(dots);
      addMsg(node.say, 'bot');
      showOptions(node.options);
    }, 700);
  }

  function reset() {
    timers.forEach(window.clearTimeout);
    timers = [];
    chat.innerHTML = '';
    var node = tree.start;
    addMsg(node.say, 'bot');
    showOptions(node.options);
  }

  chat.classList.add('live');
  chat.setAttribute('aria-live', 'polite');

  chat.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button.chip') : null;
    if (!btn || busy) return;
    var to = btn.getAttribute('data-to');
    if (to === 'start') { reset(); return; }
    busy = true;
    removeOptions();
    addMsg(btn.textContent, 'me');
    later(function () { botSays(to); }, 350);
  });

  reset();
})();
