/* Pure simulation logic: compatibility, power, performance, prices.
   No DOM access here so the assistant can reuse it. */

export const REQUIRED_GROUPS = ['cpu', 'motherboard', 'memory', 'gpu', 'ssd', 'cooler', 'case', 'psu'];
export const OPTIONAL_GROUPS = ['monitor', 'keyboard', 'mouse', 'headset'];
export const ALL_GROUPS = [...REQUIRED_GROUPS, ...OPTIONAL_GROUPS];
export const IGPU = 'igpu';

const IGPU_METRICS = {
  'cpu-intel-ultra7-270k-plus': { game: 24, prod: 46, label: 'Intel Graphics（4 Xe 核心级核显）' },
  'cpu-intel-ultra5-250k-plus': { game: 24, prod: 44, label: 'Intel Graphics（4 Xe 核心级核显）' },
  'cpu-amd-ryzen7-9800x3d': { game: 18, prod: 34, label: 'Radeon 2CU 核显' },
  'cpu-amd-ryzen5-9600x': { game: 16, prod: 30, label: 'Radeon 2CU 核显' },
};

const GROUP_LABEL = {
  cpu: '处理器', motherboard: '主板', memory: '内存', gpu: '显卡', ssd: '固态硬盘',
  cooler: '散热器', case: '机箱', psu: '电源', monitor: '显示器',
  keyboard: '键盘', mouse: '鼠标', headset: '耳机',
};

export function groupLabel(group) {
  return GROUP_LABEL[group] || group;
}

export function emptySelection() {
  const s = {};
  for (const g of ALL_GROUPS) s[g] = null;
  return s;
}

export function buildPartMaps(partsData) {
  const maps = {};
  for (const g of ALL_GROUPS) {
    maps[g] = new Map((partsData.parts?.[g] || []).map((p) => [p.id, p]));
  }
  return maps;
}

export function normalizeSelection(raw, partsData) {
  const maps = buildPartMaps(partsData);
  const out = emptySelection();
  if (!raw || typeof raw !== 'object') return out;
  for (const g of ALL_GROUPS) {
    const v = raw[g];
    if (v === IGPU && g === 'gpu') { out[g] = IGPU; continue; }
    if (typeof v === 'string' && maps[g]?.has(v)) out[g] = v;
  }
  return out;
}

export function selectionFromPreset(preset, partsData) {
  return normalizeSelection(preset?.items || {}, partsData);
}

export function selectionFromQuery(query, partsData) {
  const raw = {};
  for (const g of ALL_GROUPS) {
    if (typeof query[g] === 'string' && query[g]) raw[g] = query[g];
  }
  return normalizeSelection(raw, partsData);
}

export function selectionToQuery(selection) {
  const q = {};
  for (const g of ALL_GROUPS) {
    if (selection[g]) q[g] = selection[g];
  }
  return q;
}

export function selectionToText(selection, partsData) {
  const maps = buildPartMaps(partsData);
  const lines = [];
  for (const g of ALL_GROUPS) {
    const v = selection[g];
    if (!v) continue;
    if (g === 'gpu' && v === IGPU) { lines.push(`显卡：使用处理器核显`); continue; }
    const p = maps[g]?.get(v);
    if (p) lines.push(`${groupLabel(g)}：${p.name}（${p.priceCny != null ? '¥' + Number(p.priceCny).toLocaleString('zh-CN') : '参考价未定'}）`);
  }
  return lines.join('\n');
}

