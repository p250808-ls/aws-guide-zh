(() => {
  const KEY = 'aws-zh-read';
  const total = window.CHAPTER_COUNT || 0;
  const getRead = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } };
  const saveRead = s => localStorage.setItem(KEY, JSON.stringify([...s]));
  const slug = document.body.dataset.slug;

  // 主題
  document.querySelector('.theme-btn').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.setItem('theme', t);
  });
  // 手機選單
  document.querySelector('.menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  document.querySelector('.content').addEventListener('click', () => document.body.classList.remove('nav-open'));

  // 進度
  function paint() {
    const read = getRead();
    document.querySelectorAll('[data-slug]').forEach(el => { if (el !== document.body) el.classList.toggle('read', read.has(el.dataset.slug)); });
    const n = [...read].filter(s => (window.SEARCH_INDEX || []).some(c => c.slug === s)).length;
    const pct = total ? Math.round(n / total * 100) : 0;
    for (const [t, f] of [['progress-text', 'progress-fill'], ['home-progress', 'home-fill']]) {
      const te = document.getElementById(t), fe = document.getElementById(f);
      if (te) te.textContent = `${n} / ${total}`;
      if (fe) fe.style.width = pct + '%';
    }
    const btn = document.getElementById('mark-read');
    if (btn) { const on = read.has(slug); btn.textContent = on ? '✓ 已讀（點一下取消）' : '✓ 標為已讀'; btn.classList.toggle('is-read', on); }
    const cont = document.getElementById('continue-btn');
    if (cont && n > 0) {
      const next = (window.SEARCH_INDEX || []).find(c => !read.has(c.slug));
      if (next) { cont.href = next.slug + '.html'; cont.textContent = `繼續學習：${next.title} →`; }
      else { cont.textContent = '🎉 全部讀完了！'; }
    }
  }
  const mark = document.getElementById('mark-read');
  if (mark) mark.addEventListener('click', () => { const r = getRead(); r.has(slug) ? r.delete(slug) : r.add(slug); saveRead(r); paint(); });
  paint();

  // 外部連結開新分頁
  document.querySelectorAll('.md a[href^="http"], .gl a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });

  // 目前段落高亮
  const tocLinks = [...document.querySelectorAll('.toc a')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const heads = tocLinks.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) tocLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
    }, { rootMargin: '-60px 0px -70% 0px' });
    heads.forEach(h => io.observe(h));
  }

  // 搜尋
  const input = document.getElementById('search'), box = document.getElementById('search-results');
  const escH = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const hl = (s, q) => { const i = s.toLowerCase().indexOf(q); return i < 0 ? escH(s) : escH(s.slice(0, i)) + '<mark>' + escH(s.slice(i, i + q.length)) + '</mark>' + escH(s.slice(i + q.length)); };
  let sel = -1;
  function search(qRaw) {
    const q = qRaw.trim().toLowerCase();
    if (!q) { box.hidden = true; return; }
    const hits = [];
    for (const c of window.SEARCH_INDEX || []) {
      if ((c.title + c.h1 + c.slug).toLowerCase().includes(q)) hits.push({ score: 100, href: c.slug + '.html', title: `${c.icon} ${c.title}`, snip: c.h1 });
      for (const s of c.sections) {
        const inHead = s.heading.toLowerCase().includes(q);
        const i = s.text.toLowerCase().indexOf(q);
        if (inHead || i >= 0) {
          const start = Math.max(0, i - 30);
          const snip = i >= 0 ? (start ? '…' : '') + s.text.slice(start, i + q.length + 50) + '…' : s.text.slice(0, 80);
          hits.push({ score: inHead ? 50 : 10, href: `${c.slug}.html#${s.id}`, title: `${c.icon} ${c.title} › ${s.heading}`, snip });
        }
      }
    }
    hits.sort((a, b) => b.score - a.score);
    sel = -1;
    box.innerHTML = hits.length ? hits.slice(0, 30).map(h => `<a href="${h.href}"><span>${hl(h.title, q)}</span><small>${hl(h.snip, q)}</small></a>`).join('')
      : '<div class="empty">找不到相關內容，換個關鍵字試試（中英文都可以）。</div>';
    box.hidden = false;
  }
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('keydown', e => {
    const items = [...box.querySelectorAll('a')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!items.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle('sel', i === sel)); items[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && items.length) { location.href = items[Math.max(sel, 0)].href; }
    else if (e.key === 'Escape') { box.hidden = true; input.blur(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) box.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== input && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); } });

  // 名詞表篩選
  const gf = document.getElementById('gl-filter');
  if (gf) gf.addEventListener('input', () => {
    const q = gf.value.trim().toLowerCase();
    document.querySelectorAll('.gl tbody tr').forEach(tr => { tr.hidden = q && !tr.textContent.toLowerCase().includes(q); });
  });
})();
