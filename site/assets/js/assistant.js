/* Frontline Assistant — grounded local retrieval + optional online enhancement.
   Local mode never sends data anywhere. Online mode (explicit toggle) uses a
   user-supplied DeepSeek API key when present, otherwise a free fallback model.
*/
import {
  getData, searchDocs, findMentionedProducts, newsForProduct, latestNews,
  getProduct, getNews,
} from './data.js';
import {
  esc, icon, formatCny, formatNumber, dateShort, dateLong, statusInfo,
  nextUpdateLabel, toast, safeExternal,
} from './core.js';
import {
  evaluateBuild, selectionFromPreset, selectionToQuery, buildPartMaps,
} from './builder-core.js';

const KEY_STORAGE = 'cf27.deepseek.key';
const MODEL_STORAGE = 'cf27.deepseek.model';
const DEFAULT_MODEL = 'deepseek-chat';
const SYSTEM_PROMPT = `你是“CES 2027 · 计算前沿”的中文 AI 助手，名字叫“前沿助手”。请只依据用户消息中 CONTEXT 提供的事实回答，不要编造任何价格、规格、日期、引语或合作关系。CONTEXT 没有的信息要明确说“本站资料未收录”，并建议查看官方来源。注意区分官方发布、官方预热、可靠报道与传闻；涉及价格时保留“尚未公布 / 2026-12 中国市场估算参考”等口径，不要把估算说成官方价，也不要把美元价当作国行价。回答先直接给结论，再给 2–4 个简洁要点；中文，600 字以内；不要声称自己看到了实时网页或进行了实测。不要输出“来源列表”，引用会由界面附加。`;

let initialized = false;
let busy = false;
let messages = [];
let elements = {};
let previousFocus = null;
let dsKeyVisible = false;

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function clean(v, n = 300) {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function dedupeCites(list) {
  const seen = new Set();
  const out = [];
  for (const c of list || []) {
    if (!c || !c.href) continue;
    const k = c.href;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out.slice(0, 7);
}

function productCites(p, sources = 2) {
  const out = [{ label: `本站产品 · ${p.name}`, href: `#/product/${p.id}`, local: true }];
  for (const s of (p.sources || []).slice(0, sources)) {
    out.push({ label: `${s.name || '来源'} ↗`, href: s.url, external: true });
  }
  return out;
}

function newsCites(n, sources = 2) {
  const out = [{ label: n.auto ? '本站快讯' : '本站文章', href: `#/article/${n.id}`, local: true }];
  for (const s of (n.sources || []).slice(0, sources)) {
    out.push({ label: `${s.name || '原始来源'} ↗`, href: s.url, external: true });
  }
  return out;
}

function partCites(p, sources = 1) {
  const out = [{ label: '打开模拟选装', href: '#/build', local: true }];
  for (const s of (p.sources || []).slice(0, sources)) out.push({ label: `${s.name || '来源'} ↗`, href: s.url, external: true });
  return out;
}

function metaCite() {
  return [{ label: '查看方法与来源', href: '#/about', local: true }];
}

function priceSentence(p) {
  if (p.priceCny != null) {
    const src = p.priceConfidence ? `（${p.priceConfidence === 'low' ? '低' : p.priceConfidence === 'medium' ? '中' : '较高'}置信度估算）` : '';
    return `${formatCny(p.priceCny)}${src}`;
  }
  if (p.priceRef) return `${p.priceRef}；人民币官方价待公布`;
  if (/尚未公布|未公布/.test(p.priceNote || '')) return '官方人民币价格尚未公布';
  return clean(p.priceNote, 120) || '价格尚未公布';
}

function priceShort(p) {
  if (p.priceCny != null) return formatCny(p.priceCny);
  if (p.priceRef) return `${p.priceRef}（非国行）`;
  return '价格待公布';
}

function shortSpecs(p, count = 4, prefer = []) {
  const order = [...prefer, '处理器', '平台', 'NPU', 'AI 算力', '显卡', '内存', '屏幕', '三模', '分辨率', '面板', '刷新率', '容量', '亮度', '顺序读取', '重量', '显存', '上市', '接口'];
  const out = [];
  const used = new Set();
  for (const key of order) {
    for (let i = 0; i < (p.specs || []).length; i++) {
      if (used.has(i)) continue;
      const s = p.specs[i];
      if (s.label.includes(key)) {
        out.push(s);
        used.add(i);
        break;
      }
    }
    if (out.length >= count) break;
  }
  if (out.length < count) {
    for (let i = 0; i < (p.specs || []).length; i++) {
      if (used.has(i)) continue;
      const s = p.specs[i];
      if (['形态', '接口', '摄像头', '对比上代', '备注'].includes(s.label)) continue;
      out.push(s);
      used.add(i);
      if (out.length >= count) break;
    }
  }
  return out.slice(0, count);
}

function specsListHTML(items, max = 72) {
  return `<ul>${items.map((s) => `<li><strong>${esc(s.label)}</strong>：${esc(clean(s.value, max))}</li>`).join('')}</ul>`;
}

function extractBudget(q) {
  let m = q.match(/(\d+(?:\.\d+)?)\s*(万|w|k|千)\s*(?:元|块|rmb|人民币)?/i);
  if (m) {
    let n = parseFloat(m[1]);
    if (/万|w/i.test(m[2])) n *= 10000;
    else n *= 1000;
    if (n >= 2000 && n <= 200000) return Math.round(n);
  }
  m = q.match(/(?:预算|¥|￥|rmb|cny)\s*([0-9][0-9,]{2,6})\s*(?:元|块)?/i);
  if (m) {
    const n = Number(m[1].replace(/,/g, ''));
    if (n >= 2000 && n <= 200000) return n;
  }
  m = q.match(/([0-9][0-9,]{2,6})\s*(?:元|块|rmb|人民币)/i);
  if (m) {
    const n = Number(m[1].replace(/,/g, ''));
    if (n >= 2000 && n <= 200000) return n;
  }
  return null;
}

function detectGroup(q) {
  if (/显示器|oled|miniled|mini led|刷新率|电竞屏|带鱼屏|12k|1000hz|三模屏|屏/.test(q) && !/笔记本|游戏本|手机|平板/.test(q)) return 'display';
  if (/游戏本|掌机|legion go|游戏机/.test(q)) return 'gaming';
  if (/迷你主机|迷你|台式|主机|nas|显卡坞|扩展/.test(q)) return 'desktop';
  if (/芯片|平台|处理器|cpu|gpu|显卡|nova lake|ryzen|snapdragon|骁龙|rtx spark|z990/.test(q)) return 'platform';
  if (/笔记本|轻薄本|商务本|工作站|平板|二合一/.test(q)) return 'laptops';
  return null;
}

function detectBrand(q) {
  const brands = getData().products.brands || [];
  const hit = brands.find((b) => q.toLowerCase().includes(b.id.toLowerCase()) || (b.id === '雷神' && /雷神/.test(q)));
  return hit ? hit.id : null;
}

/* --------------------------------------------------------------------------
   Local intent handlers
   -------------------------------------------------------------------------- */

function introAnswer() {
  const d = getData();
  const partCount = Object.values(d.parts.parts || {}).flat().length;
  const partAsOf = d.parts.dataCutoff || d.site.dataCutoff;
  return {
    html: `<p><strong>我是「前沿助手」</strong>——这个站点里的 AI 问答层。</p>
      <p>默认在浏览器内检索本站的 <strong>${esc(d.products.total)} 个 CES 2027 产品 / 平台</strong>、新闻流和 <strong>${partCount} 个选装参考件</strong>，再按产品、价格、对比、选装、日程等意图生成带来源的回答。这个过程<strong>不联网、不发送问题</strong>。</p>
      <ul>
        <li><strong>联网增强（默认关闭）</strong>：开启后会把问题和检索到的站内上下文交给在线模型润色；如果配置了 DeepSeek API Key，会优先走 DeepSeek 官方接口，否则尝试免费备用模型，失败则自动回退本地。</li>
        <li><strong>能做什么</strong>：查产品参数与价格、比较两款产品、按预算推荐配置、解释行情、列新品、看 CES 日程。</li>
        <li><strong>边界</strong>：产品/新闻资料截至 2026-12-26，选装与价格参考更新至 ${esc(partAsOf)}；本站没有收录的新品或实时价格，我会直接说没有，而不是编造。</li>
      </ul>
      <p>你可以直接问：<em>“HP EliteBook X G3i 的 NPU 是多少？”</em> 或 <em>“预算 1.5 万，2K 游戏机怎么配？”</em></p>`,
    citations: [{ label: '模拟选装', href: '#/build', local: true }, { label: '方法与来源', href: '#/about', local: true }],
    contextDocs: [],
  };
}

function greetingAnswer() {
  return {
    html: `<p>你好，我是<strong>前沿助手</strong>。这里收集了截至 2026-12-26 的 CES 2027 个人计算展前情报。</p>
      <p>你可以问我某款产品的规格与价格、比较两款产品，或者告诉我预算，让我从在售参考件里配一台能用的电脑。</p>`,
    citations: [{ label: '看看全部产品', href: '#/products', local: true }],
    contextDocs: [],
  };
}

function scheduleAnswer() {
  const { site } = getData();
  const ev = site.event;
  const cards = ev.scheduleCards.map((c) => `<li><strong>${esc(c.date)} · ${esc(c.title)}</strong>：${esc(c.desc)}（${esc(c.beijing)}）</li>`).join('');
  return {
    html: `<p><strong>CES 2027 在 2027 年 1 月 6–9 日举行</strong>，地点拉斯维加斯，恰逢 CES 60 周年。展馆于拉斯维加斯时间 1 月 6 日 10:00 PT 开放，即<strong>北京时间 1 月 7 日 02:00</strong>。</p>
      <p>已确认的关键节点（均为拉斯维加斯时间 PT）：</p><ul>${cards}</ul>
      <p>和电脑最相关的是 1 月 5 日：AMD 10:00、Intel 15:00–17:30、ASUS 15:00、GIGABYTE 16:00、ROG 19:00；1 月 6 日还有 Qualcomm 10:40 与 Lenovo Tech World 17:00。</p>`,
    citations: [{ label: 'CES 官方媒体日日程 ↗', href: ev.mediaDaysUrl, external: true }, { label: '查看完整方法与日程', href: '#/about', local: true }],
    contextDocs: searchDocs('CES 2027 日程 AMD Intel ROG', { limit: 4 }).map((x) => x.doc),
  };
}

function latestAnswer(q) {
  const mentioned = findMentionedProducts(q);
  let items = [];
  if (mentioned.length) {
    for (const p of mentioned.slice(0, 2)) {
      for (const n of newsForProduct(p)) if (!items.includes(n)) items.push(n);
    }
  }
  if (!items.length) items = latestNews(4);
  else items = items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)).slice(0, 4);
  const cites = [];
  const html = `<p><strong>${mentioned.length ? `与「${esc(mentioned[0].name)}」相关的最新快讯` : '本站最新的 CES 2027 / 电脑科技快讯'}</strong>（资料截至 ${esc(dateLong(getData().site.dataCutoff))}）：</p><ul>${items.map((n) => {
    cites.push(...newsCites(n, 1));
    return `<li><strong>${esc(n.title)}</strong>（${esc(dateShort(n.publishedAt))} · ${esc(n.sources?.[0]?.name || '本站')}${n.auto ? ' · 自动快讯' : ''}）<br>${esc(clean(n.summary, 110))} <a href="#/article/${esc(n.id)}">查看</a></li>`;
  }).join('')}</ul><p>新闻流每 2 小时尝试自动更新；产品库的规格与价格由编辑人工核验，不会因快讯自动改写。</p>`;
  return {
    html,
    citations: dedupeCites([...cites, { label: '全部新闻', href: '#/news', local: true }]),
    contextDocs: items,
  };
}

