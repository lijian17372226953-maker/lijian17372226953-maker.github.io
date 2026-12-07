/* =========================================================================
   OMC-STFT 浏览器端移植
   参考公开源码：
   https://github.com/lijian17372226953-maker/OMC-STFT
   核心文件 OMC_STFT.m（MATLAB）。
   本文件只实现相位滤波核心：复信号 → 多带宽 STFT 候选 → 重叠相加
   → 逐像素按幅度最大择优 → 取角。FFT 为自写 radix-2，无外部依赖。
   ========================================================================= */
(function (global) {
  "use strict";

  var PI = Math.PI;
  var TAU = Math.PI * 2;

  /* ---------- 一维 / 二维 FFT ---------- */
  function fft1d(re, im, offset, stride, n, inverse) {
    var i, j, k, bit, len, half, ang, wlenR, wlenI, wr, wi, tr, ti, ur, ui, vr, vi;
    for (i = 1, j = 0; i < n; i++) {
      bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        var ai = offset + i * stride;
        var aj = offset + j * stride;
        tr = re[ai]; re[ai] = re[aj]; re[aj] = tr;
        ti = im[ai]; im[ai] = im[aj]; im[aj] = ti;
      }
    }
    for (len = 2; len <= n; len <<= 1) {
      ang = (inverse ? TAU : -TAU) / len;
      wlenR = Math.cos(ang);
      wlenI = Math.sin(ang);
      half = len >> 1;
      for (i = 0; i < n; i += len) {
        wr = 1; wi = 0;
        for (k = 0; k < half; k++) {
          var p = offset + (i + k) * stride;
          var q = offset + (i + k + half) * stride;
          ur = re[p]; ui = im[p];
          vr = re[q] * wr - im[q] * wi;
          vi = re[q] * wi + im[q] * wr;
          re[p] = ur + vr; im[p] = ui + vi;
          re[q] = ur - vr; im[q] = ui - vi;
          var nwr = wr * wlenR - wi * wlenI;
          wi = wr * wlenI + wi * wlenR;
          wr = nwr;
        }
      }
    }
    if (inverse) {
      var inv = 1 / n;
      for (i = 0; i < n; i++) {
        var idx = offset + i * stride;
        re[idx] *= inv;
        im[idx] *= inv;
      }
    }
  }

  function fft2(re, im, n, inverse) {
    var y, x;
    for (y = 0; y < n; y++) fft1d(re, im, y * n, 1, n, inverse);
    for (x = 0; x < n; x++) fft1d(re, im, x, n, n, inverse);
  }

  /* ---------- 对称填充索引（等价 MATLAB padarray 'symmetric'） ---------- */
  function symIndex(i, n) {
    var period = 2 * n;
    i %= period;
    if (i < 0) i += period;
    return i < n ? i : period - 1 - i;
  }

  /* ---------- 核心滤波 ---------- */
  function filterPhase(phase, rows, cols, winSize, step, sigmas) {
    winSize = winSize || 64;
    step = step || 8;
    sigmas = sigmas || [0.1, 0.6, 1.1, 1.6, 2.1, 2.6, 3.0];

    var pad = winSize >> 1;
    var pr = rows + pad * 2;
    var pc = cols + pad * 2;
    var N = winSize;
    var n2 = N * N;
    var nCand = sigmas.length;
    var k, y, x, r, c, yy, xx;

    /* 复信号 exp(iφ) 与对称填充 */
    var sigR = new Float64Array(pr * pc);
    var sigI = new Float64Array(pr * pc);
    for (y = 0; y < pr; y++) {
      var sy = symIndex(y - pad, rows);
      for (x = 0; x < pc; x++) {
        var sx = symIndex(x - pad, cols);
        var p0 = sy * cols + sx;
        sigR[y * pc + x] = Math.cos(phase[p0]);
        sigI[y * pc + x] = Math.sin(phase[p0]);
      }
    }

    /* 2D Hann 窗（MATLAB hann(N) 对称形式） */
    var hann = new Float64Array(N);
    for (k = 0; k < N; k++) hann[k] = 0.5 - 0.5 * Math.cos(TAU * k / (N - 1));
    var win2 = new Float64Array(n2);
    for (y = 0; y < N; y++) {
      for (x = 0; x < N; x++) win2[y * N + x] = hann[y] * hann[x];
    }

    /* OLA 权重 */
    var accWeight = new Float64Array(pr * pc);
    var rLimit = pr - N;
    var cLimit = pc - N;
    for (r = 0; r <= rLimit; r += step) {
      for (c = 0; c <= cLimit; c += step) {
        for (yy = 0; yy < N; yy++) {
          var wrow = (r + yy) * pc + c;
          var wrow2 = yy * N;
          for (xx = 0; xx < N; xx++) {
            accWeight[wrow + xx] += win2[wrow2 + xx];
          }
        }
      }
    }
    for (k = 0; k < accWeight.length; k++) if (accWeight[k] === 0) accWeight[k] = 1;

    /* 每个候选带一个累加复平面 */
    var accR = [];
    var accI = [];
    for (k = 0; k < nCand; k++) {
      accR.push(new Float64Array(pr * pc));
      accI.push(new Float64Array(pr * pc));
    }

    var blockR = new Float64Array(n2);
    var blockI = new Float64Array(n2);
    var specR = new Float64Array(n2);
    var specI = new Float64Array(n2);
    var tmpR = new Float64Array(n2);
    var tmpI = new Float64Array(n2);

    var sigma2 = new Float64Array(nCand);
    for (k = 0; k < nCand; k++) sigma2[k] = 2 * sigmas[k] * sigmas[k];

    for (r = 0; r <= rLimit; r += step) {
      for (c = 0; c <= cLimit; c += step) {
        /* 取块、加窗、一次 FFT；不同带宽共用同一频谱，数学上等价于原实现 */
        for (yy = 0; yy < N; yy++) {
          var srow = (r + yy) * pc + c;
          var brow = yy * N;
          for (xx = 0; xx < N; xx++) {
            var w = win2[brow + xx];
            blockR[brow + xx] = sigR[srow + xx] * w;
            blockI[brow + xx] = sigI[srow + xx] * w;
          }
        }
        specR.set(blockR);
        specI.set(blockI);
        fft2(specR, specI, N, false);

        /* 按 MATLAB 列优先顺序找最大幅度位置，等价 max(AbsSpec(:)) */
        var maxMag = -1, maxX = 0, maxY = 0;
        for (x = 0; x < N; x++) {
          for (y = 0; y < N; y++) {
            var idx = y * N + x;
            var mag2 = specR[idx] * specR[idx] + specI[idx] * specI[idx];
            if (mag2 > maxMag) {
              maxMag = mag2;
              maxX = x;
              maxY = y;
            }
          }
        }

        for (k = 0; k < nCand; k++) {
          var s2 = sigma2[k];
          for (y = 0; y < N; y++) {
            var dy = y - maxY;
            if (dy > N / 2) dy -= N;
            if (dy < -N / 2) dy += N;
            var dy2 = dy * dy;
            var row = y * N;
            for (x = 0; x < N; x++) {
              var dx = x - maxX;
              if (dx > N / 2) dx -= N;
              if (dx < -N / 2) dx += N;
              var mask = Math.exp(-(dx * dx + dy2) / s2);
              var id = row + x;
              tmpR[id] = specR[id] * mask;
              tmpI[id] = specI[id] * mask;
            }
          }
          fft2(tmpR, tmpI, N, true);
          var ar = accR[k], ai = accI[k];
          for (yy = 0; yy < N; yy++) {
            var drow = (r + yy) * pc + c;
            var trow = yy * N;
            for (xx = 0; xx < N; xx++) {
              ar[drow + xx] += tmpR[trow + xx];
              ai[drow + xx] += tmpI[trow + xx];
            }
          }
        }
      }
    }

    /* 归一化、逐像素选择幅度最大的候选、取角、去填充 */
    var bestMag = new Float64Array(rows * cols);
    var bestPhase = new Float64Array(rows * cols);
    for (k = 0; k < nCand; k++) {
      var kr = accR[k], ki = accI[k];
      for (y = 0; y < rows; y++) {
        var prow = (y + pad) * pc + pad;
        var orow = y * cols;
        for (x = 0; x < cols; x++) {
          var q = prow + x;
          var wgt = accWeight[q] || 1;
          var ur = kr[q] / wgt;
          var ui = ki[q] / wgt;
          var m2 = ur * ur + ui * ui;
          var oi = orow + x;
          if (m2 > bestMag[oi]) {
            bestMag[oi] = m2;
            bestPhase[oi] = Math.atan2(ui, ur);
          }
        }
      }
    }
    return bestPhase;
  }

  /* ---------- 演示数据 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrap(x) { return Math.atan2(Math.sin(x), Math.cos(x)); }

  function simulate(rows, cols, density, coherence, seed) {
    var rand = mulberry32(seed || 20261207);
    var truth = new Float64Array(rows * cols);
    var clean = new Float64Array(rows * cols);
    var noisy = new Float64Array(rows * cols);
    var cx = cols * 0.53, cy = rows * 0.47;
    var sig = Math.min(rows, cols) * 0.23;
    var twoSig = 2 * sig * sig;
    var noiseSigma = Math.sqrt(Math.max(0.0005, (1 - coherence * coherence) / (2 * coherence * coherence)));
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = y * cols + x;
        var dx = x - cx, dy = y - cy;
        var ph = density * PI * Math.exp(-(dx * dx + dy * dy) / twoSig) +
          0.9 * Math.sin(x * 0.021 + y * 0.017) +
          0.35 * (x / cols - 0.5);
        truth[i] = ph;
        clean[i] = wrap(ph);
        var u1 = 0, u2 = 0;
        while (u1 === 0) u1 = rand();
        while (u2 === 0) u2 = rand();
        var g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
        noisy[i] = wrap(clean[i] + g * noiseSigma);
      }
    }
    return { truth: truth, clean: clean, noisy: noisy };
  }

  function rmse(a, b) {
    var sum = 0;
    for (var i = 0; i < a.length; i++) {
      var d = wrap(a[i] - b[i]);
      sum += d * d;
    }
    return Math.sqrt(sum / a.length);
  }

  function residueCount(values, rows, cols) {
    var count = 0;
    for (var y = 0; y < rows - 1; y++) {
      for (var x = 0; x < cols - 1; x++) {
        var i = y * cols + x;
        var a = wrap(values[i + 1] - values[i]);
        var b = wrap(values[i + 1 + cols] - values[i + 1]);
        var c = wrap(values[i + cols] - values[i + 1 + cols]);
        var d = wrap(values[i] - values[i + cols]);
        if (Math.abs(a + b + c + d) > PI) count++;
      }
    }
    return count;
  }

  global.OMCSTFT = {
    filter: filterPhase,
    simulate: simulate,
    rmse: rmse,
    residues: residueCount,
    wrap: wrap
  };
})(typeof window !== "undefined" ? window : globalThis);
