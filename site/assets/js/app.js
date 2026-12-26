/* App shell: hash router, global UI, search overlay, refresh loop. */
import { loadData, getData, searchDocs, getProduct, getNews } from './data.js';
import {
  renderHome, renderProducts, renderProduct, renderNews, renderArticle, renderAbout,
  renderNotFound, pageTitle,
} from './views.js';
import { renderBuilder } from './builder.js';
import { togglePicked, syncPickButtons, getPickedIds } from './builder.js';
import { initChat, openChat, isChatOpen } from './assistant.js';
import {
  esc, icon, debounce, dateParts, dateShort, nextUpdateAt, nextUpdateLabel, toast, safeExternal,
} from './core.js';

const app = document.getElementById('main');
const searchOverlay = document.getElementById('searchOverlay');
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');
const header = document.getElementById('siteHeader');
const progress = document.getElementById('scrollProgress');
const nav = document.getElementById('mainNav');
const menuToggle = document.getElementById('menuToggle');
const footerUpdated = document.getElementById('footerUpdated');

let currentView = null;
let currentRoute = null;
let revealObserver = null;
let searchItems = [];
let searchActive = 0;
let searchPreviousFocus = null;
let refreshTimer = null;
let refreshBlockedTimer = null;

/* --------------------------------------------------------------------------
   Routing
   -------------------------------------------------------------------------- */

function safeDecode(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean).map(safeDecode);
  const query = {};
  for (const [k, v] of new URLSearchParams(queryPart)) query[k] = v;
  if (!segs.length) return { path: '/', query, segs: [] };
  if (segs[0] === 'products') return { path: '/products', query, segs };
  if (segs[0] === 'news') return { path: '/news', query, segs };
  if (segs[0] === 'product' && segs[1]) return { path: '/product', id: segs[1], query, segs };
  if (segs[0] === 'article' && segs[1]) return { path: '/article', id: segs[1], query, segs };
  if (segs[0] === 'build') return { path: '/build', query, segs };
  if (segs[0] === 'about') return { path: '/about', query, segs };
  if (segs[0] === 'ask') return { path: '/ask', query, segs };
  return { path: '/notfound', query, segs };
}

function navKeyFor(route) {
  if (route.path === '/products' || route.path === '/product') return 'products';
  if (route.path === '/news' || route.path === '/article') return 'news';
  if (route.path === '/build') return 'build';
  if (route.path === '/about') return 'about';
  return 'home';
}