function trendsAnswer() {
  const { site, products } = getData();
  const signals = site.signals || [];
  const cites = [];
  const html = `<p><strong>如果只看与电脑有关的部分，CES 2027 展前有三条最清晰的主线：</strong></p><ul>${signals.map((s) => {
    cites.push({ label: s.linkLabel || '延伸阅读', href: s.link, local: true });
    return `<li><strong>${esc(s.title)}</strong>：${esc(s.body)}</li>`;
  }).join('')}</ul>
  <p>值得先收藏的具体产品：<a href="#/product/intel-core-ultra-series-4-nova-lake">Intel Nova Lake</a>、<a href="#/product/hp-elitebook-x-g3i">HP EliteBook X G3i</a>、<a href="#/product/show-rog-pg32ucdn">ROG PG32UCDN</a>、<a href="#/product/asus-rog-zephyrus-2027">ROG Zephyrus 2027</a>。</p>
  <p>提醒：CES 2027 尚未开幕，除已发布平台外，多数整机仍是官方预热或媒体报道；价格普遍未公布，不要把展前预告当作最终上市配置。</p>`;
  for (const id of ['intel-core-ultra-series-4-nova-lake', 'hp-elitebook-x-g3i', 'show-rog-pg32ucdn']) {
    const p = products.items.find((x) => x.id === id);
    if (p) cites.push(...productCites(p, 1));
  }
  return {
    html,
    citations: dedupeCites([...cites, ...metaCite()]),
    contextDocs: searchDocs('CES 2027 看点 趋势 Nova Lake AI PC', { limit: 4 }).map((x) => x.doc),
  };
}

function listAnswer(q) {
  const { products } = getData();
  const group = detectGroup(q);
  const brand = detectBrand(q);
  if (!group && !brand) {
    const rows = products.groups.map((g) => {
      const n = products.counts[g.id] || 0;
      return `<li><strong><a href="#/products?group=${esc(g.id)}">${esc(g.label)}</a></strong>（${n} 项）：${esc(g.desc)}</li>`;
    }).join('');
    return {
      html: `<p>本站目前收录 <strong>${products.total} 项</strong>与 CES 2027 相关的电脑产品 / 平台线索，分成 ${products.groups.length} 类：</p><ul>${rows}</ul><p>HKC / KOORUI / ANTGAMER、雷神、GMKtec、Minisforum 等也在其中。你可以继续问“有哪些游戏本”“ROG 有什么 OLED 显示器”，或让我按预算配一台。</p>`,
      citations: [{ label: '打开产品库与分类索引', href: '#/products', local: true }],
      contextDocs: searchDocs('CES 2027 产品 分类 笔记本 游戏本 显示器', { types: ['product'], limit: 4 }).map((x) => x.doc),
    };
  }
  let items = products.items.filter((p) => (!group || p.group === group) && (!brand || p.brandKey === brand));
  if (/oled/i.test(q)) items = items.filter((p) => /oled/i.test(JSON.stringify(p.specs) + p.name + p.tagline));
  if (/迷你|minipc/i.test(q) && group === 'desktop') items = items.filter((p) => /迷你|mini/i.test(p.name + p.typeLabel));
  if (/掌机|handheld|legion go/i.test(q)) items = items.filter((p) => /掌机|legion go/i.test(p.name + p.typeLabel));
  if (/游戏本/i.test(q)) items = items.filter((p) => /游戏本/.test(p.typeLabel));
  if (!items.length) {
    return {
      html: `<p>我在当前产品库里没有找到完全符合“${esc(clean(q, 60))}”的条目。可以换个更宽的说法，比如“有哪些游戏本”或“雷神有什么新品”。</p>`,
      citations: [{ label: '查看全部产品', href: '#/products', local: true }],
      contextDocs: [],
    };
  }
  const sorted = [...items].sort((a, b) => b.heat - a.heat);
  const top = sorted.slice(0, 6);
  const cites = [];
  const rows = top.map((p) => {
    cites.push(...productCites(p, 1));
    return `<li><strong><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></strong> — ${esc(p.typeLabel)} · ${esc(p.statusLabel)} · ${esc(priceShort(p))}<br>${esc(p.tagline)}</li>`;
  }).join('');
  const filterHash = `#/products?${group ? 'group=' + group : ''}${group && brand ? '&' : ''}${brand ? 'brand=' + encodeURIComponent(brand) : ''}`;
  return {
    html: `<p>${brand ? `「${esc(brand)}」` : ''}${group ? `「${esc(products.groups.find((g) => g.id === group)?.label || group)}」` : ''}分类里，我找到 <strong>${items.length} 项</strong>；按热度优先看这 ${top.length} 项：</p><ul>${rows}</ul>${sorted.length > top.length ? `<p>其余 ${sorted.length - top.length} 项可在<a href="${esc(filterHash)}">分类索引</a>里查看。</p>` : ''}`,
    citations: dedupeCites([...cites, { label: '查看分类索引', href: filterHash, local: true }]),
    contextDocs: top,
  };
}

