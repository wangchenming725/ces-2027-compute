#!/usr/bin/env node
/* Fetch public RSS/Atom feeds, select relevant PC / CES 2027 stories, translate
 * English items into Chinese and merge with hand-edited news. Zero dependencies.
 * Scheduled by .github/workflows/update.yml every 2 hours.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'site', 'data');
const NEWS_PATH = path.join(DATA, 'news.json');
const PRODUCTS_PATH = path.join(DATA, 'products.json');
const SITE_PATH = path.join(DATA, 'site.json');
const CURATED_PATH = path.join(ROOT, 'scripts', 'curated-news.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 CES2027Bot/1.0';
const MAX_NEW_PER_RUN = 6;
const MAX_AUTO = 36;
const MAX_AGE_DAYS = 35;
const FETCH_TIMEOUT_MS = 24000;

const NEGATIVE = /\b(deal|coupon|promo code|giveaway|black friday|cyber monday|best .{0,24} to buy|buying guide|stock alert|price drop)\b|优惠券|促销|抽奖|团购|领券|好价|^\(PR\)|^（公关）|^（新闻稿）|文件系统|bcachefs|\bxfs\b|\bruby\b|编程语言|编译器|数据库|\bkernel\b|内核/i;
// Keep the feed focused on personal computing; CES is huge and has many non-PC categories.
const NON_PC = /\b(soundbar|speaker|television|\btv\b|earbuds|smartphone|robot|robotics|automotive|vehicle|electric car|e-bike|smart home|air conditioner|refrigerator|lawn mower|nas)\b|音箱|回音壁|电视|手机|机器人|汽车|家电|网络存储/i;
const STRONG = /(ces\s*2027|ces2027|nova lake|core ultra|ryzen|snapdragon|rtx\s*\d|geforce|radeon|rx\s*\d|arc\s*[bg]\d|z990|lga1954|ryzen ai|ai pc|copilot\+?|laptop|notebook|desktop|mini[\s-]?pc|handheld|legion go|rog ally|monitor|oled|qd-oled|miniled|ssd|nvme|pcie\s*[456]|ddr5|dram|memory price|ram price|gpu|cpu|motherboard|chipset|pc case|power supply|psu|keyboard|mouse|headset|webcam|thunderbolt|wi-fi 8|wifi 8|displayport|内存|显卡|处理器|笔记本|轻薄本|游戏本|台式机|主机|显示器|固态|硬盘|掌机|主板|电源|散热|机箱|键鼠|耳机|装机|芯片|电脑|酷睿|锐龙|骁龙|英伟达|英特尔)/i;
const CES = /(ces\s*2027|ces2027|国际消费电子展|2027\s*ces|ces\s*2026\b.*2027)/i;
const EVENT_BOOST = /(announc|unveil|launch|reveal|release|price|pricing|benchmark|review|teaser|leak|rumor|上市|发布|售价|开售|曝光|亮相|评测)/i;

const LINK_RULES = [
  [/nova lake|core ultra series 4|core ultra 4000|z990|lga1954/i, ['intel-core-ultra-series-4-nova-lake']],
  [/\bhp\b|elitebook|zbook|elitepad|omen/i, ['hp-elitebook-x-g3i', 'hp-elitebook-x-flip-g3i', 'hp-elitebook-x-g3a', 'hp-zbook-ultra-g3a-14', 'hp-elitepad-g2i-13', 'hp-hyperx-omen-16-2027']],
  [/lg gram|gram pro/i, ['lg-gram-pro-ai-2027']],
  [/aorus master/i, ['gigabyte-aorus-master-2027']],
  [/alienware/i, ['alienware-thin-light-2027']],
  [/thinkbook|vertiflex/i, ['lenovo-thinkbook-14-vertiflex']],
  [/zephyrus|rog lab/i, ['asus-rog-zephyrus-2027']],
  [/galaxy book/i, ['samsung-galaxy-book-7-pro']],
  [/ryzen ai 500|medusa point|zen 6/i, ['amd-ryzen-ai-500-medusa-point']],
  [/snapdragon x2|骁龙\s*x2/i, ['qualcomm-snapdragon-x2-elite']],
  [/rtx spark/i, ['nvidia-rtx-spark']],
  [/neo-x3|gmktec|极摩客/i, ['show-gmktec-neo-x3']],
  [/minisforum|ai x2/i, ['show-minisforum-ai-x2']],
  [/legion go/i, ['show-lenovo-legion-go-gen2-intel']],
  [/5090 ai box|ai box/i, ['show-gigabyte-aorus-rtx-5090-ai-box']],
  [/kioxia|eg8/i, ['show-kioxia-eg8']],
  [/pg32ucdn|xg32ucdmg|pg27aqwpr|xg27aqdng|rog.*(oled|monitor)/i, ['show-rog-pg32ucdn', 'show-rog-xg32ucdmg', 'show-rog-pg27aqwpr-w', 'show-rog-xg27aqdng-gen2']],
  [/hkc|koorui|antgamer|1000hz/i, ['show-hkc-koorui-antgamer-ces2027']],
  [/thunderobot|雷神/i, ['show-thunderobot-ces2027']],
  [/samsung|the first look/i, ['samsung-galaxy-book-7-pro']],
];

function decodeEntities(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'");
}
function stripHtml(s) {
  return decodeEntities(String(s || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}
function getTag(block, names) {
  for (const n of names) {
    const m = block.match(new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)<\\/${n}>`, 'i'));
    if (m && m[1] != null) {
      const val = decodeEntities(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
      if (val) return val;
    }
  }
  return '';
}
function getLink(block, isAtom) {
  if (isAtom) {
    const alt = [...block.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((s) => !/rel=["'](self|enclosure|replies)/i.test(s));
    for (const tag of alt.length ? alt : [...block.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0])) {
      const href = tag.match(/href=["']([^"']+)["']/i);
      if (href) return decodeEntities(href[1]);
    }
  }
  const m = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
  if (m) return decodeEntities(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
  const href = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
  return href ? decodeEntities(href[1]) : '';
}
function parseDate(block) {
  const raw = getTag(block, ['pubDate', 'published', 'updated', 'dc:date', 'date']);
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function parseFeed(xml) {
  const isAtom = /<feed\b/i.test(xml) && !/<rss\b/i.test(xml);
  const re = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const out = [];
  for (const m of xml.matchAll(re)) {
    const b = m[1];
    const link = getLink(b, isAtom);
    if (!link) continue;
    const title = stripHtml(getTag(b, ['title']));
    if (!title) continue;
    const summaryRaw = getTag(b, isAtom ? ['summary', 'content'] : ['description', 'content:encoded', 'content']);
    const summary = stripHtml(summaryRaw).slice(0, 520);
    const date = parseDate(b);
    const guid = getTag(b, ['guid', 'id']) || link;
    out.push({ title, summary, link, date, guid });
  }
  return out;
}
async function fetchFeed(feed) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': UA,
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      redirect: 'follow', signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    if (!/<(rss|feed|rdf:RDF)\b/i.test(xml)) throw new Error('not RSS/Atom');
    return parseFeed(xml);
  } finally { clearTimeout(timer); }
}
async function translate(text, lang) {
  const q = String(text || '').trim();
  if (!q) return '';
  const cjk = (q.match(/[\u4e00-\u9fff]/g) || []).length;
  if (lang === 'zh-CN' || cjk / Math.max(1, q.length) > 0.22) return q;
  // MyMemory is the most reliable from GitHub Actions / Node; Google is a quality fallback.
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.slice(0, 480))}&langpair=en|zh-CN`, {
      headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000),
    });
    if (res.ok) {
      const data = await res.json();
      const out = String(data?.responseData?.translatedText || '').trim();
      if (out && !/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) return out;
    }
  } catch { /* try Google */ }
  const urls = [
    `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=zh-CN&q=${encodeURIComponent(q)}`,
    `https://translate.googleapis.com/translate_a/single?client=at&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(q)}`,
  ];
  for (const url of urls) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      let out = '';
      if (Array.isArray(data)) {
        if (typeof data[0] === 'string') out = data.join('');
        else if (Array.isArray(data[0])) out = data[0].map((x) => (Array.isArray(x) ? x[0] : '')).join('');
        else if (data[0] && typeof data[0] === 'object') out = data[0].translatedText || '';
      } else if (data && typeof data === 'object') out = data.translatedText || '';
      out = String(out || '').trim();
      if (out && !/^\[\[/.test(out)) return out;
    } catch { /* try next */ }
  }
  return '';
}
function categorize(text) {
  if (/monitor|oled|qd-oled|miniled|displayport|refresh rate|显示器|高刷|刷新率/i.test(text)) return '显示';
  if (/\bssd\b|nvme|nand|pcie 5|storage|硬盘|固态|存储/i.test(text)) return '存储';
  if (/\bgpu\b|rtx\s*\d|geforce|radeon|rx\s*\d|arc\s*[bg]\d|graphics card|显卡/i.test(text)) return '显卡';
  if (/\bcpu\b|processor|nova lake|core ultra|ryzen|snapdragon|z990|chipset|处理器|酷睿|锐龙|骁龙|芯片/i.test(text)) return '芯片';
  if (/laptop|notebook|desktop|mini[\s-]?pc|handheld|legion go|rog ally|笔记本电脑|游戏本|迷你主机|掌机|台式机|整机/i.test(text)) return '整机';
  if (/ces\s*2027|keynote|expo|展会|发布会/i.test(text)) return '展会';
  return '产业';
}
function normKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim().slice(0, 140);
}
function titleGrams(s) {
  const t = String(s || '').toLowerCase();
  const grams = new Set((t.match(/[a-z0-9][a-z0-9.+_-]*/g) || []).filter((w) => w.length >= 2));
  for (const run of t.match(/[\u4e00-\u9fff]+/g) || []) {
    if (run.length === 1) continue;
    for (let i = 0; i < run.length - 1; i++) grams.add(run.slice(i, i + 2));
  }
  return grams;
}
function titleSimilarity(a, b) {
  const A = titleGrams(a), B = titleGrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  return inter / Math.min(A.size, B.size);
}
function hasCjk(s) { return /[\u4e00-\u9fff]/.test(s || ''); }