function setActiveNav(key) {
  document.querySelectorAll('.main-nav a[data-nav]').forEach((a) => {
    const on = a.dataset.nav === key;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function updateFooter() {
  if (!footerUpdated) return;
  try {
    const d = getData();
    const p = dateParts(d.news.asOf);
    footerUpdated.textContent = `快讯更新于 ${p.date} ${p.time} CST · 产品库人工核验于 2026-12-26 · 下次计划 ${nextUpdateLabel()} CST`;
  } catch {}
}

function closeMobileNav() {
  nav?.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', '打开菜单');
}

function setupReveal(root) {
  if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
  const els = [...root.querySelectorAll('.reveal')];
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        revealObserver?.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.04 });
  els.forEach((el) => revealObserver.observe(el));
}

function renderCurrent({ preserveScroll = false, silent = false } = {}) {
  const route = parseRoute();
  closeMobileNav();
  const prev = currentView;
  if (prev?.cleanup) {
    try { prev.cleanup(); } catch {}
  }
  let view;
  let openChatAfter = false;
  let requestedTitle = '';
  try {
    if (route.path === '/') view = renderHome();
    else if (route.path === '/ask') { view = renderHome(); openChatAfter = true; requestedTitle = '问问前沿助手 · CES 2027 计算前沿'; }
    else if (route.path === '/products') view = renderProducts(route.query);
    else if (route.path === '/product') view = renderProduct(route.id);
    else if (route.path === '/news') view = renderNews(route.query);
    else if (route.path === '/article') view = renderArticle(route.id);
    else if (route.path === '/build') view = renderBuilder(route.query);
    else if (route.path === '/about') view = renderAbout();
    else view = renderNotFound();
  } catch (e) {
    console.error(e);
    view = renderNotFound('页面渲染时遇到问题。请刷新重试；如果问题持续，请通过 GitHub Issues 告诉我们。');
  }

  const viewRoot = document.createElement('div');
  viewRoot.id = 'viewRoot';
  viewRoot.innerHTML = view.html;
  app.replaceChildren(viewRoot);
  currentView = view;
  currentRoute = route;
  setActiveNav(route.path === '/notfound' ? '' : navKeyFor(route));
  document.title = requestedTitle || pageTitle(route);
  updateFooter();
  if (!preserveScroll) {
    const oldBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    document.documentElement.style.scrollBehavior = oldBehavior;
  }
  if (typeof view.after === 'function') {
    try { view.after(viewRoot); } catch (e) { console.error('view.after', e); }
  }
  syncPickButtons(viewRoot);
  setupReveal(viewRoot);
  updateScrollUI();
  if (openChatAfter) setTimeout(() => openChat(), 180);
  if (!silent) {
    // If the current hash is a bare "#/", normalise for consistent sharing.
    // (No history entry is added; replaceState avoids polluting back stack.)
  }
}

/* --------------------------------------------------------------------------
   Scroll UI + mobile menu
   -------------------------------------------------------------------------- */

let scrollRaf = null;
function updateScrollUI() {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = null;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const y = window.scrollY || doc.scrollTop || 0;
    if (progress) progress.style.width = `${max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0}%`;
    if (header) header.classList.toggle('is-scrolled', y > 14);
  });
}

/* --------------------------------------------------------------------------
   Search overlay
   -------------------------------------------------------------------------- */

const SEARCH_SUGGESTIONS = ['Nova Lake', 'HP EliteBook X G3i', 'OLED 显示器', 'RTX 5070 Ti', 'RTX Spark', '预算 1.5 万'];

function renderSearch(query) {
  const q = String(query || '').trim();
  searchActive = 0;
  if (!q) {
    searchItems = [];
    searchResults.innerHTML = `<div class="search-hint"><div class="sh-title">试试这些 · EXPLORE</div><div class="search-suggestions">${SEARCH_SUGGESTIONS.map((s) => `<button type="button" class="search-suggestion" data-search-suggest="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="sh-title" style="margin-top:22px">可以搜什么</div><div class="search-empty" style="padding:2px 0 8px;text-align:left">产品与平台名、品牌、规格关键词（如 NPU、OLED、三防）、新闻标题，或选装件型号（如 9800X3D、DDR5）。</div></div>`;
    if (searchInput) searchInput.removeAttribute('aria-activedescendant');
    return;
  }
  const results = searchDocs(q, { types: ['product', 'news', 'part'], limit: 14 });
  searchItems = results.map((r) => r.doc);
  if (!results.length) {
    searchResults.innerHTML = `<div class="search-empty"><b>没有找到“${esc(q)}”</b><br>试试更短的关键词，比如“Nova Lake”“OLED”“内存”；或直接去 <a href="#/products" class="link-lime">产品库</a> 浏览。</div>`;
    if (searchInput) searchInput.removeAttribute('aria-activedescendant');
    return;
  }
  const groups = [
    { type: 'product', label: '产品与平台', icon: 'box' },
    { type: 'news', label: '新闻与快讯', icon: 'news' },
    { type: 'part', label: '在售选装件', icon: 'sliders' },
  ];
  let idx = 0;
  const parts = [];
  // Build the visible list in grouped display order so keyboard selection matches what is on screen.
  const orderedDocs = [];
  for (const g of groups) {
    const rows = searchItems.filter((d) => d.type === g.type);
    if (!rows.length) continue;
    parts.push(`<div class="search-group-label">${icon(g.icon, 11)} ${g.label} <span>${rows.length}</span></div>`);
    for (const d of rows) {
      const n = idx++;
      orderedDocs.push(d);
      const art = d.art ? `<img src="${esc(d.art)}" alt="" loading="lazy" width="34" height="34">` : icon(d.type === 'news' ? 'news' : 'sliders', 16);
      parts.push(`<button type="button" class="search-result ${n === 0 ? 'is-active' : ''}" role="option" id="search-opt-${n}" data-search-index="${n}" data-search-href="${esc(d.href)}">
        <span class="sr-icon">${art}</span>
        <span class="sr-main"><span class="sr-title">${esc(d.title)}</span><span class="sr-meta">${esc(d.meta || d.subtitle || '')}</span></span>
        <span class="sr-badge">${esc(d.badge || '')}</span><span class="sr-enter">${icon('arrowRight', 13)}</span>
      </button>`);
    }
  }
  searchItems = orderedDocs;
  searchResults.innerHTML = parts.join('');
  if (searchInput) searchInput.setAttribute('aria-activedescendant', 'search-opt-0');
}