function explainAnswer(q) {
  const results = searchDocs(q, { limit: 6 });
  const news = results.filter((x) => x.doc.type === 'news').slice(0, 2);
  const product = findMentionedProducts(q)[0];
  if (!news.length) return product ? productAnswer(product, q) : generalAnswer(q);
  const cites = [];
  const parts = news.map(({ doc }) => {
    const n = doc.entity;
    cites.push(...newsCites(n, 1));
    const kp = (n.keyPoints || []).slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('');
    return `<p><strong>${esc(n.title)}</strong><br>${esc(n.summary)}</p>${kp ? `<ul>${kp}</ul>` : ''}`;
  }).join('');
  const extra = product ? `<p>相关产品：<a href="#/product/${esc(product.id)}">${esc(product.name)}</a>（${esc(priceShort(product))}）。</p>` : '';
  if (product) cites.push(...productCites(product, 1));
  return {
    html: `<p>${esc(product ? `先给结论：` : '')}${esc(clean(news[0].doc.entity.summary, 140))}</p>${parts}${extra}<p>更详细的口径与来源见下方引用；数据截至 ${esc(dateLong(getData().site.dataCutoff))}，不代表实时行情。</p>`,
    citations: dedupeCites(cites),
    contextDocs: [...news.map((x) => x.doc), ...(product ? [searchDocs(product.name, { types: ['product'], limit: 1 })[0]?.doc].filter(Boolean) : [])],
  };
}

function priceAnswer(q) {
  const { parts } = getData();
  const mentioned = findMentionedProducts(q);
  if (mentioned.length) {
    const cites = [];
    const rows = mentioned.slice(0, 3).map((p) => {
      cites.push(...productCites(p, 1));
      return `<li><strong><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></strong>：${esc(priceSentence(p))}<br><span style="color:var(--muted)">${esc(p.statusLabel)} · ${esc(p.eventShort || 'CES 2027')}</span></li>`;
    }).join('');
    return {
      html: `<p><strong>价格结论：</strong>${mentioned.length === 1 ? esc(mentioned[0].name) : '这些产品'} ${mentioned.length === 1 ? '的' : ''}人民币官方定价${mentioned.every((p) => p.priceCny == null) ? '尚未公布' : '如下'}。</p><ul>${rows}</ul><p>如果官方后续公布国行价，本站会更新；当前不会用美元价换算或估算值冒充实售价格。想要确定的 CNY 预算，可以改用<a href="#/build">模拟选装</a>里的 2026-12 在售参考件。</p>`,
      citations: dedupeCites(cites),
      contextDocs: mentioned.slice(0, 2),
    };
  }
  // Maybe the question is about a component price (e.g. 32GB memory / RTX 5070 Ti).
  const partDocs = searchDocs(q, { types: ['part'], limit: 4 });
  if (partDocs.length) {
    const cites = [];
    const rows = partDocs.map(({ doc }) => {
      const p = doc.entity;
      cites.push(...partCites(p, 1));
      return `<li><strong>${esc(p.name)}</strong>：${esc(priceSentence(p))}<br><span style="color:var(--muted)">${esc(clean(p.priceNote, 110))}</span></li>`;
    }).join('');
    return {
      html: `<p><strong>在售参考件的 2026-12 中国市场估算价：</strong></p><ul>${rows}</ul><p>这些是含税估算参考，不是官方定价；促销、地区仓与国补会造成明显波动。完整价格、兼容检查与整机估算见<a href="#/build">模拟选装</a>。</p>`,
      citations: dedupeCites([...cites, { label: '打开模拟选装', href: '#/build', local: true }]),
      contextDocs: partDocs.map((x) => x.doc),
    };
  }
  const news = searchDocs(q, { types: ['news'], limit: 3 });
  if (news.length) return explainAnswer(q);
  return generalAnswer(q);
}

function productAnswer(p, q, { lead = '' } = {}) {
  const timing = /什么时候|何时|上市|开卖|发售|买到|能买|推出/.test(q);
  const priceFocus = /价格|多少钱|售价|定价|预算/.test(q);
  const overview = p.why || p.tagline;
  const specs = shortSpecs(p, 4, priceFocus ? [] : ['NPU', '处理器', '平台', '显卡', '三模', '显存']);
  const highlights = (p.highlights || []).slice(0, 2);
  const cites = productCites(p, 2);
  let html = `${lead ? `<p>${lead}</p>` : ''}`;
  html += `<p><strong>${esc(p.name)}</strong> 目前是<strong>${esc(p.statusLabel)}</strong>状态（${esc(p.statusDetail || p.statusLabel)}，置信度 ${p.confidence ?? '—'}%）。${p.priceCny == null ? '' : ''}</p>`;
  html += `<ul>`;
  html += `<li><strong>${priceFocus || timing || true ? '价格' : '价格'}：</strong>${esc(priceSentence(p))}</li>`;
  if (timing) html += `<li><strong>上市 / 时间线：</strong>${esc(clean(p.availability, 160))}</li>`;
  html += `<li><strong>定位：</strong>${esc(p.typeLabel)} · ${esc(p.eventShort || 'CES 2027')}</li>`;
  html += `</ul>`;
  if (specs.length) html += `<p><strong>关键规格（来源口径）：</strong></p>${specsListHTML(specs, 68)}`;
  if (highlights.length) html += `<p><strong>看点：</strong>${esc(highlights.join('；'))}</p>`;
  html += `<p><strong>为什么值得关注：</strong>${esc(clean(overview, 190))}</p>`;
  if (p.caveats) html += `<p style="color:var(--muted);font-size:11px">口径提醒：${esc(clean(p.caveats, 160))}</p>`;
  if (p.status === 'rumor' || p.status === 'reported') html += `<p>这条目前还没有厂商官宣，不能当作最终发布；建议等 CES 2027 官方信息。</p>`;
  else if (p.status === 'official-preview') html += `<p>这是展前信息，最终规格、价格与上市时间以厂商在 CES 2027 的正式发布为准。</p>`;
  return {
    html,
    citations: dedupeCites(cites),
    contextDocs: [searchDocs(p.name, { types: ['product'], limit: 1 })[0]?.doc].filter(Boolean),
  };
}

