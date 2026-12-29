/* Simulator UI + persisted state for the DIY builder and finished-product list. */
import { getData, getProduct, getNews } from './data.js';
import {
  esc, icon, formatCny, formatNumber, toast, copyText, loadLocal, saveLocal,
  safeExternal, dateShort, clamp,
} from './core.js';
import {
  ALL_GROUPS, REQUIRED_GROUPS, OPTIONAL_GROUPS, IGPU, emptySelection,
  normalizeSelection, selectionFromPreset, selectionFromQuery, selectionToQuery,
  evaluateBuild, evaluatePickedProducts, buildPartMaps,
} from './builder-core.js';

const PICK_KEY = 'cf27:picked';
const BUILDER_KEY = 'cf27:builder';
const DEFAULT_BUDGET = 15000;
const BUDGET_OPTIONS = [0, 8000, 10000, 15000, 20000, 30000, 40000, 50000];
const QUICK_BUNDLES = [
  { id: 'mobile', label: '移动创作', ids: ['hp-elitebook-x-g3i', 'lg-gram-pro-ai-2027', 'show-rog-pg27aqwpr-w'] },
  { id: 'gaming', label: '游戏旗舰', ids: ['asus-rog-zephyrus-2027', 'gigabyte-aorus-master-2027', 'show-rog-pg32ucdmg'] },
  { id: 'ai', label: 'AI 桌面', ids: ['show-gmktec-neo-x3', 'show-minisforum-ai-x2', 'show-rog-pg32ucdn'] },
  { id: 'display', label: '显示升级', ids: ['show-rog-pg32ucdn', 'show-rog-xg27aqdng-gen2', 'show-hkc-koorui-antgamer-ces2027'] },
];

/* --------------------------------------------------------------------------
   Picked products (shared with product cards / detail page)
   -------------------------------------------------------------------------- */

export function getPickedIds() {
  const ids = loadLocal(PICK_KEY, []);
  if (!Array.isArray(ids) || !getData()) return [];
  const valid = new Set(getData().products.items.map((p) => p.id));
  return ids.filter((id) => valid.has(id));
}

export function savePicked(ids) {
  const valid = new Set((getData()?.products?.items || []).map((p) => p.id));
  const clean = [...new Set(ids)].filter((id) => valid.has(id));
  saveLocal(PICK_KEY, clean);
  syncPickButtons();
  return clean;
}

export function togglePicked(id) {
  const picked = getPickedIds();
  const on = picked.includes(id);
  const next = on ? picked.filter((x) => x !== id) : [...picked, id];
  savePicked(next);
  const p = getProduct(id);
  toast(on ? `已从整机清单移除${p ? '：' + p.name : ''}` : `已加入整机清单${p ? '：' + p.name : ''}，可在“模拟选装”查看`);
  return !on;
}

export function isPicked(id) {
  return getPickedIds().includes(id);
}

export function syncPickButtons(root = document) {
  const picked = new Set(getPickedIds());
  root.querySelectorAll('[data-pick-product]').forEach((btn) => {
    const id = btn.getAttribute('data-pick-product');
    const on = picked.has(id);
    const p = getProduct(id);
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (btn.classList.contains('card-save')) {
      btn.innerHTML = icon(on ? 'bookmarkCheck' : 'bookmark', 16);
      btn.setAttribute('aria-label', on ? `将 ${p?.name || '产品'} 从整机清单移除` : `将 ${p?.name || '产品'} 加入整机清单`);
      btn.title = on ? '已加入整机清单' : '加入整机清单';
    } else {
      btn.innerHTML = icon(on ? 'bookmarkCheck' : 'bookmark', 16) + `<span>${on ? '已加入清单' : '加入选装'}</span>`;
      btn.setAttribute('aria-label', on ? `将 ${p?.name || '产品'} 从整机清单移除` : `将 ${p?.name || '产品'} 加入整机清单`);
    }
  });
  document.querySelectorAll('[data-picked-count]').forEach((el) => {
    el.textContent = String(picked.size);
  });
}

/* --------------------------------------------------------------------------
   State
   -------------------------------------------------------------------------- */

function defaultBuilder() {
  return { mode: 'diy', selection: null, budget: DEFAULT_BUDGET, activePreset: null };
}

function loadBuilderState() {
  const saved = loadLocal(BUILDER_KEY, null);
  const base = defaultBuilder();
  if (!saved || typeof saved !== 'object') return base;
  if (saved.mode === 'products') base.mode = 'products';
  if (Number.isFinite(Number(saved.budget))) base.budget = clamp(Number(saved.budget), 0, 100000);
  if (saved.selection) base.selection = normalizeSelection(saved.selection, getData().parts);
  if (saved.activePreset) base.activePreset = saved.activePreset;
  return base;
}

function saveBuilderState(state) {
  saveLocal(BUILDER_KEY, {
    mode: state.mode,
    selection: state.mode === 'diy' ? selectionToQuery(state.selection) : null,
    budget: state.budget,
    activePreset: state.activePreset,
  });
}

