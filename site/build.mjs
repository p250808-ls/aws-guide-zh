// 把 content/*.md 轉成靜態網站，輸出到 ../docs（GitHub Pages 用）。
// 用法：在 site 資料夾執行  node build.mjs
import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { groups, chapters } from './chapters.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'docs');
const contentDir = path.join(here, 'content');
const V = Date.now().toString(36);
const SITE = 'AWS 白話自學指南';

const slugify = t => t.replace(/<[^>]+>/g, '').trim().toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'sec';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plain = md => md.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`>#|]/g, ' ').replace(/\s+/g, ' ').trim();

function renderMarkdown(md) {
  const used = new Map();
  const toc = [];
  const renderer = {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      let id = slugify(html);
      const n = used.get(id) || 0; used.set(id, n + 1);
      if (n) id += '-' + n;
      if (depth === 2) toc.push({ id, text: html.replace(/<[^>]+>/g, '') });
      if (depth === 1) return ''; // 標題由版型顯示
      return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${html}</h${depth}>\n`;
    },
    table(token) {
      return `<div class="table-wrap">${marked.Renderer.prototype.table.call(this, token)}</div>`;
    },
  };
  marked.use({ renderer, gfm: true });
  const html = marked.parse(md);
  return { html, toc };
}

function sections(md) {
  const parts = md.split(/^## /m).slice(1);
  return parts.map(p => {
    const [head, ...rest] = p.split('\n');
    return { heading: head.trim(), id: slugify(head), text: plain(rest.join('\n')).slice(0, 4000) };
  });
}

function glossaryRows(md, slug, title) {
  const m = md.match(/^## 核心名詞\s*\n([\s\S]*?)(?=^## )/m);
  if (!m) return [];
  return m[1].split('\n').filter(l => /^\|/.test(l) && !/^\|\s*-/.test(l))
    .map(l => l.replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim()))
    .filter(c => c.length >= 3 && c[0] !== '英文')
    .map(([en, zh, desc]) => ({ en: plain(en), zh: plain(zh), desc: marked.parseInline(desc), slug, title }));
}

function nav(current) {
  return groups.map(g => `
    <div class="nav-group">
      <div class="nav-group-title">${esc(g.title)}</div>
      <ul>${g.chapters.map(([slug, title, icon]) => `
        <li><a href="${slug}.html" data-slug="${slug}" class="${slug === current ? 'active' : ''}">
          <span class="ico">${icon}</span><span class="t">${esc(title)}</span><span class="done" aria-hidden="true">✓</span></a></li>`).join('')}
      </ul>
    </div>`).join('');
}

function page({ title, slug = '', body, toc = [], desc = '' }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}｜${SITE}</title>
<meta name="description" content="${esc(desc || '用白話中文學 AWS，改寫自 The Open Guide to AWS')}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>☁️</text></svg>">
<link rel="stylesheet" href="assets/style.css?v=${V}">
<script>document.documentElement.dataset.theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');</script>
</head>
<body data-slug="${slug}">
<header class="topbar">
  <button class="icon-btn menu-btn" aria-label="開啟目錄">☰</button>
  <a class="brand" href="index.html">☁️ ${SITE}</a>
  <div class="search">
    <input id="search" type="search" placeholder="搜尋：例如 S3、權限、費用…（按 / 快速搜尋）" autocomplete="off">
    <div id="search-results" class="search-results" hidden></div>
  </div>
  <a class="top-link" href="glossary.html">名詞表</a>
  <button class="icon-btn theme-btn" aria-label="切換深色模式">🌓</button>
</header>
<div class="layout">
  <nav class="sidebar">
    <div class="progress-box"><div class="progress-label">學習進度 <b id="progress-text">0 / ${chapters.length}</b></div>
      <div class="progress-bar"><span id="progress-fill"></span></div></div>
    ${nav(slug)}
  </nav>
  <main class="content">${body}</main>
  ${toc.length ? `<aside class="toc"><div class="toc-title">本章段落</div><ul>${toc.map(t => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></aside>` : '<aside class="toc empty"></aside>'}
</div>
<footer class="footer">內容改寫自 <a href="https://github.com/open-guides/og-aws">The Open Guide to AWS</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant">CC BY-SA 4.0</a>），中文白話改寫供個人學習使用，同樣以 CC BY-SA 4.0 分享。原文最後更新約 2022 年，部分內容已過時，請以 <a href="https://docs.aws.amazon.com/">AWS 官方文件</a> 為準。</footer>
<script src="search-index.js?v=${V}"></script>
<script src="assets/app.js?v=${V}"></script>
</body>
</html>`;
}

// ---- build ----
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'assets'))) fs.copyFileSync(path.join(here, 'assets', f), path.join(out, 'assets', f));
fs.writeFileSync(path.join(out, '.nojekyll'), '');

const index = [];
const glossary = [];
const available = chapters.filter(c => fs.existsSync(path.join(contentDir, c.slug + '.md')));
const missing = chapters.filter(c => !available.includes(c));

available.forEach((c, i) => {
  const md = fs.readFileSync(path.join(contentDir, c.slug + '.md'), 'utf8');
  const h1 = (md.match(/^# (.+)$/m) || [, c.title])[1];
  const oneLine = (md.match(/^> \*\*一句話：\*\*\s*(.+)$/m) || [, ''])[1];
  const { html, toc } = renderMarkdown(md);
  const prev = available[i - 1], next = available[i + 1];
  const body = `
  <div class="crumb">${esc(c.groupTitle)}</div>
  <h1 class="page-title"><span class="ico">${c.icon}</span>${esc(h1)}</h1>
  <article class="md">${html}</article>
  <div class="read-row"><button id="mark-read" class="btn">✓ 標為已讀</button></div>
  <div class="pager">
    ${prev ? `<a class="pg prev" href="${prev.slug}.html"><small>上一章</small>${prev.icon} ${esc(prev.title)}</a>` : '<span></span>'}
    ${next ? `<a class="pg next" href="${next.slug}.html"><small>下一章</small>${next.icon} ${esc(next.title)}</a>` : '<span></span>'}
  </div>`;
  fs.writeFileSync(path.join(out, c.slug + '.html'), page({ title: c.title, slug: c.slug, body, toc, desc: plain(oneLine) }));
  index.push({ slug: c.slug, title: c.title, icon: c.icon, h1, sections: sections(md) });
  glossary.push(...glossaryRows(md, c.slug, c.title));
});

// 首頁
const home = `
<section class="hero">
  <h1>用白話中文，一步一步學會 AWS</h1>
  <p>這個網站把英文社群指南 <b>The Open Guide to AWS</b> 改寫成繁體中文：每章都有<b>白話說明、生活比喻、實用技巧、常見陷阱、近年變化</b>和<b>小測驗</b>。</p>
  <div class="hero-actions">
    <a class="btn primary" id="continue-btn" href="intro.html">從第一章開始 →</a>
    <a class="btn" href="billing.html">💰 先看：怎麼避免帳單爆炸</a>
  </div>
  <div class="hero-progress"><div class="progress-label">你的進度 <b id="home-progress">0 / ${available.length}</b></div><div class="progress-bar"><span id="home-fill"></span></div></div>
</section>
<section class="howto">
  <h2>怎麼用這個網站</h2>
  <div class="howto-grid">
    <div><b>1. 照順序走</b><p>分成七站，由淺入深。先把第一、二站走完，就懂 AWS 的基本盤。</p></div>
    <div><b>2. 每章做測驗</b><p>章末三題小測驗，點開看答案。答得出來再按「標為已讀」。</p></div>
    <div><b>3. 看「這幾年的變化」</b><p>原文寫於 2017–2022，這一節會告訴你哪些已經不一樣了。</p></div>
    <div><b>4. 不懂就查名詞表</b><p>所有章節的專有名詞集中在 <a href="glossary.html">名詞表</a>，可搜尋。</p></div>
  </div>
</section>
${groups.map((g, gi) => `
<section class="station">
  <h2><span class="station-no">${gi + 1}</span>${esc(g.title.replace(/^第.站：/, ''))}</h2>
  <p class="station-desc">${esc(g.desc)}</p>
  <div class="cards">${g.chapters.filter(([s]) => available.some(a => a.slug === s)).map(([slug, title, icon]) => {
    const it = index.find(x => x.slug === slug);
    const one = (fs.readFileSync(path.join(contentDir, slug + '.md'), 'utf8').match(/^> \*\*一句話：\*\*\s*(.+)$/m) || [, ''])[1];
    return `<a class="card" href="${slug}.html" data-slug="${slug}"><span class="card-ico">${icon}</span><span class="card-t">${esc(title)}</span><span class="card-d">${marked.parseInline(one).replace(/<\/?a[^>]*>/g, '')}</span><span class="done">✓ 已讀</span></a>`;
  }).join('')}</div>
</section>`).join('')}`;
fs.writeFileSync(path.join(out, 'index.html'), page({ title: '首頁', body: home }));

// 名詞表
glossary.sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
const gl = `
<h1 class="page-title"><span class="ico">📖</span>名詞表</h1>
<p>收錄各章「核心名詞」共 ${glossary.length} 個。輸入中文或英文即可篩選。</p>
<input id="gl-filter" class="gl-filter" type="search" placeholder="篩選名詞…">
<div class="table-wrap"><table class="gl"><thead><tr><th>英文</th><th>中文</th><th>白話解釋</th><th>出處</th></tr></thead><tbody>
${glossary.map(r => `<tr><td><b>${esc(r.en)}</b></td><td>${esc(r.zh)}</td><td>${r.desc}</td><td><a href="${r.slug}.html">${esc(r.title)}</a></td></tr>`).join('\n')}
</tbody></table></div>`;
fs.writeFileSync(path.join(out, 'glossary.html'), page({ title: '名詞表', slug: '', body: gl }));

fs.writeFileSync(path.join(out, 'search-index.js'),
  'window.SEARCH_INDEX=' + JSON.stringify(index) + ';window.CHAPTER_COUNT=' + available.length + ';');

console.log(`完成：${available.length} 章、名詞 ${glossary.length} 個 → ${out}`);
if (missing.length) console.log('尚未有內容的章節：' + missing.map(m => m.slug).join(', '));
