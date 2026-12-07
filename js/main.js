/* =========================================================================
   页面交互：导航、轮播、论文筛选、灯箱、实验台辅助
   ========================================================================= */
(function () {
  "use strict";

  var DATA = window.LJ;
  if (!DATA) return;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var toastTimer = null;

  /* 所有统计数字都由 data.js 推导，避免新增论文后手改多处 */
  var seenVenues = {};
  DATA.publications.forEach(function (p) { seenVenues[p.venue] = 1; });
  var contentStats = {
    total: DATA.publications.length,
    first: DATA.publications.filter(function (p) { return p.role === "first"; }).length,
    corr: DATA.publications.filter(function (p) { return p.role === "corr"; }).length,
    co: DATA.publications.filter(function (p) { return p.role === "co" || p.role === "corr"; }).length,
    zh: DATA.publications.filter(function (p) { return p.lang === "zh"; }).length,
    code: DATA.publications.filter(function (p) { return !!p.code; }).length,
    journals: Object.keys(seenVenues).length,
    repos: DATA.repos.length
  };

  function syncDerivedStats() {
    var values = { pubTotal: contentStats.total, firstTotal: contentStats.first };
    $$("[data-stat]").forEach(function (el) {
      var key = el.getAttribute("data-stat");
      if (key === "pubNote") {
        el.textContent = contentStats.total + " 篇论文 · " + contentStats.first +
          " 篇第一作者 · " + contentStats.corr + " 篇通讯作者";
      } else if (key in values) {
        el.textContent = String(values[key]);
      }
    });
    var hero = $("#heroStats");
    if (!hero) return;
    var nums = [contentStats.total, contentStats.first, contentStats.journals, contentStats.repos];
    $$("b", hero).forEach(function (b, i) {
      if (nums[i] === undefined) return;
      b.textContent = String(nums[i]);
      b.setAttribute("data-count", String(nums[i]));
    });
  }
  syncDerivedStats();

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ---------- 年份 ---------- */
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- 导航状态 / 进度 / 返回顶部 ---------- */
  var nav = $("#nav");
  var progress = $("#progressBar");
  var backTop = $("#backTop");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle("scrolled", y > 12);
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (backTop) backTop.classList.toggle("show", y > 640);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (backTop) {
    backTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 移动端菜单 ---------- */
  var menuBtn = $("#menuBtn");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    });
    $$(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    }, { passive: true });
  }

  /* ---------- 当前栏目高亮 ---------- */
  var navTargets = ["about", "research", "works", "lab", "publications", "code", "contact"];
  var navLinks = {};
  $$("[data-nav]").forEach(function (a) { navLinks[a.getAttribute("data-nav")] = a; });

  if ("IntersectionObserver" in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navTargets.forEach(function (k) {
          if (navLinks[k]) navLinks[k].classList.toggle("active", k === id);
        });
      });
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });
    navTargets.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
  }

  /* ---------- 研究方向 ---------- */
  var icons = {
    wave: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20.5"/><path d="M7 27.5c5.6-11 11.3-11 17 0s11.4 11 17 0"/><path d="M7 19.5c5.6-11 11.3-11 17 0s11.4 11 17 0" opacity=".55"/></svg>',
    grid: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6.5" y="6.5" width="35" height="35"/><path d="M18.2 6.5v35M29.8 6.5v35M6.5 18.2h35M6.5 29.8h35" opacity=".55"/><circle cx="24" cy="24" r="3.2" fill="currentColor" stroke="none"/></svg>',
    terrain: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="24" rx="20" ry="14.5"/><ellipse cx="24" cy="24" rx="14" ry="9.5" opacity=".72"/><ellipse cx="24" cy="24" rx="8" ry="5" opacity=".5"/><circle cx="24" cy="24" r="1.8" fill="currentColor" stroke="none"/></svg>',
    unfold: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 38c0-17 8-25 17-25s17 8 17 25"/><path d="M12 38c0-13 6-19 12-19s12 6 12 19" opacity=".72"/><path d="M17 38c0-8 3.5-12 7-12s7 4 7 12" opacity=".5"/><path d="M24 40V15" stroke-dasharray="3 3"/></svg>'
  };

  var chainWrap = $("#researchChain");
  if (chainWrap && DATA.chain) {
    chainWrap.innerHTML = DATA.chain.map(function (c, i) {
      return '<div class="chain-step"><span class="chain-no">' + esc(c.no) + '</span>' +
        '<div><b>' + esc(c.label) + '</b><em>' + esc(c.en) + '</em></div></div>' +
        (i < DATA.chain.length - 1 ? '<span class="chain-arrow" aria-hidden="true">→</span>' : "");
    }).join("");
  }

  var dirWrap = $("#directions");
  if (dirWrap) {
    dirWrap.innerHTML = DATA.directions.map(function (d) {
      return (
        '<article class="direction">' +
          '<div class="dir-no">' + esc(d.no) + '</div>' +
          '<div class="dir-body">' +
            '<h3>' + esc(d.title) + '</h3>' +
            '<span class="dir-en">' + esc(d.en) + '</span>' +
            '<p>' + esc(d.desc) + '</p>' +
            '<div class="tags">' + d.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + '</div>' +
          '</div>' +
          '<div class="dir-mark">' + (icons[d.mark] || icons.wave) + '</div>' +
        '</article>'
      );
    }).join("");
  }

  /* ---------- 代表成果轮播 ---------- */
  var carousel = $("#carousel");
  if (carousel && DATA.featured.length) {
    var items = DATA.featured;
    var AUTO_MS = 2000;
    var idx = 0;
    var playing = !reduceMotion;
    var hovering = false;
    var focused = false;
    var interacting = false;
    var visible = false;
    var switching = false;
    var elapsed = 0;
    var lastTick = 0;
    var rafId = null;
    var swapTimer = null;

    var figure = $(".slide-figure", carousel);
    var img = $("#workImg");
    var cap = $("#workCap");
    var tag = $("#workTag");
    var count = $("#workCount");
    var nameEl = $("#workName");
    var titleEl = $("#workTitle");
    var summaryEl = $("#workSummary");
    var pointsEl = $("#workPoints");
    var doiEl = $("#workDoi");
    var codeEl = $("#workCode");
    var dotsEl = $("#workDots");
    var playBtn = $("#workPlay");
    var playLabel = $("#workPlayLabel");
    var copyEl = $("#slideCopy");
    var zoomBtn = $("#workZoom");

    items.forEach(function (it) {
      var pre = new Image();
      pre.src = it.image;
    });

    dotsEl.innerHTML = items.map(function (it, i) {
      return '<button type="button" role="tab" aria-label="' + esc(it.name) + '" aria-selected="false" data-i="' + i + '"></button>';
    }).join("");

    function updateProgress(p) {
      $$("button", dotsEl).forEach(function (b, k) {
        b.style.setProperty("--p", k === idx ? Math.max(0, Math.min(1, p)).toFixed(3) : "0");
      });
    }

    function apply(i) {
      idx = i;
      var it = items[i];
      img.src = it.image;
      img.alt = it.alt;
      cap.textContent = it.cap;
      tag.textContent = it.tag;
      count.textContent = ("0" + (i + 1)).slice(-2) + " / " + ("0" + items.length).slice(-2);
      nameEl.textContent = it.name;
      titleEl.textContent = it.title;
      summaryEl.textContent = it.summary;
      pointsEl.innerHTML = it.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("");

      if (it.doi) {
        doiEl.hidden = false;
        doiEl.href = "https://doi.org/" + it.doi;
      } else {
        doiEl.hidden = true;
      }
      if (it.code) {
        codeEl.hidden = false;
        codeEl.href = it.code;
      } else {
        codeEl.hidden = true;
      }

      $$("button", dotsEl).forEach(function (b, k) {
        b.classList.toggle("on", k === i);
        b.setAttribute("aria-selected", k === i ? "true" : "false");
      });
    }

    function cloneOut() {
      if (reduceMotion || !figure || !img.currentSrc) return;
      var clone = document.createElement("img");
      clone.src = img.currentSrc;
      clone.alt = "";
      clone.setAttribute("aria-hidden", "true");
      clone.className = "slide-clone";
      var ir = img.getBoundingClientRect();
      var fr = figure.getBoundingClientRect();
      clone.style.left = (ir.left - fr.left) + "px";
      clone.style.top = (ir.top - fr.top) + "px";
      clone.style.width = ir.width + "px";
      clone.style.height = ir.height + "px";
      figure.appendChild(clone);
      requestAnimationFrame(function () { clone.classList.add("is-out"); });
      setTimeout(function () {
        if (clone.parentNode) clone.parentNode.removeChild(clone);
      }, 620);
    }

    function show(i) {
      i = (i + items.length) % items.length;
      if (i === idx || switching) return;
      switching = true;
      elapsed = 0;
      updateProgress(0);
      clearTimeout(swapTimer);
      cloneOut();
      img.classList.add("is-entering");
      copyEl.classList.add("is-switching");

      swapTimer = setTimeout(function () {
        apply(i);
        void img.offsetWidth;
        copyEl.classList.remove("is-switching");
        copyEl.classList.add("is-in");
        void copyEl.offsetWidth;
        requestAnimationFrame(function () {
          copyEl.classList.remove("is-in");
          img.classList.remove("is-entering");
        });
        setTimeout(function () { switching = false; }, 160);
      }, reduceMotion ? 0 : 140);
    }

    function next() { show(idx + 1); }
    function prev() { show(idx - 1); }
    function restart() { elapsed = 0; updateProgress(0); wake(); }

    function isActive() {
      return playing && !hovering && !focused && !interacting && visible && !document.hidden;
    }

    function stopLoop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }

    function tick(now) {
      rafId = null;
      if (!isActive()) return;
      if (!lastTick) lastTick = now;
      var dt = Math.min(120, now - lastTick);
      lastTick = now;
      if (!switching) {
        elapsed += dt;
        if (elapsed >= AUTO_MS) {
          elapsed = 0;
          show(idx + 1);
        }
        updateProgress(elapsed / AUTO_MS);
      }
      if (isActive()) rafId = requestAnimationFrame(tick);
    }

    function wake() {
      if (!isActive()) { stopLoop(); return; }
      if (rafId) return;
      lastTick = 0;
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(p) {
      playing = p;
      carousel.classList.toggle("is-paused", !playing);
      playBtn.classList.toggle("paused", !playing);
      playLabel.textContent = playing ? "暂停轮播" : "自动轮播";
      playBtn.setAttribute("aria-label", playing ? "暂停自动轮播" : "开始自动轮播");
      if (playing) { elapsed = 0; updateProgress(0); wake(); }
      else stopLoop();
    }

    $("#workNext").addEventListener("click", function () { next(); restart(); });
    $("#workPrev").addEventListener("click", function () { prev(); restart(); });
    dotsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-i]");
      if (!b) return;
      show(Number(b.getAttribute("data-i")));
      restart();
    });
    playBtn.addEventListener("click", function () {
      focused = false;
      setPlaying(!playing);
    });

    carousel.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      hovering = true;
      stopLoop();
    });
    carousel.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      hovering = false;
      wake();
    });
    carousel.addEventListener("focusin", function (e) {
      if (e.target.matches && e.target.matches(":focus-visible")) {
        focused = true;
        stopLoop();
      }
    });
    carousel.addEventListener("focusout", function (e) {
      if (!carousel.contains(e.relatedTarget)) { focused = false; wake(); }
    });
    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); restart(); }
      if (e.key === "ArrowRight") { e.preventDefault(); next(); restart(); }
    });

    var startX = null;
    carousel.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      startX = e.clientX;
      interacting = true;
      stopLoop();
    }, { passive: true });
    carousel.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      startX = null;
      interacting = false;
      if (Math.abs(dx) > 42) {
        if (dx < 0) next(); else prev();
      }
      restart();
    }, { passive: true });
    carousel.addEventListener("pointercancel", function () {
      startX = null;
      interacting = false;
      wake();
    }, { passive: true });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopLoop(); else wake();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) wake(); else stopLoop();
      }, { threshold: 0.15 }).observe(carousel);
    } else {
      visible = true;
    }

    apply(0);
    setPlaying(playing);
  }

  /* ---------- 更多工作 ---------- */
  var moreWrap = $("#moreGrid");
  if (moreWrap) {
    moreWrap.innerHTML = DATA.more.map(function (m) {
      var href = m.doi ? "https://doi.org/" + m.doi : "#publications";
      var ext = m.doi ? ' target="_blank" rel="noopener"' : "";
      return (
        '<a class="more-card" href="' + href + '"' + ext + '>' +
          '<div class="more-figure"><img src="' + esc(m.image) + '" alt="' + esc(m.alt) + '" loading="lazy" /></div>' +
          '<div class="more-meta"><span>' + esc(m.venue) + '</span></div>' +
          '<h4>' + esc(m.title) + '</h4>' +
          '<p>' + esc(m.desc) + '</p>' +
          '<span class="more-link">' + (m.doi ? "DOI" : "论文索引") +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>' +
          '</span>' +
        '</a>'
      );
    }).join("");
  }

  /* ---------- 论文列表与筛选 ---------- */
  var pubList = $("#pubList");
  var pubFilter = $("#pubFilter");

  function roleBadge(role) {
    if (role === "first") return '<span class="badge first">第一作者</span>';
    if (role === "corr") return '<span class="badge corr">通讯作者</span>';
    return '<span class="badge">合作作者</span>';
  }

  function metricsFor(p) {
    return (DATA.journalMetrics && DATA.journalMetrics[p.venue]) || {};
  }

  function metricsHtml(p) {
    var m = metricsFor(p);
    return (
      '<div class="pub-metrics">' +
        (m.cas ? '<span class="metric cas">' + esc(m.cas) + '</span>' : "") +
        (m.impact ? '<span class="metric if">' + esc(m.impact) + '</span>' : "") +
        (m.source ? '<span class="metric src">' + esc(m.source) + '</span>' : "") +
      '</div>'
    );
  }

  function renderPubs() {
    if (!pubList) return;
    pubList.innerHTML = DATA.publications.map(function (p) {
      var links = "";
      if (p.doi) {
        links += '<a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI ' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>';
      }
      if (p.code) {
        links += '<a href="' + esc(p.code) + '" target="_blank" rel="noopener">CODE ' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l-6-6 6-6M15 6l6 6-6 6"/></svg></a>';
      }
      return (
        '<li class="pub-item" data-role="' + p.role + '" data-lang="' + p.lang + '" data-code="' + (p.code ? "1" : "0") + '">' +
          '<div class="pub-year">' + p.year + '</div>' +
          '<div class="pub-body">' +
            '<div class="pub-topline">' + roleBadge(p.role) +
              (p.code ? '<span class="badge code">CODE</span>' : "") +
            '</div>' +
            '<p class="pub-authors">' + p.authors + '</p>' +
            '<h3 class="pub-title">' + esc(p.title) + '</h3>' +
            '<div class="pub-venue"><em>' + esc(p.venue) + '</em><span class="pub-detail">' + esc(p.detail) + '</span></div>' +
            metricsHtml(p) +
            (links ? '<div class="pub-links">' + links + '</div>' : "") +
          '</div>' +
        '</li>'
      );
    }).join("");
  }

  if (pubList) {
    renderPubs();
    var counts = {
      all: contentStats.total,
      first: contentStats.first,
      co: contentStats.co,
      zh: contentStats.zh,
      code: contentStats.code
    };
    if (pubFilter) {
      $$("button", pubFilter).forEach(function (b) {
        var span = b.querySelector("span");
        if (span) span.textContent = String(counts[b.getAttribute("data-f")] || 0);
      });
      pubFilter.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-f]");
        if (!btn) return;
        var f = btn.getAttribute("data-f");
        $$("button", pubFilter).forEach(function (b) { b.classList.toggle("on", b === btn); });
        $$(".pub-item", pubList).forEach(function (item) {
          var show = f === "all" ||
            (f === "first" && item.getAttribute("data-role") === "first") ||
            (f === "co" && (item.getAttribute("data-role") === "co" || item.getAttribute("data-role") === "corr")) ||
            (f === "zh" && item.getAttribute("data-lang") === "zh") ||
            (f === "code" && item.getAttribute("data-code") === "1");
          item.hidden = !show;
        });
      });
    }
  }

  /* ---------- 代码仓库 ---------- */
  var repoGrid = $("#repoGrid");
  if (repoGrid) {
    var ghPath = '<path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-1.9c-3.12.68-3.78-1.33-3.78-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.49-.28-5.1-1.24-5.1-5.53 0-1.22.43-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.25-5.12 5.52.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8z"/>';
    repoGrid.innerHTML = DATA.repos.map(function (r) {
      return (
        '<a class="repo-card" href="' + esc(r.url) + '" target="_blank" rel="noopener">' +
          '<div class="repo-top">' +
            '<span class="repo-icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + ghPath + '</svg></span>' +
            '<span class="repo-paper">' + esc(r.paper) + '</span>' +
          '</div>' +
          '<h3>' + esc(r.name) + '</h3>' +
          '<span class="repo-sub">REPOSITORY / 论文配套代码</span>' +
          '<p>' + esc(r.desc) + '</p>' +
          '<span class="repo-link">' + esc(r.url.replace("https://github.com/", "github.com/")) +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>' +
          '</span>' +
        '</a>'
      );
    }).join("");
  }

  /* ---------- 灯箱 ---------- */
  var lightbox = $("#lightbox");
  var lbImg = $("#lbImg");
  var lbCap = $("#lbCap");
  var lbIndex = 0;
  var lastFocus = null;

  function openLightbox(i) {
    if (!lightbox) return;
    lbIndex = (i + DATA.featured.length) % DATA.featured.length;
    var it = DATA.featured[lbIndex];
    lbImg.src = it.image;
    lbImg.alt = it.alt;
    lbCap.textContent = it.cap;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lastFocus = document.activeElement;
    $("#lbClose").focus();
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function stepLightbox(d) {
    openLightbox(lbIndex + d);
  }

  var workImgEl = $("#workImg");
  if (workImgEl) {
    workImgEl.addEventListener("click", function () { openLightbox(idx); });
    workImgEl.style.cursor = "zoom-in";
  }
  if (zoomBtn) zoomBtn.addEventListener("click", function () { openLightbox(idx); });

  if (lightbox) {
    $("#lbClose").addEventListener("click", closeLightbox);
    $("#lbPrev").addEventListener("click", function () { stepLightbox(-1); });
    $("#lbNext").addEventListener("click", function () { stepLightbox(1); });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });
  }

  /* ---------- 复制邮箱 ---------- */
  var copyBtn = $("#copyMail");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var mail = DATA.profile.email;
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = mail;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        showToast(ok ? "邮箱已复制" : "复制失败，请手动选择邮箱");
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(function () {
          showToast("邮箱已复制");
        }).catch(fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- 首屏数字滚动 ---------- */
  var counters = $$("[data-count]");
  if (counters.length && !reduceMotion) {
    counters.forEach(function (el) {
      var target = Number(el.getAttribute("data-count"));
      var start = null;
      function tick(now) {
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / 900);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = String(target);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- 进入视口渐显 ---------- */
  var revealEls = $$(".sec-head, .research-chain, .about-bio, .about-side, .direction, .carousel, .more-head, .more-card, .lab-grid, .pub-filter, .pub-item, .repo-card, .code-foot, .contact-main, .contact-side, .footer-inner");
  if (revealEls.length && !reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js-reveal");
    revealEls.forEach(function (el, i) {
      el.classList.add("reveal-pending");
      el.style.setProperty("--rd", (i % 4) * 55 + "ms");
    });
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
    setTimeout(function () {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
    }, 2800);
  }

  /* ---------- 卡片指针聚光 ---------- */
  var spotCards = $$(".repo-card, .more-card, .lab-stage");
  if (spotCards.length && !reduceMotion) {
    spotCards.forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      }, { passive: true });
    });
  }
})();
