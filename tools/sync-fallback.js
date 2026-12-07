/* =========================================================================
   同步“无脚本兜底”内容
   -------------------------------------------------------------------------
   唯一需要手工维护的内容是 js/data.js。
   本脚本读取 data.js，把 index.html 里的静态列表重新生成一遍，
   让禁用 JavaScript 时看到的内容也保持最新。

   用法（在站点根目录）：
       node tools/sync-fallback.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const DATA_FILE = path.join(ROOT, "js", "data.js");
const HTML_FILE = path.join(ROOT, "index.html");

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(DATA_FILE, "utf8"), sandbox, { filename: DATA_FILE });

const DATA = sandbox.window.LJ;
if (!DATA) {
  console.error("读取 data.js 失败：没有找到 window.LJ");
  process.exit(1);
}

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function roleBadge(role) {
  if (role === "first") return '<span class="badge first">第一作者</span>';
  if (role === "corr") return '<span class="badge corr">通讯作者</span>';
  return '<span class="badge">合作作者</span>';
}

function metricsHtml(p) {
  const m = (DATA.journalMetrics && DATA.journalMetrics[p.venue]) || {};
  return (
    '<div class="pub-metrics">' +
    (m.cas ? '<span class="metric cas">' + esc(m.cas) + "</span>" : "") +
    (m.impact ? '<span class="metric if">' + esc(m.impact) + "</span>" : "") +
    (m.source ? '<span class="metric src">' + esc(m.source) + "</span>" : "") +
    "</div>"
  );
}

const GH_PATH =
  '<path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-1.9c-3.12.68-3.78-1.33-3.78-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.49-.28-5.1-1.24-5.1-5.53 0-1.22.43-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.25-5.12 5.52.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8z"/>';

const icons = {
  wave: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20.5"/><path d="M7 27.5c5.6-11 11.3-11 17 0s11.4 11 17 0"/><path d="M7 19.5c5.6-11 11.3-11 17 0s11.4 11 17 0" opacity=".55"/></svg>',
  grid: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6.5" y="6.5" width="35" height="35"/><path d="M18.2 6.5v35M29.8 6.5v35M6.5 18.2h35M6.5 29.8h35" opacity=".55"/><circle cx="24" cy="24" r="3.2" fill="currentColor" stroke="none"/></svg>',
  terrain: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="24" rx="20" ry="14.5"/><ellipse cx="24" cy="24" rx="14" ry="9.5" opacity=".72"/><ellipse cx="24" cy="24" rx="8" ry="5" opacity=".5"/><circle cx="24" cy="24" r="1.8" fill="currentColor" stroke="none"/></svg>',
  unfold: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 38c0-17 8-25 17-25s17 8 17 25"/><path d="M12 38c0-13 6-19 12-19s12 6 12 19" opacity=".72"/><path d="M17 38c0-8 3.5-12 7-12s7 4 7 12" opacity=".5"/><path d="M24 40V15" stroke-dasharray="3 3"/></svg>'
};

const seenVenues = {};
DATA.publications.forEach((p) => { seenVenues[p.venue] = 1; });
const stats = {
  total: DATA.publications.length,
  first: DATA.publications.filter((p) => p.role === "first").length,
  corr: DATA.publications.filter((p) => p.role === "corr").length,
  co: DATA.publications.filter((p) => p.role === "co" || p.role === "corr").length,
  zh: DATA.publications.filter((p) => p.lang === "zh").length,
  code: DATA.publications.filter((p) => !!p.code).length,
  journals: Object.keys(seenVenues).length,
  repos: DATA.repos.length
};

function renderStats() {
  return [
    [stats.total, "论文落定"],
    [stats.first, "第一作者"],
    [stats.journals, "发表期刊"],
    [stats.repos, "开源仓库"]
  ].map(([n, label]) =>
    '<div class="stat"><b data-count="' + n + '">' + n + "</b><span>" + label + "</span></div>"
  ).join("");
}

function renderChain() {
  return DATA.chain.map((c, i) =>
    '<div class="chain-step"><span class="chain-no">' + esc(c.no) + "</span>" +
    "<div><b>" + esc(c.label) + "</b><em>" + esc(c.en) + "</em></div></div>" +
    (i < DATA.chain.length - 1 ? '<span class="chain-arrow" aria-hidden="true">→</span>' : "")
  ).join("");
}

function renderDirections() {
  return DATA.directions.map((d) =>
    '<article class="direction"><div class="dir-no">' + esc(d.no) + "</div>" +
    '<div class="dir-body"><h3>' + esc(d.title) + "</h3>" +
    '<span class="dir-en">' + esc(d.en) + "</span>" +
    "<p>" + esc(d.desc) + "</p>" +
    '<div class="tags">' + d.tags.map((t) => "<span>" + esc(t) + "</span>").join("") + "</div></div>" +
    '<div class="dir-mark">' + (icons[d.mark] || icons.wave) + "</div></article>"
  ).join("");
}

function renderMore() {
  return DATA.more.map((m) => {
    const href = m.doi ? "https://doi.org/" + m.doi : "#publications";
    const ext = m.doi ? ' target="_blank" rel="noopener"' : "";
    return '<a class="more-card" href="' + esc(href) + '"' + ext + ">" +
      '<div class="more-figure"><img src="' + esc(m.image) + '" alt="' + esc(m.alt) + '" loading="lazy" /></div>' +
      '<div class="more-meta"><span>' + esc(m.venue) + "</span></div>" +
      "<h4>" + esc(m.title) + "</h4><p>" + esc(m.desc) + "</p>" +
      '<span class="more-link">' + (m.doi ? "DOI" : "论文索引") +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span></a>';
  }).join("");
}

function renderFilter() {
  return (
    '<button class="on" data-f="all">全部 <span>' + stats.total + "</span></button>" +
    '<button data-f="first">第一作者 <span>' + stats.first + "</span></button>" +
    '<button data-f="co">合作 / 通讯 <span>' + stats.co + "</span></button>" +
    '<button data-f="zh">中文期刊 <span>' + stats.zh + "</span></button>" +
    '<button data-f="code">附代码 <span>' + stats.code + "</span></button>"
  );
}

function renderPubs() {
  return DATA.publications.map((p) => {
    let links = "";
    if (p.doi) {
      links += '<a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI ' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>';
    }
    if (p.code) {
      links += '<a href="' + esc(p.code) + '" target="_blank" rel="noopener">CODE ' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l-6-6 6-6M15 6l6 6-6 6"/></svg></a>';
    }
    return '<li class="pub-item" data-role="' + p.role + '" data-lang="' + p.lang +
      '" data-code="' + (p.code ? "1" : "0") + '">' +
      '<div class="pub-year">' + p.year + "</div>" +
      '<div class="pub-body"><div class="pub-topline">' + roleBadge(p.role) +
      (p.code ? '<span class="badge code">CODE</span>' : "") + "</div>" +
      '<p class="pub-authors">' + p.authors + "</p>" +
      '<h3 class="pub-title">' + esc(p.title) + "</h3>" +
      '<div class="pub-venue"><em>' + esc(p.venue) + '</em><span class="pub-detail">' + esc(p.detail) + "</span></div>" +
      metricsHtml(p) +
      (links ? '<div class="pub-links">' + links + "</div>" : "") +
      "</div></li>";
  }).join("");
}

function renderRepos() {
  return DATA.repos.map((r) =>
    '<a class="repo-card" href="' + esc(r.url) + '" target="_blank" rel="noopener">' +
    '<div class="repo-top"><span class="repo-icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + GH_PATH + "</svg></span>" +
    '<span class="repo-paper">' + esc(r.paper) + "</span></div>" +
    "<h3>" + esc(r.name) + "</h3>" +
    '<span class="repo-sub">REPOSITORY / 论文配套代码</span>' +
    "<p>" + esc(r.desc) + "</p>" +
    '<span class="repo-link">' + esc(r.url.replace("https://github.com/", "github.com/")) +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span></a>'
  ).join("");
}

function renderDots() {
  return DATA.featured.map((it, i) =>
    '<button type="button" class="' + (i === 0 ? "on" : "") + '" role="tab" aria-label="' +
    esc(it.name) + '" aria-selected="' + (i === 0 ? "true" : "false") + '" data-i="' + i + '"></button>'
  ).join("");
}

/* 找到匹配的结束标签，支持同名标签嵌套（如 div 套 div） */
function replaceInnerByTag(html, openRe, inner) {
  const open = openRe.exec(html);
  if (!open) return html;
  const tag = open[1];
  const openEnd = open.index + open[0].length;
  const tagRe = new RegExp("<(/?)" + tag + "\\b[^>]*?(/?)>", "gi");
  tagRe.lastIndex = openEnd;
  let depth = 1;
  let t;
  while ((t = tagRe.exec(html))) {
    if (t[1]) depth--;
    else if (!t[2]) depth++;
    if (depth === 0) {
      return html.slice(0, open.index) + open[0] + inner + html.slice(t.index);
    }
  }
  return html;
}

