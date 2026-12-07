/* =========================================================================
   视觉计算：首屏模拟干涉相位场 + OMC-STFT 相位实验台
   纯 Canvas 2D，无外部依赖。
   ========================================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PI = Math.PI;
  var TAU = Math.PI * 2;

  /* 相位色带：松墨绿 → 灰绿 → 沙金 → 铜 → 松墨绿（循环） */
  var STOPS = [
    [8, 10, 9],
    [22, 30, 27],
    [92, 104, 92],
    [176, 172, 156],
    [138, 121, 98],
    [58, 52, 44],
    [8, 10, 9]
  ];

  function ramp(t) {
    t = t - Math.floor(t);
    var n = STOPS.length - 1;
    var p = t * n;
    var i = Math.min(n - 1, Math.floor(p));
    var f = p - i;
    var a = STOPS[i], b = STOPS[i + 1];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f
    ];
  }

  function seq(t) {
    t = Math.max(0, Math.min(1, t));
    var stops = [
      [14, 18, 16],
      [34, 46, 40],
      [108, 118, 102],
      [188, 178, 156],
      [138, 121, 98]
    ];
    var n = stops.length - 1;
    var p = t * n;
    var i = Math.min(n - 1, Math.floor(p));
    var f = p - i;
    var a = stops[i], b = stops[i + 1];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f
    ];
  }

  /* ---------------------------------------------------------------------
     首屏：模拟开采沉陷的缠绕相位场
     --------------------------------------------------------------------- */
  var hero = document.getElementById("heroCanvas");
  if (hero) {
    var heroCtx = hero.getContext("2d");
    var heroBuf = document.createElement("canvas");
    var heroBufCtx = heroBuf.getContext("2d");
    var heroTimer = null;

    function drawHero() {
      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.round(rect.width);
      var H = Math.round(rect.height);
      hero.width = Math.round(W * dpr);
      hero.height = Math.round(H * dpr);
      heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var w = Math.max(160, Math.round(W * 0.72));
      var h = Math.max(160, Math.round(H * 0.72));
      heroBuf.width = w;
      heroBuf.height = h;
      var img = heroBufCtx.createImageData(w, h);
      var data = img.data;

      var cx = w * 0.55;
      var cy = h * 0.48;
      var sig = Math.min(w, h) * 0.21;
      var twoSig = 2 * sig * sig;

      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var dx = x - cx;
          var dy = y - cy;
          var r2 = dx * dx + dy * dy;
          var cone = 27 * Math.exp(-r2 / twoSig);
          var tilt = 0.0105 * x - 0.0062 * y;
          var ridge = 1.15 * Math.sin(x * 0.021 + y * 0.013);
          var phase = cone + tilt + ridge;
          var wrapped = Math.atan2(Math.sin(phase), Math.cos(phase));
          var col = ramp((wrapped + PI) / TAU);

          var fringe = Math.abs(Math.sin(phase));
          var edge = fringe < 0.075 ? 0.55 : 1;
          var shade = 0.88 + 0.18 * Math.exp(-r2 / (2 * (sig * 1.7) * (sig * 1.7)));

          var idx = (y * w + x) * 4;
          data[idx] = Math.min(255, col[0] * edge * shade);
          data[idx + 1] = Math.min(255, col[1] * edge * shade);
          data[idx + 2] = Math.min(255, col[2] * edge * shade);
          data[idx + 3] = 255;
        }
      }
      heroBufCtx.putImageData(img, 0, 0);
      heroCtx.imageSmoothingEnabled = true;
      heroCtx.imageSmoothingQuality = "high";
      heroCtx.clearRect(0, 0, W, H);
      heroCtx.drawImage(heroBuf, 0, 0, w, h, 0, 0, W, H);
    }

    function scheduleHero() {
      clearTimeout(heroTimer);
      heroTimer = setTimeout(drawHero, 120);
    }

    drawHero();
    window.addEventListener("resize", scheduleHero, { passive: true });
    if (!reduceMotion) {
      window.setTimeout(drawHero, 320);
    }
  }

  /* ---------------------------------------------------------------------
     相位实验台：OMC-STFT 浏览器移植版
     --------------------------------------------------------------------- */
  var lab = {
    truth: document.getElementById("cvTruth"),
    clean: document.getElementById("cvClean"),
    noisy: document.getElementById("cvNoisy"),
    filt: document.getElementById("cvFilt")
  };
  if (!lab.truth) return;

  var S = 160;
  [lab.truth, lab.clean, lab.noisy, lab.filt].forEach(function (c) {
    c.width = S;
    c.height = S;
  });

  var ampEl = document.getElementById("labAmp");
  var cohEl = document.getElementById("labCoh");
  var winEl = document.getElementById("labWin");
  var ampOut = document.getElementById("ampOut");
  var cohOut = document.getElementById("cohOut");
  var winOut = document.getElementById("winOut");
  var rmseNEl = document.getElementById("rmseNoisy");
  var rmseFEl = document.getElementById("rmseFilt");
  var resEl = document.getElementById("residues");
  var timeEl = document.getElementById("labTime");
  var resetBtn = document.getElementById("labReset");
  var labTimer = null;
  var seed = 20261207;

  function renderPhase(canvas, values, cyclic, min, max) {
    var ctx = canvas.getContext("2d");
    var img = ctx.createImageData(S, S);
    var d = img.data;
    for (var i = 0; i < values.length; i++) {
      var t = cyclic ? (values[i] + PI) / TAU : (values[i] - min) / (max - min || 1);
      var col = cyclic ? ramp(t) : seq(t);
      var idx = i * 4;
      d[idx] = col[0];
      d[idx + 1] = col[1];
      d[idx + 2] = col[2];
      d[idx + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  function compute() {
    var amp = Number(ampEl.value);
    var coh = Number(cohEl.value);
    var win = Number(winEl.value);

    ampOut.textContent = String(amp);
    cohOut.textContent = coh.toFixed(2);
    winOut.textContent = win + " px";

    if (!window.OMCSTFT) {
      timeEl.textContent = "移植脚本未加载";
      return;
    }

    var t0 = performance.now();
    var sim = window.OMCSTFT.simulate(S, S, amp, coh, seed);
    var sigmas = [0.1, 0.6, 1.1, 1.6, 2.1, 2.6];
    var step = win === 32 ? 4 : 8;
    var filtered = window.OMCSTFT.filter(sim.noisy, S, S, win, step, sigmas);
    var elapsed = performance.now() - t0;

    var rmseN = window.OMCSTFT.rmse(sim.noisy, sim.clean);
    var rmseF = window.OMCSTFT.rmse(filtered, sim.clean);
    var resN = window.OMCSTFT.residues(sim.noisy, S, S);
    var resF = window.OMCSTFT.residues(filtered, S, S);

    var min = Infinity, max = -Infinity;
    for (var m = 0; m < sim.truth.length; m++) {
      if (sim.truth[m] < min) min = sim.truth[m];
      if (sim.truth[m] > max) max = sim.truth[m];
    }

    renderPhase(lab.truth, sim.truth, false, min, max);
    renderPhase(lab.clean, sim.clean, true);
    renderPhase(lab.noisy, sim.noisy, true);
    renderPhase(lab.filt, filtered, true);

    rmseNEl.textContent = rmseN.toFixed(2) + " rad";
    rmseFEl.textContent = rmseF.toFixed(2) + " rad";
    resEl.textContent = resN + " / " + resF;
    timeEl.textContent = elapsed < 1000 ? Math.round(elapsed) + " ms" : (elapsed / 1000).toFixed(2) + " s";
  }

  function scheduleCompute() {
    clearTimeout(labTimer);
    timeEl.textContent = "计算中…";
    labTimer = setTimeout(function () {
      requestAnimationFrame(function () { requestAnimationFrame(compute); });
    }, 40);
  }

  [ampEl, cohEl, winEl].forEach(function (el) {
    el.addEventListener("input", scheduleCompute);
  });

  resetBtn.addEventListener("click", function () {
    ampEl.value = 12;
    cohEl.value = 0.55;
    winEl.value = 64;
    scheduleCompute();
  });

  compute();
})();
