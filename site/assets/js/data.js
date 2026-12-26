/* Data loading, search index, entity lookup and shared queries. */
import { dateParts, escapeHtml, formatCny } from './core.js';

export let DATA = null;
let DOCS = [];
let DOC_MAP = new Map();

async function fetchJson(path, bust = false) {
  const url = `./data/${path}${bust ? `?v=${Date.now()}` : ''}`;
  const res = await fetch(url, { cache: bust ? 'no-store' : 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

export async function loadData({ bust = false } = {}) {
  const [site, products, news, parts] = await Promise.all([
    fetchJson('site.json', bust),
    fetchJson('products.json', bust),
    fetchJson('news.json', bust),
    fetchJson('parts.json', bust),
  ]);
  news.total = news.items.length;
  DATA = { site, products, news, parts };
  buildIndex();
  return DATA;
}

export function getData() {
  if (!DATA) throw new Error('Data not loaded');
  return DATA;
}

export function setDataForTests(data) {
  DATA = data;
  buildIndex();
}

export function getProduct(id) {
  return DATA?.products?.items?.find((p) => p.id === id) || null;
}

export function getNews(id) {
  return DATA?.news?.items?.find((n) => n.id === id) || null;
}

export function getPart(id) {
  if (!DATA) return null;
  for (const g of Object.keys(DATA.parts.parts || {})) {
    const p = DATA.parts.parts[g].find((x) => x.id === id);
    if (p) return { ...p, group: g };
  }
  return null;
}

export function getGroup(id) {
  return DATA?.products?.groups?.find((g) => g.id === id) || null;
}

export function getBrands() {
  return DATA?.products?.brands || [];
}

function productText(p) {
  return [
    p.name, p.brand, p.brandKey, p.typeLabel, p.groupLabel, p.statusLabel, p.statusDetail,
    p.tagline, p.why, p.event, p.eventShort, p.priceNote, p.priceRef, p.caveats,
    ...(p.specs || []).map((s) => `${s.label} ${s.value}`),
    ...(p.highlights || []),
    ...(p.tags || []),
  ].filter(Boolean).join(' ');
}

function newsText(n) {
  return [
    n.title, n.originalTitle, n.summary, n.category, n.kind, n.kindLabel,
    ...(n.keyPoints || []), ...(n.tags || []),
    ...(n.sources || []).map((s) => `${s.name} ${s.title || ''}`),
  ].filter(Boolean).join(' ');
}

function partText(p, groupLabel) {
  return [
    p.name, p.shortName, p.brand, groupLabel, p.summary, p.perfTag, p.why,
    ...(p.specRows || []).map((s) => `${s.label} ${s.value}`),
    ...Object.values(p.specs || {}).map(String),
  ].filter(Boolean).join(' ');
}

function buildIndex() {
  DOCS = [];
  DOC_MAP = new Map();
  if (!DATA) return;
  for (const p of DATA.products.items) {
    const doc = {
      type: 'product', id: p.id, title: p.name,
      subtitle: `${p.brand} · ${p.typeLabel}`,
      text: productText(p), lowerTitle: p.name.toLowerCase(),
      lowerText: productText(p).toLowerCase(), tags: p.tags || [],
      href: `#/product/${p.id}`, art: `./assets/art/${p.art}.svg`,
      badge: p.typeLabel, meta: `${p.brand} · ${p.statusLabel}`,
      entity: p,
    };
    DOCS.push(doc);
    DOC_MAP.set(`product:${p.id}`, doc);
  }
  for (const n of DATA.news.items) {
    const src = n.sources?.[0]?.name || '本站';
    const text = newsText(n);
    const doc = {
      type: 'news', id: n.id, title: n.title,
      subtitle: n.summary || n.originalTitle || '',
      text, lowerTitle: n.title.toLowerCase(), lowerText: text.toLowerCase(),
      tags: n.tags || [], href: `#/article/${n.id}`,
      badge: n.auto ? '自动快讯' : (n.category || '资讯'),
      meta: `${dateParts(n.publishedAt).date} · ${src}`,
      entity: n,
    };
    DOCS.push(doc);
    DOC_MAP.set(`news:${n.id}`, doc);
  }
  const groupLabels = Object.fromEntries((DATA.parts.groupsMeta || []).map((g) => [g.id, g.label]));
  for (const [group, arr] of Object.entries(DATA.parts.parts || {})) {
    for (const p of arr) {
      const text = partText(p, groupLabels[group] || group);
      const doc = {
        type: 'part', id: p.id, title: p.name,
        subtitle: `${p.brand} · ${p.summary}`,
        text, lowerTitle: p.name.toLowerCase(), lowerText: text.toLowerCase(),
        tags: [groupLabels[group] || group], href: `#/build?part=${encodeURIComponent(p.id)}`,
        art: null, badge: '选装件', meta: `${groupLabels[group] || group} · ${formatCny(p.priceCny)}`,
        entity: { ...p, group }, group,
      };
      DOCS.push(doc);
      DOC_MAP.set(`part:${p.id}`, doc);
    }
  }
  // Meta docs help the assistant answer schedule / methodology / site questions.
  const ev = DATA.site.event || {};
  const metaDocs = [
    {
      type: 'meta', id: 'meta-event', title: 'CES 2027 时间、地点与日程',
      subtitle: `${ev.start || '2027-01-06'} 至 ${ev.end || '2027-01-09'} · ${ev.city || 'Las Vegas'} · ${ev.edition || 'CES 60 周年'}`,
      text: `CES 2027 于 ${ev.start} 至 ${ev.end} 在拉斯维加斯举行，媒体日 ${ (ev.mediaDays || []).join('、') }，展馆于北京时间 1 月 7 日 02:00（拉斯维加斯 1 月 6 日 10:00 PT）开放。AMD 发布会 1 月 5 日 10:00 PT，Intel 全球旗舰活动 1 月 5 日 15:00–17:30 PT，ASUS 15:00 PT，GIGABYTE 16:00 PT，ROG 19:00 PT，Lenovo Tech World 1 月 6 日 17:00 PT，Qualcomm 主题演讲 1 月 6 日 10:40 PT。`,
      href: '#/about', badge: '关于', meta: '官方日程',
    },
    {
      type: 'meta', id: 'meta-method', title: '数据口径、价格与性能估算方法',
      subtitle: '官方发布 / 官方预热 / 报道 / 传闻 四种状态严格区分',
      text: `资料截至 ${DATA.site.method?.dataCutoff || '2026-12-26'}。整机只录入有来源的价格，官方人民币价格未公布时显示待公布，不用估算冒充官方价。选装件为 2026-12 中国市场含税估算参考，非官方定价。性能指数与 FPS 为站内估算，不是实测。概念插画不是官方图。快讯由自动抓取与机器翻译生成，每 2 小时计划更新。`,
      href: '#/about', badge: '关于', meta: '方法与来源',
    },
    {
      type: 'meta', id: 'meta-build', title: '模拟选装：兼容校验与预算规则',
      subtitle: 'CPU 插槽、主板板型、显卡限长、散热限高、电源功率与接口',
      text: `模拟选装机校验 CPU 插槽与主板、内存类型、主板与机箱、显卡长度、散热器扣具/限高/解热能力、电源功率余量与供电接口、内存马甲与风冷避让、SSD 与 M.2 等。默认 2026-12 在售参考件，价格为 CNY 估算参考。估算整机峰值 = CPU 最大睿频功耗 + 显卡功耗 + 80W；电源需 ≥1.25× 峰值并满足显卡推荐功率。性能与 FPS 为估算。`,
      href: '#/build', badge: '模拟选装', meta: '规则说明',
    },
  ];
  for (const m of metaDocs) {
    DOCS.push({ ...m, lowerTitle: m.title.toLowerCase(), lowerText: `${m.title} ${m.subtitle} ${m.text}`.toLowerCase(), tags: [], entity: null });
  }
}

export function searchDocs(query, { types = null, limit = 8, minScore = 1 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const clean = q.replace(/[，。？！、.,!?;:：；"'“”‘’()（）\[\]【】]/g, ' ').replace(/\s+/g, ' ').trim();
  const terms = new Set();
  for (const w of clean.split(' ')) {
    if (w.length >= 2) terms.add(w);
    const cjkRuns = w.match(/[\u4e00-\u9fff]+/g) || [];
    for (const run of cjkRuns) {
      if (run.length <= 2) { terms.add(run); continue; }
      for (let i = 0; i < run.length - 1; i++) terms.add(run.slice(i, i + 2));
    }
    const ascii = w.match(/[a-z0-9][a-z0-9.+_-]*/g) || [];
    for (const a of ascii) if (a.length >= 2) terms.add(a);
  }
  const termList = [...terms].filter((t) => t.length >= 2);
  if (!termList.length) return [];
  const results = [];
  for (const doc of DOCS) {
    if (types && !types.includes(doc.type)) continue;
    let score = 0;
    if (doc.lowerTitle.includes(clean)) score += 24;
    let hits = 0;
    for (const term of termList) {
      let hit = false;
      if (doc.lowerTitle.includes(term)) { score += 12 + Math.min(6, term.length); hit = true; }
      if (doc.subtitle?.toLowerCase().includes(term)) { score += 5; hit = true; }
      if (doc.lowerText.includes(term)) { score += 2; hit = true; }
      if (doc.tags?.some((t) => String(t).toLowerCase().includes(term))) { score += 4; hit = true; }
      if (hit) hits += 1;
    }
    if (score <= 0) continue;
    // Prefer docs matching more query terms; history/heat is a small tie-breaker.
    score += hits * 3;
    if (doc.type === 'product') score += Math.min(8, (doc.entity.heat || 0) / 15);
    if (doc.entity?.auto) score += 1;
    if (score >= minScore) results.push({ doc, score });
  }
  results.sort((a, b) => b.score - a.score || (b.doc.entity?.heat || 0) - (a.doc.entity?.heat || 0));
  return results.slice(0, limit);
}

/* Explicit aliases used by the assistant for product comparison & grounding. */
const ALIASES = {
  'hp-elitebook-x-g3i': ['elitebook x g3i', 'elitebook x', 'g3i', 'hp elitebook'],
  'hp-elitebook-x-flip-g3i': ['elitebook x flip', 'flip g3i', 'elitebook x flip g3i'],
  'hp-elitebook-x-g3a': ['elitebook x g3a', 'g3a'],
  'hp-zbook-ultra-g3a-14': ['zbook ultra g3a', 'zbook ultra', 'zbook', 'ryzen ai max pro 400', 'gorgon halo', '锐龙 ai max'],
  'hp-elitepad-g2i-13': ['elitepad g2i', 'elitepad', 'g2i'],
  'hp-hyperx-omen-16-2027': ['omen 16', 'hyperx omen', '暗影精灵'],
  'lg-gram-pro-ai-2027': ['lg gram', 'gram pro', 'gram pro ai', '16z99v'],
  'gigabyte-aorus-master-2027': ['aorus master', 'aorus'],
  'alienware-thin-light-2027': ['alienware', 'aw30'],
  'lenovo-thinkbook-14-vertiflex': ['thinkbook 14 vertiflex', 'vertiflex', 'thinkbook'],
  'asus-rog-zephyrus-2027': ['rog zephyrus', 'zephyrus'],
  'samsung-galaxy-book-7-pro': ['galaxy book 7', 'galaxy book', 'galaxy book 7 pro'],
  'intel-core-ultra-series-4-nova-lake': ['nova lake', 'core ultra series 4', 'core ultra 4', 'core ultra 4000', 'series 4'],
  'amd-ryzen-ai-500-medusa-point': ['ryzen ai 500', 'medusa point', 'zen 6', '锐龙 ai 500', '锐龙ai 500'],
  'qualcomm-snapdragon-x2-elite': ['snapdragon x2', '骁龙 x2', '骁龙x2', 'x2 elite', 'x2 extreme'],
  'nvidia-rtx-spark': ['rtx spark', 'grace cpu', 'rtx spark 平台'],
  'show-gmktec-neo-x3': ['neo-x3', 'neo x3', 'gmktec', '极摩客', 'ryzen ai max+ 388', 'ai max+ 388', '锐龙 ai max'],
  'show-minisforum-ai-x2': ['minisforum', 'ai x2'],
  'show-lenovo-legion-go-gen2-intel': ['legion go', 'legion go gen 2', 'legion go 2'],
  'show-gigabyte-aorus-rtx-5090-ai-box': ['rtx 5090 ai box', 'ai box', '5090 ai box', '显卡坞'],
  'show-gigabyte-z990-series': ['z990', 'z970', 'b960', 'z990 series'],
  'show-kioxia-eg8': ['kioxia', 'eg8', '铠侠'],
  'show-rog-pg32ucdn': ['pg32ucdn'],
  'show-rog-xg32ucdmg': ['xg32ucdmg'],
  'show-rog-pg27aqwpr-w': ['pg27aqwpr', 'pg27aqwpr-w'],
  'show-rog-xg27aqdng-gen2': ['xg27aqdng', 'xg27aqdngr', 'xg27aqdng gen2'],
  'show-hkc-koorui-antgamer-ces2027': ['hkc', 'koorui', '科睿', 'antgamer', '蚂蚁电竞'],
  'show-thunderobot-ces2027': ['thunderobot', '雷神'],
};
const BRAND_ALIASES = { hp: 'HP', lg: 'LG', lenovo: 'Lenovo', 联想: 'Lenovo', samsung: 'Samsung', 三星: 'Samsung', asus: 'ROG', rog: 'ROG', gigabyte: 'GIGABYTE', 技嘉: 'GIGABYTE', intel: 'Intel', 英特尔: 'Intel', amd: 'AMD', 锐龙: 'AMD', qualcomm: 'Qualcomm', 高通: 'Qualcomm', nvidia: 'NVIDIA', 英伟达: 'NVIDIA', gmktec: 'GMKtec', minisforum: 'Minisforum', hkc: 'HKC', 雷神: '雷神', kioxia: 'KIOXIA', 铠侠: 'KIOXIA', alienware: 'Alienware' };

export function findMentionedProducts(query) {
  if (!DATA) return [];
  const q = String(query || '').toLowerCase();
  const found = new Map();
  for (const p of DATA.products.items) {
    let score = 0;
    const aliases = [p.name.toLowerCase(), p.id.toLowerCase(), ...(ALIASES[p.id] || [])];
    for (const a of aliases) {
      if (a.length >= 2 && q.includes(a.toLowerCase())) score = Math.max(score, a.length * 2 + (p.heat || 0) / 50);
    }
    for (const [alias, brand] of Object.entries(BRAND_ALIASES)) {
      if (p.brandKey === brand && q.includes(alias)) score = Math.max(score, alias.length + 2);
    }
    if (score > 0) found.set(p.id, { product: p, score });
  }
  return [...found.values()].sort((a, b) => b.score - a.score).map((x) => x.product);
}

export function newsForProduct(product) {
  if (!DATA || !product) return [];
  const ids = new Set(product.relatedNews || []);
  return DATA.news.items
    .filter((n) => ids.has(n.id) || (n.relatedProducts || []).includes(product.id))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

export function relatedNews(news, limit = 3) {
  if (!DATA || !news) return [];
  const items = DATA.news.items.filter((n) => n.id !== news.id);
  const scored = items.map((n) => {
    let s = 0;
    if (n.category === news.category) s += 3;
    if (n.auto === news.auto) s += 1;
    for (const rp of news.relatedProducts || []) if ((n.relatedProducts || []).includes(rp)) s += 4;
    for (const t of news.tags || []) if ((n.tags || []).includes(t)) s += 2;
    return { n, s };
  }).filter((x) => x.s > 0);
  scored.sort((a, b) => b.s - a.s || new Date(b.n.publishedAt) - new Date(a.n.publishedAt));
  return scored.slice(0, limit).map((x) => x.n);
}

export function newsCounts() {
  if (!DATA) return { total: 0, auto: 0, curated: 0, categories: {}, kinds: {} };
  const items = DATA.news.items;
  const categories = {};
  const kinds = {};
  let auto = 0;
  for (const n of items) {
    const c = n.category || '资讯';
    categories[c] = (categories[c] || 0) + 1;
    const k = n.auto ? 'auto' : (n.kind || 'other');
    kinds[k] = (kinds[k] || 0) + 1;
    if (n.auto) auto += 1;
  }
  return { total: items.length, auto, curated: items.length - auto, categories, kinds };
}

export function latestNews(limit = 6) {
  return [...(DATA?.news?.items || [])].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)).slice(0, limit);
}

export function groupProducts(items) {
  const order = (DATA?.products?.groups || []).map((g) => g.id);
  const map = new Map();
  for (const p of items) {
    if (!map.has(p.group)) map.set(p.group, []);
    map.get(p.group).push(p);
  }
  return [...map.entries()]
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([group, arr]) => ({
      group: getGroup(group) || { id: group, label: group, en: '', index: '' },
      items: arr.sort((a, b) => (b.heat || 0) - (a.heat || 0)),
    }));
}

export function categoryLabel(cat) {
  return cat || '资讯';
}

export function plainDoc(doc) {
  return doc;
}