function replaceInner(html, id, inner) {
  return replaceInnerByTag(
    html,
    new RegExp('<([a-zA-Z0-9]+)\\b[^>]*\\sid="' + id + '"[^>]*>'),
    inner
  );
}

function replaceAttr(html, id, attr, value) {
  const tagRe = new RegExp('<[^>]*\\sid="' + id + '"[^>]*>');
  return html.replace(tagRe, (tag) => {
    const aRe = new RegExp('\\s' + attr + '="[^"]*"');
    if (aRe.test(tag)) return tag.replace(aRe, " " + attr + '="' + value + '"');
    return tag.replace(/\s*\/?>$/, (end) => " " + attr + '="' + value + '"' + end);
  });
}

function setHidden(html, id, hidden) {
  const tagRe = new RegExp('<[^>]*\\sid="' + id + '"[^>]*>');
  return html.replace(tagRe, (tag) => {
    const has = /\shidden(?=[\s>])/.test(tag);
    if (hidden && !has) return tag.replace(/\s*\/?>$/, (end) => " hidden" + end);
    if (!hidden && has) return tag.replace(/\s+hidden(?=[\s>])/, "");
    return tag;
  });
}

function replaceStat(html, key, text) {
  return replaceInnerByTag(
    html,
    new RegExp('<([a-zA-Z0-9]+)\\b[^>]*\\sdata-stat="' + key + '"[^>]*>'),
    text
  );
}