function initState(query) {
  const parts = getData().parts;
  const saved = loadBuilderState();
  const state = { ...saved, picked: getPickedIds(), focusGroup: null };

  // Direct navigation to /build starts in DIY; only an explicit ?mode=products or a shared
  // product-list URL restores the shortlist tab. Refresh keeps mode via the URL sync.
  if (query.mode === 'products') state.mode = 'products';
  else if (query.mode === 'diy') state.mode = 'diy';
  else state.mode = 'diy';

  if (query.budget != null && query.budget !== '') {
    const b = Number(query.budget);
    if (Number.isFinite(b)) state.budget = clamp(b, 0, 100000);
  }
  if (query.p != null) {
    state.picked = query.p.split(',').map((s) => decodeURIComponent(s.trim())).filter(Boolean);
    const valid = new Set(getData().products.items.map((p) => p.id));
    state.picked = [...new Set(state.picked)].filter((id) => valid.has(id));
    savePicked(state.picked);
  }
  if (query.preset) {
    const preset = parts.presets.find((p) => p.id === query.preset);
    if (preset) {
      state.selection = selectionFromPreset(preset, parts);
      state.activePreset = preset.id;
      state.mode = 'diy';
    }
  } else if (query.part) {
    const found = Object.keys(parts.parts).find((g) => parts.parts[g].some((p) => p.id === query.part));
    if (found) {
      if (!state.selection) {
        const def = parts.presets.find((p) => p.id === parts.defaultPreset) || parts.presets[0];
        state.selection = selectionFromPreset(def, parts);
      }
      state.selection[found] = query.part;
      state.activePreset = null;
      state.mode = 'diy';
      state.focusGroup = found;
    }
  } else if (ALL_GROUPS.some((g) => query[g])) {
    state.selection = selectionFromQuery(query, parts);
    state.activePreset = null;
    state.mode = 'diy';
  } else if (!state.selection) {
    const def = parts.presets.find((p) => p.id === parts.defaultPreset) || parts.presets[0];
    state.selection = selectionFromPreset(def, parts);
    state.activePreset = def.id;
  }
  if (!state.selection) state.selection = emptySelection();
  return state;
}