export function evaluateBuild(selection, partsData, budget = null) {
  const maps = buildPartMaps(partsData);
  const parts = {};
  for (const g of ALL_GROUPS) {
    const v = selection?.[g];
    if (g === 'gpu' && v === IGPU) { parts[g] = IGPU; continue; }
    parts[g] = typeof v === 'string' ? maps[g]?.get(v) || null : null;
  }
  const cpu = parts.cpu;
  const mb = parts.motherboard;
  const mem = parts.memory;
  const gpuRaw = parts.gpu;
  const igpu = gpuRaw === IGPU;
  const gpu = igpu ? null : gpuRaw;
  const ssd = parts.ssd;
  const cooler = parts.cooler;
  const pcCase = parts.case;
  const psu = parts.psu;

  const checks = [];
  const add = (id, label, status, detail = '') => checks.push({ id, label, status, detail });

  // --- Required completeness -------------------------------------------------
  const missing = [];
  for (const g of REQUIRED_GROUPS) {
    if (g === 'gpu') {
      if (!selection?.gpu) missing.push('显卡（或选择核显）');
    } else if (!selection?.[g]) {
      missing.push(groupLabel(g));
    }
  }

  // --- CPU / motherboard -----------------------------------------------------
  if (cpu && mb) {
    const cpuSocket = cpu.compat.socket;
    const mbSocket = mb.compat.socket;
    add('socket', 'CPU 插槽与主板匹配',
      cpuSocket === mbSocket ? 'pass' : 'fail',
      cpuSocket === mbSocket ? `${cpu.shortName} 与 ${mb.shortName} 均为 ${cpuSocket}` : `${cpu.shortName} 为 ${cpuSocket}，${mb.shortName} 为 ${mbSocket}，不能混用`);
  }
  if (mem && mb) {
    const memType = mem.compat.memoryType;
    const mbType = mb.compat.memoryType;
    add('memory-type', '内存类型与主板匹配',
      memType === mbType ? 'pass' : 'fail',
      `内存 ${memType}，主板 ${mbType}`);
  }

  // --- Case fit --------------------------------------------------------------
  if (mb && pcCase) {
    const supported = pcCase.compat.motherboardFormFactors || [];
    const fit = supported.includes(mb.compat.formFactor);
    add('board-case', '主板板型可装入机箱',
      fit ? 'pass' : 'fail',
      fit ? `${mb.compat.formFactor} 主板可装入 ${pcCase.shortName}（支持 ${supported.join(' / ')}）` : `${mb.compat.formFactor} 主板放不进 ${pcCase.shortName}（仅支持 ${supported.join(' / ')}）`);
  }
  if (gpu && pcCase) {
    const len = gpu.compat.lengthMm;
    const max = pcCase.compat.gpuLengthMax;
    add('gpu-length', '显卡长度可装入机箱',
      len <= max ? 'pass' : 'fail',
      len <= max ? `显卡 ${len}mm ≤ 机箱限长 ${max}mm` : `显卡长 ${len}mm，超过 ${pcCase.shortName} 的 ${max}mm 限长`);
  }
  if (psu && pcCase) {
    const psuLen = psu.specs.lengthMm;
    const max = pcCase.compat.psuLengthMaxMm;
    if (psuLen != null && max != null) {
      add('psu-length', '电源长度可装入机箱',
        psuLen <= max ? 'pass' : 'fail',
        `电源 ${psuLen}mm，机箱限长 ${max}mm`);
    }
  }

  // --- Cooler ---------------------------------------------------------------
  if (cpu && cooler) {
    const sockets = cooler.compat.socketSupport || [];
    const ok = sockets.includes(cpu.compat.socket);
    add('cooler-socket', '散热器扣具支持 CPU 插槽',
      ok ? 'pass' : 'fail',
      ok ? `${cooler.shortName} 支持 ${cpu.compat.socket}` : `${cooler.shortName} 不支持 ${cpu.compat.socket}`);
    const rec = cpu.compat.recommendedCoolerTdpW || cpu.compat.tdp || 0;
    const cap = cooler.compat.maxTdpW || 0;
    add('cooler-tdp', '散热器解热能力足够',
      cap >= rec ? 'pass' : 'fail',
      cap >= rec ? `${cooler.shortName} 标称 ${cap}W ≥ CPU 建议 ${rec}W` : `${cooler.shortName} 标称 ${cap}W，低于 CPU 建议的 ${rec}W，满载可能降频`);
  }
  if (cooler && pcCase) {
    const h = cooler.compat.heightMm;
    const max = pcCase.compat.coolerHeightMax;
    add('cooler-height', '散热器高度低于机箱限高',
      h <= max ? 'pass' : 'fail',
      h <= max ? `${cooler.shortName} ${h}mm ≤ 机箱限高 ${max}mm` : `${cooler.shortName} 高 ${h}mm，超过机箱限高 ${max}mm`);
    if (cooler.compat.radiatorMm) {
      const support = String(pcCase.specs.radiatorSupport || '');
      const fit = support.includes(String(cooler.compat.radiatorMm));
      add('cooler-radiator', '水冷排位可装入机箱',
        fit ? 'pass' : 'fail',
        fit ? `${cooler.shortName} 的 ${cooler.compat.radiatorMm}mm 冷排可装入 ${pcCase.shortName}` : `${cooler.shortName} 需要 ${cooler.compat.radiatorMm}mm 冷排，${pcCase.shortName} 仅支持：${support || '未标注'}`);
    }
  }
  if (mem && cooler) {
    const memH = mem.specs.heightMm;
    const clearance = cooler.compat.ramClearanceMm;
    if (memH != null && clearance != null) {
      const ok = memH <= clearance;
      add('ram-clearance', '内存马甲高度不干涉风冷',
        ok ? 'pass' : 'warn',
        ok ? `内存 ${memH}mm ≤ 风冷避让 ${clearance}mm` : `内存马甲约 ${memH}mm，高于风冷标称避让 ${clearance}mm，可能需要抬高前风扇或改用其他散热方案`);
    }
  }

  // --- Storage --------------------------------------------------------------
  if (ssd && mb) {
    const slots = mb.specs.m2Slots;
    if (!slots) {
      add('ssd-slot', '主板具备 M.2 插槽', 'fail', `${mb.shortName} 没有可用的 M.2 插槽`);
    } else if ((ssd.compat.pcieGen || 4) >= 5 && (mb.specs.m2Pcie5Slots || 0) < 1) {
      add('ssd-slot', 'PCIe 5.0 SSD 可跑满', 'warn', `${ssd.shortName} 为 PCIe 5.0，但 ${mb.shortName} 没有 PCIe 5.0 M.2，会降速到 PCIe 4.0`);
    } else {
      add('ssd-slot', 'M.2 固态硬盘安装',
        'pass', `${ssd.shortName} 可安装在 ${mb.shortName} 的 M.2 插槽${(ssd.compat.pcieGen || 4) >= 5 ? '（含 PCIe 5.0）' : ''}`);
    }
  }

  // --- EGPU / power ----------------------------------------------------------
  let peakW = null;
  let psuHeadroom = null;
  if (cpu) {
    peakW = (cpu.compat.tdp || 0) + (gpu ? (gpu.compat.tdp || 0) : 0) + 80;
  }
  if (psu && cpu) {
    psuHeadroom = psu.compat.wattage / peakW;
    const enoughHeadroom = psuHeadroom >= 1.25 - 1e-9;
    add('psu-headroom', '电源功率留有 1.25× 余量',
      enoughHeadroom ? 'pass' : 'fail',
      `估算峰值 ${peakW}W（CPU ${cpu.compat.tdp}W + ${gpu ? '显卡 ' + gpu.compat.tdp + 'W + ' : ''}80W），${psu.shortName} 为 ${psu.compat.wattage}W，余量 ${psuHeadroom.toFixed(2)}×${enoughHeadroom ? '' : '，低于 1.25×'}`);
    if (psu.compat.wattage < (cpu.compat.recommendedPsuWatts || 0)) {
      add('psu-cpu-rec', '电源满足 CPU 推荐功率', 'fail', `${psu.shortName} 为 ${psu.compat.wattage}W，低于 CPU 推荐的 ${cpu.compat.recommendedPsuWatts}W`);
    }
  }
  if (psu && gpu) {
    const rec = gpu.compat.recommendedPsuWatts || 0;
    add('psu-gpu-rec', '电源满足显卡推荐功率',
      psu.compat.wattage >= rec ? 'pass' : 'fail',
      `${psu.shortName} ${psu.compat.wattage}W ${psu.compat.wattage >= rec ? '≥' : '<'} 显卡推荐 ${rec}W`);
    const connector = gpu.compat.powerConnector || '';
    if (/12V-2x6/i.test(connector)) {
      const native = !!psu.specs.native12v2x6;
      add('psu-connector', '显卡 12V-2x6 供电',
        native ? 'pass' : 'fail',
        native ? `${psu.shortName} 提供 12V-2x6 供电` : `${gpu.shortName} 需要 12V-2x6，${psu.shortName} 没有对应接口/线材`);
    } else {
      const need = Number((connector.match(/(\d+)\s*[×x]\s*8-pin/i) || [])[1] || 1);
      const have = psu.specs.pcie8pinCount || 0;
      add('psu-connector', '显卡 PCIe 8-pin 供电',
        have >= need ? 'pass' : 'fail',
        `${gpu.shortName} 需要 ${need}× 8-pin，电源提供 ${have}× PCIe 8-pin`);
    }
  }
  if (igpu && cpu) {
    const hasIgpu = !!cpu.specs.integratedGraphics && !/无核显/i.test(cpu.specs.integratedGraphics);
    add('igpu', '处理器核显可点亮',
      hasIgpu ? 'pass' : 'fail',
      hasIgpu ? `使用 ${IGPU_METRICS[cpu.id]?.label || cpu.specs.integratedGraphics}；不建议用于 3A 游戏` : '当前处理器没有核显，请选择独立显卡');
  }

  const errors = checks.filter((c) => c.status === 'fail');
  const warnings = checks.filter((c) => c.status === 'warn');
  const complete = missing.length === 0;
  let status = 'ok';
  if (!complete) status = 'incomplete';
  else if (errors.length) status = 'invalid';
  else if (warnings.length) status = 'warning';

  // --- Price -----------------------------------------------------------------
  let totalCny = 0;
  let pricedCount = 0;
  let selectedCount = 0;
  const tbdParts = [];
  for (const g of ALL_GROUPS) {
    const p = parts[g];
    if (!p || p === IGPU) continue;
    selectedCount += 1;
    if (p.priceCny != null) { totalCny += Number(p.priceCny); pricedCount += 1; }
    else tbdParts.push({ group: g, id: p.id, name: p.shortName || p.name });
  }

  // --- Performance estimates -------------------------------------------------
  let cpuGame = cpu?.metrics?.gaming1440p ?? 0;
  let cpuProd = cpu?.metrics?.productivity ?? 0;
  const ig = cpu ? (IGPU_METRICS[cpu.id] || { game: 16, prod: 30 }) : { game: 0, prod: 0 };
  const gpuGame = gpu ? (gpu.metrics.gaming1440p ?? 0) : (igpu ? ig.game : 0);
  const gpuProd = gpu ? (gpu.metrics.productivity ?? 0) : (igpu ? ig.prod : 0);
  const ramProd = mem?.metrics?.productivity ?? 80;
  const ssdProd = ssd?.metrics?.productivity ?? 75;

  const gamingIndex = cpu
    ? (igpu
      ? Math.round(0.85 * ig.game + 0.15 * cpuGame)
      : Math.round(0.82 * gpuGame + 0.18 * cpuGame))
    : 0;
  const creationIndex = cpu
    ? Math.max(0, Math.min(100, Math.round(0.60 * cpuProd + 0.30 * gpuProd + 0.10 * ramProd + (ssd && (ssd.compat.pcieGen || 4) >= 5 ? 1 : 0))))
    : 0;

  let fps = { fhd: null, qhd: null, uhd: null };
  if (cpu && (gpu || igpu)) {
    if (igpu) {
      fps.fhd = Math.round(200 * (ig.game / 100));
      fps.qhd = Math.round(150 * (ig.game / 100));
      fps.uhd = Math.round(78 * (ig.game / 100));
    } else {
      const rawFhd = 200 * (gpuGame / 100);
      const cpuCap = 100 + cpuGame * 1.15;
      fps.fhd = Math.round(Math.min(rawFhd, cpuCap));
      fps.qhd = Math.round(150 * (gpuGame / 100));
      fps.uhd = Math.round(78 * (gpuGame / 100));
    }
  }

  const budgetNum = Number(budget);
  const budgetInfo = Number.isFinite(budgetNum) && budgetNum > 0
    ? {
      budget: budgetNum,
      remaining: Math.round((budgetNum - totalCny) * 100) / 100,
      over: Math.max(0, totalCny - budgetNum),
      under: Math.max(0, budgetNum - totalCny),
      pct: Math.min(999, Math.round((totalCny / budgetNum) * 100)),
    }
    : null;

  const npuTops = cpu?.metrics?.npuTops ?? 0;
  const vramGb = gpu?.specs?.vramGb ?? null;
  const aiTops = gpu?.metrics?.aiTops ?? null;

  return {
    parts,
    igpu,
    selectedCount,
    pricedCount,
    tbdCount: tbdParts.length,
    tbdParts,
    totalCny: Math.round(totalCny * 100) / 100,
    missing,
    checks,
    errors,
    warnings,
    complete,
    status,
    peakW,
    psuHeadroom,
    gamingIndex,
    creationIndex,
    fps,
    npuTops,
    vramGb,
    aiTops,
    budget: budgetInfo,
    metrics: {
      cpuGame, cpuProd, gpuGame, gpuProd, ramProd, ssdProd,
      cpuLabel: cpu?.shortName || null, gpuLabel: gpu?.shortName || (igpu ? '处理器核显' : null),
      ramLabel: mem?.shortName || null, ssdLabel: ssd?.shortName || null,
    },
  };
}

