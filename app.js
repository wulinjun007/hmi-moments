/* 座舱瞬间 · HMI MOMENTS — story deck, index overlay & interactions */
(function () {
  'use strict';
  const DATA = window.HMI_DATA;
  if (!DATA) return;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const riskCls = (r) => 'r' + String(r || 'L0').replace('L', '');
  const catColor = Object.fromEntries(DATA.categories.map((c) => [c.name, c.color]));
  const catEn = Object.fromEntries(DATA.categories.map((c) => [c.name, c.en]));
  const plainTitle = (s) => s.title.replace(/<br\s*\/?>/g, '');
  const titleHtml = (s) => esc(s.title).replace(/&lt;br\s*\/?&gt;/g, '<br>');

  const deck = $('#deck'), rail = $('#rail'), nav = $('#nav'), hero = $('#top'), closing = $('#closing');
  const floatIndex = $('#floatIndex'), pageProgress = $('#pageProgress');
  const dialog = $('#indexDialog'), idxSearch = $('#indexSearch'), idxFilters = $('#indexFilters'), idxList = $('#indexList'), idxCount = $('#indexCount');
  const toast = $('#toast');
  let toastTimer = 0;
  function say(msg) { if (!toast) return; toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200); }

  /* =========================================================
     Render stories
     ========================================================= */
  deck.innerHTML = DATA.stories.map((s, i) => `
    <section class="story" id="story-${i + 1}" data-index="${i}" style="--accent:${s.accent}" aria-labelledby="story-title-${i + 1}">
      <picture class="story-media">
        <source media="(max-width: 720px)" srcset="assets/photos/${s.img}-sm.webp">
        <img src="assets/photos/${s.img}.webp" srcset="assets/photos/${s.img}-sm.webp 960w, assets/photos/${s.img}.webp 1920w" sizes="100vw" alt="${esc(s.alt)}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"${i === 0 ? ' fetchpriority="high"' : ''} style="--pos:${s.pos};--pos-m:${s.posM || s.pos}">
      </picture>
      <div class="story-scrim" aria-hidden="true"></div>
      <div class="story-inner">
        <div class="story-top">
          <span class="story-count">${pad(i + 1)}<i>/</i>${pad(DATA.stories.length)}</span>
          <span class="story-kicker"><i aria-hidden="true"></i>${esc(s.cat)} · ${esc(s.catEn)}</span>
        </div>
        <h2 id="story-title-${i + 1}">${titleHtml(s)}</h2>
        <p class="story-sub">${esc(s.sub)}</p>
        <div class="story-meta">
          <span class="story-pattern"><b>${esc(s.id)}</b><span>${esc(s.name)}</span></span>
          <span class="risk ${riskCls(s.risk)}"><i aria-hidden="true"></i>${esc(s.risk)} 风险预估</span>
          <a class="story-link" href="${esc(DATA.library.url)}#${esc(s.id)}" target="_blank" rel="noopener">看这条模式 <span class="arr arr-ne" aria-hidden="true">↗</span></a>
        </div>
      </div>
      <p class="story-credit">Photo · ${esc(s.credit)} / Pexels</p>
    </section>`).join('');

  const storyEls = $$('.story', deck);
  const sections = [hero, ...storyEls, closing];

  rail.innerHTML = DATA.stories.map((s, i) => `
    <a class="rail-item" href="#story-${i + 1}" data-rail="${i}" style="--accent:${s.accent}" aria-label="${pad(i + 1)} · ${esc(plainTitle(s))}">
      <span class="rail-label">${esc(plainTitle(s))}</span><i class="rail-dot" aria-hidden="true"></i>
    </a>`).join('');
  const railItems = $$('.rail-item', rail);

  /* =========================================================
     Hero keyword rotator
     ========================================================= */
  const words = ['一段路', '一束光', '一次充电', '一句追问', '一次接管'];
  const keyword = $('#heroKeyword'), heroTitle = $('#heroTitle');
  let wordIdx = 0, wordTimer = 0, wordBusy = false;
  function rotateWord() {
    if (!keyword || wordBusy || document.hidden || reduceMotion.matches || dialog.open) return;
    wordBusy = true;
    keyword.classList.add('is-out');
    setTimeout(() => {
      wordIdx = (wordIdx + 1) % words.length;
      keyword.textContent = words[wordIdx];
      if (heroTitle) heroTitle.setAttribute('aria-label', `用${words[wordIdx]}，看懂座舱。`);
      keyword.classList.remove('is-out');
      keyword.classList.add('is-in');
      requestAnimationFrame(() => requestAnimationFrame(() => keyword.classList.remove('is-in')));
      setTimeout(() => { wordBusy = false; }, 420);
    }, reduceMotion.matches ? 0 : 300);
  }
  if (keyword && !reduceMotion.matches) wordTimer = setInterval(rotateWord, 2900);
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) clearInterval(wordTimer);
    else { clearInterval(wordTimer); wordTimer = setInterval(rotateWord, 2900); }
  });
  if (hero) {
    hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') clearInterval(wordTimer); });
    hero.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !reduceMotion.matches) { clearInterval(wordTimer); wordTimer = setInterval(rotateWord, 2900); } });
  }

  /* =========================================================
     Deck state: active story, rail, chrome, parallax
     ========================================================= */
  let activeStory = -1, chromeTick = false;

  function setActiveStory(i) {
    if (i === activeStory) return;
    activeStory = i;
    storyEls.forEach((el, n) => el.classList.toggle('is-active', n === i));
    railItems.forEach((el, n) => {
      el.classList.toggle('is-active', n === i);
      if (n === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
  }

  function updateChrome() {
    chromeTick = false;
    const y = window.scrollY || window.pageYOffset;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    if (pageProgress) pageProgress.style.transform = `scaleX(${Math.min(1, y / Math.max(1, docH - vh))})`;
    if (nav) nav.classList.toggle('is-scrolled', y > 24);

    const deckTop = deck.offsetTop;
    const deckBottom = closing.offsetTop;
    const center = y + vh * 0.5;
    document.body.classList.toggle('in-deck', center > deckTop + 40 && center < deckBottom + vh * 0.15);
    if (floatIndex) floatIndex.classList.toggle('is-visible', center > deckTop + 40 && center < deckBottom - vh * 0.25);

    if (!reduceMotion.matches) {
      for (const el of storyEls) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) { el.style.removeProperty('--py'); continue; }
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.setProperty('--py', (-p * 34).toFixed(1) + 'px');
      }
    }
  }
  function requestChrome() {
    if (chromeTick) return;
    chromeTick = true;
    requestAnimationFrame(updateChrome);
  }
  window.addEventListener('scroll', requestChrome, { passive: true });
  window.addEventListener('resize', requestChrome, { passive: true });
  reduceMotion.addEventListener('change', () => { storyEls.forEach((el) => el.style.removeProperty('--py')); requestChrome(); });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) setActiveStory(Number(en.target.dataset.index));
    }, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });
    storyEls.forEach((el) => io.observe(el));
  }
  /* Footer / closing visibility → hide rail when leaving deck */
  if ('IntersectionObserver' in window) {
    const closeIO = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) setActiveStory(-1);
    }, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });
    closeIO.observe(closing);
  }

  /* Smooth anchor jumps use scrollIntoView with snap-aware behavior */
  function goTo(section) {
    if (!section) return;
    section.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      if (target.classList.contains('story') || target === hero || target === closing || target === deck) {
        if (dialog.open) return;
        e.preventDefault();
        if (target === deck) goTo(storyEls[0]);
        else goTo(target);
        history.replaceState(null, '', '#' + id);
      }
    });
  });

  /* Keyboard: one press = one screen (when no modal / field is focused) */
  document.addEventListener('keydown', (e) => {
    const key = e.key;
    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) closeIndex(); else openIndex();
      return;
    }
    if (key === 'Escape' && dialog.open) { e.preventDefault(); closeIndex(); return; }
    if (dialog.open) return;
    if (key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && !e.target.isContentEditable) { e.preventDefault(); openIndex(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    let dir = 0;
    if (key === 'ArrowDown' || key === 'PageDown') dir = 1;
    else if (key === 'ArrowUp' || key === 'PageUp') dir = -1;
    else if (key === 'Home') { e.preventDefault(); goTo(sections[0]); return; }
    else if (key === 'End') { e.preventDefault(); goTo(sections[sections.length - 1]); return; }
    if (!dir) return;
    e.preventDefault();
    const y = window.scrollY || window.pageYOffset;
    let cur = 0, best = Infinity;
    sections.forEach((sec, i) => {
      const d = Math.abs(sec.offsetTop - y);
      if (d < best) { best = d; cur = i; }
    });
    const next = Math.max(0, Math.min(sections.length - 1, cur + dir));
    if (next !== cur) goTo(sections[next]);
  });

  /* =========================================================
     Index dialog
     ========================================================= */
  let idxCat = '__all', idxQuery = '';
  const IDX_FILTERS = [
    { key: '__all', label: '全部', count: DATA.patterns.length },
    { key: '__stories', label: '影像瞬间', count: DATA.stories.length },
    ...DATA.categories.map((c) => ({ key: c.name, label: c.name, count: c.count, color: c.color }))
  ];

  function renderFilters() {
    idxFilters.innerHTML = IDX_FILTERS.map((f) => `
      <button class="idx-chip${idxCat === f.key ? ' is-on' : ''}" type="button" data-cat="${esc(f.key)}" aria-pressed="${idxCat === f.key}"${f.color ? ` style="--dot:${f.color}"` : ''}>
        ${f.color ? '<i aria-hidden="true"></i>' : ''}<span>${esc(f.label)}</span><em>${f.count}</em>
      </button>`).join('');
  }

  function renderIndexList() {
    const q = idxQuery.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const items = DATA.patterns.filter((p) => {
      if (idxCat === '__stories' && p.story < 0) return false;
      if (idxCat !== '__all' && idxCat !== '__stories' && p.cat !== idxCat) return false;
      if (!tokens.length) return true;
      const hay = [p.id, p.name, p.en, p.cat, p.goal].join(' ').toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
    const label = idxCat === '__all' ? '全部模式' : idxCat === '__stories' ? '影像瞬间' : idxCat;
    idxCount.textContent = `${label} · 显示 ${items.length} / ${DATA.patterns.length} 条模式`;
    if (!items.length) {
      idxList.innerHTML = `<div class="idx-empty"><b>没有匹配的模式</b><span>试试“充电”“接管”或 HMI-028。</span></div>`;
      return;
    }
    idxList.innerHTML = items.map((p) => {
      const isStory = p.story >= 0;
      const s = isStory ? DATA.stories[p.story] : null;
      const href = isStory ? `#story-${p.story + 1}` : `${DATA.library.url}#${p.id}`;
      return `<a class="idx-item${isStory ? ' is-story' : ''}" href="${esc(href)}"${isStory ? ` data-story="${p.story}"` : ' target="_blank" rel="noopener"'} style="--dot:${catColor[p.cat] || '#6c8bff'}">
        <span class="idx-main"><span class="idx-name">${esc(p.name)}${isStory ? `<i class="idx-star" aria-hidden="true"></i>` : ''}</span><span class="idx-meta"><b>${esc(p.id)}</b> · ${esc(p.cat)} · ${esc(p.goal)}</span></span>
        <span class="idx-side">${isStory ? `<span class="idx-badge">影像 ${pad(p.story + 1)}</span>` : ''}<span class="idx-risk ${riskCls(p.risk)}" title="${esc(p.risk)} 风险预估"><i aria-hidden="true"></i>${esc(p.risk)}</span><span class="idx-go" aria-hidden="true">${isStory ? '↓' : '↗'}</span></span>
      </a>`;
    }).join('');
  }

  function openIndex() {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('modal-open');
    renderFilters();
    renderIndexList();
    requestAnimationFrame(() => { idxSearch.focus({ preventScroll: true }); idxSearch.select && idxSearch.select(); });
  }
  function closeIndex() {
    if (!dialog || !dialog.open) return;
    dialog.close();
    document.documentElement.classList.remove('modal-open');
  }
  if (dialog) {
    dialog.addEventListener('close', () => document.documentElement.classList.remove('modal-open'));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeIndex(); });
  }
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-index]');
    if (opener) { e.preventDefault(); openIndex(); }
  });
  if (idxSearch) idxSearch.addEventListener('input', () => { idxQuery = idxSearch.value; renderIndexList(); });
  if (idxFilters) idxFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('.idx-chip');
    if (!chip) return;
    idxCat = chip.dataset.cat || '__all';
    renderFilters();
    renderIndexList();
    idxList.scrollTop = 0;
  });
  if (idxList) idxList.addEventListener('click', (e) => {
    const item = e.target.closest('.idx-item[data-story]');
    if (!item) return;
    e.preventDefault();
    const n = Number(item.dataset.story);
    closeIndex();
    const target = storyEls[n];
    if (target) {
      /* A table-of-contents jump: close, land immediately, then sync state. */
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      history.replaceState(null, '', `#story-${n + 1}`);
      setActiveStory(n);
      updateChrome();
    }
  });
  const indexClose = $('#indexClose');
  if (indexClose) indexClose.addEventListener('click', closeIndex);

  /* =========================================================
     Boot
     ========================================================= */
  function resolveHashTarget(hash) {
    const id = String(hash || '').replace(/^#/, '');
    if (id === 'deck') return storyEls[0];
    if (id === 'top' || id === 'closing') return document.getElementById(id);
    if (/^story-\d+$/.test(id)) return document.getElementById(id);
    return null;
  }
  function scrollToHash(hash, smooth) {
    const target = resolveHashTarget(hash);
    if (!target) return false;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    return true;
  }
  window.addEventListener('hashchange', () => {
    if (dialog.open) return;
    if (scrollToHash(location.hash, !reduceMotion.matches)) requestChrome();
  });

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* After first paint, warm the remaining slide photography in the background for instant paging. */
  const warmImages = () => {
    for (const im of deck.querySelectorAll('.story-media img')) {
      if (im.loading === 'lazy') im.loading = 'eager';
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(warmImages, { timeout: 2800 });
  else setTimeout(warmImages, 1300);

  const initialTarget = resolveHashTarget(location.hash);
  if (initialTarget) {
    const initIdx = storyEls.indexOf(initialTarget);
    const applyInitial = () => {
      scrollToHash(location.hash, false);
      if (initIdx >= 0) setActiveStory(initIdx);
      updateChrome();
    };
    applyInitial();
    requestAnimationFrame(() => {
      applyInitial();
      requestAnimationFrame(applyInitial);
      setTimeout(applyInitial, 140);
    });
    window.addEventListener('load', applyInitial, { once: true });
    if (initIdx >= 0) {
      const im = initialTarget.querySelector('.story-media img');
      if (im) im.loading = 'eager';
    }
  } else {
    requestAnimationFrame(() => {
      updateChrome();
      const y = window.scrollY || window.pageYOffset;
      let cur = -1, best = Infinity;
      storyEls.forEach((el, i) => {
        const d = Math.abs(el.offsetTop - y);
        if (d < best) { best = d; cur = i; }
      });
      if (best < window.innerHeight * 0.55) setActiveStory(cur);
    });
  }
})();