function syncUrl(state) {
  const q = new URLSearchParams();
  if (state.mode === 'products') {
    q.set('mode', 'products');
    if (state.picked.length) q.set('p', state.picked.join(','));
  } else {
    if (state.activePreset) q.set('preset', state.activePreset);
    for (const g of ALL_GROUPS) {
      if (state.selection[g]) q.set(g, state.selection[g]);
    }
  }
  if (state.budget !== DEFAULT_BUDGET) q.set('budget', String(state.budget));
  const qs = q.toString();
  const next = `#/build${qs ? '?' + qs : ''}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

/* --------------------------------------------------------------------------
   HTML builders
   -------------------------------------------------------------------------- */

function partOptionCard(group, p, selected, state) {
  const isCes = p.status === 'ces-2027' || p.priceCny == null;
  const priceHTML = p.priceCny != null
    ? `${formatCny(p.priceCny)}<small>CNY</small>`
    : `待公布<small>CES 2027</small>`;
  return `<button type="button" class="opt-card ${selected ? 'is-selected' : ''}" data-set-part="${esc(group)}" data-part-id="${esc(p.id)}" aria-pressed="${selected}" title="${esc(p.name)}">
    <span class="opt-top"><span class="opt-brand">${esc(p.brand || '')}</span>${isCes ? '<span class="opt-show">CES 2027 新品</span>' : ''}</span>
    <span class="opt-name">${esc(p.shortName || p.name)}</span>
    <span class="opt-spec">${esc(p.summary)}</span>
    <span class="opt-bottom"><span class="opt-price">${priceHTML}</span><span class="opt-perf">${esc(p.perfTag || '')}</span></span>
  </button>`;
}

function igpuOptionCard(cpu, selected) {
  const label = cpu ? (cpu.specs.integratedGraphics || '处理器核显') : '处理器核显';
  return `<button type="button" class="opt-card ${selected ? 'is-selected' : ''}" data-set-part="gpu" data-part-id="${IGPU}" aria-pressed="${selected}" title="使用处理器内置核显，不另购独立显卡">
    <span class="opt-top"><span class="opt-brand">CPU 核显</span></span>
    <span class="opt-name">使用处理器核显</span>
    <span class="opt-spec">${esc(label)}。可点亮、硬解与轻度网游，不适合 3A 游戏。</span>
    <span class="opt-bottom"><span class="opt-price">¥0<small>CNY</small></span><span class="opt-perf opt-perf--muted">预算应急</span></span>
  </button>`;
}

function noneOptionCard(group, selected) {
  const label = { monitor: '暂不搭配显示器', keyboard: '暂不搭配键盘', mouse: '暂不搭配鼠标', headset: '暂不搭配耳机' }[group] || '暂不选择';
  return `<button type="button" class="opt-card is-none ${selected ? 'is-selected' : ''}" data-set-part="${esc(group)}" data-part-id="" aria-pressed="${selected}">
    <span class="opt-top"><span class="opt-brand">可选</span></span>
    <span class="opt-name">${label}</span>
    <span class="opt-spec">先完成主机，之后再补外设。</span>
    <span class="opt-bottom"><span class="opt-price">¥0<small>CNY</small></span><span class="opt-perf opt-perf--muted">跳过</span></span>
  </button>`;
}

// 价格由低到高展示，价格待公布的新品排在最后；同价位保持数据源顺序。
function orderedParts(items) {
  return (items || [])
    .map((p, index) => ({ p, index }))
    .sort((a, b) => {
      const ap = a.p.priceCny;
      const bp = b.p.priceCny;
      if (ap == null && bp == null) return a.index - b.index;
      if (ap == null) return 1;
      if (bp == null) return -1;
      return ap - bp || a.index - b.index;
    })
    .map((x) => x.p);
}

function groupIcon(group) {
  const map = { cpu: 'cpu', motherboard: 'motherboard', memory: 'memory', gpu: 'gpu', ssd: 'ssd', cooler: 'cooler', case: 'case', psu: 'psu', monitor: 'monitor', keyboard: 'keyboard', mouse: 'mouse', headset: 'headset' };
  return map[group] || 'box';
}

function buildGroupsHTML(state) {
  const partsData = getData().parts;
  const groupsMeta = partsData.groupsMeta || [];
  const metaById = Object.fromEntries(groupsMeta.map((g) => [g.id, g]));
  const map = buildPartMaps(partsData);
  const evalNow = evaluateBuild(state.selection, partsData, state.budget);
  const sel = state.selection;

  const requiredHTML = REQUIRED_GROUPS.map((group, idx) => {
    const meta = metaById[group] || { label: group, hint: '', required: true };
    const selectedId = sel[group];
    const selectedPart = selectedId && selectedId !== IGPU ? map[group]?.get(selectedId) : null;
    let selectedLabel = '尚未选择';
    if (group === 'gpu' && selectedId === IGPU) selectedLabel = '使用处理器核显';
    else if (selectedPart) selectedLabel = selectedPart.shortName;
    const groupParts = orderedParts(partsData.parts[group]);
    let options = groupParts.map((p) => partOptionCard(group, p, selectedId === p.id, state)).join('');
    if (group === 'gpu') {
      const cpu = map.cpu?.get(sel.cpu);
      // Only offer the iGPU mode when the selected CPU actually has integrated graphics.
      // F-suffix CPUs (7500F / 9500F) require a discrete card.
      if (cpu && !/无核显/i.test(cpu.specs.integratedGraphics || '')) {
        options = igpuOptionCard(cpu, selectedId === IGPU) + options;
      }
    }
    return `<section class="build-group" id="group-${group}" aria-labelledby="bg-title-${group}">
      <div class="bg-head">
        <span class="bg-index">${String(idx + 1).padStart(2, '0')}</span>
        <span class="bg-icon">${icon(groupIcon(group), 17)}</span>
        <div class="bg-title"><h3 id="bg-title-${group}">${esc(meta.label)} <span class="tag-req">必选</span> <span class="tag-count">${groupParts.length} 款</span></h3><p>${esc(meta.hint || '')}</p></div>
        <div class="bg-selected"><span class="k">当前</span><span class="v">${esc(selectedLabel)}</span></div>
      </div>
      <div class="bg-options">${options}</div>
    </section>`;
  }).join('');

  const optionalHTML = OPTIONAL_GROUPS.map((group, idx) => {
    const meta = metaById[group] || { label: group, hint: '' };
    const selectedId = sel[group];
    const selectedPart = selectedId ? map[group]?.get(selectedId) : null;
    const groupParts = orderedParts(partsData.parts[group]);
    const options = noneOptionCard(group, !selectedId) + groupParts.map((p) => partOptionCard(group, p, selectedId === p.id, state)).join('');
    return `<section class="build-group" id="group-${group}" aria-labelledby="bg-title-${group}">
      <div class="bg-head">
        <span class="bg-index">${String(REQUIRED_GROUPS.length + idx + 1).padStart(2, '0')}</span>
        <span class="bg-icon">${icon(groupIcon(group), 17)}</span>
        <div class="bg-title"><h3 id="bg-title-${group}">${esc(meta.label)} <span class="tag-req tag-req--opt">可选</span> <span class="tag-count">${groupParts.length} 款</span></h3><p>${esc(meta.hint || '')}</p></div>
        <div class="bg-selected"><span class="k">当前</span><span class="v">${esc(selectedPart ? selectedPart.shortName : '暂不搭配')}</span></div>
      </div>
      <div class="bg-options">${options}</div>
    </section>`;
  }).join('');

  return requiredHTML + `<div class="builder-subhead"><span>可选搭配 / OPTIONAL</span><i></i><span>显示器、键鼠与耳机不会影响主机能否点亮，但会计入总价</span></div>` + optionalHTML;
}

function statePill(evalResult) {
  const map = {
    ok: { label: '可点亮', cls: 'state-pill--ok', icon: 'circleCheck' },
    warning: { label: '可点亮 · 有提醒', cls: 'state-pill--warn', icon: 'circleAlert' },
    invalid: { label: '存在冲突', cls: 'state-pill--bad', icon: 'circleAlert' },
    incomplete: { label: '待完成', cls: 'state-pill--warn', icon: 'circleAlert' },
  };
  const s = map[evalResult.status] || map.incomplete;
  return `<span class="state-pill ${s.cls}">${icon(s.icon, 12)} ${s.label}</span>`;
}

function summaryDiyHTML(state, ev) {
  const partsData = getData().parts;
  const selectedParts = partsData.groupOrder
    .map((g) => ev.parts[g] && ev.parts[g] !== IGPU ? { g, p: ev.parts[g] } : null)
    .filter(Boolean);

  let budgetState = '';
  if (ev.budget) {
    if (ev.budget.over > 0) budgetState = `<span class="budget-state is-over">超出预算 ${formatCny(ev.budget.over)}</span>`;
    else budgetState = `<span class="budget-state is-under">预算内，余 ${formatCny(ev.budget.under)}</span>`;
    if (ev.tbdCount) budgetState += `<span class="budget-state">（仅按已定价项比较）</span>`;
  } else {
    budgetState = '<span class="budget-state">不限预算</span>';
  }

  let compatHTML = '';
  if (ev.errors.length || ev.warnings.length) {
    const items = [...ev.errors, ...ev.warnings].map((c) => `<div class="compat-item ${c.status === 'fail' ? 'is-bad' : 'is-warn'}">${icon(c.status === 'fail' ? 'circleAlert' : 'alert', 12)}<span><b>${esc(c.label)}：</b>${esc(c.detail)}</span></div>`).join('');
    compatHTML = `<div class="compat-list" style="margin-top:10px">${items}</div>`;
  } else if (ev.missing.length) {
    compatHTML = `<div class="compat-item is-warn" style="margin-top:10px">${icon('alert', 12)}<span>还需要选择：${esc(ev.missing.join('、'))}</span></div>`;
  } else {
    compatHTML = `<div class="compat-item is-ok" style="margin-top:10px">${icon('circleCheck', 12)}<span>已通过 ${ev.checks.filter((c) => c.status === 'pass').length} 项兼容校验；点击下方查看明细。</span></div>`;
  }
  if (ev.tbdCount) {
    compatHTML += `<div class="compat-item is-warn" style="margin-top:7px">${icon('alert', 12)}<span><b>${ev.tbdCount} 项 CES 2027 新品价格待公布：</b>${esc(ev.tbdParts.map((x) => x.name).join('、'))}。已加入选装并参与兼容/性能估算，但暂不计入合计与预算比较；官方定价后更新为参考价。</span></div>`;
  }

  const checksDetail = ev.checks.length
    ? `<details class="compat-details"><summary>查看全部兼容校验（${ev.checks.length} 项）</summary><div class="compat-list">${ev.checks.map((c) => `<div class="compat-item ${c.status === 'fail' ? 'is-bad' : c.status === 'warn' ? 'is-warn' : 'is-ok'}">${icon(c.status === 'pass' ? 'check' : c.status === 'warn' ? 'alert' : 'x', 11)}<span>${esc(c.detail)}</span></div>`).join('')}</div></details>`
    : '';

  const fpsCell = (label, val) => `<div class="fps-cell"><div class="k">${label}</div><div class="v">${val == null ? '—' : '≈ ' + val}<small> FPS</small></div></div>`;

  const miniList = selectedParts.length
    ? `<div class="selection-mini"><h3><span>已选配件</span><span>${selectedParts.length} 件</span></h3>${selectedParts.map(({ g, p }) => `<div class="sel-mini-row"><span class="nm">${esc(p.shortName || p.name)}${p.priceCny == null ? ' · CES 2027 新品' : ''}</span><span class="pr">${p.priceCny == null ? '待公布' : formatCny(p.priceCny)}</span></div>`).join('')}</div>`
    : '<div class="selection-mini"><h3><span>已选配件</span><span>0 件</span></h3><div class="sel-mini-empty">还没有选择配件。从「灵感配置」开始，或在左侧逐项挑选。</div></div>';

  return `<div class="summary-card">
    <div class="summary-head"><div><div class="k">BUILD SUMMARY</div><h2>配置摘要</h2></div>${statePill(ev)}</div>
    <div class="summary-total"><div class="label">${ev.tbdCount ? '已知价合计（不含待公布新品）' : '估算整机参考价'}<small>CNY · 2026-12 含税参考</small></div><div class="amount">${formatCny(ev.totalCny, { decimals: Number.isInteger(ev.totalCny) ? 0 : 2 })}<small>CNY</small></div></div>
    <div class="summary-budget"><label for="budget-none">预算</label><div class="budget-chips" role="group" aria-label="预算筛选">${BUDGET_OPTIONS.map((b) => `<button type="button" class="chip ${state.budget === b ? 'is-active' : ''}" data-budget="${b}" aria-pressed="${state.budget === b}">${b === 0 ? '不限' : formatCny(b)}</button>`).join('')}</div></div>
    <div style="margin-top:7px;display:flex;justify-content:flex-end">${budgetState}</div>
    <div class="summary-metrics">
      <div class="sm-cell"><div class="k">游戏指数</div><div class="v">${ev.gamingIndex}<small>分</small></div></div>
      <div class="sm-cell"><div class="k">创作指数</div><div class="v">${ev.creationIndex}<small>/100</small></div></div>
      <div class="sm-cell"><div class="k">峰值功耗</div><div class="v">${ev.peakW ?? '—'}<small>W</small></div></div>
    </div>
    <div class="summary-sub">FPS 估算 · 3A 高画质 · 原生分辨率</div>
    <div class="fps-grid">${fpsCell('1080P', ev.fps.fhd)}${fpsCell('1440P', ev.fps.qhd)}${fpsCell('4K', ev.fps.uhd)}</div>
    <div class="fps-note">${ev.igpu ? '当前为核显模式，FPS 仅作亮机/轻度网游参考。' : '非实测；按 GPU / CPU 相对指数缩放，误差可能较大。'} 游戏指数以 RTX 5070 Ti≈100 为基准（可超过 100）；创作指数 0–100。</div>
    <div class="build-ai-tags"><span class="spec-pill"><b>CPU NPU</b> ${ev.npuTops || 0} TOPS</span><span class="spec-pill"><b>显存</b> ${ev.vramGb != null ? ev.vramGb + ' GB' : '核显共享'}</span><span class="spec-pill"><b>内存</b> ${esc(ev.metrics.ramLabel || '—')}</span></div>
    ${compatHTML}
    ${checksDetail}
    <div class="summary-actions"><button type="button" class="btn btn--primary btn--sm" data-build-action="share">${icon('link', 14)} 复制配置链接</button><button type="button" class="btn btn--ghost btn--sm" data-build-action="copy-config">${icon('list', 14)} 复制清单</button></div>
    <div class="summary-foot">价格不含运费、装机服务、操作系统与延保。总价为所选配件 2026-12 中国市场估算参考，非官方定价；内存与显卡波动最大。${ev.tbdCount ? 'CES 2027 新品价格待公布，未计入合计；发布/定价后同步。' : ''}${ev.budget && ev.budget.over > 0 ? '当前配置超出预算，可尝试降一档显卡、改用 32GB 内存或先不搭配外设。' : ''}</div>
  </div>${miniList}`;
}

function summaryProductsHTML(state) {
  const productsData = getData().products;
  const pk = evaluatePickedProducts(state.picked, productsData);
  const knownText = pk.count === 0 ? '—' : formatCny(pk.totalKnown, { decimals: Number.isInteger(pk.totalKnown) ? 0 : 2 });
  const subtitle = pk.count === 0 ? '尚未选择产品' : pk.allPriced ? `${pk.count} 件 · 全部已定价` : `${pk.count} 件已选 · ${pk.tbdCount} 项待公布人民币价格`;
  const listHTML = pk.products.length
    ? `<div class="picked-list">${pk.products.map((p) => `<div class="picked-item"><div class="pi-main"><div class="pi-name">${esc(p.name)}</div><div class="pi-meta">${esc(p.typeLabel)} · ${esc(p.statusLabel)} · ${esc(p.eventShort || 'CES 2027')}</div></div><span class="pi-price">${p.priceCny != null ? formatCny(p.priceCny) : '待公布'}</span><button type="button" data-pick-product="${esc(p.id)}" aria-label="从清单移除 ${esc(p.name)}" title="移除">${icon('x', 13)}</button></div>`).join('')}</div>`
    : '<div class="summary-empty">还没有选中任何 CES 2027 产品。从左侧勾选，或先试试「移动创作 / 游戏旗舰 / AI 桌面」灵感组合。</div>';

  const refPresets = getData().parts.presets.slice(0, 3);
  return `<div class="summary-card">
    <div class="summary-head"><div><div class="k">YOUR CES 2027 SHORTLIST</div><h2>整机清单</h2></div><span class="state-pill ${pk.count ? 'state-pill--ok' : 'state-pill--warn'}">${icon(pk.count ? 'circleCheck' : 'circleAlert', 12)} ${pk.count ? '已选 ' + pk.count + ' 件' : '空白清单'}</span></div>
    <div class="summary-total"><div class="label">${subtitle}<small>CNY · 仅累计已公布官方价</small></div><div class="amount">${knownText}${pk.count ? '<small>CNY</small>' : ''}</div></div>
    ${pk.tbdCount ? `<div class="compat-item is-warn" style="margin-top:10px">${icon('info', 12)}<span>其中 ${pk.tbdCount} 项为 CES 2027 展前产品，官方人民币价格尚未公布。本站不填估算价，也不把美元价换算成“国行价”。</span></div>` : ''}
    <div class="summary-sub">已选清单</div>
    ${listHTML}
    ${pk.count ? `<div class="summary-actions"><button type="button" class="btn btn--ghost btn--sm" data-build-action="share">${icon('link', 14)} 复制清单链接</button><button type="button" class="btn btn--ghost btn--sm" data-build-action="clear-picked">${icon('trash', 14)} 清空</button></div>` : ''}
    <div class="summary-sub" style="margin-top:16px">想直接看到确定的 CNY 价格？</div>
    <p style="font-size:10.5px;line-height:1.75;color:var(--muted);margin-bottom:9px">先载入一套在售参考方案——每件都有 2026-12 中国市场参考价、实时兼容校验与性能估算。</p>
    <div class="ref-presets">${refPresets.map((p) => `<button type="button" class="preset-btn" data-preset="${esc(p.id)}"><span class="p-dot"></span>${esc(p.name)} <span class="ref-price">${formatCny(p.totalCny)}</span></button>`).join('')}</div>
    <div class="summary-foot">CES 2027 展前整机多数尚未定价；本站以“待公布”呈现，不用估算冒充官方价。可切换至「自选装机」查看在售参考件的完整报价。</div>
  </div>`;
}

function productSelectCard(p, picked) {
  const on = picked.includes(p.id);
  return `<article class="select-card ${on ? 'is-selected' : ''}">
    <div class="sc-art"><img src="./assets/art/${esc(p.art)}.svg" alt="${esc(p.name)} 概念示意图" loading="lazy" decoding="async" width="800" height="560"></div>
    <div class="sc-body">
      <div class="sc-brand"><span>${esc(p.brand)} · ${esc(p.typeLabel)}</span><span>${esc(p.statusLabel)}</span></div>
      <h3 class="sc-name"><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></h3>
      <p class="sc-specs">${esc((p.cardSpecs || []).map((s) => s.value).join(' · '))}</p>
      <div class="sc-bottom"><span class="sc-price ${p.priceCny == null ? 'sc-price--tbd' : ''}">${p.priceCny != null ? formatCny(p.priceCny) + '<small>CNY</small>' : '人民币价格待公布'}</span><button type="button" class="sc-toggle" data-pick-product="${esc(p.id)}" aria-pressed="${on}">${on ? icon('check', 12) + ' 已选中' : icon('plus', 12) + ' 选中'}</button></div>
    </div>
  </article>`;
}

function productPickerHTML(state) {
  const { products } = getData();
  const groups = products.groups.map((g) => {
    const arr = products.items.filter((p) => p.group === g.id);
    return { group: g, items: arr };
  }).filter((g) => g.items.length);
  return `<div class="picker-bundles"><span class="tb-label">灵感组合</span>${QUICK_BUNDLES.map((b) => `<button type="button" class="quick-bundle" data-bundle="${esc(b.id)}">${esc(b.label)}</button>`).join('')}</div>` +
    groups.map(({ group, items }) => `<section class="product-select-group"><div class="psg-head"><h2>${esc(group.label)}</h2><span>${items.length} 项 · ${esc(group.en)}</span></div><div class="products-picker-grid">${items.map((p) => productSelectCard(p, state.picked)).join('')}</div></section>`).join('') +
    `<div class="data-caveat">${icon('info', 14)}<span>CES 2027 展前产品绝大多数尚未公布官方人民币价格。清单会如实显示“待公布”，并把有确定参考价的在售方案放进「自选装机」。产品状态与规格以各详情页的来源和口径为准。</span></div>`;
}

function toolbarHTML(state) {
  if (state.mode === 'products') {
    return `<div class="builder-toolbar"><span class="tb-label">整机清单</span><button type="button" class="quick-bundle" data-bundle="mobile">移动创作</button><button type="button" class="quick-bundle" data-bundle="gaming">游戏旗舰</button><button type="button" class="quick-bundle" data-bundle="ai">AI 桌面</button><button type="button" class="quick-bundle" data-bundle="display">显示升级</button><span class="spacer"></span><button type="button" class="tool-btn tool-btn--danger" data-build-action="clear-picked">${icon('trash', 13)} 清空清单</button></div>`;
  }
  const partsData = getData().parts;
  return `<div class="builder-toolbar"><span class="tb-label">灵感配置</span>${partsData.presets.map((p) => `<button type="button" class="preset-btn ${state.activePreset === p.id ? 'is-active' : ''}" data-preset="${esc(p.id)}" title="${esc(p.useCase || '')}"><span class="p-dot"></span>${esc(p.name)}</button>`).join('')}<span class="spacer"></span><button type="button" class="tool-btn" data-build-action="share">${icon('link', 13)} 分享</button><button type="button" class="tool-btn" data-build-action="copy-config">${icon('list', 13)} 复制清单</button><button type="button" class="tool-btn tool-btn--danger" data-build-action="clear-build">${icon('trash', 13)} 清空</button></div>`;
}

function pageHTML(state) {
  const partsData = getData().parts;
  const ev = evaluateBuild(state.selection, partsData, state.budget);
  const tabDiy = state.mode === 'diy';
  const tabCount = tabDiy ? ev.selectedCount : state.picked.length;
  const mainHTML = tabDiy ? buildGroupsHTML(state) : productPickerHTML(state);
  const summaryHTML = tabDiy ? summaryDiyHTML(state, ev) : summaryProductsHTML(state);
  const cesParts = partsData.groupOrder.flatMap((g) => partsData.parts[g] || []).filter((p) => p.status === 'ces-2027');
  const noticeHTML = tabDiy ? `<div class="builder-notice">${icon('sparkles', 15)}<div><b>CES 2027 新品入装通道已开启</b><span>${cesParts.length} 项可确认兼容性的 CES 2027 新品已加入对应槽位（${esc(cesParts.map((p) => p.shortName || p.name).join('、'))}）。它们标有「CES 2027 新品」，价格待公布、暂不计入合计；官方发布/定价后同步参考价，即可计入预算。后续有官方规格的 CES 新品也按同一结构加入，无需改前端。</span></div></div>` : '';
  return `<div class="page-head build-page-head"><div class="container page-head-inner">
      <div><nav class="breadcrumb" aria-label="面包屑"><a href="#/">首页</a><span class="sep">/</span><span class="current">模拟选装</span></nav>
        <h1>把 2027 的配置，<br><span class="lime" style="color:var(--lime)">先装进预算。</span></h1>
        <p class="page-head-desc">选成品，或者从处理器到电源亲手装一台。每一项兼容校验都给出理由，每一元 CNY 参考价都标明口径；性能是估算，不是营销话术。</p>
        <div class="page-head-meta"><span class="meta-chip">${icon('shield', 12)} 自动兼容校验</span><span class="meta-chip">${icon('wallet', 12)} CNY 参考价 · 2026-12</span><span class="meta-chip">${icon('bolt', 12)} 相对性能估算</span><span class="meta-chip">${icon('clock', 12)} 无需登录 · 本地保存</span></div>
      </div>
      <div class="page-head-side"><div class="builder-tabs" role="tablist" aria-label="选装模式">
        <button type="button" class="builder-tab ${tabDiy ? 'is-active' : ''}" role="tab" aria-selected="${tabDiy}" data-tab="diy">${icon('cpu', 15)} 自选装机 <span class="tab-count">${tabCount}</span></button>
        <button type="button" class="builder-tab ${!tabDiy ? 'is-active' : ''}" role="tab" aria-selected="${!tabDiy}" data-tab="products">${icon('box', 15)} 产品清单 <span class="tab-count">${tabCount}</span></button>
      </div></div>
    </div></div>
    <div class="container" style="padding-top:22px;padding-bottom:72px">
      ${noticeHTML}
      <div id="builder-toolbar">${toolbarHTML(state)}</div>
      <div class="builder-layout"><div class="builder-main" id="builder-main">${mainHTML}</div><aside class="build-summary" aria-label="配置摘要">${summaryHTML}</aside></div>
    </div>`;
}

/* --------------------------------------------------------------------------
   Mount / events
   -------------------------------------------------------------------------- */

export function renderBuilder(params) {
  const root = document.createElement('div');
  // We render directly into #app by the router after this function returns html.
  const state = initState(params);
  saveBuilderState(state);
  savePicked(state.picked);
  syncUrl(state);

  return {
    html: pageHTML(state),
    after(appRoot) {
      let currentState = state;
      const app = appRoot;

      const repaint = (opts = {}) => {
        const scrollY = window.scrollY;
        const page = app.querySelector('.build-page-head')?.parentElement || app;
        // Replace the whole view (header/tabs + body), easiest and safe.
        const html = pageHTML(currentState);
        const wrapper = document.createElement('div');
        wrapper.innerHTML = html;
        app.replaceChildren(...wrapper.childNodes);
        saveBuilderState(currentState);
        syncUrl(currentState);
        syncPickButtons(app);
        window.scrollTo({ top: scrollY, behavior: 'auto' });
        if (opts.focusPart) {
          const btn = app.querySelector(`[data-set-part="${CSS.escape(opts.focusPart.group)}"][data-part-id="${CSS.escape(opts.focusPart.id)}"]`);
          btn?.focus({ preventScroll: true });
        } else if (opts.focusGroup) {
          app.querySelector(`#group-${CSS.escape(opts.focusGroup)}`)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      };

      const handler = async (event) => {
        const target = event.target.closest('button, a');
        if (!target || !app.contains(target)) return;
        // Tabs
        if (target.dataset.tab) {
          event.preventDefault();
          currentState.mode = target.dataset.tab === 'products' ? 'products' : 'diy';
          currentState.picked = getPickedIds();
          repaint();
          return;
        }
        // Preset
        if (target.dataset.preset) {
          event.preventDefault();
          const preset = getData().parts.presets.find((p) => p.id === target.dataset.preset);
          if (!preset) return;
          currentState.mode = 'diy';
          currentState.selection = selectionFromPreset(preset, getData().parts);
          currentState.activePreset = preset.id;
          // Fit the sample budget to the chosen preset (smallest option >= total), so exploring
          // flagship presets doesn't start with a misleading "over budget" warning.
          currentState.budget = BUDGET_OPTIONS.find((b) => b >= preset.totalCny) ?? 0;
          repaint();
          toast(`已载入「${preset.name}」：${formatCny(preset.totalCny)} · 全套含显示器与外设`);
          return;
        }
        // Budget
        if (target.dataset.budget != null) {
          event.preventDefault();
          const b = Number(target.dataset.budget);
          currentState.budget = Number.isFinite(b) ? b : DEFAULT_BUDGET;
          repaint();
          return;
        }
        // Set a part / none
        if (target.dataset.setPart) {
          event.preventDefault();
          const group = target.dataset.setPart;
          const id = target.dataset.partId || '';
          if (ALL_GROUPS.includes(group)) {
            currentState.selection[group] = id || null;
            currentState.activePreset = null;
            currentState.mode = 'diy';
            const focusPart = id ? { group, id } : { group, id: '' };
            repaint({ focusPart });
          }
          return;
        }
        // Toggle picked product
        if (target.dataset.pickProduct) {
          event.preventDefault();
          togglePicked(target.dataset.pickProduct);
          currentState.picked = getPickedIds();
          repaint();
          return;
        }
        // Quick bundle
        if (target.dataset.bundle) {
          event.preventDefault();
          const bundle = QUICK_BUNDLES.find((b) => b.id === target.dataset.bundle);
          if (!bundle) return;
          const valid = new Set(getData().products.items.map((p) => p.id));
          currentState.picked = bundle.ids.filter((id) => valid.has(id));
          savePicked(currentState.picked);
          currentState.mode = 'products';
          repaint();
          toast(`已载入「${bundle.label}」产品组合（${currentState.picked.length} 件）`);
          return;
        }
        const action = target.dataset.buildAction;
        if (!action) return;
        if (action === 'clear-build') {
          currentState.selection = emptySelection();
          currentState.activePreset = null;
          repaint();
          toast('已清空配件，可从头挑选');
        } else if (action === 'clear-picked') {
          currentState.picked = [];
          savePicked([]);
          repaint();
          toast('已清空整机清单');
        } else if (action === 'copy-config') {
          const ev = evaluateBuild(currentState.selection, getData().parts, currentState.budget);
          const lines = [
            'CES 2027 · 计算前沿｜模拟选装清单',
            `估算合计：${formatCny(ev.totalCny)}（2026-12 中国含税参考，非官方定价）`,
            ...getData().parts.groupOrder.map((g) => {
              if (g === 'gpu' && currentState.selection.gpu === IGPU) return '显卡：使用处理器核显';
              const p = ev.parts[g];
              return p ? `${p.name} — ${formatCny(p.priceCny)}` : null;
            }).filter(Boolean),
            `游戏指数 ${ev.gamingIndex}/100 · 创作指数 ${ev.creationIndex}/100 · 峰值约 ${ev.peakW}W`,
            `FPS 估算：1080p ≈${ev.fps.fhd ?? '—'} / 1440p ≈${ev.fps.qhd ?? '—'} / 4K ≈${ev.fps.uhd ?? '—'}`,
            '性能与帧数为估算，非实测；价格以商品页为准。',
          ];
          await copyText(lines.join('\n'), '配置清单已复制');
        } else if (action === 'share') {
          syncUrl(currentState);
          await copyText(location.href, '分享链接已复制');
        } else if (action === 'remove-picked' && target.dataset.id) {
          togglePicked(target.dataset.id);
          currentState.picked = getPickedIds();
          repaint();
        }
      };

      app.addEventListener('click', handler);
      syncPickButtons(app);
      if (currentState.focusGroup) {
        app.querySelector(`#group-${CSS.escape(currentState.focusGroup)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        currentState.focusGroup = null;
      }
      // cleanup is not strictly necessary: app.replaceChildren discards DOM and listener GCs.
    },
    cleanup() {},
  };
}