function setSearchActive(next) {
  if (!searchItems.length) return;
  const max = searchItems.length - 1;
  searchActive = ((next % (max + 1)) + (max + 1)) % (max + 1);
  searchResults.querySelectorAll('.search-result').forEach((el) => {
    const on = Number(el.dataset.searchIndex) === searchActive;
    el.classList.toggle('is-active', on);
    if (on) {
      el.scrollIntoView({ block: 'nearest' });
      searchInput?.setAttribute('aria-activedescendant', `search-opt-${searchActive}`);
    }
  });
}

function openSearch() {
  if (!searchOverlay) return;
  searchPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  searchOverlay.hidden = false;
  document.body.classList.add('overlay-open');
  if (searchInput) { searchInput.value = ''; }
  renderSearch('');
  setTimeout(() => searchInput?.focus({ preventScroll: true }), 40);
}

function closeSearch({ restoreFocus = true } = {}) {
  if (!searchOverlay || searchOverlay.hidden) return;
  searchOverlay.hidden = true;
  document.body.classList.remove('overlay-open');
  if (restoreFocus) (searchPreviousFocus || document.getElementById('searchOpen'))?.focus?.({ preventScroll: true });
  searchPreviousFocus = null;
}

function goSearch(href) {
  closeSearch({ restoreFocus: false });
  if (!href) return;
  if (location.hash === href) {
    // Same route — still make sure the page reflects any changed state.
    renderCurrent({ preserveScroll: true });
  } else {
    location.hash = href;
  }
}

