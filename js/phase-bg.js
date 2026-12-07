/* =========================================================================
   实时 InSAR 相位场背景
   低分辨率 Canvas 2D 计算 + CSS 放大；指针扰动、点击波纹、滚动演化。
   质量档位：high / medium / low / static（reduced-motion、saveData、弱设备）。
   ========================================================================= */
(function () {
  "use strict";

  var canvas = document.getElementById("phaseField");
  if (!canvas) return;
  var ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var memory = navigator.deviceMemory || 8;
  var cores = navigator.hardwareConcurrency || 8;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

  var QUALITY = {
    static: { scale: .46, max: 210000, fps: 0, particles: 0, dust: 0 },
    low:    { scale: .24, max: 60000,  fps: 12, particles: 10, dust: .06 },
    medium: { scale: .30, max: 95000, fps: 20, particles: 18, dust: .07 },
    high:   { scale: .36, max: 135000, fps: 24, particles: 28, dust: .09 }
  };

  var tier;
  if (reduced || saveData) tier = "static";
  else if (memory <= 4 || cores <= 4) tier = "medium";
  else if (coarse) tier = "medium";
  else tier = "high";
  var q = QUALITY[tier];

  var W = 0, H = 0, image = null, pixels = null;
  var particles = [];
  var sections = [];
  var MODES = [
    { ring: 1.00, para: .08, diag: .05, cx: .72, cy: .42 }, // hero
    { ring: .10, para: 1.00, diag: .16, cx: .28, cy: .50 }, // about
    { ring: .30, para: .25, diag: 1.00, cx: .74, cy: .54 }, // research
    { ring: 1.08, para: .05, diag: .08, cx: .64, cy: .39 }, // works
    { ring: .18, para: 1.00, diag: .72, cx: .58, cy: .50 }, // lab
    { ring: .06, para: 1.00, diag: .22, cx: .80, cy: .50 }, // publications
    { ring: .12, para: .30, diag: 1.00, cx: .30, cy: .58 }, // code
    { ring: .78, para: .52, diag: .10, cx: .50, cy: .52 }  // contact
  ];
  var mode = { ring: 1, para: .08, diag: .05, cx: .72, cy: .42 };
  var target = mode;
  var pointer = { x: .5, y: .5, tx: .5, ty: .5, active: false };
  var ripples = [];
  var dragging = false;
  var lastRipple = 0;
  var scrollN = 0;
  var maxScroll = 1;
  var time = 0;
  var raf = 0;
  var lastFrame = 0;
  var lastSample = 0;
  var costSum = 0;
  var costCount = 0;
  var frames = 0;
  var fps = 0;
  var running = false;
  var lastModeCheck = 0;
  var renderCount = 0;
  var lastRenderAt = 0;
  var lastInteract = 0;
  var lastScrollN = -1;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function sizeCanvas() {
    var vw = Math.max(320, window.innerWidth);
    var vh = Math.max(320, window.innerHeight);
    var w = Math.round(vw * q.scale);
    w = clamp(w, 240, 560);
    var h = Math.round(vh * w / vw);
    if (w * h > q.max) h = Math.round(q.max / w);
    W = w; H = h;
    canvas.width = W;
    canvas.height = H;
    image = ctx.createImageData(W, H);
    pixels = image.data;

    particles = [];
    for (var i = 0; i < q.particles; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        z: .25 + Math.random() * .9,
        r: .45 + Math.random() * 1.15,
        vx: .12 + Math.random() * .3,
        vy: -.05 - Math.random() * .18
      });
    }
  }

  function initSections() {
    var ids = ["hero", "about", "research", "works", "lab", "publications", "code", "contact"];
    sections = [];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) sections.push(el);
    }
  }

  function pickMode() {
    var mid = window.innerHeight * .48;
    var best = 0, bestD = Infinity;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      var c = r.top + r.height * .5;
      var d = Math.abs(c - mid);
      if (d < bestD) { bestD = d; best = i; }
    }
    return MODES[Math.min(best, MODES.length - 1)];
  }

  function addRipple(x, y, amp) {
    var now = performance.now();
    if (now - lastRipple < 90) return;
    lastRipple = now;
    ripples.push({ x: x, y: y, t: now * .001, amp: amp || 1 });
    if (ripples.length > 4) ripples.shift();
  }

  function render(now) {
    if (!pixels) return;
    var t = now * .001;
    time = t;
    renderCount++;
    lastRenderAt = now;
    var doc = document.documentElement;
    maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    scrollN = clamp((window.pageYOffset || doc.scrollTop || 0) / maxScroll, 0, 1);
    if (Math.abs(scrollN - lastScrollN) > .0004) {
      lastScrollN = scrollN;
      lastInteract = now;
    }

    if (t - lastModeCheck > .25) {
      lastModeCheck = t;
      target = pickMode();
    }
    mode.ring += (target.ring - mode.ring) * .026;
    mode.para += (target.para - mode.para) * .026;
    mode.diag += (target.diag - mode.diag) * .026;
    mode.cx += (target.cx - mode.cx) * .026;
    mode.cy += (target.cy - mode.cy) * .026;

    pointer.x += (pointer.tx - pointer.x) * .08;
    pointer.y += (pointer.ty - pointer.y) * .08;

    var aspect = W / H;
    var phaseTime = t * .20 + scrollN * 4.6;
    var cx = mode.cx, cy = mode.cy;
    var ringW = mode.ring, paraW = mode.para, diagW = mode.diag;
    var p = pixels;
    var idx = 0;

    // 预先计算横向波动，避免逐像素重复三角函数
    var xWave = new Float32Array(W);
    var xNoise = new Float32Array(W);
    var xDiag = new Float32Array(W);
    for (var ix = 0; ix < W; ix++) {
      var nx0 = ix / W;
      xWave[ix] = Math.sin(nx0 * 3.1 + t * .08) * .55 + nx0 * 2.4;
      xNoise[ix] = Math.sin(nx0 * 8.7 + t * .18) * .78 + Math.sin(nx0 * 5.4 + t * .09) * .44;
      xDiag[ix] = nx0 * .78 * 30;
    }

    for (var y = 0; y < H; y++) {
      var ny = y / H;
      var py = ny - cy;
      var yNoise = Math.sin(ny * 7.1 - t * .14) * .62;
      var yDiag = ny * 30;
      for (var x = 0; x < W; x++) {
        var nx = x / W;
        var dx = (nx - cx) * aspect;
        var dy = py;
        var rad = Math.sqrt(dx * dx + dy * dy);

        var ring = rad * 40;
        var para = ny * 27 + xWave[x];
        var diag = xDiag[x] + yDiag;

        var phase = ring * ringW + para * paraW + diag * diagW + phaseTime;
        phase += xNoise[x] + yNoise;

        if (pointer.active) {
          var px = (nx - pointer.x) * aspect;
          var py2 = ny - pointer.y;
          var pd = Math.sqrt(px * px + py2 * py2);
          phase += 1.15 * Math.exp(-pd * pd * 36) * Math.sin(pd * 26 - t * 2.2);
        }

        for (var k = 0; k < ripples.length; k++) {
          var rp = ripples[k];
          var age = t - rp.t;
          if (age > 2.4) continue;
          var rdx = (nx - rp.x) * aspect;
          var rdy = ny - rp.y;
          var rd = Math.sqrt(rdx * rdx + rdy * rdy);
          var front = age * .62;
          phase += rp.amp * Math.exp(-Math.pow(rd - front, 2) * 32) * Math.exp(-age * .9) * Math.sin(rd * 22 - age * 5);
        }

        var line = Math.pow(1 - Math.abs(Math.cos(phase * .5)), 22);
        var smooth = .5 + .5 * Math.sin(phase);
        var base = 9 + 11 * smooth;
        var lr = 86 * line;
        var lg = 68 * line;
        var lb = 42 * line;

        p[idx] = base + 4 * smooth + lr;
        p[idx + 1] = base + 8 + 11 * smooth + lg;
        p[idx + 2] = base + 6 + 7 * smooth + lb;
        p[idx + 3] = 255;
        idx += 4;
      }
    }

    ctx.putImageData(image, 0, 0);

    // 景深尘埃
    if (q.particles) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var n = 0; n < particles.length; n++) {
        var d = particles[n];
        var ax = (d.x + t * .0035 * d.vx + scrollN * d.z * .04 + (pointer.x - .5) * d.z * .05) % 1.12;
        var ay = (d.y + t * .0022 * d.vy + scrollN * d.z * .06 + (pointer.y - .5) * d.z * .04) % 1.12;
        if (ax < 0) ax += 1.12;
        if (ay < 0) ay += 1.12;
        ax -= .06; ay -= .06;
        ctx.fillStyle = "rgba(212, 198, 168," + (q.dust + d.z * .07).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(ax * W, ay * H, d.r * (.7 + d.z * .9), 0, 6.2832);
        ctx.fill();
      }
      ctx.restore();
    }

    if (costSum >= 0) {
      frames++;
      var nowMs = performance.now();
      fps = frames > 1 && nowMs > lastSample ? 1000 / ((nowMs - lastSample) / frames) : 0;
      if (nowMs - lastSample > 1200) {
        lastSample = nowMs;
        frames = 0;
      }
    }

    for (var r = ripples.length - 1; r >= 0; r--) {
      if (t - ripples[r].t > 2.4) ripples.splice(r, 1);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    var idle = ripples.length === 0 && !dragging && now - lastInteract > 5000;
    var interval = (1000 / q.fps) * (idle ? 2 : 1);
    if (now - lastFrame < interval) return;
    lastFrame = now;

    var start = performance.now();
    render(now);
    var cost = performance.now() - start;
    costSum += cost;
    costCount++;

    if (costCount >= 45) {
      var avg = costSum / costCount;
      costSum = 0;
      costCount = 0;
      if (tier === "high" && avg > 15) {
        setTier("medium");
      } else if (tier === "medium" && avg > 18) {
        setTier("low");
      }
      window.__phaseStats = { tier: tier, fps: Math.round(fps), cost: +avg.toFixed(2), width: W, height: H };
    }
  }

  function start() {
    if (running || q.fps === 0) return;
    running = true;
    lastFrame = performance.now() - 1000 / q.fps;
    lastSample = performance.now();
    costSum = 0;
    costCount = 0;
    frames = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function setTier(name) {
    tier = name;
    q = QUALITY[tier];
    if (q.fps === 0) {
      stop();
      sizeCanvas();
      render(performance.now());
      window.__phaseStats = { tier: tier, fps: 0, cost: 0, width: W, height: H };
      return;
    }
    stop();
    sizeCanvas();
    start();
  }

  function onResize() {
    sizeCanvas();
    if (q.fps === 0) render(performance.now());
  }

  function onPointerMove(e) {
    if (q.fps === 0) return;
    pointer.tx = e.clientX / window.innerWidth;
    pointer.ty = e.clientY / window.innerHeight;
    pointer.active = true;
    lastInteract = performance.now();
    if (dragging) addRipple(pointer.tx, pointer.ty, .9);
  }

  function onPointerDown(e) {
    pointer.tx = e.clientX / window.innerWidth;
    pointer.ty = e.clientY / window.innerHeight;
    pointer.active = true;
    dragging = true;
    lastInteract = performance.now();
    addRipple(pointer.tx, pointer.ty, 1.3);
  }

  function onPointerUp() { dragging = false; }

  function onLeave() {
    pointer.active = false;
    dragging = false;
  }

  function init() {
    initSections();
    sizeCanvas();
    if (q.fps === 0) {
      render(performance.now());
      window.__phaseStats = { tier: tier, fps: 0, cost: 0, width: W, height: H };
      return;
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else if (tier !== "static" && !reduced) start();
    });
    start();
  }

  window.__phaseDebug = function () {
    return {
      tier: tier,
      fps: Math.round(fps),
      width: W,
      height: H,
      ring: +mode.ring.toFixed(3),
      para: +mode.para.toFixed(3),
      diag: +mode.diag.toFixed(3),
      cx: +mode.cx.toFixed(3),
      pointer: { x: +pointer.x.toFixed(3), y: +pointer.y.toFixed(3), active: pointer.active },
      ripples: ripples.length,
      scrollY: Math.round(window.pageYOffset || 0),
      scrollN: +scrollN.toFixed(3),
      renders: renderCount,
      lastRenderAt: +lastRenderAt.toFixed(0)
    };
  };

  init();
})();