async function main() {
  const [news, site, curated, productsData] = await Promise.all([
    readFile(NEWS_PATH, 'utf8').then(JSON.parse),
    readFile(SITE_PATH, 'utf8').then(JSON.parse),
    readFile(CURATED_PATH, 'utf8').then(JSON.parse).catch(() => []),
    readFile(PRODUCTS_PATH, 'utf8').then(JSON.parse),
  ]);
  const feeds = site.feeds || [];
  const now = Date.now();
  const curatedKeys = new Set();
  const curatedTopicSets = [];
  const existingAuto = [];
  for (const n of [...curated, ...news.items.filter((x) => x.auto)]) {
    curatedKeys.add(normKey(n.title));
    if (n.originalTitle) curatedKeys.add(normKey(n.originalTitle));
    const u = n.sources?.[0]?.url;
    if (u) curatedKeys.add(normKey(u));
  }
  for (const n of curated) {
    if (n.relatedProducts?.length) curatedTopicSets.push(new Set(n.relatedProducts));
  }
  const relatedFor = (text) => {
    const rel = [];
    const lower = String(text || '').toLowerCase();
    for (const [re, ids] of LINK_RULES) if (re.test(lower)) for (const id of ids) if (!rel.includes(id)) rel.push(id);
    return rel;
  };
  const isCuratedTopicDuplicate = (rel) => rel?.length > 0 && curatedTopicSets.some((set) => rel.every((id) => set.has(id)));
  for (const n of news.items) if (n.auto) existingAuto.push(n);
  const existingUrls = new Set(existingAuto.map((n) => normKey(n.sources?.[0]?.url || '')).filter(Boolean));

  const raw = [];
  const feedResults = await Promise.allSettled(feeds.map(async (f) => {
    const items = await fetchFeed(f);
    return { feed: f, items };
  }));
  for (const r of feedResults) {
    if (r.status === 'rejected') {
      console.log(`! feed failed: ${r.reason?.message || r.reason}`);
      continue;
    }
    const { feed, items } = r.value;
    console.log(`✓ ${feed.name}: ${items.length} items`);
    for (const it of items) {
      const dateMs = it.date ? Date.parse(it.date) : NaN;
      if (!Number.isFinite(dateMs)) continue;
      const ageDays = (now - dateMs) / 86400000;
      if (ageDays > MAX_AGE_DAYS || ageDays < -1) continue;
      const text = `${it.title} ${it.summary}`;
      if (!STRONG.test(text)) continue;
      // The live feed is for CES 2027 computer news. Requiring a CES 2027 mention keeps
      // unrelated PC stories (recalls, mods, software tips) out of a show-focused stream.
      if (!CES.test(text)) continue;
      if (NEGATIVE.test(it.title)) continue;
      if (NON_PC.test(it.title)) continue;
      const akey = normKey(it.link);
      const tkey = normKey(it.title);
      if (curatedKeys.has(akey) || curatedKeys.has(tkey) || existingUrls.has(akey)) continue;
      const rel = relatedFor(text);
      if (isCuratedTopicDuplicate(rel)) continue;
      let score = (feed.weight || 3) * 2;
      if (CES.test(text)) score += 12;
      if (EVENT_BOOST.test(text)) score += 2;
      score += Math.max(0, 7 - ageDays * 0.35);
      if (/\b(review|benchmark|tested)\b/i.test(text) && !/ces/i.test(text)) score -= 2;
      raw.push({ ...it, feed, score, ageDays, rel });
    }
  }
  raw.sort((a, b) => b.score - a.score);
  console.log(`candidates after filters: ${raw.length}` + (raw[0] ? ` ; top: ${raw[0].title.slice(0, 80)}` : ''));
  // Deduplicate candidates by title/link within this batch.
  const picked = [];
  const seenTitle = new Set();
  for (const c of raw) {
    const tk = normKey(c.title);
    const lk = normKey(c.link);
    if (seenTitle.has(tk) || existingUrls.has(lk)) continue;
    seenTitle.add(tk);
    existingUrls.add(lk);
    picked.push(c);
    if (picked.length >= MAX_NEW_PER_RUN) break;
  }

  // Compare new candidates against curated titles AND the live auto items already present,
  // otherwise a story dropped as a near-duplicate would be re-added (and dropped) on every run.
  const knownTitles = [...curated, ...existingAuto].map((n) => n.title);
  const isNearDuplicate = (title) => knownTitles.some((t) => titleSimilarity(t, title) >= 0.45);
  let added = 0;
  for (const item of picked) {
    const isZh = item.feed.language === 'zh-CN' || hasCjk(item.title);
    let titleZh = item.title;
    let summaryZh = item.summary;
    let translation = 'original';
    if (!isZh) {
      const t = await translate(item.title, item.feed.language);
      const s = item.summary ? await translate(item.summary, item.feed.language) : '';
      if (t) { titleZh = t; translation = 'machine'; }
      if (s) summaryZh = s;
      await new Promise((r) => setTimeout(r, 180));
    }
    if (!summaryZh) summaryZh = titleZh;
    if (isNearDuplicate(titleZh)) {
      console.log(`≈ skip near-duplicate: ${titleZh}`);
      continue;
    }
    const cat = categorize(`${item.title} ${item.summary}`);
    const rel = item.rel || relatedFor(`${item.title} ${item.summary}`);
    const text = `${item.title} ${item.summary}`.toLowerCase();
    const pub = item.date || new Date().toISOString();
    const id = 'auto-' + createHash('sha1').update(normKey(item.link) || item.guid || item.title).digest('hex').slice(0, 10);
    const tags = ['自动快讯', cat];
    if (CES.test(text)) tags.push('CES 2027');
    const auto = {
      id, title: titleZh,
      ...(translation === 'machine' ? { originalTitle: item.title, originalSummary: item.summary } : {}),
      summary: summaryZh.slice(0, 520),
      keyPoints: [],
      category: cat, kind: 'flash', auto: true, featured: false,
      publishedAt: pub,
      sources: [{ name: item.feed.name, title: item.title, url: item.link, publishedAt: pub }],
      relatedProducts: rel, tags,
      translation,
    };
    existingAuto.push(auto);
    knownTitles.push(titleZh);
    added += 1;
    console.log(`+ [${cat}] ${titleZh} (${item.feed.name})`);
  }

  // Trim & merge. Keep curated items always; drop auto items older than 45 days,
  // non-PC topics, near-duplicates and topics already covered by a curated article.
  const cutoff = now - 45 * 86400000;
  const keptTitles = curated.map((n) => n.title);
  const autoKept = [];
  for (const n of [...existingAuto].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))) {
    if (autoKept.length >= MAX_AUTO) break;
    if (Date.parse(n.publishedAt || 0) < cutoff) continue;
    if (NON_PC.test(`${n.title} ${n.originalTitle || ''}`)) continue;
    if (NEGATIVE.test(`${n.title} ${n.originalTitle || ''}`)) continue;
    if (!(n.tags || []).includes('CES 2027') && !CES.test(`${n.title} ${n.originalTitle || ''} ${n.summary || ''}`)) continue;
    if (isCuratedTopicDuplicate(n.relatedProducts || [])) continue;
    if (keptTitles.some((t) => titleSimilarity(t, n.title) >= 0.45)) continue;
    autoKept.push(n);
    keptTitles.push(n.title);
  }
  const oldAutoIds = new Set(existingAuto.map((n) => n.id));
  // curated may be updated on disk; use curated plus auto not duplicated; keep old non-auto items as fallback.
  const curatedNow = curated.length ? curated : news.items.filter((n) => !n.auto);
  const items = [...curatedNow, ...autoKept];
  const seen = new Set();
  const merged = [];
  for (const n of items) {
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    merged.push(n);
  }
  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  const used = merged.filter((n) => oldAutoIds.has(n.id)).length;
  const out = {
    ...news,
    total: merged.length,
    asOf: new Date().toISOString(),
    updateNote: '编辑精选 + 每 2 小时自动抓取快讯。自动快讯为机器筛选与翻译，标题与摘要以原始来源为准。',
    items: merged,
  };
  const before = JSON.stringify(news);
  const after = JSON.stringify(out);
  // Keep each product's static relatedNews list in sync for non-JS/data consumers.
  let productsChanged = false;
  for (const p of productsData.items || []) {
    const next = merged.filter((n) => (n.relatedProducts || []).includes(p.id)).slice(0, 8).map((n) => n.id);
    if (JSON.stringify(p.relatedNews || []) !== JSON.stringify(next)) {
      p.relatedNews = next;
      productsChanged = true;
    }
  }
  if (productsChanged) {
    productsData.asOf = out.asOf;
    await writeFile(PRODUCTS_PATH, JSON.stringify(productsData, null, 1) + '\n', 'utf8');
    console.log('products.json relatedNews refreshed');
  }
  if (before !== after) {
    await writeFile(NEWS_PATH, JSON.stringify(out, null, 1) + '\n', 'utf8');
    console.log(`\nnews.json updated: total=${merged.length}, auto=${autoKept.length}, added=${added}, keptOldAuto=${used}`);
    // Emit for the workflow commit decision.
    console.log(`::notice title=News updated::added ${added} items, total ${merged.length}`);
  } else {
    console.log(`\nno changes (total=${merged.length}, added=${added})`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