function specialRtxVsRyzenAnswer() {
  const zbook = getProduct('hp-zbook-ultra-g3a-14');
  const gmktec = getProduct('show-gmktec-neo-x3');
  const spark = getProduct('nvidia-rtx-spark');
  const cites = [];
  for (const p of [spark, zbook, gmktec]) if (p) cites.push(...productCites(p, 1));
  return {
    html: `<p><strong>先说结论：RTX Spark 和“锐龙 AI Max”不是同一种东西。</strong>前者是 NVIDIA 的完整 Arm PC 平台（Grace CPU + Blackwell GPU + 统一内存）；后者是 AMD 的 x86 APU 家族，站内有两款具体产品在用：<a href="#/product/hp-zbook-ultra-g3a-14">HP ZBook Ultra G3a 14</a>（Ryzen AI Max PRO 400，最高 192GB 统一内存）与 <a href="#/product/show-gmktec-neo-x3">GMKtec NEO-X3</a>（Ryzen AI Max+ 388，最高 128GB）。</p>
    <ul>
      <li><strong>RTX Spark：</strong>Arm 架构 + Windows，官方口径最高 128GB 统一内存、最高 1 petaflop AI 算力；已随 Lenovo Yoga Pro 9n 等机型上市，CES 2027 看点是从创作者本扩展到游戏本与生态。</li>
      <li><strong>锐龙 AI Max：</strong>x86 架构，优势是 CPU 兼容性与 Radeon 核显；ZBook 更偏移动工作站（192GB 内存、2.8K OLED），NEO-X3 更偏小体积本地 AI / 轻游戏主机（最高 128GB）。</li>
      <li><strong>怎么选：</strong>要 Windows 生态与 x86 兼容性、或需要 192GB 内存做本地模型，优先看锐龙 AI Max 整机；想尝试 Arm PC 与 NVIDIA CUDA/Blackwell 生态，再关注 RTX Spark。两者都不是“便宜的游戏本”路线。</li>
      <li><strong>价格：</strong>三个条目的官方人民币价都尚未公布；ZBook 与 NEO-X3 分别预计 2027-02 与 CES 后，具体以官方为准。</li>
    </ul>`,
    citations: dedupeCites(cites),
    contextDocs: [spark, zbook, gmktec].filter(Boolean),
  };
}

function compareAnswer(q) {
  if (/rtx\s*spark/i.test(q) && /(锐龙|ryzen).*ai\s*max/i.test(q)) return specialRtxVsRyzenAnswer();
  const mentioned = findMentionedProducts(q);
  let pair = mentioned.slice(0, 2);
  if (pair.length < 2) {
    const docs = searchDocs(q, { types: ['product'], limit: 4 });
    for (const { doc } of docs) {
      if (!pair.find((p) => p.id === doc.entity.id)) pair.push(doc.entity);
      if (pair.length >= 2) break;
    }
  }
  if (pair.length < 2) {
    return {
      html: `<p>我可以帮你对比，但需要先确认是哪两款。当前最常被放在一起比较的有：</p><ul><li>HP EliteBook X G3i vs EliteBook X Flip G3i（同平台，常规本 vs 翻转本）</li><li>Intel Nova Lake vs AMD Ryzen AI 500（两套 2027 移动平台）</li><li>GMKtec NEO-X3 vs Minisforum AI X2（两台 128GB 本地 AI 迷你主机）</li><li>RTX Spark vs 锐龙 AI Max（Arm 平台 vs x86 APU）</li></ul><p>你可以直接说“对比 A 和 B”。</p>`,
      citations: [{ label: '浏览全部产品', href: '#/products', local: true }],
      contextDocs: [],
    };
  }
  const [a, b] = pair;
  const cites = [...productCites(a, 1), ...productCites(b, 1)];
  const common = [];
  const labelsA = new Map((a.specs || []).map((s) => [s.label, s.value]));
  for (const s of b.specs || []) {
    if (labelsA.has(s.label) && labelsA.get(s.label) !== s.value && common.length < 3) common.push(s.label);
  }
  const keySpecsA = shortSpecs(a, 3, ['NPU', '处理器', '平台', '三模', '内存', '显存']);
  const keySpecsB = shortSpecs(b, 3, ['NPU', '处理器', '平台', '三模', '内存', '显存']);
  const differentCategory = a.group !== b.group || a.sourceType !== b.sourceType;
  let verdict = '';
  if (differentCategory) {
    verdict = `两者不是同一品类：${esc(a.name)} 是${esc(a.typeLabel)}，${esc(b.name)} 是${esc(b.typeLabel)}。先明确你要的是整机、配件还是平台，直接比价格并不公平。`;
  } else if (a.priceCny == null && b.priceCny == null) {
    verdict = `两者都还没公布官方人民币价格，价格维度暂时无法比较。可以先按形态、规格与生态取舍；等 CES 2027 公布定价后再看谁更值。`;
  } else {
    verdict = `可以先按你更在意的规格取舍；价格与最终配置以官方公布为准。`;
  }
  return {
    html: `<p>把 <strong>${esc(a.name)}</strong> 和 <strong>${esc(b.name)}</strong> 放在一起看（资料截至 ${esc(dateLong(getData().site.dataCutoff))}）：</p>
      <p><strong>A · ${esc(a.name)}</strong><br>${esc(a.statusLabel)} · ${esc(priceShort(a))}<br>${keySpecsA.map((s) => `${esc(s.label)}：${esc(clean(s.value, 42))}`).join('；')}</p>
      <p><strong>B · ${esc(b.name)}</strong><br>${esc(b.statusLabel)} · ${esc(priceShort(b))}<br>${keySpecsB.map((s) => `${esc(s.label)}：${esc(clean(s.value, 42))}`).join('；')}</p>
      ${common.length ? `<p><strong>主要差异：</strong>${esc(common.join('、'))}。</p>` : ''}
      <p><strong>怎么选：</strong>${verdict}</p>
      <p>${esc(a.name)}：${esc(clean(a.tagline, 80))}<br>${esc(b.name)}：${esc(clean(b.tagline, 80))}</p>`,
    citations: dedupeCites(cites),
    contextDocs: [searchDocs(a.name, { types: ['product'], limit: 1 })[0]?.doc, searchDocs(b.name, { types: ['product'], limit: 1 })[0]?.doc].filter(Boolean),
  };
}

