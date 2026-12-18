(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var canvas = document.createElement('canvas');
  canvas.id = 'life';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  document.body.insertBefore(canvas, document.body.firstChild);
  root.classList.add('life');

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, lastW = 0, lastH = 0;
  var pts = [];
  var mouse = { x: null, y: null };
  var raf = 0;
  var LINK = 130;
  var GRAB = 160;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function make() {
    return { x: rnd(0, w), y: rnd(0, h), vx: rnd(-0.22, 0.22), vy: rnd(-0.22, 0.22), r: rnd(1.1, 2.3), a: rnd(0.25, 0.6) };
  }

  function size() {
    var nw = window.innerWidth, nh = window.innerHeight;
    if (nw === lastW && Math.abs(nh - lastH) < 140) return;
    lastW = nw; lastH = nh; w = nw; h = nh;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(64, Math.max(22, (w * h) / 24000)));
    while (pts.length < n) pts.push(make());
    pts.length = n;
    if (reduce) frame(true);
  }

  function frame(still) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!still) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(91,184,245,' + p.a + ')';
      ctx.fill();
      for (var j = i + 1; j < pts.length; j++) {
        var q = pts[j];
        var dx = p.x - q.x, dy = p.y - q.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          var d = Math.sqrt(d2);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = 'rgba(91,184,245,' + (0.2 * (1 - d / LINK)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      if (mouse.x !== null) {
        var mx = p.x - mouse.x, my = p.y - mouse.y;
        var md = Math.sqrt(mx * mx + my * my);
        if (md < GRAB) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = 'rgba(91,184,245,' + (0.4 * (1 - md / GRAB)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    frame(false);
    raf = window.requestAnimationFrame(loop);
  }

  function start() { if (!raf && !reduce) raf = window.requestAnimationFrame(loop); }
  function stop() { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }

  size();
  window.addEventListener('resize', size);
  if (finePointer) {
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { mouse.x = null; mouse.y = null; });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  if (reduce) frame(true); else start();
})();
