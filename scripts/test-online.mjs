import { connect } from './cdp-helper.mjs';
import path from 'node:path';
const BASE = 'https://wangchenming725.github.io/ces-2027-compute/';
const c = await connect();
const fails = [];
const ok = (cond, msg) => { if (!cond) { fails.push(msg); console.log('FAIL', msg); } };
try {
  await c.setViewport(1440, 1000, false);
  await c.send('Storage.clearDataForOrigin', { origin: 'https://wangchenming725.github.io', storageTypes: 'all' });
  await c.goto(BASE, '.hero');
  await c.waitFor('document.getElementById("cdDays") && document.getElementById("cdDays").textContent !== "--"');
  const home = await c.evaluate(`({title: document.title, cards: document.querySelectorAll('.product-card').length, news: document.querySelectorAll('.news-row').length, stats: [...document.querySelectorAll('.stat-value')].map(e=>e.innerText.replace(/\\n/g,' ')), undefinedText: /undefined|NaN/.test(document.body.innerText), heroOverflow: document.querySelector('.hero h1').scrollWidth > document.querySelector('.hero h1').clientWidth})`);
  console.log('ONLINE HOME', JSON.stringify(home));
  ok(home.title.includes('CES 2027'), 'title');
  ok(home.cards === 5 && home.news === 5, 'home sections');
  ok(!home.undefinedText, 'no undefined/NaN');
  ok(!home.heroOverflow, 'hero overflow');
  await c.screenshot(path.resolve('shots/live-home.png'));

  await c.click('#searchOpen');
  await c.type('#searchInput', 'Nova Lake');
  await c.waitFor('.search-result');
  const s = await c.evaluate(`({count: document.querySelectorAll('.search-result').length, first: document.querySelector('.search-result .sr-title').innerText})`);
  console.log('ONLINE SEARCH', JSON.stringify(s));
  ok(s.count > 0 && /Nova Lake/.test(s.first), 'search first result Nova Lake');
  await c.evaluate(`document.getElementById('searchInput').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`);
  await c.waitFor('.detail-hero');
  const d = await c.evaluate(`({hash: location.hash, h1: document.querySelector('.detail-hero h1').innerText, price: document.querySelector('.detail-price .price').innerText})`);
  console.log('ONLINE DETAIL', JSON.stringify(d));
  ok(d.hash.includes('/product/intel-core-ultra-series-4-nova-lake'), 'search opened correct product');
  ok(d.price.includes('待公布'), 'price pending');

  await c.goto(BASE + '#/products', '#productResults .product-card');
  const p = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length, count: document.getElementById('productCount').innerText})`);
  console.log('ONLINE PRODUCTS', JSON.stringify(p));
  ok(p.cards === 28, 'products 28');
  await c.click('[data-filter-group="gaming"]');
  const p2 = await c.evaluate(`({cards: document.querySelectorAll('#productResults .product-card').length})`);
  console.log('ONLINE FILTER', JSON.stringify(p2));
  ok(p2.cards === 5, 'gaming filter 5');

  await c.goto(BASE + '#/news', '.news-feature');
  const n = await c.evaluate(`({items: document.querySelectorAll('.news-feature,.news-item').length, auto: document.body.innerText.includes('自动快讯'), feature: document.querySelector('.news-feature h2').innerText})`);
  console.log('ONLINE NEWS', JSON.stringify(n));
  ok(n.items >= 8, 'news page items');
  await c.click('[data-news-auto]');
  const n2 = await c.evaluate(`({items: document.querySelectorAll('.news-feature,.news-item').length, feature: document.querySelector('.news-feature h2')?.innerText})`);
  console.log('ONLINE AUTO NEWS', JSON.stringify(n2));
  ok(n2.items > 0, 'auto news present');
  await c.click('[data-news-reset]');

  await c.goto(BASE + '#/build', '.builder-layout');
  const b = await c.evaluate(`({total: document.querySelector('.summary-total .amount').innerText, pill: document.querySelector('.state-pill').innerText, fps: [...document.querySelectorAll('.fps-cell .v')].map(e=>e.innerText), title: document.title})`);
  console.log('ONLINE BUILD', JSON.stringify(b));
  ok(/13,873/.test(b.total) && b.pill.includes('可点亮'), 'builder default');
  const cpus = await c.evaluate(`([...document.querySelectorAll('[data-set-part="cpu"] .opt-name')].map(e=>e.innerText))`);
  console.log('ONLINE CPUS', JSON.stringify(cpus));
  ok(cpus.some((x) => /Ryzen 9 9950X3D2/.test(x)), 'Ryzen 9 9950X3D2 CPU present');
  ok(cpus.some((x) => /Ryzen 9 9950X3D/.test(x)), 'Ryzen 9 9950X3D CPU present');
  ok(cpus.some((x) => /Ultra 9 285K/.test(x)), 'Ultra 9 285K CPU present');
  ok(cpus.some((x) => /Ryzen 5 7500F/.test(x)), 'entry Ryzen 5 7500F CPU present');
  const gpus = await c.evaluate(`([...document.querySelectorAll('[data-set-part="gpu"] .opt-name')].map(e=>e.innerText))`);
  console.log('ONLINE GPUS', JSON.stringify(gpus));
  ok(gpus.some((x) => /RTX 5090/.test(x)) && gpus.some((x) => /RX 9060 XT/.test(x)) && gpus.some((x) => /RTX 5060 Ti/.test(x)), 'full GPU line-up present');
  const ces = await c.evaluate(`({badges: document.querySelectorAll('.opt-show').length, notice: document.querySelector('.builder-notice')?.innerText.slice(0,180)})`);
  console.log('ONLINE CES PARTS', JSON.stringify(ces));
  ok(ces.badges >= 5 && /CES 2027 新品/.test(ces.notice || ''), 'CES 2027 new parts visible');
  await c.click('[data-preset="build-amd-2k-highfps"]');
  const b2 = await c.evaluate(`({total: document.querySelector('.summary-total .amount').innerText, pill: document.querySelector('.state-pill').innerText})`);
  console.log('ONLINE BUILD PRESET', JSON.stringify(b2));
  ok(/26,056/.test(b2.total) && b2.pill.includes('可点亮'), 'builder AMD preset');
  await c.click('[data-preset="build-amd-4k-flagship"]');
  const b3 = await c.evaluate(`({total: document.querySelector('.summary-total .amount').innerText, pill: document.querySelector('.state-pill').innerText, cpu: document.querySelector('[data-set-part="cpu"].is-selected .opt-name')?.innerText})`);
  console.log('ONLINE RYZEN9 PRESET', JSON.stringify(b3));
  ok(/31,368/.test(b3.total) && b3.pill.includes('可点亮') && /Ryzen 9 9950X3D/.test(b3.cpu || ''), 'Ryzen 9 flagship preset');
  await c.click('[data-set-part="monitor"][data-part-id="show-rog-pg32ucdn"]');
  const b4 = await c.evaluate(`({total: document.querySelector('.summary-total .amount').innerText, label: document.querySelector('.summary-total .label')?.innerText, warning: [...document.querySelectorAll('.summary-card .compat-item.is-warn')].map(e=>e.innerText).join(' ')})`);
  console.log('ONLINE CES MONITOR', JSON.stringify(b4));
  ok(/26,369/.test(b4.total) && /待公布/.test(b4.label || '') && /CES 2027 新品/.test(b4.warning || ''), 'CES TBD monitor handling');

  await c.click('[data-preset="build-rtx-5090-flagship"]');
  const b5 = await c.evaluate(`({total: document.querySelector('.summary-total .amount').innerText, pill: document.querySelector('.state-pill').innerText, gpu: document.querySelector('[data-set-part="gpu"].is-selected .opt-name')?.innerText, psu: document.querySelector('[data-set-part="psu"].is-selected .opt-name')?.innerText, cooler: document.querySelector('[data-set-part="cooler"].is-selected .opt-name')?.innerText, gameIndex: document.querySelector('.summary-metrics .sm-cell .v')?.innerText})`);
  console.log('ONLINE RTX 5090 PRESET', JSON.stringify(b5));
  ok(/49,113/.test(b5.total) && b5.pill.includes('可点亮') && /RTX 5090/.test(b5.gpu || '') && /1200W/.test(b5.psu || '') && /360 PRO/.test(b5.cooler || ''), 'RTX 5090 flagship preset live');
  await c.screenshot(path.resolve('shots/live-builder.png'));

  await c.goto(BASE + '#/article/dram-price-crisis', '.article-body');
  const a = await c.evaluate(`({h1: document.querySelector('.article-head h1').innerText, kp: document.querySelectorAll('.article-keypoints li').length, sources: document.querySelectorAll('.article-aside .source-link').length})`);
  console.log('ONLINE ARTICLE', JSON.stringify(a));
  ok(a.kp === 4 && a.sources === 3, 'article content');

  // AI local Q&A on the live site.
  await c.goto(BASE, '.hero');
  await c.click('#chatFab');
  await c.waitFor('document.getElementById("chatPanel").classList.contains("is-open")');
  await c.waitFor('document.querySelectorAll("#chatMessages .msg--bot").length >= 1');
  const before = await c.evaluate(`document.querySelectorAll('#chatMessages .msg--bot').length`);
  await c.type('#chatInput', 'HP EliteBook X G3i 的 NPU 是多少？');
  await c.evaluate(`document.getElementById('chatForm').requestSubmit()`);
  await c.waitFor(`document.querySelectorAll('#chatMessages .msg--bot').length > ${before}`, 12000);
  await c.waitFor('!document.getElementById("chatSend").disabled', 12000);
  const ai = await c.evaluate(`({last: [...document.querySelectorAll('#chatMessages .msg--bot .msg-bubble')].pop().innerText.slice(0,260), tag: [...document.querySelectorAll('#chatMessages .msg--bot .msg-status')].pop().innerText})`);
  console.log('ONLINE AI', JSON.stringify(ai));
  ok(/70\s*TOPS/.test(ai.last), 'AI NPU answer');
  await c.click('#chatClose');

  // Mobile overflow
  await c.setViewport(390, 844, true);
  for (const hash of ['#/', '#/products', '#/build', '#/news', '#/product/hp-elitebook-x-g3i', '#/about']) {
    await c.goto(BASE + hash, '#viewRoot');
    await c.sleep(450);
    const o = await c.evaluate(`({overflow: document.documentElement.scrollWidth > innerWidth + 1, sw: document.documentElement.scrollWidth, iw: innerWidth})`);
    console.log('MOBILE', hash, JSON.stringify(o));
    ok(!o.overflow, 'mobile overflow ' + hash);
  }
  await c.screenshot(path.resolve('shots/live-mobile.png'));

  console.log('ONLINE QA RESULT', fails.length ? 'FAIL: ' + fails.join(' | ') : 'PASS');
  console.log('CONSOLE ERRORS', c.consoleMessages.filter((m) => ['error', 'assert'].includes(m.type)).length);
  console.log('EXCEPTIONS', c.exceptions.length);
  if (c.exceptions.length) console.log(c.exceptions.slice(0, 3));
} catch (e) {
  console.log('ONLINE QA EXCEPTION', e.message || e);
  console.log('failures', fails);
  console.log('console', c.consoleMessages.slice(-6));
  console.log('exceptions', c.exceptions.slice(-5));
  process.exitCode = 1;
} finally {
  c.close();
}
if (fails.length) process.exitCode = 1;