function buildAnswer(q) {
  const { parts, products } = getData();
  const budget = extractBudget(q);
  const wantsAmd = /amd|锐龙|ryzen/i.test(q) && !/intel|英特尔|酷睿/i.test(q);
  const wantsIntel = /intel|英特尔|酷睿/i.test(q) && !/amd|锐龙|ryzen/i.test(q);
  const wantsCreator = /本地\s*ai|大模型|ai\s*创作|剪辑|创作|渲染|视频|4k\b/i.test(q);
  const wantsCompact = /紧凑|小机箱|matx|省空间|宿舍/i.test(q);
  const wantsValue = /入门|便宜|性价比|1080p|学生/i.test(q);
  const list = parts.presets.map((preset) => {
    const ev = evaluateBuild(selectionFromPreset(preset, parts), parts, budget);
    return { preset, ev };
  });
  const cheapest = [...list].sort((a, b) => a.ev.totalCny - b.ev.totalCny)[0];
  let pool = [...list];
  if (wantsAmd) pool = pool.filter((x) => x.preset.id.includes('amd'));
  if (wantsIntel) pool = pool.filter((x) => x.preset.id.includes('intel'));
  if (wantsValue) pool = pool.filter((x) => /1080p|compact/.test(x.preset.id));
  if (wantsCompact) pool = pool.filter((x) => /compact|1080p/.test(x.preset.id));
  if (wantsCreator) pool = pool.filter((x) => /creator|2k/.test(x.preset.id));
  if (!pool.length) pool = [...list];
  let chosen = null;
  if (budget) {
    const affordable = pool.filter((x) => x.ev.totalCny <= budget);
    if (affordable.length) chosen = affordable.sort((a, b) => b.ev.gamingIndex - a.ev.gamingIndex || b.ev.creationIndex - a.ev.creationIndex || a.ev.totalCny - b.ev.totalCny)[0];
  } else {
    if (wantsCreator) chosen = pool.find((x) => x.preset.id.includes('creator')) || null;
    if (!chosen) chosen = pool.find((x) => x.preset.id === parts.defaultPreset) || pool.sort((a, b) => a.ev.totalCny - b.ev.totalCny)[0];
  }
  const citeCommon = [{ label: '打开模拟选装', href: '#/build', local: true }, { label: '价格与性能口径', href: '#/about', local: true }];
  if (!chosen) {
    const igpuSel = selectionFromPreset(cheapest.preset, parts);
    igpuSel.gpu = 'igpu';
    const igpuEv = evaluateBuild(igpuSel, parts, budget);
    const qs = new URLSearchParams({ ...selectionToQuery(igpuSel), ...(budget ? { budget: String(budget) } : {}) }).toString();
    return {
      html: `<p>按 <strong>2026-12 中国市场参考价</strong>，含显示器、键鼠与耳机的完整新机方案最低约 <strong>${esc(formatCny(cheapest.ev.totalCny))}</strong>（${esc(cheapest.preset.name)}）。如果预算只有 <strong>${esc(formatCny(budget || 0))}</strong>，现实的选择有两个：</p>
      <ul>
        <li><strong>先用核显过渡：</strong>把独立显卡换成 CPU 核显，同一套配置约 <strong>${esc(formatCny(igpuEv.totalCny))}</strong>，能亮机、办公、看视频和玩轻度网游；以后再加独显。 <a href="#/build?${esc(qs)}">载入这套核显方案</a></li>
        <li><strong>提高预算到约 ${esc(formatCny(cheapest.ev.totalCny))}：</strong>直接上完整游戏配置，避免二次花钱。</li>
      </ul>
      <p>主要压力来自内存：32GB DDR5-6000 的 2026-12 参考价约 ¥3,299，已经接近一张中端显卡。装机前先确认容量，不要套用 2025 年的预算模板。</p>`,
      citations: dedupeCites([...citeCommon, { label: '读取内存行情分析', href: '#/news/dram-price-crisis', local: true }]),
      contextDocs: [searchDocs('内存 涨价 装机预算', { types: ['news'], limit: 1 })[0]?.doc].filter(Boolean),
    };
  }
  const { preset, ev } = chosen;
  const over = budget && ev.totalCny > budget;
  const qs = new URLSearchParams({ preset: preset.id, ...(budget ? { budget: String(budget) } : {}) }).toString();
  const fps = `1080p ≈${ev.fps.fhd ?? '—'} / 1440p ≈${ev.fps.qhd ?? '—'} / 4K ≈${ev.fps.uhd ?? '—'} FPS`;
  const html = `<p><strong>${budget ? `预算 ${esc(formatCny(budget))}，` : ''}我会先推荐「${esc(preset.name)}」：${esc(preset.fullName)}。</strong></p>
    <p>整套约 <strong>${esc(formatCny(ev.totalCny))}</strong>（含显示器、键盘、鼠标与耳机；2026-12 中国含税估算参考，不含装机服务与系统）。${over ? '当前略超预算，但已是该预算附近性能最合适的完整方案之一；可按建议降档。' : budget ? `预算内还剩约 ${esc(formatCny(ev.budget.remaining))}。` : ''}</p>
    <ul>
      <li><strong>核心：</strong>${esc(ev.metrics.cpuLabel || '—')} + ${esc(ev.metrics.gpuLabel || '—')} + ${esc(ev.metrics.ramLabel || '—')} + ${esc(ev.metrics.ssdLabel || '—')}</li>
      <li><strong>性能估算：</strong>游戏指数 ${ev.gamingIndex}（RTX 5070 Ti≈100 基准，可超过 100），创作指数 ${ev.creationIndex}/100；${esc(fps)}（非实测）</li>
      <li><strong>功耗与兼容：</strong>峰值约 ${ev.peakW}W，电源 ${ev.parts.psu?.specs?.wattage || '—'}W；${ev.errors.length ? `有 ${ev.errors.length} 项冲突，建议在模拟器里调整` : `通过 ${ev.checks.filter((c) => c.status === 'pass').length} 项兼容校验`}${ev.warnings.length ? `，另有 ${ev.warnings.length} 项提醒` : ''}</li>
      <li><strong>适合：</strong>${esc(preset.useCase)}；目标分辨率：${esc(preset.targetResolution)}</li>
    </ul>
    <p><a href="#/build?${esc(qs)}"><strong>在模拟选装中打开这套配置 →</strong></a> 你可以在那里更换任一配件，实时看到价格、兼容性与性能变化。</p>`;
  return {
    html,
    citations: dedupeCites([...citeCommon, { label: '内存行情：为什么预算变贵了', href: '#/news/dram-price-crisis', local: true }, { label: '显卡行情：2K 甜点在哪', href: '#/news/gpu-price-divergence', local: true }]),
    contextDocs: [searchDocs(preset.name + ' 装机', { types: ['news'], limit: 1 })[0]?.doc, ...(budget ? [] : [])].filter(Boolean),
  };
}

function generalAnswer(q) {
  const results = searchDocs(q, { limit: 5 });
  const mentioned = findMentionedProducts(q);
  if (mentioned.length === 1) return productAnswer(mentioned[0], q);
  // Guard against specific model names not covered by our docs.
  const modelTokens = [...q.matchAll(/\b(?:rtx|rx|gtx|arc)\s*\d{3,4}[a-z]*/gi)].map((m) => m[0].toLowerCase().replace(/\s+/g, ' '));
  if (modelTokens.length) {
    const knownText = results.map((r) => r.doc.lowerText + ' ' + r.doc.lowerTitle).join(' ');
    if (modelTokens.some((t) => !knownText.includes(t))) {
      return {
        html: `<p>截至 ${esc(dateLong(getData().site.dataCutoff))}，本站<strong>没有收录 ${esc(modelTokens.join('、'))} 的 CES 2027 发布信息</strong>，也没有可靠来源支撑它的规格或价格；我不会替它编一个数字。</p><p>目前选装器收录的在售参考显卡包括：${esc(pricedGpuList())}。如果你问的是 CES 2027 有没有新一代显卡，公开信息仍不确定——NVIDIA 与 AMD 的重心在 AI 服务器，当前没有确认的新一代游戏 GPU 发布。</p>`,
        citations: [{ label: '显卡行情分析', href: '#/news/gpu-price-divergence', local: true }, { label: '浏览产品库', href: '#/products', local: true }],
        contextDocs: searchDocs('显卡 行情 RTX 5070 Ti', { types: ['news'], limit: 1 }).map((x) => x.doc),
      };
    }
  }
  if (!results.length) {
    return {
      html: `<p>我在本站资料里没有找到与“${esc(clean(q, 60))}”直接相关的内容。</p><p>我能回答的范围是：CES 2027 已收录的产品与平台、新闻流里的文章、模拟选装的配件与预算，以及展会日程。你可以换个说法，或直接问“CES 2027 有什么看点”“HP EliteBook X G3i 的 NPU 是多少”“预算 1.5 万怎么配”。</p>`,
      citations: [{ label: '浏览产品库', href: '#/products', local: true }, { label: '全部新闻', href: '#/news', local: true }],
      contextDocs: [],
    };
  }
  const cites = [];
  const blocks = results.slice(0, 3).map(({ doc }) => {
    if (doc.type === 'product') {
      const p = doc.entity;
      cites.push(...productCites(p, 1));
      return `<li><strong><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></strong>（${esc(p.typeLabel)} · ${esc(p.statusLabel)} · ${esc(priceShort(p))}）：${esc(clean(p.tagline, 100))}</li>`;
    }
    if (doc.type === 'news') {
      const n = doc.entity;
      cites.push(...newsCites(n, 1));
      return `<li><strong><a href="#/article/${esc(n.id)}">${esc(n.title)}</a></strong>（${esc(dateShort(n.publishedAt))} · ${esc(n.sources?.[0]?.name || '本站')}）：${esc(clean(n.summary, 100))}</li>`;
    }
    if (doc.type === 'part') {
      const p = doc.entity;
      cites.push(...partCites(p, 1));
      return `<li><strong>${esc(p.name)}</strong>（选装参考件 · ${esc(formatCny(p.priceCny))}）：${esc(clean(p.summary, 90))}</li>`;
    }
    cites.push({ label: '查看方法与来源', href: doc.href || '#/about', local: true });
    return `<li><strong>${esc(doc.title)}</strong>：${esc(clean(doc.subtitle || doc.text, 110))}</li>`;
  }).join('');
  return {
    html: `<p>我在本站资料里找到这些相关内容，先按相关性列出：</p><ul>${blocks}</ul><p>以上只基于本站收录的展前资料（截至 ${esc(dateLong(getData().site.dataCutoff))}），不是实时全网搜索；具体价格、规格与上市信息请以引用中的原始来源为准。</p>`,
    citations: dedupeCites([...cites, ...metaCite()]),
    contextDocs: results.map((r) => r.doc),
  };
}