const original = fs.readFileSync(HTML_FILE, "utf8");
let html = original;

html = replaceInner(html, "heroStats", renderStats());
html = replaceStat(html, "pubTotal", String(stats.total));
html = replaceStat(html, "firstTotal", String(stats.first));
html = replaceStat(html, "pubNote",
  stats.total + " 篇论文 · " + stats.first + " 篇第一作者 · " + stats.corr + " 篇通讯作者");
html = replaceInner(html, "researchChain", renderChain());
html = replaceInner(html, "directions", renderDirections());
html = replaceInner(html, "moreGrid", renderMore());
html = replaceInner(html, "pubFilter", renderFilter());
html = replaceInner(html, "pubList", renderPubs());
html = replaceInner(html, "repoGrid", renderRepos());
html = replaceInner(html, "workDots", renderDots());

const first = DATA.featured[0];
if (first) {
  html = replaceAttr(html, "workImg", "src", esc(first.image));
  html = replaceAttr(html, "workImg", "alt", esc(first.alt));
  html = replaceInner(html, "workCap", esc(first.cap));
  html = replaceInner(html, "workTag", esc(first.tag));
  html = replaceInner(html, "workCount",
    ("0" + 1).slice(-2) + " / " + ("0" + DATA.featured.length).slice(-2));
  html = replaceInner(html, "workName", esc(first.name));
  html = replaceInner(html, "workTitle", esc(first.title));
  html = replaceInner(html, "workSummary", esc(first.summary));
  html = replaceInner(html, "workPoints",
    first.points.map((p) => "<li>" + esc(p) + "</li>").join(""));
  html = replaceAttr(html, "workDoi", "href", first.doi ? "https://doi.org/" + esc(first.doi) : "#");
  html = setHidden(html, "workDoi", !first.doi);
  html = replaceAttr(html, "workCode", "href", first.code ? esc(first.code) : "#");
  html = setHidden(html, "workCode", !first.code);
}

if (html === original) {
  console.log("索引已是最新，无需修改 index.html。");
} else {
  fs.writeFileSync(HTML_FILE, html, "utf8");
  console.log("已同步 index.html 的无脚本兜底内容。");
  console.log("论文 " + stats.total + " 篇（一作 " + stats.first + "，通讯 " + stats.corr +
    "），期刊 " + stats.journals + " 个，仓库 " + stats.repos + " 个。");
}
