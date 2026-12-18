(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('site-header');
  var hero = document.getElementById('hero');
  var stage = document.getElementById('stage');
  var wm = document.getElementById('wm');
  var space = document.getElementById('wm-space');
  var target = document.getElementById('brand-logo') || document.getElementById('brand-text');
  var copy = document.getElementById('hero-copy');
  var veil = document.getElementById('veil');
  var chat = document.getElementById('chat');

  if (reduce) return;
  root.classList.add('anim');

  var revealTargets = document.querySelectorAll([
    'main section:not(.hero) h2',
    'main section:not(.hero) .lead',
    '.card',
    '.work',
    '.step',
    '.person',
    '.contacts',
    '#contact form',
    '.botgrid > div:first-child'
  ].join(','));
  Array.prototype.forEach.call(revealTargets, function (el) {
    el.classList.add('reveal');
  });
  var nativeScroll = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!nativeScroll && 'IntersectionObserver' in window) {
    root.classList.add('rv');
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('seen');
          ro.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(revealTargets, function (el) {
      ro.observe(el);
    });
  }

  if (chat) {
    Array.prototype.forEach.call(chat.children, function (el, i) {
      el.style.setProperty('--i', i);
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            chat.classList.add('play');
            io.disconnect();
          }
        });
      }, { threshold: 0.35 });
      io.observe(chat);
    } else {
      chat.classList.add('play');
    }
  }

  if (!header || !hero || !stage || !wm || !space || !target || !copy || !veil) return;
  root.classList.add('wm-fly');

  var g = {};
  var ticking = false;
  var lastW = window.innerWidth;

  function stableHeight() {
    var probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:100vh';
    probe.style.height = '100lvh';
    document.body.appendChild(probe);
    var h = probe.offsetHeight || window.innerHeight;
    document.body.removeChild(probe);
    return Math.max(h, window.innerHeight);
  }

  function onResize() {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    measure();
  }

  function smooth(v) {
    v = Math.min(1, Math.max(0, v));
    return v * v * (3 - 2 * v);
  }

  function measure() {
    wm.style.transform = 'none';
    var hdr = header.getBoundingClientRect().height;
    var vh = stableHeight();
    stage.style.minHeight = '';
    var natural = stage.offsetHeight;
    g.pin = natural <= vh - hdr;
    g.dist = Math.max(260, vh * 0.6);

    if (g.pin) {
      stage.style.minHeight = (vh - hdr) + 'px';
      stage.style.top = hdr + 'px';
      hero.style.height = ((vh - hdr) + g.dist) + 'px';
      root.classList.add('wm-pin');
    } else {
      stage.style.top = '';
      hero.style.height = '';
      root.classList.remove('wm-pin');
    }

    var w0 = wm.offsetWidth;
    var h0 = wm.offsetHeight;
    var st = stage.getBoundingClientRect().top;
    var rel = function (el) { return el.getBoundingClientRect().top - st; };
    var t = target.getBoundingClientRect();
    var sT = t.width / w0;

    g.h0 = h0;
    g.sT = sT;
    g.x0 = (window.innerWidth - w0) / 2;
    g.y0 = hdr + rel(space);
    g.x1 = t.left;
    g.y1 = t.top + t.height / 2 - (h0 * sT) / 2;
    g.vTop = hdr + rel(veil);
    var cy = hdr + rel(copy) + copy.offsetHeight / 2;
    var yMid = cy - (h0 * (1 + sT)) / 4;
    g.px = g.x1 + (g.x0 - g.x1) * 0.2;
    g.py = g.pin ? Math.max(g.y0, 2 * yMid - 0.5 * (g.y0 + g.y1)) : (g.y0 + g.y1) / 2;
    update();
  }

  function update() {
    ticking = false;
    var sy = window.scrollY;
    var bounce = Math.min(0, sy);
    var p = Math.min(1, Math.max(0, sy / g.dist));
    var t = smooth(p);
    var a = (1 - t) * (1 - t);
    var b = 2 * t * (1 - t);
    var c = t * t;
    var x = a * g.x0 + b * g.px + c * g.x1;
    var y = a * g.y0 + b * g.py + c * g.y1 - bounce;
    var s = 1 + (g.sT - 1) * t;
    wm.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    var bottom = y + g.h0 * s;
    root.classList.toggle('wm-under', g.pin && p < 0.9 && bottom > g.vTop + 2);
    var docked = p > 0.97;
    wm.classList.toggle('docked', docked);
    target.classList.toggle('shown', docked);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();