function pricedGpuList() {
  const gpus = getData().parts.parts.gpu || [];
  return gpus
    .filter((p) => p.status === 'current' && p.priceCny != null)
    .map((p) => p.shortName || p.name)
    .join('、');
}

function unknownModelAnswer(tokens) {
  return {
    html: `<p>截至 ${esc(dateLong(getData().site.dataCutoff))}，本站<strong>没有收录 ${esc(tokens.join('、').toUpperCase())} 的 CES 2027 发布信息</strong>，也没有可靠来源支撑它的规格或价格；我不会替它编一个数字。</p><p>目前选装器收录的在售参考显卡包括：${esc(pricedGpuList())}。如果你问的是 CES 2027 有没有新一代显卡，公开信息仍不确定——NVIDIA 与 AMD 的重心在 AI 服务器，当前没有确认的新一代游戏 GPU 发布。</p>`,
    citations: [{ label: '显卡行情分析', href: '#/news/gpu-price-divergence', local: true }, { label: '浏览产品库', href: '#/products', local: true }],
    contextDocs: searchDocs('显卡 行情 RTX 5070 Ti', { types: ['news'], limit: 1 }).map((x) => x.doc),
  };
}

function uncoveredModelTokens(q) {
  const tokens = [...q.matchAll(/\b(?:rtx|rx|gtx|arc)\s*\d{3,4}[a-z]*/gi)].map((m) => m[0].toLowerCase().replace(/\s+/g, ' '));
  if (!tokens.length) return [];
  const d = getData();
  const corpus = [
    ...d.products.items.map((p) => JSON.stringify(p)),
    ...d.news.items.map((n) => JSON.stringify(n)),
    ...Object.values(d.parts.parts).flat().map((p) => JSON.stringify(p)),
  ].join(' ').toLowerCase();
  return [...new Set(tokens)].filter((t) => !corpus.includes(t));
}

export function answerLocal(question) {
  const q = String(question || '').trim();
  if (!q) return generalAnswer('');
  let result;
  const missingModels = uncoveredModelTokens(q);
  if (missingModels.length && !/为什么|为何|原因/.test(q)) {
    result = unknownModelAnswer(missingModels);
    const ctxDocs = result.contextDocs || [];
    return { ...result, contextDocs: ctxDocs, citations: dedupeCites(result.citations) };
  }
  if (/^(你好|您好|hi|hello|嗨|在吗|早上好|下午好|晚上好)[!！。,.，?？\s]*$/i.test(q)) result = greetingAnswer();
  else if (/你是谁|你是什么(模型|ai|助手)|怎么工作|能做什么|有什么功能|接入.*(你|模型)|deepseek|deep seek|联网增强|本地检索|你的原理|介绍一下你/i.test(q)) result = introAnswer();
  else if (/日程|发布会.*(时间|几点|安排)|什么时候.*(开幕|开展|开始)|ces.*(几号|日期|时间)|keynote|发布会安排|几点.*发布/.test(q)) result = scheduleAnswer();
  else if (/怎么配|如何配|装机|选装|配一台|配置一台|组装|装一台|想配|预算.*(够|装机|电脑|主机|配)|推荐.*(配置|装机|电脑|主机)|(游戏机|电脑|主机).*(怎么|如何)配/.test(q)) result = buildAnswer(q);
  else if (/对比|对比一下|区别|差别|哪个好|怎么选|vs\.?|还是.*好|相比|有什么不同/.test(q)) result = compareAnswer(q);
  else if (/为什么|为何|原因|怎么会|怎么涨|涨价|贵.*(原因|为什么)|这么贵/.test(q)) result = explainAnswer(q);
  else if (/最新|最近|快讯|新闻|动态|今天.*(有什么|消息)|有什么.*消息|发生了什么/.test(q)) result = latestAnswer(q);
  else if (/价格|多少钱|售价|定价|贵不贵|便宜|报价|要多少/.test(q)) result = priceAnswer(q);
  else if (/有哪些|哪些.*(产品|新品|显示器|笔记本|游戏本|迷你|芯片|平台|掌机|工作站|耳机)|列出|清单|全部产品|产品列表|新品列表/.test(q)) result = listAnswer(q);
  else if (/看点|趋势|亮点|值得关注|总结|概括|有什么.*(期待|新东西|可看)|怎么看|整体.*(情况|趋势)/.test(q)) result = trendsAnswer();
  else {
    const mentioned = findMentionedProducts(q);
    if (mentioned.length) result = productAnswer(mentioned[0], q);
    else {
      const partDocs = searchDocs(q, { types: ['part'], limit: 1 });
      if (partDocs.length && /推荐|值得|好吗|怎么样|选哪个|哪款/.test(q)) result = generalAnswer(q);
      else result = generalAnswer(q);
    }
  }
  // Build a context bundle for optional online enhancement.
  const ctxDocs = [];
  for (const d of [...(result.contextDocs || []), ...searchDocs(q, { limit: 4 }).map((x) => x.doc)]) {
    if (d && !ctxDocs.find((x) => x.id === d.id && x.type === d.type)) ctxDocs.push(d);
    if (ctxDocs.length >= 5) break;
  }
  return { ...result, contextDocs: ctxDocs, citations: dedupeCites(result.citations) };
}

/* --------------------------------------------------------------------------
   Context + online models
   -------------------------------------------------------------------------- */

function buildOnlineContext(q, docs) {
  const { site, products, news, parts } = getData();
  const lines = [];
  lines.push(`资料截止：${site.method?.dataCutoff || '2026-12-26'}；CES 2027 尚未开幕（展期 2027-01-06 至 01-09，拉斯维加斯）。`);
  const ev = site.event;
  if (ev) lines.push(`日程：Media Days ${ev.mediaDays?.join('、')}；展馆北京时间 1 月 7 日 02:00 开放；AMD 1/5 10:00 PT、Intel 1/5 15:00–17:30 PT、ROG 1/5 19:00 PT、Lenovo 1/6 17:00 PT。`);
  const mentioned = findMentionedProducts(q);
  const pick = [];
  for (const p of mentioned.slice(0, 3)) pick.push({ type: 'product', p });
  for (const d of docs || []) {
    if (pick.length >= 7) break;
    if (d.type === 'product' && pick.find((x) => x.type === 'product' && x.p.id === d.entity.id)) continue;
    if (d.type === 'product') pick.push({ type: 'product', p: d.entity });
    else if (d.type === 'news') pick.push({ type: 'news', n: d.entity });
    else if (d.type === 'part') pick.push({ type: 'part', p: d.entity });
    else pick.push({ type: 'meta', d });
  }
  for (const item of pick) {
    if (item.type === 'product') {
      const p = item.p;
      lines.push(`\n[产品] ${p.name}（${p.brand} · ${p.typeLabel} · ${p.statusLabel}）\n价格：${priceSentence(p)}\n上市：${clean(p.availability, 160)}\n定位：${p.tagline}\n规格：${(p.specs || []).map((s) => `${s.label}=${s.value}`).join('；')}\n看点：${(p.highlights || []).join('；')}\n解读：${clean(p.why, 220)}\n口径提醒：${clean(p.caveats, 160)}`);
    } else if (item.type === 'news') {
      const n = item.n;
      lines.push(`\n[新闻] ${n.title}（${dateShort(n.publishedAt)} · ${n.sources?.[0]?.name || '本站'}）\n摘要：${n.summary}\n要点：${(n.keyPoints || []).join('；')}`);
    } else if (item.type === 'part') {
      const p = item.p;
      lines.push(`\n[在售参考件] ${p.name}（${formatCny(p.priceCny)}，2026-12 中国市场估算参考）\n${p.summary}\n说明：${clean(p.priceNote, 140)}`);
    } else if (item.type === 'meta') {
      lines.push(`\n[站点说明] ${item.d.title}：${item.d.text}`);
    }
  }
  lines.push(`\n[选装参考方案] ${parts.presets.map((p) => `${p.name}：${formatCny(p.totalCny)}（${p.fullName}）`).join('；')}`);
  return lines.join('\n').slice(0, 6500);
}

