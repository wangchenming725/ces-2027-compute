import { connect } from './cdp-helper.mjs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'http://127.0.0.1:8099/';
const SHOTS = path.resolve('shots');
const report = { steps: [], failures: [], consoleErrors: [], exceptions: [] };
function log(step, data) { report.steps.push({ step, ...data }); console.log(`\n### ${step}`); console.log(JSON.stringify(data, null, 2)); }
function ok(cond, msg) { if (!cond) { report.failures.push(msg); console.log('FAIL:', msg); } }

const c = await connect();
try {
  await c.setViewport(1440, 1000, false);
  await c.send('Storage.clearDataForOrigin', { origin: 'http://127.0.0.1:8099', storageTypes: 'all' });
  await c.goto(BASE, '.hero');
  await c.waitFor('document.getElementById("cdDays") && document.getElementById("cdDays").textContent !== "--"');

  const home = await c.evaluate(`({
    title: document.title,
    heading: document.querySelector('.hero h1')?.innerText,
    heroOverflow: document.querySelector('.hero h1')?.scrollWidth > document.querySelector('.hero h1')?.clientWidth,
    cards: document.querySelectorAll('.product-card').length,
    newsRows: document.querySelectorAll('.news-row').length,
    signals: document.querySelectorAll('.signal-card').length,
    stats: [...document.querySelectorAll('.stat-value')].map(e => e.innerText),
    hasUndefined: document.body.innerText.includes('undefined'),
    hasNaN: document.body.innerText.includes('NaN'),
    ticker: document.querySelectorAll('.ticker-item').length,
    countdown: [...document.querySelectorAll('.cd-cell b')].map(e => e.innerText),
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
  })`);
  log('home', home);
  ok(home.cards === 5, 'home should show 5 featured product cards');
  ok(home.newsRows === 5, 'home should show 5 news rows');
  ok(home.signals === 3, 'home should show 3 signals');
  ok(!home.hasUndefined && !home.hasNaN, 'home should not contain undefined/NaN');
  ok(!home.heroOverflow, 'hero headline should not overflow');
  await c.screenshot(path.join(SHOTS, 'home-full.png'), { fullPage: true });
  await c.screenshot(path.join(SHOTS, 'home-top.png'));

  // ---- Search overlay ----
  await c.click('#searchOpen');
  await c.waitFor('!document.getElementById("searchOverlay").hidden');
  await c.type('#searchInput', 'Nova Lake');
  await c.waitFor('document.querySelectorAll(".search-result").length > 0');
  const search = await c.evaluate(`({count: document.querySelectorAll('.search-result').length, first: document.querySelector('.search-result .sr-title')?.innerText, overlayOpen: !document.getElementById('searchOverlay').hidden})`);
  log('search', search);
  ok(search.count >= 1, 'search should find Nova Lake');
  await c.screenshot(path.join(SHOTS, 'search.png'));
  await c.evaluate(`document.getElementById('searchInput').dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}))`);
  await c.sleep(700);
  await c.waitFor('document.querySelector(".detail-hero")');
  const afterSearch = await c.evaluate(`({hash: location.hash, title: document.title, h1: document.querySelector('.detail-hero h1')?.innerText})`);
  log('search->navigate', afterSearch);
  ok(afterSearch.hash.startsWith('#/product/'), 'search Enter should open a product');

  // ---- Home AI form -> chat ----
  await c.goto(BASE, '.hero');
  await c.type('#homeAiInput', 'HP EliteBook X G3i 的 NPU 是多少？');
  await c.evaluate(`document.getElementById('homeAiForm').requestSubmit()`);
  await c.waitFor(`document.getElementById('chatPanel').classList.contains('is-open')`);
  await c.waitFor(`document.querySelectorAll('#chatMessages .msg--bot').length >= 2`, 15000);
  await c.sleep(500);
  const a1 = await c.evaluate(`({open: document.getElementById('chatPanel').classList.contains('is-open'), msgs: document.querySelectorAll('#chatMessages .msg').length, lastBot: [...document.querySelectorAll('#chatMessages .msg--bot .msg-bubble')].pop()?.innerText.slice(0,500)})`);
  log('ai-npu', a1);
  ok(/70\s*TOPS/i.test(a1.lastBot || ''), 'AI should answer HP G3i NPU 70 TOPS');

  async function ask(q, waitMs = 1300) {
    const before = await c.evaluate(`document.querySelectorAll('#chatMessages .msg--bot').length`);
    await c.type('#chatInput', q);
    await c.evaluate(`document.getElementById('chatForm').requestSubmit()`);
    await c.waitFor(`document.querySelectorAll('#chatMessages .msg--bot').length > ${before}`, 14000);
    await c.waitFor(`!document.getElementById('chatSend').disabled`, 14000);
    await c.sleep(waitMs);
    const r = await c.evaluate(`({ last: [...document.querySelectorAll('#chatMessages .msg--bot .msg-bubble')].pop()?.innerText, tag: [...document.querySelectorAll('#chatMessages .msg--bot .msg-status')].pop()?.innerText, msgs: document.querySelectorAll('#chatMessages .msg').length })`);
    return r;
  }
  const a2 = await ask('Nova Lake 什么时候能买到？');
  log('ai-timing', { text: a2.last.slice(0, 600), tag: a2.tag });
  ok(/Nova Lake|2027/i.test(a2.last), 'AI should answer Nova Lake timing');
  const a3 = await ask('2K 游戏机怎么配？预算 1.5 万够吗？');
  log('ai-build', { text: a3.last.slice(0, 650), tag: a3.tag });
  ok(/13,576|13,976|预算|显卡|装机/i.test(a3.last), 'AI should give a build answer');
  const a4 = await ask('RTX Spark 和锐龙 AI Max 有什么区别？');
  log('ai-compare', { text: a4.last.slice(0, 700), tag: a4.tag });
  ok(/Grace|Blackwell|锐龙 AI Max|x86/i.test(a4.last), 'AI should compare RTX Spark vs Ryzen AI Max');
  const a5 = await ask('32GB 内存为什么这么贵？');
  log('ai-explain', { text: a5.last.slice(0, 500), tag: a5.tag });
  ok(/内存|DDR5|3,299|涨价/i.test(a5.last), 'AI should explain memory prices');
  const a6 = await ask('CES 2027 有哪些 OLED 显示器？');
  log('ai-list', { text: a6.last.slice(0, 550), tag: a6.tag });
  ok(/ROG|OLED|显示器/i.test(a6.last), 'AI should list OLED monitors');
  const a7 = await ask('RTX 6090 多少钱？');
  log('ai-unknown', { text: a7.last.slice(0, 400), tag: a7.tag });
  ok(/没有收录|没有.*收录|未收录/.test(a7.last), 'AI should admit unknown model');
  await c.screenshot(path.join(SHOTS, 'chat.png'));
  await c.click('#chatClose');

  // ---- Products page ----
  await c.goto(BASE + '#/products', '#productResults .product-card');
  const prod0 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount')?.innerText, groups: document.querySelectorAll('.group-heading').length, title: document.title, hasUndefined: document.body.innerText.includes('undefined')})`);
  log('products-all', prod0);
  ok(prod0.cards === 28, 'products index should show 28 cards');
  await c.screenshot(path.join(SHOTS, 'products.png'), { fullPage: false });
  await c.click('[data-filter-group="laptops"]');
  const prod1 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount')?.innerText, active: document.querySelector('.index-chips .chip.is-active')?.innerText, hash: location.hash})`);
  log('products-filter-laptops', prod1);
  ok(prod1.cards === 8, 'laptops filter should show 8 cards');
  await c.type('#productSearch', 'ROG');
  await c.sleep(350);
  const prod2 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount')?.innerText, empty: !!document.querySelector('.empty-state')})`);
  log('products-filter-search', prod2);
  await c.click('[data-product-reset]');
  await c.sleep(250);
  const prod3 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount')?.innerText})`);
  log('products-reset', prod3);
  ok(prod3.cards === 28, 'reset should restore 28 cards');
  await c.click('[data-filter-brand="ROG"]');
  const prod4 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount')?.innerText})`);
  log('products-brand-rog', prod4);
  ok(prod4.cards === 5, 'ROG brand should show 5 cards');

  // ---- Product detail ----
  await c.goto(BASE + '#/product/hp-elitebook-x-g3i', '.detail-hero');
  const detail = await c.evaluate(`({
    h1: document.querySelector('.detail-hero h1')?.innerText, title: document.title,
    price: document.querySelector('.detail-price .price')?.innerText, priceNote: document.querySelector('.detail-price .price-note')?.innerText,
    specs: document.querySelectorAll('.spec-cell').length, sources: document.querySelectorAll('.source-link').length,
    bodyHas70: document.querySelector('.detail-body')?.innerText.includes('70 TOPS'), news: document.querySelectorAll('.detail-block .related-mini a').length,
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
  })`);
  log('product-detail', detail);
  ok(detail.h1.includes('EliteBook X G3i'), 'detail should show HP EliteBook X G3i');
  ok(detail.bodyHas70, 'detail should mention 70 TOPS');
  ok(detail.price.includes('待公布'), 'detail should show price pending');
  await c.screenshot(path.join(SHOTS, 'product-detail-full.png'), { fullPage: true });
  await c.click('.detail-actions [data-pick-product]');
  await c.sleep(400);
  const picked = await c.evaluate(`({saved: localStorage.getItem('cf27:picked'), btn: document.querySelector('.detail-actions [data-pick-product]')?.innerText})`);
  log('product-pick', picked);
  ok(picked.btn.includes('已加入清单'), 'product detail pick button should toggle');

  // ---- News ----
  await c.goto(BASE + '#/news', '.news-feature');
  const news0 = await c.evaluate(`({items: document.querySelectorAll('.news-feature, .news-item').length, total: document.querySelectorAll('.news-feature, .news-item').length, featureTitle: document.querySelector('.news-feature h2')?.innerText, title: document.title, hasUndefined: document.body.innerText.includes('undefined')})`);
  log('news-all', news0);
  ok(news0.items >= 8, 'news page should show at least 8 items');
  await c.screenshot(path.join(SHOTS, 'news.png'));
  await c.click('[data-news-cat="显示"]');
  const news1 = await c.evaluate(`({items: document.querySelectorAll('.news-feature, .news-item').length, chips: [...document.querySelectorAll('#newsChips .chip.is-active')].map(e=>e.innerText)})`);
  log('news-category', news1);
  ok(news1.items >= 2, 'display category should show curated + live items');
  await c.click('[data-news-reset]');
  await c.sleep(200);
  await c.type('#newsSearch', '内存');
  await c.sleep(350);
  const news2 = await c.evaluate(`({items: document.querySelectorAll('.news-feature, .news-item').length, featureTitle: document.querySelector('.news-feature h2')?.innerText, active: document.getElementById('newsActive')?.innerText})`);
  log('news-search', news2);
  ok(news2.items >= 1 && /内存|DDR5/.test(news2.featureTitle || ''), 'news search memory should work');
  await c.click('[data-news-reset]');
  await c.sleep(250);

  // ---- Article ----
  await c.goto(BASE + '#/article/dram-price-crisis', '.article-body');
  const art = await c.evaluate(`({h1: document.querySelector('.article-head h1')?.innerText, title: document.title, keypoints: document.querySelectorAll('.article-keypoints li').length, sources: document.querySelectorAll('.article-aside .source-link').length, paragraphs: document.querySelectorAll('.article-body > p').length, side: !!document.querySelector('.article-aside')})`);
  log('article', art);
  ok(art.keypoints === 4, 'article should show 4 key points');
  ok(art.paragraphs >= 3, 'article should have several paragraphs');
  await c.screenshot(path.join(SHOTS, 'article-full.png'), { fullPage: true });

  // ---- Builder ----
  await c.goto(BASE + '#/build', '.builder-layout');
  const b0 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, activePreset: document.querySelector('.preset-btn.is-active')?.innerText, optSelected: document.querySelectorAll('.opt-card.is-selected').length, totalOpts: document.querySelectorAll('.opt-card').length, groups: document.querySelectorAll('.build-group').length, groupsSelection: document.querySelector('.bg-selected .v')?.innerText, fps: [...document.querySelectorAll('.fps-cell .v')].map(e=>e.innerText), title: document.title, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, cpus: [...document.querySelectorAll('[data-set-part="cpu"] .opt-name')].map(e=>e.innerText), gpus: [...document.querySelectorAll('[data-set-part="gpu"] .opt-name')].map(e=>e.innerText), psus: [...document.querySelectorAll('[data-set-part="psu"] .opt-name')].map(e=>e.innerText), coolers: [...document.querySelectorAll('[data-set-part="cooler"] .opt-name')].map(e=>e.innerText), presets: [...document.querySelectorAll('.builder-toolbar [data-preset]')].map(e=>e.innerText), cesBadges: document.querySelectorAll('.opt-show').length, counts: [...document.querySelectorAll('.build-group')].map(g=>({id:g.id.replace('group-',''), n:[...g.querySelectorAll('.opt-card')].filter(x=>x.dataset.partId!=='').length})), casePrices: [...document.querySelectorAll('[data-set-part="case"] .opt-price')].map(e=>e.innerText), notice: document.querySelector('.builder-notice')?.innerText.slice(0,180)})`);
  log('builder-default', b0);
  ok(/13,873/.test(b0.total), 'default build total should be ¥13,873');
  ok(b0.pill.includes('可点亮'), 'default build should be valid');
  ok(b0.cpus.some((x) => /Ryzen 9 9950X3D2/.test(x)), 'CPU list should include Ryzen 9 9950X3D2');
  ok(b0.cpus.some((x) => /Ryzen 9 9950X/.test(x)), 'CPU list should include Ryzen 9 9950X');
  ok(b0.cpus.some((x) => /Ultra 9 285K/.test(x)), 'CPU list should include Core Ultra 9 285K');
  ok(b0.cpus.some((x) => /Ryzen 5 7500F/.test(x)), 'CPU list should include entry Ryzen 5 7500F');
  ok(b0.gpus.some((x) => /RTX 5090/.test(x)), 'GPU list should include RTX 5090');
  ok(b0.gpus.some((x) => /RTX 5060 Ti/.test(x)), 'GPU list should include RTX 5060 Ti');
  ok(b0.gpus.some((x) => /RX 9060 XT/.test(x)), 'GPU list should include RX 9060 XT');
  ok(b0.psus.some((x) => /1200W/.test(x)), 'PSU list should include 1200W');
  ok(b0.coolers.some((x) => /360 PRO/.test(x)), 'cooler list should include 360 AIO');
  ok(b0.presets.length === 9, 'toolbar should show 9 presets');
  ok(b0.cesBadges >= 5, 'CES 2027 new parts should be marked in the builder');
  ok(b0.counts.length === 12 && b0.counts.every((g) => g.n >= 11), 'every builder group should offer 11+ parts');
  ok(b0.counts.some((g) => g.id === 'keyboard' && g.n === 11) && b0.counts.some((g) => g.id === 'mouse' && g.n === 11) && b0.counts.some((g) => g.id === 'headset' && g.n === 11), 'peripheral subtype classification should yield 11 keyboards, mice and headsets');
  ok(/129/.test(b0.casePrices[0]) && /1,499/.test(b0.casePrices[b0.casePrices.length - 1]), 'builder options should be sorted from low to high price');
  ok(/CES 2027 新品/.test(b0.notice || ''), 'builder should show the CES 2027 new-product notice');
  await c.screenshot(path.join(SHOTS, 'builder-top.png'));
  await c.screenshot(path.join(SHOTS, 'builder-full.png'), { fullPage: true });

  await c.click('[data-preset="build-amd-2k-highfps"]');
  await c.sleep(350);
  const b1 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, fps: [...document.querySelectorAll('.fps-cell .v')].map(e=>e.innerText), errors: [...document.querySelectorAll('.summary-card .compat-item.is-bad')].map(e=>e.innerText)})`);
  log('builder-preset-amd', b1);
  ok(/26,056/.test(b1.total), 'AMD preset total should be ¥26,056.37');
  ok(b1.pill.includes('可点亮'), 'AMD preset should be valid');

  // incompatible CPU choice
  await c.click('[data-set-part="cpu"][data-part-id="cpu-intel-ultra7-270k-plus"]');
  await c.sleep(450);
  const b2 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, errors: [...document.querySelectorAll('.summary-card .compat-item.is-bad')].map(e=>e.innerText), warn: document.querySelectorAll('.summary-card .compat-item.is-warn').length})`);
  log('builder-incompatible', b2);
  ok(b2.pill.includes('冲突'), 'incompatible CPU should show conflict state');
  ok(b2.errors.some((e) => /插槽/.test(e)), 'conflict should explain socket mismatch');
  await c.screenshot(path.join(SHOTS, 'builder-conflict.png'));

  // flagship presets: Ryzen 9 / Ultra 9 + CES 2027 new part with TBD price
  await c.click('[data-preset="build-amd-4k-flagship"]');
  await c.sleep(450);
  const b3 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, cpu: document.querySelector('[data-set-part="cpu"].is-selected .opt-name')?.innerText, fps: [...document.querySelectorAll('.fps-cell .v')].map(e=>e.innerText)})`);
  log('builder-ryzen9-flagship', b3);
  ok(/31,368/.test(b3.total), '9950X3D flagship preset total should be ¥31,368');
  ok(b3.pill.includes('可点亮'), 'Ryzen 9 flagship preset should be valid');
  ok(/Ryzen 9 9950X3D/.test(b3.cpu || ''), 'flagship preset should select Ryzen 9 9950X3D');
  await c.screenshot(path.join(SHOTS, 'builder-ryzen9.png'));

  await c.click('[data-preset="build-intel-creator-flagship"]');
  await c.sleep(450);
  const b4 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, cpu: document.querySelector('[data-set-part="cpu"].is-selected .opt-name')?.innerText})`);
  log('builder-ultra9-flagship', b4);
  ok(/31,918/.test(b4.total), 'Ultra 9 flagship preset total should be ¥31,918');
  ok(/Ultra 9 285K/.test(b4.cpu || ''), 'Ultra 9 preset should select Core Ultra 9 285K');

  // CES 2027 new monitor: selectable, compatible, price pending & excluded from sum
  await c.click('[data-set-part="monitor"][data-part-id="show-rog-pg32ucdn"]');
  await c.sleep(450);
  const b5 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, label: document.querySelector('.summary-total .label')?.innerText, pill: document.querySelector('.state-pill')?.innerText, warnings: [...document.querySelectorAll('.summary-card .compat-item.is-warn')].map(e=>e.innerText).join(' '), selected: document.querySelector('[data-set-part="monitor"].is-selected .opt-name')?.innerText, selectionRows: [...document.querySelectorAll('.sel-mini-row')].map(e=>e.innerText)})`);
  log('builder-ces-monitor', b5);
  ok(/26,919/.test(b5.total), 'TBD CES monitor should be excluded from known total');
  ok(/待公布/.test(b5.label || '') && /CES 2027 新品/.test(b5.warnings || ''), 'summary should flag the TBD CES 2027 part');
  ok(/ROG PG32UCDN/.test(b5.selected || ''), 'CES ROG monitor should be selectable');

  // 13th-gen/entry CPU: F-suffix CPU has no iGPU, iGPU option must disappear
  await c.click('[data-preset="build-amd-compact"]');
  await c.sleep(350);
  await c.click('[data-set-part="cpu"][data-part-id="cpu-amd-ryzen5-7500f"]');
  await c.sleep(450);
  const b6 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, cpu: document.querySelector('[data-set-part="cpu"].is-selected .opt-name')?.innerText, igpuCard: document.querySelectorAll('[data-set-part="gpu"][data-part-id="igpu"]').length, errors: [...document.querySelectorAll('.summary-card .compat-item.is-bad')].map(e=>e.innerText)})`);
  log('builder-entry-7500f', b6);
  ok(/13,576/.test(b6.total), '7500F entry build total should be ¥13,576.37');
  ok(b6.pill.includes('可点亮') && b6.igpuCard === 0, '7500F should be valid with dGPU and hide iGPU option');

  // 360 AIO must fail in the compact mATX case (240 only), while L216 supports 360
  await c.click('[data-preset="build-amd-compact"]');
  await c.sleep(350);
  await c.click('[data-set-part="cooler"][data-part-id="cooler-deepcool-bingbao-360pro"]');
  await c.sleep(450);
  const b7 = await c.evaluate(`({pill: document.querySelector('.state-pill')?.innerText, errors: [...document.querySelectorAll('.summary-card .compat-item.is-bad')].map(e=>e.innerText)})`);
  log('builder-aio-in-m2', b7);
  ok(b7.pill.includes('冲突') && b7.errors.some((e) => /冷排/.test(e)), '360 AIO should fail in 240mm-only case');

  // RTX 5090 flagship preset with 1200W PSU + 360 AIO
  await c.click('[data-preset="build-rtx-5090-flagship"]');
  await c.sleep(500);
  const b8 = await c.evaluate(`({total: document.querySelector('.summary-total .amount')?.innerText, pill: document.querySelector('.state-pill')?.innerText, gpu: document.querySelector('[data-set-part="gpu"].is-selected .opt-name')?.innerText, psu: document.querySelector('[data-set-part="psu"].is-selected .opt-name')?.innerText, cooler: document.querySelector('[data-set-part="cooler"].is-selected .opt-name')?.innerText, fps: [...document.querySelectorAll('.fps-cell .v')].map(e=>e.innerText), gameIndex: document.querySelector('.summary-metrics .sm-cell .v')?.innerText, budget: document.querySelector('.budget-chips .chip.is-active')?.innerText})`);
  log('builder-rtx5090-flagship', b8);
  ok(/49,113/.test(b8.total), 'RTX 5090 preset total should be ¥49,113');
  ok(b8.pill.includes('可点亮') && /RTX 5090/.test(b8.gpu || '') && /1200W/.test(b8.psu || '') && /360 PRO/.test(b8.cooler || ''), 'RTX 5090 flagship should be compatible');
  ok(/¥50,000/.test(b8.budget || ''), 'RTX 5090 preset should auto-fit a ¥50,000 budget');
  await c.screenshot(path.join(SHOTS, 'builder-rtx5090.png'));

  await c.click('[data-preset="build-intel-1080p-value"]');
  await c.sleep(350);
  // product tab
  await c.click('[data-tab="products"]');
  await c.waitFor('.products-picker-grid');
  const bp0 = await c.evaluate(`({picked: document.querySelectorAll('.select-card.is-selected').length, summary: document.querySelector('.summary-card')?.innerText.slice(0,300), cards: document.querySelectorAll('.select-card').length, tabs: [...document.querySelectorAll('.builder-tab')].map(e=>({t:e.innerText, a:e.classList.contains('is-active')}))})`);
  log('builder-products-tab', bp0);
  ok(bp0.cards === 28, 'product picker should show 28 cards');
  ok(bp0.picked === 1, 'picked HP product should carry into builder');
  await c.click('[data-bundle="ai"]');
  await c.sleep(500);
  const bp1 = await c.evaluate(`({picked: document.querySelectorAll('.select-card.is-selected').length, summary: document.querySelector('.summary-card')?.innerText.slice(0,420), links: [...document.querySelectorAll('.picked-item .pi-name')].map(e=>e.innerText)})`);
  log('builder-bundle', bp1);
  ok(bp1.picked === 3, 'AI bundle should select 3 products');
  await c.screenshot(path.join(SHOTS, 'builder-products.png'), { fullPage: true });

  // ---- About ----
  await c.goto(BASE + '#/about', '.prose');
  const about = await c.evaluate(`({sections: document.querySelectorAll('.prose-block').length, faqs: document.querySelectorAll('.faq details').length, agenda: document.querySelectorAll('.agenda-row').length, sources: document.querySelectorAll('.source-directory a').length, title: document.title, hasUndefined: document.body.innerText.includes('undefined')})`);
  log('about', about);
  ok(about.sections >= 9, 'about should have 9+ sections');
  ok(about.faqs >= 5, 'about should list FAQ entries');
  await c.screenshot(path.join(SHOTS, 'about-top.png'));

  // ---- 404 ----
  await c.goto(BASE + '#/totally-missing', '.empty-state');
  const nf = await c.evaluate(`({title: document.title, text: document.querySelector('.empty-state')?.innerText.slice(0,140)})`);
  log('notfound', nf);

  // ---- Mobile ----
  await c.setViewport(390, 844, true);
  await c.goto(BASE, '.hero');
  await c.sleep(500);
  const m0 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, h1: document.querySelector('.hero h1')?.innerText, h1w: document.querySelector('.hero h1')?.scrollWidth, h1cw: document.querySelector('.hero h1')?.clientWidth, menuVisible: getComputedStyle(document.getElementById('menuToggle')).display})`);
  log('mobile-home', m0);
  ok(!m0.overflow, 'mobile home should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-home.png'), { fullPage: true });
  await c.click('#menuToggle');
  const mMenu = await c.evaluate(`({navOpen: document.getElementById('mainNav').classList.contains('is-open'), expanded: document.getElementById('menuToggle').getAttribute('aria-expanded')})`);
  log('mobile-menu', mMenu);
  await c.screenshot(path.join(SHOTS, 'mobile-menu.png'));
  await c.click('#menuToggle');

  await c.goto(BASE + '#/products', '#productResults .product-card');
  await c.sleep(400);
  const m1 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, cards: document.querySelectorAll('#productResults .product-card').length})`);
  log('mobile-products', m1);
  ok(!m1.overflow, 'mobile products should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-products.png'), { fullPage: false });

  await c.goto(BASE + '#/build', '.builder-layout');
  await c.sleep(500);
  const m2 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, total: document.querySelector('.summary-total .amount')?.innerText, optCols: getComputedStyle(document.querySelector('.bg-options')).gridTemplateColumns})`);
  log('mobile-builder', m2);
  ok(!m2.overflow, 'mobile builder should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-builder.png'), { fullPage: true });

  await c.goto(BASE + '#/news', '.news-feature');
  await c.sleep(400);
  const m3 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth})`);
  log('mobile-news', m3);
  ok(!m3.overflow, 'mobile news should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-news.png'), { fullPage: false });

  await c.goto(BASE + '#/product/hp-elitebook-x-g3i', '.detail-hero');
  await c.sleep(400);
  const m4 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth})`);
  log('mobile-detail', m4);
  ok(!m4.overflow, 'mobile detail should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-detail.png'), { fullPage: true });

  await c.goto(BASE + '#/article/dram-price-crisis', '.article-body');
  await c.sleep(400);
  const m5 = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, innerW: innerWidth})`);
  log('mobile-article', m5);
  ok(!m5.overflow, 'mobile article should not overflow horizontally');
  await c.screenshot(path.join(SHOTS, 'mobile-article.png'), { fullPage: false });

  // ---- Chat mobile quick check ----
  await c.goto(BASE, '.hero');
  await c.click('#chatFab');
  await c.sleep(500);
  const m6 = await c.evaluate(`(() => { const r = document.getElementById('chatPanel').getBoundingClientRect(); return {left: r.left, right: r.right, top: r.top, bottom: r.bottom, open: document.getElementById('chatPanel').classList.contains('is-open'), innerW: innerWidth, innerH: innerHeight}; })()`);
  log('mobile-chat', m6);
  ok(m6.open && m6.left >= 0 && m6.right <= m6.innerW + 1 && m6.top >= 0 && m6.bottom <= m6.innerH + 1, 'mobile chat panel should fit viewport');
  await c.screenshot(path.join(SHOTS, 'mobile-chat.png'));
} catch (e) {
  report.failures.push('EXCEPTION: ' + (e.stack || e.message || String(e)));
  console.error('TEST EXCEPTION', e);
} finally {
  report.consoleErrors = c.consoleMessages.filter((m) => ['error', 'assert'].includes(m.type));
  report.exceptions = c.exceptions.slice();
  await writeFile(path.join(SHOTS, 'report.json'), JSON.stringify(report, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log('failures:', report.failures.length, report.failures);
  console.log('console errors:', report.consoleErrors.length, report.consoleErrors.slice(0, 10));
  console.log('exceptions:', report.exceptions.length, report.exceptions.slice(0, 5));
  c.close();
  process.exit(report.failures.length ? 1 : 0);
}
