#!/usr/bin/env node
/* CI data validation: shapes, required counts, links, presets compatibility & totals. */
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluateBuild, selectionFromPreset, ALL_GROUPS, REQUIRED_GROUPS,
} from '../site/assets/js/builder-core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'site', 'data');
const load = async (f) => JSON.parse(await readFile(path.join(DATA, f), 'utf8'));
const errors = [];
const must = (cond, msg) => { if (!cond) errors.push(msg); };
const isHttp = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

try {
  const [site, products, news, parts, curated] = await Promise.all([
    load('site.json'), load('products.json'), load('news.json'), load('parts.json'),
    readFile(path.join(ROOT, 'scripts', 'curated-news.json'), 'utf8').then(JSON.parse),
  ]);

  // -- site meta
  must(site.event?.start === '2027-01-06' && site.event?.end === '2027-01-09', 'CES 2027 dates are wrong');
  must((site.event?.scheduleCards || []).length === 4, 'site.event.scheduleCards should have 4 cards');
  must((site.signals || []).length === 3, 'site.signals should have 3 entries');
  must((site.faq || []).length >= 5, 'site.faq should have 5+ entries');
  must((site.feeds || []).length >= 8, 'site.feeds should have 8+ feeds');
  must(/^\d+ \*\/2 \* \* \*$/.test(site.update?.cron || ''), 'update cron must be every 2 hours');
  must(JSON.stringify(site.method || {}).includes('2026-12-26'), 'data cutoff must be present');

  // -- products
  must(products.items.length === products.total, 'products.total mismatch');
  must(products.total >= 24, 'expected at least 24 product items');
  const pids = new Set();
  for (const p of products.items) {
    must(!pids.has(p.id), `duplicate product ${p.id}`); pids.add(p.id);
    for (const k of ['id', 'name', 'brand', 'group', 'status', 'statusLabel', 'tagline', 'why', 'art', 'accent', 'confidence']) {
      must(p[k] != null && p[k] !== '', `product ${p.id} missing ${k}`);
    }
    must(['laptops', 'gaming', 'desktop', 'platform', 'display'].includes(p.group), `product ${p.id} has bad group`);
    must(['official', 'official-preview', 'reported', 'rumor'].includes(p.status), `product ${p.id} has bad status`);
    must(Array.isArray(p.specs) && p.specs.length >= 2, `product ${p.id} needs specs`);
    must(Array.isArray(p.sources) && p.sources.length >= 1, `product ${p.id} needs sources`);
    for (const s of p.sources || []) must(isHttp(s.url), `product ${p.id} source URL invalid: ${s.url}`);
    must((p.relatedNews || []).every((id) => news.items.some((n) => n.id === id)), `product ${p.id} has unknown relatedNews`);
    try { await access(path.join(ROOT, 'site', 'assets', 'art', `${p.art}.svg`)); } catch { errors.push(`missing art for ${p.id}`); }
  }
  for (const b of products.brands) must(Boolean(b.id) && b.count > 0, 'bad brand entry');

  // -- news
  must(news.items.length === news.total, 'news.total mismatch');
  const nids = new Set();
  for (const n of news.items) {
    must(!nids.has(n.id), `duplicate news ${n.id}`); nids.add(n.id);
    for (const k of ['title', 'summary', 'category', 'publishedAt']) must(n[k], `news ${n.id} missing ${k}`);
    must(Number.isFinite(Date.parse(n.publishedAt)), `news ${n.id} bad date`);
    must(Array.isArray(n.sources) && n.sources.length >= 1, `news ${n.id} needs sources`);
    for (const s of n.sources || []) must(isHttp(s.url), `news ${n.id} source URL invalid`);
    must(Array.isArray(n.relatedProducts) && n.relatedProducts.every((id) => pids.has(id)), `news ${n.id} has unknown relatedProducts`);
  }
  for (const c of curated) must(nids.has(c.id), `curated news ${c.id} missing from news.json`);
  must(news.items.filter((n) => n.auto).length <= 36, 'too many auto news items');
  for (const n of news.items.filter((x) => x.auto)) {
    must(n.kind === 'flash' && n.auto === true, `auto item ${n.id} should be kind=flash/auto=true`);
    must(n.sources?.[0]?.url, `auto item ${n.id} needs source URL`);
  }

  // -- parts & presets
  must(Object.keys(parts.parts).length === 12, 'expected 12 part groups');
  const partIds = new Set();
  for (const g of ALL_GROUPS) {
    const arr = parts.parts[g] || [];
    if (REQUIRED_GROUPS.includes(g)) must(arr.length >= 1, `required group ${g} is empty`);
    for (const p of arr) {
      must(!partIds.has(p.id), `duplicate part ${p.id}`); partIds.add(p.id);
      if (p.status === 'ces-2027') {
        must(p.priceCny === null || (typeof p.priceCny === 'number' && p.priceCny >= 0), `CES part ${p.id} price must be null (TBD) or a number`);
        must(p.priceNote, `CES part ${p.id} needs priceNote`);
      } else {
        must(typeof p.priceCny === 'number' && p.priceCny >= 0, `part ${p.id} needs numeric priceCny`);
      }
      must(p.specs && p.compat, `part ${p.id} needs specs & compat`);
      must(Array.isArray(p.sources) && p.sources.length >= 1, `part ${p.id} needs source`);
      must((p.sources || []).every((s) => isHttp(s.url)), `part ${p.id} source URL invalid`);
    }
  }
  must(parts.presets.length === 9, 'expected 9 presets');
  must((parts.parts.cpu || []).length >= 13, 'expected a full CPU line-up (entry to flagship)');
  must((parts.parts.gpu || []).length >= 13, 'expected a full GPU line-up (RTX 5060 to 5090 / RX 9060 XT to 9070 XT)');
  must((parts.parts.cpu || []).some((c) => /Ryzen 9/i.test(c.name)), 'missing Ryzen 9 CPU');
  must((parts.parts.cpu || []).some((c) => /Ultra 9/i.test(c.name)), 'missing Core Ultra 9 CPU');
  must((parts.parts.gpu || []).some((g) => /RTX 5090/.test(g.name)), 'missing RTX 5090 GPU');
  must((parts.parts.psu || []).length >= 4, 'expected a 1200W PSU option');
  must((parts.parts.cooler || []).some((c) => c.compat?.radiatorMm === 360), 'missing 360mm AIO cooler');
  must((parts.parts.monitor || []).length >= 16, 'expected 4K monitor + CES monitors + expanded price tiers');
  must((parts.parts.monitor || []).some((p) => p.status === 'ces-2027'), 'missing CES 2027 monitor parts');
  must((parts.parts.ssd || []).some((p) => p.status === 'ces-2027'), 'missing CES 2027 SSD parts');
  // Catalogue depth: every builder group (including optional peripherals) must
  // offer more than ten priced current-model choices with at least ten
  // distinct price points.  CES-2027 TBD parts do not count toward coverage.
  for (const g of ALL_GROUPS) {
    const arr = parts.parts[g] || [];
    const current = arr.filter((p) => p.status === 'current' && Number.isFinite(p.priceCny));
    const tiers = new Set(current.map((p) => p.priceCny));
    must(current.length >= 11, `group ${g} needs 11+ priced current parts (has ${current.length})`);
    must(tiers.size >= 10, `group ${g} needs at least 10 distinct price tiers (has ${tiers.size})`);
  }
  for (const preset of parts.presets) {
    const sel = selectionFromPreset(preset, parts);
    const ev = evaluateBuild(sel, parts, null);
    must(ev.complete, `preset ${preset.id} incomplete: ${ev.missing.join(', ')}`);
    must(ev.errors.length === 0, `preset ${preset.id} incompatible: ${ev.errors.map((e) => e.detail).join(' | ')}`);
    must(Math.abs(ev.totalCny - preset.totalCny) < 0.02, `preset ${preset.id} total mismatch: ${ev.totalCny} vs ${preset.totalCny}`);
    must(ev.gamingIndex > 0 && ev.creationIndex > 0, `preset ${preset.id} metrics missing`);
    must(ev.peakW > 0 && ev.psuHeadroom >= 1.25, `preset ${preset.id} power issue`);
  }
  // Known incompatible pair should fail.
  const bad = selectionFromPreset(parts.presets[0], parts);
  bad.cpu = 'cpu-amd-ryzen7-9800x3d';
  const badEv = evaluateBuild(bad, parts, null);
  must(badEv.status === 'invalid' && badEv.errors.some((e) => e.id === 'socket'), 'compatibility check did not detect socket mismatch');

  // Basic content hygiene: no unresolved template markers or placeholder words in user-facing data.
  const allText = JSON.stringify({ site, products, news: { items: news.items.map((n) => ({ ...n, ...(n.auto ? { summary: '', keyPoints: [] } : {}) })) }, parts });
  for (const badWord of ['undefined', 'NaN', 'TODO', 'TBD_placeholder', '{{']) {
    // Ignore URLs containing these substrings; check only title/label/tagline-type fields below.
  }
  const badFields = [];
  for (const p of products.items) for (const f of ['name', 'tagline', 'why', 'statusLabel']) if (/\bundefined\b|\bNaN\b|TODO/.test(String(p[f] || ''))) badFields.push(`product ${p.id}.${f}`);
  for (const n of news.items.filter((x) => !x.auto)) for (const f of ['title', 'summary']) if (/\bundefined\b|\bNaN\b|TODO/.test(String(n[f] || ''))) badFields.push(`news ${n.id}.${f}`);
  must(badFields.length === 0, 'placeholder markers in data: ' + badFields.join(', '));

  if (errors.length) {
    console.error(`VALIDATION FAILED (${errors.length})`);
    for (const e of errors) console.error(' - ' + e);
    process.exit(1);
  }
  console.log('VALIDATION OK');
  console.log(`products=${products.total} (${products.brands.length} brands, ${products.groups.length} groups)`);
  console.log(`news=${news.total} (curated=${news.items.filter((n) => !n.auto).length}, auto=${news.items.filter((n) => n.auto).length})`);
  console.log(`parts=${partIds.size}, presets=${parts.presets.length}, feeds=${site.feeds.length}`);
  console.log(`preset totals: ${parts.presets.map((p) => `${p.name}=${p.totalCny}`).join(', ')}`);
} catch (e) {
  console.error('VALIDATION ERROR:', e.stack || e);
  process.exit(1);
}