async function requestOpenAI({ url, key, model, messages, timeoutMs = 22000 }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 850, stream: false }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${t.slice(0, 120)}`);
    }
    const data = await res.json().catch(() => null);
    const content = data?.choices?.[0]?.message?.content || data?.message?.content || data?.text || '';
    if (typeof content !== 'string' || !content.trim()) throw new Error('empty response');
    return content.trim();
  } finally {
    clearTimeout(timer);
  }
}

async function onlineAnswer(question, local) {
  const key = sessionStorage.getItem(KEY_STORAGE) || '';
  const model = sessionStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
  const context = buildOnlineContext(question, local.contextDocs);
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `用户问题：${question}\n\n以下是本站 CONTEXT（仅可依据这些资料回答；资料没有的要明确说未收录）：\n\n${context}` },
  ];
  const errors = [];
  if (key) {
    try {
      const text = await requestOpenAI({ url: 'https://api.deepseek.com/chat/completions', key, model, messages });
      return { ok: true, text, provider: `DeepSeek · ${model}`, model };
    } catch (e) {
      errors.push('DeepSeek: ' + String(e.message || e).slice(0, 80));
    }
  }
  try {
    const text = await requestOpenAI({ url: 'https://text.pollinations.ai/openai', key: null, model: 'openai-fast', messages, timeoutMs: 26000 });
    return { ok: true, text, provider: key ? '备用在线模型' : '免费在线备用模型', model: 'openai-fast' };
  } catch (e) {
    errors.push('备用模型: ' + String(e.message || e).slice(0, 80));
  }
  return { ok: false, errors };
}

/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

function escapeMdInline(escaped) {
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

export function mdToHtml(md) {
  let text = String(md || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  // Drop obvious markdown fences but keep their contents.
  text = text.replace(/```[a-z]*\n?/gi, '').replace(/```/g, '');
  const blocks = text.split(/\n{2,}/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim().length);
    if (!lines.length) continue;
    if (/^#{1,4}\s+/.test(lines[0])) {
      const title = lines[0].replace(/^#{1,4}\s+/, '');
      out.push(`<h4>${escapeMdInline(esc(title))}</h4>`);
      lines.shift();
      if (!lines.length) continue;
    }
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push('<ul>' + lines.map((l) => `<li>${escapeMdInline(esc(l.replace(/^\s*[-*•]\s+/, '')))}</li>`).join('') + '</ul>');
    } else if (lines.every((l) => /^\s*\d+[.)、]\s+/.test(l))) {
      out.push('<ol>' + lines.map((l) => `<li>${escapeMdInline(esc(l.replace(/^\s*\d+[.)、]\s+/, '')))}</li>`).join('') + '</ol>');
    } else {
      out.push('<p>' + lines.map((l) => escapeMdInline(esc(l))).join('<br>') + '</p>');
    }
  }
  return out.join('');
}

function citationHTML(c) {
  if (c.external) {
    return `<a href="${esc(safeExternal(c.href))}" target="_blank" rel="noopener noreferrer">${esc(c.label)}</a>`;
  }
  return `<a href="${esc(c.href)}">${esc(c.label)} →</a>`;
}

function bubbleHTML({ html, citations = [], kind = 'local', provider = '', note = '' }) {
  const statusTag = kind === 'online'
    ? `<span class="online-tag">${icon('sparkles', 10)} ${esc(provider || '在线增强')}</span>`
    : `<span class="local-tag">${icon('shield', 10)} 本地检索 · 可溯源</span>`;
  const srcs = citations.length ? `<div class="answer-src">${citations.map(citationHTML).join('')}</div>` : '';
  return `<div class="msg msg--bot"><div class="msg-avatar" aria-hidden="true">${icon('sparkles', 13)}</div><div style="min-width:0"><div class="msg-bubble">${html}${srcs}</div><div class="msg-status">${statusTag}${note ? `<span>${esc(note)}</span>` : ''}</div></div></div>`;
}

function userBubbleHTML(text) {
  return `<div class="msg msg--user"><div class="msg-bubble">${esc(text).replace(/\n/g, '<br>')}</div></div>`;
}

function welcomeBubble() {
  return bubbleHTML({
    html: `<p><strong>你好，我是前沿助手。</strong> 这里收集了截至 ${esc(dateLong(getData().site.dataCutoff))} 的 CES 2027 个人计算情报。</p>
      <p>你可以问我：</p>
      <ul>
        <li>某款产品的<strong>规格、价格与上市时间</strong>，例如“HP EliteBook X G3i 的 NPU 是多少？”</li>
        <li>两款产品怎么选，例如“RTX Spark 和锐龙 AI Max 有什么区别？”</li>
        <li>给我预算，让我用<a href="#/build">模拟选装</a>里的在售参考件配一台电脑。</li>
      </ul>
      <p style="color:var(--muted);font-size:11px">默认在浏览器内检索，不联网。需要更自由的表达时，再打开下方的「联网增强」。</p>`,
    citations: [{ label: '先看产品库', href: '#/products', local: true }, { label: '直接去装机', href: '#/build', local: true }],
    kind: 'local',
  });
}

function scrollChatBottom() {
  if (elements.messages) {
    requestAnimationFrame(() => { elements.messages.scrollTop = elements.messages.scrollHeight; });
  }
}

function appendBot(payload) {
  messages.push({ role: 'bot', payload });
  elements.messages.insertAdjacentHTML('beforeend', bubbleHTML(payload));
  scrollChatBottom();
}

function appendUser(text) {
  messages.push({ role: 'user', text });
  elements.messages.insertAdjacentHTML('beforeend', userBubbleHTML(text));
  scrollChatBottom();
}

function showTyping() {
  const id = 'typing-' + Date.now();
  elements.messages.insertAdjacentHTML('beforeend', `<div class="msg msg--bot" id="${id}"><div class="msg-avatar" aria-hidden="true">${icon('sparkles', 13)}</div><div class="msg-bubble"><span class="typing" aria-label="正在思考"><i></i><i></i><i></i></span></div></div>`);
  scrollChatBottom();
  return id;
}

function removeTyping(id) {
  document.getElementById(id)?.remove();
}

function setBusy(v) {
  busy = v;
  if (elements.send) elements.send.disabled = v;
  if (elements.input) elements.input.disabled = v;
}

function updateEngineUI() {
  if (!elements.panel) return;
  const online = !!elements.online?.checked;
  const key = !!sessionStorage.getItem(KEY_STORAGE);
  if (elements.modeLabel) {
    elements.modeLabel.innerHTML = online
      ? `<span class="live-dot" style="background:#8aa2ff"></span> ${key ? '联网增强 · DeepSeek' : '联网增强 · 备用模型'}`
      : '<span class="live-dot"></span> 检索增强 · 本地推理';
  }
  if (elements.engineNote) {
    elements.engineNote.textContent = online
      ? (key ? '会把问题与站内上下文发送到 DeepSeek 官方 API；失败则回退。' : '会把问题与站内上下文发送到免费备用模型；失败则回退本地。')
      : '默认只在本机检索数据，不发送问题；联网增强见下方。';
  }
  if (elements.dsStatus) {
    elements.dsStatus.textContent = key ? '已配置 DeepSeek Key · 优先直连' : '未配置 · 将尝试免费备用模型';
    elements.dsStatus.classList.toggle('is-on', key);
  }
}

function refreshSettingsFields() {
  if (!elements.dsKey) return;
  elements.dsKey.value = sessionStorage.getItem(KEY_STORAGE) || '';
  elements.dsModel.value = sessionStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
  updateEngineUI();
}

function openChat(question = null) {
  if (!initialized) return;
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  elements.panel.classList.add('is-open');
  elements.panel.setAttribute('aria-hidden', 'false');
  elements.fab.classList.add('is-hidden');
  elements.fab.setAttribute('aria-expanded', 'true');
  if (!messages.length) {
    elements.messages.innerHTML = welcomeBubble();
    messages.push({ role: 'bot', payload: { welcome: true } });
    scrollChatBottom();
  }
  updateEngineUI();
  setTimeout(() => { if (elements.input && !busy) elements.input.focus({ preventScroll: true }); }, 140);
  if (question) {
    const q = String(question).trim();
    if (q) setTimeout(() => sendQuestion(q), 120);
  }
}

function closeChat({ restoreFocus = true } = {}) {
  if (!initialized) return;
  elements.panel.classList.remove('is-open');
  elements.panel.setAttribute('aria-hidden', 'true');
  elements.fab.classList.remove('is-hidden');
  elements.fab.setAttribute('aria-expanded', 'false');
  if (restoreFocus) (previousFocus || elements.fab)?.focus?.({ preventScroll: true });
}

function newChat() {
  if (busy) { toast('正在回答上一条，稍等一下'); return; }
  messages = [];
  elements.messages.innerHTML = welcomeBubble();
  messages.push({ role: 'bot', payload: { welcome: true } });
  scrollChatBottom();
  elements.input?.focus({ preventScroll: true });
}

async function sendQuestion(raw) {
  const q = String(raw ?? elements.input?.value ?? '').trim();
  if (!q) return;
  if (busy) { toast('正在回答上一条，稍等一下'); return; }
  if (elements.input) { elements.input.value = ''; autoSize(); }
  if (!messages.length) { elements.messages.innerHTML = welcomeBubble(); messages.push({ role: 'bot', payload: { welcome: true } }); }
  appendUser(q);
  setBusy(true);
  const typingId = showTyping();
  try {
    const local = answerLocal(q);
    const online = !!elements.online?.checked;
    if (online) {
      const result = await onlineAnswer(q, local);
      removeTyping(typingId);
      if (result.ok) {
        appendBot({
          html: mdToHtml(result.text),
          citations: local.citations,
          kind: 'online',
          provider: result.provider,
          note: '在线模型可能出错；价格与规格以引用来源为准',
        });
        return;
      }
      appendBot({
        html: local.html,
        citations: local.citations,
        kind: 'local',
        note: '在线模型暂不可用（限流 / 超时 / 跨域限制），已自动切换为本地检索',
      });
      return;
    }
    removeTyping(typingId);
    appendBot({ html: local.html, citations: local.citations, kind: 'local' });
  } catch (e) {
    removeTyping(typingId);
    appendBot({
      html: `<p>刚才的检索出了点问题。你可以换个问法，或者直接去<a href="#/products">产品库</a>与<a href="#/build">模拟选装</a>查看。</p>`,
      citations: [],
      kind: 'local',
      note: String(e.message || e).slice(0, 70),
    });
  } finally {
    setBusy(false);
    if (elements.input) elements.input.focus({ preventScroll: true });
    scrollChatBottom();
  }
}

function autoSize() {
  if (!elements.input) return;
  elements.input.style.height = 'auto';
  elements.input.style.height = Math.min(96, elements.input.scrollHeight) + 'px';
}

/* --------------------------------------------------------------------------
   Init (called once by app.js)
   -------------------------------------------------------------------------- */

export function initChat() {
  if (initialized) return;
  const $ = (id) => document.getElementById(id);
  elements = {
    panel: $('chatPanel'), fab: $('chatFab'), close: $('chatClose'), newBtn: $('chatNew'),
    messages: $('chatMessages'), suggestions: $('chatSuggestions'), form: $('chatForm'),
    input: $('chatInput'), send: $('chatSend'), online: $('chatOnline'),
    modeLabel: $('chatModeLabel'), engineNote: $('chatEngineNote'),
    settingsBtn: $('chatSettingsBtn'), settings: $('chatSettings'), settingsClose: $('chatSettingsClose'),
    dsKey: $('dsKey'), dsModel: $('dsModel'), dsSave: $('dsSave'), dsClear: $('dsClear'), dsStatus: $('dsStatus'),
  };
  if (!elements.panel || !elements.form) return;
  initialized = true;

  // suggestions
  const suggestions = (getData().site.questions || []).slice(0, 5);
  elements.suggestions.innerHTML = suggestions.map((q) => `<button type="button" class="chat-suggestion" data-chat-suggest="${esc(q)}">${esc(q)}</button>`).join('');

  elements.fab.addEventListener('click', () => openChat());
  elements.close.addEventListener('click', () => closeChat());
  elements.newBtn.addEventListener('click', newChat);
  elements.form.addEventListener('submit', (e) => { e.preventDefault(); sendQuestion(); });
  elements.input.addEventListener('input', autoSize);
  elements.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendQuestion();
    }
  });
  elements.suggestions.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chat-suggest]');
    if (!b || busy) return;
    sendQuestion(b.getAttribute('data-chat-suggest'));
  });
  elements.online.addEventListener('change', () => {
    updateEngineUI();
    if (elements.online.checked) toast('联网增强已开启：仅在你发送问题时发送站内上下文');
  });
  elements.messages.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (a) closeChat({ restoreFocus: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && elements.panel.classList.contains('is-open')) {
      if (elements.settings && !elements.settings.hidden) { closeSettings(); return; }
      closeChat();
    }
  });
  // Settings panel
  const openSettings = () => {
    elements.settings.hidden = false;
    elements.settingsBtn.setAttribute('aria-expanded', 'true');
    refreshSettingsFields();
    setTimeout(() => elements.dsKey?.focus({ preventScroll: true }), 40);
  };
  window.__closeChatSettings = closeSettings;
  function closeSettings() {
    elements.settings.hidden = true;
    elements.settingsBtn.setAttribute('aria-expanded', 'false');
  }
  elements.settingsBtn.addEventListener('click', () => {
    if (elements.settings.hidden) openSettings(); else closeSettings();
  });
  elements.settingsClose?.addEventListener('click', closeSettings);
  elements.dsSave?.addEventListener('click', () => {
    const key = elements.dsKey.value.trim();
    const model = elements.dsModel.value.trim() || DEFAULT_MODEL;
    if (key) sessionStorage.setItem(KEY_STORAGE, key); else sessionStorage.removeItem(KEY_STORAGE);
    sessionStorage.setItem(MODEL_STORAGE, model);
    updateEngineUI();
    toast(key ? 'DeepSeek Key 已保存到本次浏览器会话' : '已清除 DeepSeek Key');
    closeSettings();
  });
  elements.dsClear?.addEventListener('click', () => {
    sessionStorage.removeItem(KEY_STORAGE);
    sessionStorage.removeItem(MODEL_STORAGE);
    elements.dsKey.value = '';
    elements.dsModel.value = DEFAULT_MODEL;
    updateEngineUI();
    toast('已清除 DeepSeek 配置');
  });
  updateEngineUI();
}

export function isChatOpen() {
  return !!elements.panel?.classList.contains('is-open');
}

export function closeChatIfOpen() {
  if (isChatOpen()) closeChat();
}

export { openChat, closeChat, sendQuestion };