export function evaluatePickedProducts(ids, productsData) {
  const wanted = Array.isArray(ids) ? ids : [];
  const seen = new Set();
  const products = [];
  for (const id of wanted) {
    if (seen.has(id)) continue;
    seen.add(id);
    const p = (productsData.items || []).find((x) => x.id === id);
    if (p) products.push(p);
  }
  let totalKnown = 0;
  let tbdCount = 0;
  let knownCount = 0;
  for (const p of products) {
    if (p.priceCny != null) { totalKnown += Number(p.priceCny); knownCount += 1; }
    else tbdCount += 1;
  }
  const groups = {};
  for (const p of products) {
    groups[p.group] = (groups[p.group] || 0) + 1;
  }
  return {
    products,
    count: products.length,
    knownCount,
    tbdCount,
    totalKnown: Math.round(totalKnown * 100) / 100,
    groups,
    allPriced: products.length > 0 && tbdCount === 0,
  };
}

export function buildPresetPerformance(preset, partsData) {
  const sel = selectionFromPreset(preset, partsData);
  return evaluateBuild(sel, partsData, null);
}

export function suggestPresetForBudget(budget, presets, partsData) {
  const list = presets.map((p) => ({ preset: p, eval: buildPresetPerformance(p, partsData) }));
  const affordable = list.filter((x) => x.eval.totalCny <= budget).sort((a, b) => b.eval.gamingIndex - a.eval.gamingIndex || a.eval.totalCny - b.eval.totalCny);
  if (affordable.length) return affordable[0];
  return list.sort((a, b) => a.eval.totalCny - b.eval.totalCny)[0] || null;
}
