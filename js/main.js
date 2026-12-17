(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wm = document.getElementById('wm');
  var space = document.getElementById('wm-space');
  var target = document.getElementById('brand-text');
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

  if (!wm || !space || !target) return;
  root.classList.add('wm-fly');

  var g = {};
  var ticking = false;

  function measure() {
    wm.style.transform = 'none';
    var w0 = wm.offsetWidth;
    var h0 = wm.offsetHeight;
    var s = space.getBoundingClientRect();
    var t = target.getBoundingClientRect();
    var sT = t.width / w0;
    g.sT = sT;
    g.x0 = (window.innerWidth - w0) / 2;
    g.y0 = s.top + window.scrollY;
    g.x1 = t.left;
    g.y1 = t.top + t.height / 2 - (h0 * sT) / 2;
    g.dist = Math.max(220, window.innerHeight * 0.6);
    update();
  }

  function update() {
    ticking = false;
    var p = Math.min(1, Math.max(0, window.scrollY / g.dist));
    var e = p * p * (3 - 2 * p);
    var s = 1 + (g.sT - 1) * e;
    var x = g.x0 + (g.x1 - g.x0) * e;
    var y = g.y0 + (g.y1 - g.y0) * e;
    wm.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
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
