(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wm = document.getElementById('wm');
  var space = document.getElementById('wm-space');
  var target = document.getElementById('brand-text');
  var copy = document.getElementById('hero-copy');
  var veil = document.getElementById('veil');
  var chat = document.getElementById('chat');

  if (reduce) return;
  root.classList.add('anim');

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

  if (!wm || !space || !target || !copy || !veil) return;
  root.classList.add('wm-fly');

  var g = {};
  var ticking = false;

  function smooth(v) {
    v = Math.min(1, Math.max(0, v));
    return v * v * (3 - 2 * v);
  }

  function measure() {
    wm.style.transform = 'none';
    var w0 = wm.offsetWidth;
    var h0 = wm.offsetHeight;
    var s = space.getBoundingClientRect();
    var t = target.getBoundingClientRect();
    var c = copy.getBoundingClientRect();
    var sT = t.width / w0;
    g.sT = sT;
    g.x0 = (window.innerWidth - w0) / 2;
    g.y0 = s.top + window.scrollY;
    g.x1 = t.left;
    g.y1 = t.top + t.height / 2 - (h0 * sT) / 2;
    g.dist = Math.max(220, window.innerHeight * 0.6);
    var cy = c.top + window.scrollY + c.height / 2;
    var yMid = cy - g.dist / 2 - (h0 * (1 + sT)) / 4;
    g.px = g.x1 + (g.x0 - g.x1) * 0.2;
    g.py = Math.max(g.y0, 2 * yMid - 0.5 * (g.y0 + g.y1));
    update();
  }

  function update() {
    ticking = false;
    var p = Math.min(1, Math.max(0, window.scrollY / g.dist));
    var t = smooth(p);
    var a = (1 - t) * (1 - t);
    var b = 2 * t * (1 - t);
    var c = t * t;
    var x = a * g.x0 + b * g.px + c * g.x1;
    var y = a * g.y0 + b * g.py + c * g.y1;
    var s = 1 + (g.sT - 1) * t;
    wm.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    root.classList.toggle('wm-under', p > 0.1 && p < 0.75);
    veil.style.opacity = (1 - smooth((p - 0.55) / 0.25)).toFixed(3);
    wm.classList.toggle('docked', p > 0.98);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();