function searchKeydown(e) {
  if (searchOverlay?.hidden) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); setSearchActive(searchActive + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setSearchActive(searchActive - 1); }
  else if (e.key === 'Enter') {
    if (searchItems.length) {
      e.preventDefault();
      const doc = searchItems[searchActive];
      if (doc) goSearch(doc.href);
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeSearch();
  } else if (e.key === 'Tab') {
    // Keep keyboard focus within the search panel.
    const panel = searchOverlay.querySelector('.search-panel');
    const focusables = [...panel.querySelectorAll('button, input, a[href]')].filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

/* --------------------------------------------------------------------------
   Global listeners
   -------------------------------------------------------------------------- */

function initGlobal() {
  // Ask AI links/buttons (product detail, home samples, about, article, etc.)
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const aiBtn = e.target.closest('#aiHeaderBtn');
    if (aiBtn) { e.preventDefault(); openChat(); return; }
    const ask = e.target.closest('[data-ask]');
    if (ask) { e.preventDefault(); openChat(ask.getAttribute('data-ask') || ''); return; }
    // Product pick buttons in normal views. Builder handles its own and calls preventDefault.
    const pick = e.target.closest('[data-pick-product]');
    if (pick) {
      e.preventDefault();
      togglePicked(pick.getAttribute('data-pick-product'));
      syncPickButtons(document);
    }
  });

  // Home AI form
  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'homeAiForm') {
      e.preventDefault();
      const input = document.getElementById('homeAiInput');
      const q = (input?.value || '').trim();
      if (input) input.value = '';
      openChat(q || null);
    }
  });

  // Header search + menu
  document.getElementById('searchOpen')?.addEventListener('click', openSearch);
  menuToggle?.addEventListener('click', () => {
    const open = !nav?.classList.contains('is-open');
    nav?.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  });
  nav?.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMobileNav();
  });
  document.addEventListener('click', (e) => {
    if (!nav?.classList.contains('is-open')) return;
    if (e.target.closest('#mainNav') || e.target.closest('#menuToggle')) return;
    closeMobileNav();
  });

  // Search overlay events
  searchOverlay?.querySelectorAll('[data-close="search"]').forEach((el) => el.addEventListener('click', () => closeSearch()));
  searchInput?.addEventListener('input', (e) => renderSearch(e.target.value));
  searchResults?.addEventListener('click', (e) => {
    const suggest = e.target.closest('[data-search-suggest]');
    if (suggest) {
      if (searchInput) { searchInput.value = suggest.getAttribute('data-search-suggest'); searchInput.focus(); }
      renderSearch(searchInput?.value || '');
      return;
    }
    const r = e.target.closest('[data-search-href]');
    if (r) goSearch(r.getAttribute('data-search-href'));
  });
  searchOverlay?.addEventListener('keydown', searchKeydown);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchOverlay?.hidden) openSearch(); else closeSearch();
      return;
    }
    if (e.key === '/' && !typing && searchOverlay?.hidden) {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.key === 'Escape' && searchOverlay && !searchOverlay.hidden) {
      e.preventDefault();
      closeSearch();
    }
  });

  // Scroll UI
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });

  // Route changes
  window.addEventListener('hashchange', () => renderCurrent());
  window.addEventListener('popstate', () => renderCurrent());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() >= nextUpdateAt(Date.now() - 300000).getTime()) {
      // If the tab comes back after a scheduled update window, try a refresh.
      maybeRefresh();
    }
  });

  // Platform hint
  const hint = document.getElementById('searchKeyHint');
  if (hint) hint.textContent = /Mac|iPhone|iPad/i.test(navigator.platform || '') ? '⌘K' : 'Ctrl K';
}

/* --------------------------------------------------------------------------
   Auto refresh (aligned to the 2-hour schedule)
   -------------------------------------------------------------------------- */

async function maybeRefresh() {
  clearTimeout(refreshBlockedTimer);
  const busy = document.visibilityState !== 'visible'
    || (searchOverlay && !searchOverlay.hidden)
    || isChatOpen()
    || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '');
  if (busy) {
    refreshBlockedTimer = setTimeout(maybeRefresh, 8 * 60 * 1000);
    return;
  }
  try {
    await loadData({ bust: true });
    renderCurrent({ preserveScroll: true, silent: true });
    toast('快讯数据已更新至最新');
  } catch (e) {
    console.warn('refresh failed', e);
    // Keep current data visible; try again on the next cycle.
  }
  scheduleRefresh();
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  const next = nextUpdateAt().getTime();
  const delay = Math.max(90 * 1000, next - Date.now() + 90 * 1000);
  refreshTimer = setTimeout(maybeRefresh, delay);
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

async function boot() {
  try {
    await loadData();
    initChat();
    initGlobal();
    if (!location.hash) history.replaceState(null, '', '#/');
    renderCurrent();
    scheduleRefresh();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="container" style="padding-top:80px;padding-bottom:100px"><div class="empty-state"><div class="empty-icon">${icon('alert', 22)}</div><h3>情报暂时接入失败</h3><p>无法载入站点数据（${esc(String(e.message || e))}）。请检查网络后重试；如果是 GitHub Pages 正在部署，通常等待几十秒即可恢复。</p><button type="button" class="btn btn--primary" onclick="location.reload()">重新载入</button></div></div>`;
  }
}

boot();
