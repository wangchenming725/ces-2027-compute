/* Page views: Home, Products, Product detail, News, Article, About, Not found. */
import {
  getData, getProduct, getNews, getGroup, groupProducts, latestNews, newsForProduct,
  relatedNews, newsCounts, searchDocs,
} from './data.js';
import {
  esc, icon, formatCny, formatNumber, dateParts, dateShort, dateLong, newsKindInfo,
  statusInfo, NEWS_CATEGORIES, nextUpdateLabel, nextUpdateAt, readingMinutes, safeExternal,
} from './core.js';
import {
  evaluateBuild, selectionFromPreset, buildPartMaps, REQUIRED_GROUPS,
} from './builder-core.js';

const TITLES = {
  home: 'CES 2027 · 计算前沿 — 个人计算展前情报、AI 问答与模拟选装',
  products: '产品库与分类索引 · CES 2027 计算前沿',
  news: '新闻与快讯 · CES 2027 计算前沿',
  build: '模拟选装 · CNY 预算与性能估算 · CES 2027 计算前沿',
  about: '方法与来源 · CES 2027 计算前沿',
  notfound: '未找到页面 · CES 2027 计算前沿',
  ask: '问问前沿助手 · CES 2027 计算前沿',
};

export function pageTitle(route) {
  if (route.path === '/product' && route.id) {
    const p = getProduct(route.id);
    return p ? `${p.name} · CES 2027 计算前沿` : TITLES.notfound;
  }
  if (route.path === '/article' && route.id) {
    const n = getNews(route.id);
    return n ? `${n.title} · CES 2027 计算前沿` : TITLES.notfound;
  }
  return TITLES[route.path === '/' || route.path === '/ask' ? (route.path === '/ask' ? 'ask' : 'home') : route.path.replace('/', '')] || TITLES.notfound;
}

function externalLink(url, label, cls = '') {
  return `<a class="${cls}" href="${esc(safeExternal(url))}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

function newsSource(n) {
  return n.sources?.[0]?.name || (n.auto ? '自动抓取' : '本站编辑');
}

function newsKindsBadges(n) {
  const k = newsKindInfo(n.kind, n.auto);
  const parts = [`<span class="badge ${k.cls}">${esc(k.label)}</span>`];
  if (!n.auto && n.category) parts.push(`<span class="badge badge--muted">${esc(n.category)}</span>`);
  if (n.auto && n.category) parts.push(`<span class="badge badge--muted">${esc(n.category)}</span>`);
  return parts.join('');
}

function pickCardPriceText(p) {
  if (p.priceCny != null) return { text: formatCny(p.priceCny), small: '<small>CNY</small>', cls: '', note: p.priceNote || '' };
  if (p.priceRef) return { text: '待公布', small: '', cls: 'price--tbd', note: p.priceRef };
  return { text: '待公布', small: '', cls: 'price--tbd', note: '官方人民币价未公布' };
}

function priceBlock(p) {
  const c = pickCardPriceText(p);
  return `<div class="price-wrap"><div class="price-label">官方人民币价 · CNY</div><div class="price ${c.cls}">${esc(c.text)}${c.small}</div><div class="price-note">${esc(c.note)}</div></div>`;
}

function productCard(p, opts = {}) {
  const classes = ['product-card'];
  if (opts.wide) classes.push('is-wide');
  if (opts.side) classes.push('is-side');
  if (opts.reveal) classes.push('reveal');
  if (opts.delay) classes.push('is-delayed');
  const st = statusInfo(p.status);
  const specs = (p.cardSpecs || []).slice(0, 3);
  return `<article class="${classes.join(' ')}" ${opts.reveal ? `data-delay="${opts.delay || 0}"` : ''}>
    <div class="card-art">
      <img src="./assets/art/${esc(p.art)}.svg" alt="${esc(p.name)} 概念示意图（非官方产品图）" loading="lazy" decoding="async" width="800" height="560">
      <div class="card-badges"><span class="card-cat">${esc(p.typeLabel)}</span></div>
      <button class="card-save" type="button" data-pick-product="${esc(p.id)}" aria-label="将 ${esc(p.name)} 加入整机清单" title="加入整机清单" aria-pressed="false">${icon('bookmark', 16)}</button>
    </div>
    <div class="card-body">
      <div class="card-brand"><span>${esc(p.brand)} / ${esc(p.typeLabel)}</span><span class="status status--${esc(st.cls)}"><i></i>${esc(p.statusLabel)}</span></div>
      <h3 class="card-title"><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></h3>
      <p class="card-tagline">${esc(p.tagline)}</p>
      <div class="card-specs">${specs.map((s) => `<span class="spec-pill"><b>${esc(s.label)}</b> ${esc(s.value)}</span>`).join('')}</div>
      <div class="card-foot">
        ${priceBlock(p)}
        <div class="card-actions">
          <button class="card-add" type="button" data-pick-product="${esc(p.id)}" aria-label="将 ${esc(p.name)} 加入整机清单" title="加入整机清单" aria-pressed="false">${icon('plus', 15)}</button>
          <a class="card-open" href="#/product/${esc(p.id)}" aria-label="查看 ${esc(p.name)} 详情">详情 ${icon('arrowRight', 12)}</a>
        </div>
      </div>
    </div>
  </article>`;
}

function pageHeader({ crumb = [], kicker = '', title = '', desc = '', meta = [], side = '', cls = '' }) {
  return `<div class="page-head ${cls}"><div class="container page-head-inner">
    <div>
      ${crumb.length ? `<nav class="breadcrumb" aria-label="面包屑">${crumb.map((c, i) => i === crumb.length - 1 ? `<span class="current">${esc(c.label)}</span>` : `${c.href ? `<a href="${esc(c.href)}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`}<span class="sep">/</span>`).join('')}</nav>` : ''}
      ${kicker ? `<div class="eyebrow" style="margin-top:16px">${kicker}</div>` : ''}
      <h1>${title}</h1>
      ${desc ? `<p class="page-head-desc">${desc}</p>` : ''}
      ${meta.length ? `<div class="page-head-meta">${meta.join('')}</div>` : ''}
    </div>
    ${side ? `<div class="page-head-side">${side}</div>` : ''}
  </div></div>`;
}

/* ==========================================================================
   HOME
   ========================================================================== */

function heroHTML(site, products, news) {
  const ev = site.event;
  const latest = latestNews(7);
  const tickerItems = latest.map((n) => ({ href: `#/article/${n.id}`, title: n.title, date: dateShort(n.publishedAt) }));
  const ticker = tickerItems.map((t) => `<a class="ticker-item" href="${esc(t.href)}"><span class="tick-dot"></span><time>${esc(t.date)}</time><span>${esc(t.title)}</span></a>`).join('');
  const tickerDup = tickerItems.map((t) => `<a class="ticker-item" href="${esc(t.href)}" tabindex="-1" aria-hidden="true"><span class="tick-dot"></span><time>${esc(t.date)}</time><span>${esc(t.title)}</span></a>`).join('');
  return `<section class="hero">
    <div class="container hero-inner">
      <div class="hero-copy">
        <div class="hero-eyebrow"><span class="tag">CES 2027</span><span>PRE-SHOW INTELLIGENCE</span><span class="slash">/</span><span>LAS VEGAS · JAN 6–9</span></div>
        <h1><span class="line">下一代个人计算，</span><span class="line accent">先在这里显形。</span></h1>
        <p class="hero-lead">从 <strong>Nova Lake</strong>、<strong>Ryzen AI 500</strong> 到 128GB 本地 AI 主机，我们把 CES 2027 <span style="white-space:nowrap">与电脑有关的一切</span>，做成一份<strong>可检索、可组装、可追问</strong>的展前情报。</p>
        <div class="hero-actions">
          <a class="btn btn--primary" href="#/products">浏览产品雷达 ${icon('arrowRight', 15)}</a>
          <a class="btn btn--ghost" href="#/build">${icon('sliders', 15)} 开始模拟选装</a>
        </div>
        <div class="hero-countdown-wrap">
          <div class="countdown" role="timer" aria-label="距离 CES 2027 展馆开幕">
            <div class="countdown-label">距展馆开幕<b>北京时间 1 月 7 日 02:00</b></div>
            <div class="cd-cell"><b id="cdDays">--</b><span>DAYS</span></div>
            <div class="cd-cell"><b id="cdHours">--</b><span>HRS</span></div>
            <div class="cd-cell"><b id="cdMinutes">--</b><span>MIN</span></div>
            <div class="cd-cell"><b id="cdSeconds">--</b><span>SEC</span></div>
          </div>
          <div class="countdown-open">${icon('clock', 13)}<span>媒体日 1 月 4–5 日<br><b>展前前瞻 · 非官方 · 数据持续更新</b></span></div>
        </div>
        <div class="hero-note"><span>${icon('shield', 11)} 每条线索可溯源</span><span class="sep"></span><span>${icon('refresh', 11)} 快讯每 2 小时自动更新</span><span class="sep"></span><span>${icon('eye', 11)} 不把估算写成官方价</span></div>
      </div>
      <div class="hero-visual">
        <div class="hero-orb">
          <span class="orb-ring orb-ring--one" aria-hidden="true"></span>
          <span class="orb-ring orb-ring--two" aria-hidden="true"></span>
          <img src="./assets/art/hero.svg" alt="CES 2027 计算前沿概念主视觉：发光的芯片与环绕的算力轨道" width="800" height="800" fetchpriority="high" decoding="async">
          <div class="float-tag float-tag--a" aria-hidden="true"><span>INTEL / 2027</span><b>Nova Lake</b></div>
          <div class="float-tag float-tag--b" aria-hidden="true"><span>AMD / CLIENT</span><b>Ryzen AI 500?</b></div>
          <div class="float-tag float-tag--c" aria-hidden="true"><span>NVIDIA / ARM PC</span><b>RTX Spark</b></div>
          <div class="float-tag float-tag--d" aria-hidden="true"><span>LOCAL AI</span><b>128 GB unified</b></div>
          <div class="hero-visual-caption">CONCEPT ART · NOT OFFICIAL KEY ART<br>36.1699° N / 115.1398° W</div>
        </div>
      </div>
    </div>
    <div class="signal-ticker" aria-label="最新快讯滚动">
      <div class="ticker-label"><span class="live-dot live-dot--pulse"></span>SIGNAL FEED</div>
      <div class="ticker-track"><div class="ticker-move">${ticker}${tickerDup}</div></div>
    </div>
    <div class="stats-strip"><div class="container stats-grid">
      <div class="stat"><div class="stat-value">${products.total}<small>ITEMS</small></div><div class="stat-label"><b>产品 / 平台线索</b> · 已核验来源</div></div>
      <div class="stat"><div class="stat-value">${news.total}<small>STORIES</small></div><div class="stat-label"><b>新闻与快讯</b> · 人工精选 + 自动更新</div></div>
      <div class="stat"><div class="stat-value">${site.feeds.length}<small>FEEDS</small></div><div class="stat-label"><b>实时信息源</b> · 中英文电脑科技媒体</div></div>
      <div class="stat"><div class="stat-value">2<small>HRS</small></div><div class="stat-label"><b>自动更新节奏</b> · 产品库人工核验</div></div>
    </div></div>
  </section>`;
}

function signalsHTML(signals) {
  return `<section class="section section--tint" id="signals">
    <div class="container">
      <div class="section-head reveal">
        <div><div class="section-kicker"><span class="idx">01</span><span class="rule"></span><span>展前信号 / SIGNALS</span></div><h2 class="section-title">三条主线，<span class="light">读懂 2027 的电脑。</span></h2></div>
        <div class="section-head-side"><p class="section-desc">不是参数堆砌，而是把已确认的动作、尚未落地的平台与真实的价格变化放在同一张图里。</p><a class="link-arrow" href="#/about">数据口径 ${icon('arrowRight', 14)}</a></div>
      </div>
      <div class="signals-grid">${signals.map((s, i) => `<article class="signal-card reveal" data-delay="${i}" style="--signal-color:${esc(s.color)}">
        <div class="signal-top"><span class="signal-num">${esc(s.num)}</span><span class="signal-tag">${esc(s.tag)}</span></div>
        <h3>${esc(s.title)}</h3><p>${esc(s.body)}</p>
        <div class="signal-foot"><span class="signal-meta">${esc(s.meta)}</span><a class="link-arrow link-lime" href="${esc(s.link)}">${esc(s.linkLabel)} ${icon('arrowRight', 13)}</a></div>
      </article>`).join('')}</div>
    </div>
  </section>`;
}

function homeProductsHTML(products) {
  const featured = products.items.filter((p) => p.featured).sort((a, b) => a.featured - b.featured).slice(0, 5);
  return `<section class="section" id="featured">
    <div class="container">
      <div class="section-head reveal">
        <div><div class="section-kicker"><span class="idx">02</span><span class="rule"></span><span>产品雷达 / PRODUCT RADAR</span></div><h2 class="section-title">新品很多，<span class="light">先看这五件。</span></h2></div>
        <div class="section-head-side"><p class="section-desc">展前最早亮出的五条产品线，覆盖平台、商务本、轻薄本、游戏本与显示。每一件都能点进详情，核对规格与来源。</p><a class="link-arrow" href="#/products">全部 ${products.total} 项 · 分类索引 ${icon('arrowRight', 14)}</a></div>
      </div>
      <div class="featured-grid">${featured.map((p, i) => productCard(p, { wide: i === 0, side: i === 1, reveal: true, delay: i })).join('')}</div>
      <div class="section-foot"><a class="btn btn--ghost" href="#/products">进入完整产品库 ${icon('arrowRight', 15)}</a></div>
    </div>
  </section>`;
}

function homeNewsHTML(news, site) {
  const items = latestNews(5);
  const next = nextUpdateLabel();
  const asOf = dateParts(news.asOf);
  const feeds = site.feeds || [];
  return `<section class="section section--line" id="newsroom">
    <div class="container">
      <div class="section-head reveal">
        <div><div class="section-kicker"><span class="idx">03</span><span class="rule"></span><span>新闻流 / NEWSROOM</span></div><h2 class="section-title">CES 2027，<span class="light">每 2 小时刷新。</span></h2></div>
        <div class="section-head-side"><p class="section-desc">人工核验的展前要点，加上自动抓取、筛选、翻译的电脑科技快讯。快讯不会自动改写产品参数。</p><a class="link-arrow" href="#/news">全部 ${news.total} 条新闻 ${icon('arrowRight', 14)}</a></div>
      </div>
      <div class="home-news-wrap">
        <div class="news-rail">${items.map((n) => {
          const d = dateParts(n.publishedAt);
          return `<article class="news-row reveal">
            <div class="news-row-date"><b>${esc(d.day)}</b>${esc(d.monthEn)} ${esc(d.year)}</div>
            <div class="news-row-main"><div class="news-row-tags">${newsKindsBadges(n)}${n.auto ? '<span class="auto-note"><i></i> 自动抓取</span>' : ''}</div>
              <h3><a href="#/article/${esc(n.id)}">${esc(n.title)}</a></h3><p>${esc(n.summary || '')}</p>
              <div class="news-row-src"><span class="src-name">${esc(newsSource(n))}</span><span>·</span><span>${esc(d.time)} CST</span></div>
            </div>
            <span class="news-row-arrow" aria-hidden="true">${icon('arrowUpRight', 16)}</span>
          </article>`;
        }).join('')}</div>
        <aside class="news-side-card reveal" aria-label="更新说明">
          <h3>一条快讯的旅程</h3><p>每 2 小时，数据管线从以下 ${feeds.length} 个中英文信息源抓取公开 RSS / Atom，只保留与电脑、CES 2027 相关的条目。</p>
          <div class="update-flow">
            <div class="update-step is-live"><span class="dot">01</span><div><h4>抓取 ${feeds.length} 个公开源</h4><p>TechPowerUp、Tom's Hardware、IT之家、超能网、ROG 等。</p></div></div>
            <div class="update-step"><span class="dot">02</span><div><h4>筛选、去重与翻译</h4><p>PC 关键词 + CES 2027 加权；跨源去重，英文标题与摘要机翻为中文。</p></div></div>
            <div class="update-step"><span class="dot">03</span><div><h4>关联产品并写回 JSON</h4><p>快讯自动挂到相关产品页；不会改动人工核验的规格与价格。</p></div></div>
            <div class="update-step"><span class="dot">04</span><div><h4>构建并部署 Pages</h4><p>校验数据后发布；保留上一次成功的快讯，源站故障时不清空。</p></div></div>
          </div>
          <div class="side-rule"></div>
          <div class="side-meta"><span>上次构建</span><b>${esc(asOf.date)} ${esc(asOf.time)} CST</b></div>
          <div class="side-meta" style="margin-top:5px"><span>下次计划</span><b>${esc(next)} CST</b></div>
          <div class="side-sources">${feeds.slice(0, 6).map((f) => `<span class="source-pill">${esc(f.name)}</span>`).join('')}</div>
          <div class="side-rule"></div>
          <a class="link-arrow link-lime" href="#/about">了解自动更新与数据口径 ${icon('arrowRight', 13)}</a>
        </aside>
      </div>
    </div>
  </section>`;
}

function aiBandHTML(site) {
  const samples = [
    'HP EliteBook X G3i 的 NPU 是多少？',
    'Nova Lake 什么时候能买到？',
    '2K 游戏机怎么配？预算 1.5 万够吗？',
    '32GB 内存为什么这么贵？',
  ];
  return `<section class="section section--tight" id="ask">
    <div class="container"><div class="ai-band reveal">
      <div class="ai-copy">
        <div class="eyebrow">04 / 问问前沿助手</div>
        <h2>有疑问？<br><span class="accent">直接问。</span></h2>
        <p>前沿助手在浏览器里检索本站的产品、新闻与选装数据，给出带来源的回答；没有收录的，它会直接说“不知道”。开启联网增强后，还可以交给在线模型润色。</p>
        <div class="ai-features">
          <span>${icon('shield', 13)} 默认本地检索 · 不发送问题</span>
          <span>${icon('link', 13)} 回答附站内与原始来源</span>
          <span>${icon('sparkles', 13)} 可切换 DeepSeek / 备用在线模型</span>
        </div>
      </div>
      <div class="ai-console">
        <div class="ai-console-head"><b><span class="live-dot"></span> FRONTIER ASSISTANT</b><span>RETRIEVAL-AUGMENTED · v1</span></div>
        <form class="ai-ask-row" id="homeAiForm" role="search" aria-label="向前沿助手提问">
          <label class="sr-only" for="homeAiInput">向前沿助手提问</label>
          <input class="ai-ask-input" id="homeAiInput" type="text" maxlength="300" autocomplete="off" placeholder="问产品、价格、参数，或让 AI 帮你配一台电脑…">
          <button class="ai-ask-btn" type="submit" aria-label="发送问题">${icon('arrowUpRight', 18)}</button>
        </form>
        <div class="ai-samples">${samples.map((s) => `<button type="button" class="ai-sample" data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="bp-caption" style="margin-top:13px"><span>DEEPSEEK-READY · 可自带 API KEY</span><span>本地优先 / 可溯源</span></div>
      </div>
    </div></div>
  </section>`;
}

function buildPromoHTML(parts) {
  const preset = parts.presets.find((p) => p.id === parts.defaultPreset) || parts.presets[0];
  const ev = evaluateBuild(selectionFromPreset(preset, parts), parts);
  const bars = [ev.gamingIndex, ev.creationIndex, ev.fps.qhd || 30, Math.min(100, (ev.parts.cpu?.metrics?.npuTops || 8) * 5 + 20)];
  const rows = [
    ['处理器', ev.parts.cpu?.shortName],
    ['显卡', ev.parts.gpu?.shortName],
    ['内存', ev.parts.memory?.shortName],
    ['固态', ev.parts.ssd?.shortName],
  ];
  return `<section class="section" id="build">
    <div class="container"><div class="build-promo reveal">
      <div>
        <div class="section-kicker"><span class="idx">05</span><span class="rule"></span><span>模拟选装 / BUILD LAB</span></div>
        <h2>把预算，装成一台<br><span class="lime">能用的电脑。</span></h2>
        <p>从 CPU 到电源逐项挑选，实时检查插槽、显卡限长、散热、供电与机箱兼容；每一元都按 CNY 展示，性能区间与估算 FPS 随配置变化。也可以先选成品、再决定要不要等。</p>
        <div class="hero-actions"><a class="btn btn--primary" href="#/build">${icon('sliders', 15)} 打开模拟选装</a><a class="btn btn--ghost" href="#/build?preset=${esc(preset.id)}">载入「${esc(preset.name)}」</a></div>
      </div>
      <div class="build-preview" aria-label="一套在售参考配置的估算摘要">
        <div class="bp-head"><span>LIVE ESTIMATE / ${esc(preset.name)}</span><b>● 2026-12 参考</b></div>
        ${rows.map(([k, v]) => `<div class="bp-row"><span><i></i>${esc(k)}</span><b>${esc(v || '—')}</b></div>`).join('')}
        <div class="bp-total"><span>估算整套 · 含显示器与外设</span><b>${formatCny(ev.totalCny)}</b></div>
        <div class="bp-bars" aria-hidden="true">${bars.map((h) => `<span style="--h:${Math.max(16, Math.min(100, h))}%"></span>`).join('')}</div>
        <div class="bp-caption"><span>游戏 ${ev.gamingIndex}/100</span><span>创作 ${ev.creationIndex}/100</span><span>峰值 ${ev.peakW}W</span><span>FPS 估算 ≈${ev.fps.qhd}</span></div>
      </div>
    </div></div>
  </section>`;
}

function scheduleHTML(site) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const cards = site.event.scheduleCards.map((c) => {
    const current = today >= c.start && today <= c.end;
    return `<article class="schedule-item ${current ? 'is-current' : ''}">
      <div class="schedule-date">${esc(c.date)} · ${esc(c.weekday)} ${current ? '· TODAY' : ''}</div>
      <h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p>
      <div class="schedule-beijing">${icon('clock', 11)} ${esc(c.beijing)}</div>
      <span class="schedule-tag">${esc(c.tag)}</span>
    </article>`;
  }).join('');
  return `<section class="section section--line" id="schedule">
    <div class="container">
      <div class="section-head reveal">
        <div><div class="section-kicker"><span class="idx">06</span><span class="rule"></span><span>展前日历 / CALENDAR</span></div><h2 class="section-title">把发布会，<span class="light">排进日历。</span></h2></div>
        <div class="section-head-side"><p class="section-desc">所有时间均为拉斯维加斯当地时间 PT；北京时间 = PT + 16 小时（跨日）。</p><a class="link-arrow" href="#/about">完整日程与来源 ${icon('arrowRight', 14)}</a></div>
      </div>
      <div class="schedule-grid reveal">${cards}</div>
      <div class="schedule-foot"><span>官方信息：<a href="${esc(site.event.mediaDaysUrl)}" target="_blank" rel="noopener noreferrer">CTA Media Days 日程 ↗</a> · <a href="${esc(site.event.officialUrl)}" target="_blank" rel="noopener noreferrer">ces.tech ↗</a></span><span>截至 2026-12-26 的已确认安排；以 CTA 与厂商最终通知为准。</span></div>
    </div>
  </section>`;
}

export function renderHome() {
  const { site, products, news } = getData();
  const html = `${heroHTML(site, products, news)}${signalsHTML(site.signals)}${homeProductsHTML(products)}${homeNewsHTML(news, site)}${aiBandHTML(site)}${buildPromoHTML(getData().parts)}${scheduleHTML(site)}`;
  return {
    html,
    after(root) {
      const target = new Date(site.event.showFloorOpenLocal || '2027-01-07T02:00:00+08:00').getTime();
      const labels = { cdDays: ['cdDays', 'cdHours', 'cdMinutes', 'cdSeconds'] };
      let timer = null;
      const tick = () => {
        const diff = target - Date.now();
        const els = ['cdDays', 'cdHours', 'cdMinutes', 'cdSeconds'].map((id) => document.getElementById(id));
        if (diff <= 0) {
          els.forEach((el, i) => { if (el) el.textContent = i === 0 ? '00' : '00'; });
          const lab = document.querySelector('.countdown-label');
          if (lab && !lab.dataset.done) { lab.dataset.done = '1'; lab.innerHTML = '展馆已开放<b>北京时间 1 月 7 日 02:00 起</b>'; }
          return;
        }
        const s = Math.floor(diff / 1000);
        const d = Math.floor(s / 86400);
        const h = Math.floor((s % 86400) / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        const vals = [d, h, m, sec];
        els.forEach((el, i) => { if (el) el.textContent = String(vals[i]).padStart(2, '0'); });
      };
      tick();
      timer = setInterval(tick, 1000);
      // Form is handled globally by app.js (data-ask / #homeAiForm).
      this._timer = timer;
    },
    cleanup() { clearInterval(this._timer); },
  };
}

/* ==========================================================================
   PRODUCTS INDEX
   ========================================================================== */

function productsChipsHTML(state) {
  const { products } = getData();
  const statuses = [
    { id: '', label: '全部状态', count: products.total },
    { id: 'official', label: '已发布平台', count: products.items.filter((p) => p.status === 'official').length },
    { id: 'official-preview', label: '官方预热', count: products.items.filter((p) => p.status === 'official-preview').length },
    { id: 'reported', label: '媒体报道', count: products.items.filter((p) => p.status === 'reported').length },
    { id: 'rumor', label: '传闻', count: products.items.filter((p) => p.status === 'rumor').length },
  ];
  return `<div class="index-group"><span class="index-label">分类索引</span><div class="index-chips">
      <button type="button" class="chip ${!state.group ? 'is-active' : ''}" data-filter-group="" aria-pressed="${!state.group}">全部 <span class="count">${products.total}</span></button>
      ${products.groups.map((g) => `<button type="button" class="chip ${state.group === g.id ? 'is-active' : ''}" data-filter-group="${esc(g.id)}" aria-pressed="${state.group === g.id}"><span class="count">${esc(g.index)}</span>${esc(g.label)} <span class="count">${products.counts[g.id] || 0}</span></button>`).join('')}
    </div></div>
    <div class="index-group index-group--brands"><span class="index-label">品牌索引</span><div class="index-chips">
      <button type="button" class="chip chip--brand ${!state.brand ? 'is-active' : ''}" data-filter-brand="" aria-pressed="${!state.brand}">全部品牌</button>
      ${products.brands.map((b) => `<button type="button" class="chip chip--brand ${state.brand === b.id ? 'is-active' : ''}" data-filter-brand="${esc(b.id)}" aria-pressed="${state.brand === b.id}">${esc(b.label)} <span class="count">${b.count}</span></button>`).join('')}
    </div></div>
    <div class="index-group"><span class="index-label">信息状态</span><div class="index-chips">
      ${statuses.map((s) => `<button type="button" class="chip ${state.status === s.id ? 'is-active' : ''}" data-filter-status="${esc(s.id)}" aria-pressed="${state.status === s.id}">${esc(s.label)} <span class="count">${s.count}</span></button>`).join('')}
    </div></div>`;
}

function filterProducts(state) {
  const { products } = getData();
  const q = (state.q || '').trim().toLowerCase();
  return products.items.filter((p) => {
    if (state.group && p.group !== state.group) return false;
    if (state.brand && p.brandKey !== state.brand) return false;
    if (state.status && p.status !== state.status) return false;
    if (q) {
      const hay = [p.name, p.brand, p.typeLabel, p.groupLabel, p.tagline, p.why, ...(p.specs || []).map((s) => `${s.label} ${s.value}`), ...(p.highlights || [])].join(' ').toLowerCase();
      if (!q.split(/\s+/).every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}

function activeFiltersHTML(state) {
  const { products } = getData();
  const out = [];
  if (state.group) {
    const g = products.groups.find((x) => x.id === state.group);
    out.push({ type: 'group', label: g?.label || state.group });
  }
  if (state.brand) out.push({ type: 'brand', label: state.brand });
  if (state.status) out.push({ type: 'status', label: { official: '已发布平台', 'official-preview': '官方预热', reported: '媒体报道', rumor: '传闻' }[state.status] || state.status });
  if (state.q) out.push({ type: 'q', label: `“${state.q}”` });
  if (!out.length) return '';
  return out.map((f) => `<span class="active-filter">${esc(f.label)}<button type="button" data-remove-filter="${esc(f.type)}" aria-label="移除筛选 ${esc(f.label)}">${icon('x', 11)}</button></span>`).join('') + `<button type="button" class="filter-reset" data-product-reset>清除全部</button>`;
}

function productResultsHTML(state) {
  const { products } = getData();
  const filtered = filterProducts(state);
  if (!filtered.length) {
    return `<div class="empty-state"><div class="empty-icon">${icon('search', 22)}</div><h3>没有匹配的产品</h3><p>换个关键词，或清除品牌 / 分类筛选。也可以直接浏览全部 ${products.total} 项产品线索。</p><button type="button" class="btn btn--ghost btn--sm" data-product-reset>重置索引</button></div>`;
  }
  const groups = groupProducts(filtered);
  return groups.map(({ group, items }) => `<section aria-labelledby="pg-${esc(group.id)}">
    <div class="group-heading"><span class="num" style="font-family:var(--font-mono);font-size:9px;color:var(--lime)">${esc(group.index)}</span><h2 id="pg-${esc(group.id)}">${esc(group.label)}</h2><span>${items.length} 项 · ${esc(group.en)}</span><span class="rule"></span></div>
    <div class="product-grid">${items.map((p) => productCard(p)).join('')}</div>
  </section>`).join('');
}

export function renderProducts(params) {
  const { products } = getData();
  const state = {
    group: products.groups.some((g) => g.id === params.group) ? params.group : '',
    brand: products.brands.some((b) => b.id === params.brand) ? params.brand : '',
    status: ['official', 'official-preview', 'reported', 'rumor'].includes(params.status) ? params.status : '',
    q: params.q || '',
  };
  const html = `${pageHeader({
    crumb: [{ label: '首页', href: '#/' }, { label: '产品' }],
    kicker: 'PRODUCT INDEX / 产品库',
    title: '所有线索，<br><span class="light">一张索引。</span>',
    desc: `收录 ${products.total} 项 CES 2027 与电脑相关的产品、平台与配件线索。按分类、品牌或信息状态筛选；每一张卡片都能回到原始来源与数据口径。`,
    meta: [
      `<span class="meta-chip">${icon('grid', 12)} ${products.groups.length} 个分类</span>`,
      `<span class="meta-chip">${icon('link', 12)} ${products.brands.length} 个品牌</span>`,
      `<span class="meta-chip">${icon('clock', 12)} 产品库核验于 2026-12-26</span>`,
      `<span class="meta-chip">${icon('refresh', 12)} 新闻快讯每 2 小时更新</span>`,
    ],
    side: `<div class="builder-tabs" style="pointer-events:none"><span class="builder-tab"><span class="live-dot"></span> 展前前瞻 · 持续收录</span></div>`,
  })}
  <div class="container" style="padding-top:26px;padding-bottom:70px">
    <div class="index-panel">
      <div class="index-top">
        <div class="local-search" id="productSearchWrap">
          ${icon('search', 15)}
          <label class="sr-only" for="productSearch">搜索产品</label>
          <input id="productSearch" type="search" autocomplete="off" spellcheck="false" placeholder="搜索型号、平台、品牌或规格关键词…" value="${esc(state.q)}">
          <button type="button" class="clear-input" id="productSearchClear" aria-label="清空搜索">${icon('x', 13)}</button>
        </div>
        <div class="index-top-right"><span class="result-count" id="productCount" aria-live="polite"></span><button type="button" class="tool-btn" data-product-reset>${icon('refresh', 13)} 重置筛选</button></div>
      </div>
      <div id="productChips">${productsChipsHTML(state)}</div>
      <div class="index-note">${icon('info', 12)} <span>产品分类与状态由编辑人工标注；<b>官方预热</b>不等于最终发布，<b>传闻</b>未经厂商确认。点击卡片上的书签可加入整机清单。</span></div>
    </div>
    <div class="active-filters" id="activeFilters" aria-label="当前筛选"></div>
    <div id="productResults">${productResultsHTML(state)}</div>
    <div class="data-caveat">${icon('info', 14)}<span>${esc(products.notes.price)} ${esc(products.notes.art)}</span></div>
  </div>`;
  return {
    html,
    after(root) {
      const search = root.querySelector('#productSearch');
      const searchWrap = root.querySelector('#productSearchWrap');
      const countEl = root.querySelector('#productCount');
      const chips = root.querySelector('#productChips');
      const active = root.querySelector('#activeFilters');
      const results = root.querySelector('#productResults');

      const syncUrl = () => {
        const q = new URLSearchParams();
        if (state.group) q.set('group', state.group);
        if (state.brand) q.set('brand', state.brand);
        if (state.status) q.set('status', state.status);
        if (state.q) q.set('q', state.q);
        const qs = q.toString();
        history.replaceState(null, '', `#/products${qs ? '?' + qs : ''}`);
      };
      const paint = () => {
        const n = filterProducts(state).length;
        countEl.innerHTML = `显示 <b>${n}</b> / ${products.total} 项`;
        chips.innerHTML = productsChipsHTML(state);
        active.innerHTML = activeFiltersHTML(state);
        results.innerHTML = productResultsHTML(state);
        searchWrap.classList.toggle('has-value', !!state.q);
        syncUrl();
      };
      const setSearch = (v) => { state.q = v; paint(); };
      const debouncedSearch = (() => {
        let t = null;
        return (v) => {
          clearTimeout(t);
          t = setTimeout(() => setSearch(v), 130);
        };
      })();
      search?.addEventListener('input', (e) => debouncedSearch(e.target.value));
      search?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { search.value = ''; setSearch(''); }
      });
      root.querySelector('#productSearchClear')?.addEventListener('click', () => {
        if (search) { search.value = ''; search.focus(); }
        setSearch('');
      });
      root.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t || !root.contains(t)) return;
        if (t.dataset.filterGroup != null) {
          state.group = t.dataset.filterGroup || '';
          paint();
        } else if (t.dataset.filterBrand != null) {
          state.brand = t.dataset.filterBrand || '';
          paint();
        } else if (t.dataset.filterStatus != null) {
          state.status = t.dataset.filterStatus || '';
          paint();
        } else if (t.hasAttribute('data-product-reset')) {
          state.group = ''; state.brand = ''; state.status = ''; state.q = '';
          if (search) search.value = '';
          paint();
        } else if (t.dataset.removeFilter) {
          const key = t.dataset.removeFilter;
          if (key === 'q') { state.q = ''; if (search) search.value = ''; }
          else state[key] = '';
          paint();
        }
      });
      paint();
      this._cleanup = () => {}; // listeners are scoped to replaced DOM
    },
    cleanup() {},
  };
}

/* ==========================================================================
   PRODUCT DETAIL
   ========================================================================== */

function productDetailHTML(p) {
  const { site } = getData();
  const st = statusInfo(p.status);
  const news = newsForProduct(p).slice(0, 4);
  const related = getData().products.items.filter((x) => x.group === p.group && x.id !== p.id).sort((a, b) => b.heat - a.heat).slice(0, 3);
  const date = p.announcedAt ? dateShort(p.announcedAt) : '展前';
  const specs = p.specs || [];
  return `<div class="container detail-page">
    <div class="detail-topbar">
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/">首页</a><span class="sep">/</span><a href="#/products">产品</a><span class="sep">/</span><a href="#/products?group=${esc(p.group)}">${esc(p.groupLabel)}</a><span class="sep">/</span><span class="current">${esc(p.name)}</span></nav>
      <a class="link-arrow" href="#/products?group=${esc(p.group)}">${icon('arrowLeft', 14)} 返回${esc(p.groupLabel)}</a>
    </div>
    <div class="detail-hero">
      <div class="detail-art-wrap">
        <img src="./assets/art/${esc(p.art)}.svg" alt="${esc(p.name)} 概念示意图（非官方产品图，本站原创编辑插画）" width="800" height="560" decoding="async">
        <span class="detail-art-label badge">${icon('sparkles', 11)} 概念示意图 · 非官方产品图</span>
        <span class="detail-art-note">EDITORIAL ILLUSTRATION / NOT OFFICIAL</span>
      </div>
      <div class="detail-copy">
        <div class="detail-badges"><span class="badge ${st.badge}">${esc(p.statusLabel)}</span><span class="badge badge--muted">${esc(p.typeLabel)}</span><span class="badge badge--muted">${esc(p.eventShort || 'CES 2027')}</span></div>
        <h1>${esc(p.name)}</h1>
        <p class="detail-tagline">${esc(p.tagline)}</p>
        <div class="detail-brandline"><span>${esc(p.brand)}</span><span class="dot"></span><span>${esc(p.typeLabel)}</span><span class="dot"></span><span>发布线索 ${esc(date)}</span><span class="dot"></span><span>置信度 ${p.confidence ?? '—'}%</span></div>
        <div class="detail-price-row">
          <div class="detail-price"><div class="price-label">官方人民币价格 · CNY</div><div class="price ${p.priceCny == null ? 'price--tbd' : ''}">${p.priceCny != null ? formatCny(p.priceCny) : '待公布'}</div><div class="price-note">${esc(p.priceNote || '尚未公布')}${p.priceRef ? `<br>${esc(p.priceRef)}` : ''}</div></div>
          <div class="detail-availability"><div class="k">上市 / 时间线</div><div class="v">${esc(cleanText(p.availability, 70) || '尚未公布')}</div></div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn--primary" data-pick-product="${esc(p.id)}" aria-pressed="false">${icon('bookmark', 15)} 加入选装</button>
          <a class="btn btn--ghost" href="#/build">${icon('sliders', 15)} 去模拟选装</a>
          <button type="button" class="btn btn--blue" data-ask="详细介绍一下 ${esc(p.name)}，包括价格、性能与上市时间。">${icon('sparkles', 15)} 问前沿助手</button>
        </div>
        <div class="detail-why"><div class="k">WHY IT MATTERS / 为什么关注</div><p>${esc(p.why || p.tagline)}</p></div>
      </div>
    </div>
    <div class="detail-body">
      <div class="detail-main">
        <section class="detail-block" aria-labelledby="specs-title">
          <div class="block-head"><span class="num">01</span><h2 id="specs-title">核心性能与规格</h2><span class="rule"></span></div>
          <div class="spec-grid">${specs.map((s) => `<div class="spec-cell"><div class="k">${esc(s.label)}</div><div class="v">${esc(s.value)}</div></div>`).join('')}</div>
          <p class="perf-note">以上为厂商新闻稿、产品页或来源媒体公布的口径，不是本站独立实测。厂商 TOPS、AI 算力与峰值亮度等数字可能因测试条件不同而不可直接横比。资料截至 2026-12-26。</p>
        </section>
        <section class="detail-block" aria-labelledby="highlights-title">
          <div class="block-head"><span class="num">02</span><h2 id="highlights-title">关键看点</h2><span class="rule"></span></div>
          <ul class="highlight-list">${(p.highlights || []).map((h) => `<li>${icon('check', 14)}<span>${esc(h)}</span></li>`).join('')}</ul>
        </section>
        ${p.caveats ? `<section class="detail-block" aria-labelledby="caveat-title"><div class="block-head"><span class="num">03</span><h2 id="caveat-title">口径提醒与不确定性</h2><span class="rule"></span></div><p class="detail-summary">${esc(p.caveats)}</p></section>` : ''}
        <section class="detail-block" aria-labelledby="news-title">
          <div class="block-head"><span class="num">${p.caveats ? '04' : '03'}</span><h2 id="news-title">相关快讯</h2><span class="rule"></span></div>
          ${news.length ? `<div class="related-mini">${news.map((n) => `<a href="#/article/${esc(n.id)}"><span class="rm-dot"></span><span><strong>${esc(n.title)}</strong><span class="rm-meta">${esc(dateShort(n.publishedAt))} · ${esc(newsSource(n))}${n.auto ? ' · 自动快讯' : ''}</span></span></a>`).join('')}</div>` : '<p class="detail-summary" style="color:var(--muted)">目前没有与这款产品直接关联的新闻。资讯更新后会自动出现在这里。</p>'}
        </section>
      </div>
      <aside class="detail-aside">
        <div class="aside-card">
          <h3>${icon('link', 15)} 来源与置信度</h3>
          <div class="source-list">${(p.sources || []).map((s) => `<a class="source-link" href="${esc(safeExternal(s.url))}" target="_blank" rel="noopener noreferrer"><span><span class="s-title">${esc(s.title || s.name)}</span><span class="s-meta">${esc(s.name || '')}${s.publishedAt ? ' · ' + esc(s.publishedAt) : ''}</span></span>${icon('arrowUpRight', 12)}</a>`).join('')}</div>
          <div class="confidence-row"><span>置信度</span><div class="confidence-bar"><span style="width:${Math.max(0, Math.min(100, p.confidence || 0))}%"></span></div><b>${p.confidence ?? '—'}%</b></div>
          <p style="margin-top:10px">${esc(p.statusDetail || p.statusLabel)}。${p.status === 'rumor' || p.status === 'reported' ? '此条尚未获厂商确认，请勿视为最终发布。' : '展前信息可能继续更新，以 CES 2027 官方发布为准。'}</p>
        </div>
        <div class="aside-card">
          <h3>${icon('box', 15)} 同分类其他线索</h3>
          <div class="related-mini">${related.map((r) => `<a href="#/product/${esc(r.id)}"><span class="rm-dot"></span><span><strong>${esc(r.name)}</strong><span class="rm-meta">${esc(r.brand)} · ${esc(r.statusLabel)}</span></span></a>`).join('')}</div>
        </div>
        <div class="aside-card">
          <h3>${icon('sparkles', 15)} 对它有疑问？</h3>
          <p>让前沿助手基于本站资料回答这款产品的规格、价格、时间线与对比问题；回答会附来源。</p>
          <button type="button" class="btn btn--blue btn--wide btn--sm" data-ask="详细介绍一下 ${esc(p.name)}，包括价格、性能与上市时间。" style="margin-top:11px">${icon('message', 14)} 问前沿助手</button>
        </div>
      </aside>
    </div>
  </div>`;
}

function cleanText(v, n = 100) {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

export function renderProduct(id) {
  const p = getProduct(id);
  if (!p) return renderNotFound('没有找到这个产品，可能链接有误，或该条目尚未收录。');
  return {
    html: productDetailHTML(p),
    after(root) {
      // data-ask and data-pick are delegated globally by app.js.
    },
    cleanup() {},
  };
}

/* ==========================================================================
   NEWS
   ========================================================================== */

function filteredNews(state) {
  const { news } = getData();
  const q = (state.q || '').trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];
  const list = [...news.items].filter((n) => {
    if (state.autoOnly && !n.auto) return false;
    if (state.category && n.category !== state.category) return false;
    if (q) {
      const hay = [n.title, n.originalTitle, n.summary, n.category, ...(n.tags || []), ...(n.keyPoints || []), ...(n.sources || []).map((s) => `${s.name} ${s.title || ''}`)].join(' ').toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  if (!q) return list.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  const score = (n) => {
    const title = `${n.title || ''} ${n.originalTitle || ''}`.toLowerCase();
    const summary = `${n.summary || ''}`.toLowerCase();
    const rest = [...(n.keyPoints || []), ...(n.tags || [])].join(' ').toLowerCase();
    let s = 0;
    if (title.includes(q)) s += 12;
    if (summary.includes(q)) s += 6;
    for (const t of terms) {
      if (title.includes(t)) s += 5;
      if (summary.includes(t)) s += 2;
      if (rest.includes(t)) s += 1;
    }
    return s;
  };
  return list.sort((a, b) => score(b) - score(a) || new Date(b.publishedAt) - new Date(a.publishedAt));
}

function newsChipsHTML(state) {
  const counts = newsCounts();
  return `<button type="button" class="chip ${!state.category ? 'is-active' : ''}" data-news-cat="" aria-pressed="${!state.category}">全部 <span class="count">${counts.total}</span></button>
    ${NEWS_CATEGORIES.map((c) => {
      const n = counts.categories[c] || 0;
      return n ? `<button type="button" class="chip ${state.category === c ? 'is-active' : ''}" data-news-cat="${esc(c)}" aria-pressed="${state.category === c}">${esc(c)} <span class="count">${n}</span></button>` : '';
    }).join('')}
    <button type="button" class="chip ${state.autoOnly ? 'is-active' : ''}" data-news-auto aria-pressed="${state.autoOnly}">${icon('refresh', 12)} 自动快讯 <span class="count">${counts.auto}</span></button>`;
}

function newsFeatureHTML(n) {
  const d = dateParts(n.publishedAt);
  return `<article class="news-feature">
    <div class="nf-date"><div class="day">${esc(d.day)}</div><div><div class="month">${esc(d.monthEn)} ${esc(d.year)}</div><div class="year">${esc(d.time)} CST</div></div></div>
    <div class="nf-main">
      <div class="news-row-tags">${newsKindsBadges(n)}${n.featured ? '<span class="badge badge--lime">编辑精选</span>' : ''}${n.auto ? '<span class="auto-note"><i></i> 自动抓取</span>' : ''}</div>
      <h2><a href="#/article/${esc(n.id)}">${esc(n.title)}</a></h2>
      <p>${esc(cleanText(n.summary, 220))}</p>
      <div class="news-row-src"><span class="src-name">${esc(newsSource(n))}</span><span>·</span><span>${esc(cleanText(n.sources?.[0]?.title || '', 70))}</span></div>
    </div>
  </article>`;
}

function newsItemHTML(n) {
  const d = dateParts(n.publishedAt);
  return `<article class="news-item">
    <div class="news-item-date"><b>${esc(d.day)}</b>${esc(d.monthEn)} ${esc(d.year)}</div>
    <div class="news-item-main"><div class="news-item-tags">${newsKindsBadges(n)}${n.auto ? '<span class="auto-note"><i></i> 自动抓取</span>' : ''}</div><h3><a href="#/article/${esc(n.id)}">${esc(n.title)}</a></h3><p>${esc(cleanText(n.summary, 160))}</p><div class="news-row-src"><span class="src-name">${esc(newsSource(n))}</span><span>·</span><span>${esc(d.time)} CST</span></div></div>
    <div class="news-item-side"><span class="arrow">${icon('arrowUpRight', 16)}</span></div>
  </article>`;
}

function newsSidebarHTML(site, news) {
  const counts = newsCounts();
  const asOf = dateParts(news.asOf);
  return `<div class="news-side-card">
      <div class="feed-status">${icon('refresh', 16)}<div><b>自动更新中 · 每 2 小时</b><span>上次构建 ${esc(asOf.date)} ${esc(asOf.time)} CST<br>下次计划 ${esc(nextUpdateLabel())} CST（可能延迟数分钟）</span></div></div>
      <h3>新闻怎么来的？</h3><p>本站新闻由两种来源组成：编辑人工核验的展前要点，以及自动抓取的电脑科技快讯。${counts.curated} 条精选、${counts.auto} 条自动快讯。自动快讯经筛选与机器翻译，标题与摘要以原始来源为准。</p>
      <div class="side-rule"></div>
      <div class="update-step is-live"><span class="dot">1</span><div><h4>RSS / Atom 抓取</h4><p>${site.feeds.length} 个中英文源：TechPowerUp、Tom's Hardware、IT之家、超能网、ROG 等。</p></div></div>
      <div class="update-step"><span class="dot">2</span><div><h4>关键词 + 去重 + 翻译</h4><p>优先 CES 2027 与 PC 新品；同一事件跨源只保留一条，英文机翻中文。</p></div></div>
      <div class="update-step"><span class="dot">3</span><div><h4>校验并发布</h4><p>若源站失败则保留上次数据；不自动改写产品规格与价格。</p></div></div>
      <div class="side-rule"></div>
      <div class="side-meta"><span>快讯</span><b>${counts.auto} 条</b></div><div class="side-meta" style="margin-top:5px"><span>编辑精选</span><b>${counts.curated} 条</b></div>
      <div class="side-rule"></div>
      <a class="link-arrow link-lime" href="#/about">数据口径与更新机制 ${icon('arrowRight', 13)}</a>
    </div>
    <div class="aside-card">
      <h3>${icon('flag', 15)} 信息状态指南</h3>
      <div class="compat-list">
        <div class="compat-item is-ok">${icon('check', 11)}<span><b>官方：</b>厂商 / CES 正式发布或日程。</span></div>
        <div class="compat-item is-ok">${icon('check', 11)}<span><b>展前发布：</b>厂商已官宣、但未正式上市。</span></div>
        <div class="compat-item is-warn">${icon('alert', 11)}<span><b>报道：</b>可靠媒体引述消息源，厂商未确认。</span></div>
        <div class="compat-item is-bad">${icon('alert', 11)}<span><b>传闻：</b>仅有认证或推测，不能当作发布。</span></div>
        <div class="compat-item">${icon('info', 11)}<span><b>分析：</b>编辑基于公开信息的解读与测算。</span></div>
        <div class="compat-item">${icon('refresh', 11)}<span><b>自动快讯：</b>机器筛选翻译，需回原来源核验。</span></div>
      </div>
    </div>`;
}

function newsResultsHTML(state) {
  const filtered = filteredNews(state);
  if (!filtered.length) {
    return `<div class="news-empty">${icon('search', 22)}<p style="margin-top:8px">没有匹配的新闻。试试清除分类或搜索词。</p><button type="button" class="btn btn--ghost btn--sm" data-news-reset style="margin-top:12px">重置新闻筛选</button></div>`;
  }
  const visible = filtered.slice(0, state.page * 8);
  const first = visible[0];
  const rest = visible.slice(1);
  return `${newsFeatureHTML(first)}${rest.map(newsItemHTML).join('')}
    ${filtered.length > visible.length ? `<div class="load-more"><button type="button" class="btn btn--ghost btn--sm" data-news-more>加载更多（还有 ${filtered.length - visible.length} 条）</button></div>` : `<div class="data-caveat" style="margin-top:18px">${icon('info', 14)}<span>已显示全部 ${filtered.length} 条。快讯会持续追加；更早的内容可刷新后查看。</span></div>`}`;
}

export function renderNews(params) {
  const { site, news } = getData();
  const state = {
    category: NEWS_CATEGORIES.includes(params.cat) ? params.cat : '',
    autoOnly: params.auto === '1',
    q: params.q || '',
    page: 1,
  };
  const asOf = dateParts(news.asOf);
  const html = `${pageHeader({
    crumb: [{ label: '首页', href: '#/' }, { label: '新闻' }],
    kicker: 'NEWSROOM / 新闻',
    title: '快讯会过时，<br><span class="light">线索会留下。</span>',
    desc: 'CES 2027 与电脑有关的发布、前瞻与产业变化。人工核验的要点保证准确；每 2 小时自动更新的快讯保证速度。两种内容明确区分、分别标注。',
    meta: [
      `<span class="meta-chip">${icon('news', 12)} <b>${news.total}</b> 条新闻</span>`,
      `<span class="meta-chip">${icon('refresh', 12)} 自动更新 · 下次计划 ${esc(nextUpdateLabel())} CST</span>`,
      `<span class="meta-chip">${icon('clock', 12)} 构建于 ${esc(asOf.date)} ${esc(asOf.time)} CST</span>`,
      `<span class="meta-chip">${icon('shield', 12)} 快讯不改写产品参数</span>`,
    ],
    side: `<div class="builder-tabs" style="pointer-events:none"><span class="builder-tab"><span class="live-dot live-dot--pulse"></span> LIVE FEED</span></div>`,
  })}
  <div class="container" style="padding-top:26px;padding-bottom:70px">
    <div class="news-toolbar">
      <div class="news-chips" id="newsChips">${newsChipsHTML(state)}</div>
      <div class="local-search" id="newsSearchWrap" style="max-width:290px;flex:1;min-width:210px">${icon('search', 15)}<label class="sr-only" for="newsSearch">搜索新闻</label><input id="newsSearch" type="search" autocomplete="off" placeholder="搜索标题、摘要或来源…" value="${esc(state.q)}"><button type="button" class="clear-input" id="newsSearchClear" aria-label="清空搜索">${icon('x', 13)}</button></div>
    </div>
    <div class="active-filters" id="newsActive"></div>
    <div class="news-layout">
      <div class="news-feed"><div id="newsResults" aria-live="polite">${newsResultsHTML(state)}</div></div>
      <aside class="news-sidebar" id="newsSidebar">${newsSidebarHTML(site, news)}</aside>
    </div>
  </div>`;
  return {
    html,
    after(root) {
      const search = root.querySelector('#newsSearch');
      const searchWrap = root.querySelector('#newsSearchWrap');
      const chips = root.querySelector('#newsChips');
      const active = root.querySelector('#newsActive');
      const results = root.querySelector('#newsResults');
      const paint = () => {
        chips.innerHTML = newsChipsHTML(state);
        results.innerHTML = newsResultsHTML(state);
        searchWrap.classList.toggle('has-value', !!state.q);
        const pills = [];
        if (state.category) pills.push(`<span class="active-filter">${esc(state.category)}<button type="button" data-news-remove="category" aria-label="移除分类筛选">${icon('x', 11)}</button></span>`);
        if (state.autoOnly) pills.push(`<span class="active-filter">自动快讯<button type="button" data-news-remove="auto" aria-label="移除自动快讯筛选">${icon('x', 11)}</button></span>`);
        if (state.q) pills.push(`<span class="active-filter">“${esc(state.q)}”<button type="button" data-news-remove="q" aria-label="移除搜索词">${icon('x', 11)}</button></span>`);
        active.innerHTML = pills.length ? pills.join('') + `<button type="button" class="filter-reset" data-news-reset>清除全部</button>` : '';
        const q = new URLSearchParams();
        if (state.category) q.set('cat', state.category);
        if (state.autoOnly) q.set('auto', '1');
        if (state.q) q.set('q', state.q);
        const qs = q.toString();
        history.replaceState(null, '', `#/news${qs ? '?' + qs : ''}`);
      };
      let t = null;
      search?.addEventListener('input', (e) => {
        const v = e.target.value;
        clearTimeout(t);
        t = setTimeout(() => { state.q = v; state.page = 1; paint(); }, 130);
      });
      search?.addEventListener('keydown', (e) => { if (e.key === 'Escape') { search.value = ''; state.q = ''; state.page = 1; paint(); } });
      root.querySelector('#newsSearchClear')?.addEventListener('click', () => { if (search) { search.value = ''; search.focus(); } state.q = ''; state.page = 1; paint(); });
      root.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t || !root.contains(t)) return;
        if (t.dataset.newsCat != null) { state.category = t.dataset.newsCat || ''; state.page = 1; paint(); }
        else if (t.hasAttribute('data-news-auto')) { state.autoOnly = !state.autoOnly; state.page = 1; paint(); }
        else if (t.dataset.newsRemove) {
          if (t.dataset.newsRemove === 'category') state.category = '';
          if (t.dataset.newsRemove === 'auto') state.autoOnly = false;
          if (t.dataset.newsRemove === 'q') { state.q = ''; if (search) search.value = ''; }
          state.page = 1; paint();
        } else if (t.hasAttribute('data-news-more')) { state.page += 1; paint(); }
        else if (t.hasAttribute('data-news-reset')) {
          state.category = ''; state.autoOnly = false; state.q = ''; state.page = 1;
          if (search) search.value = '';
          paint();
        }
      });
      paint();
      this._timer = t;
    },
    cleanup() { clearTimeout(this._timer); },
  };
}

/* ==========================================================================
   ARTICLE
   ========================================================================== */

const CATEGORY_GLYPH = { 展会: 'EVENT', 芯片: 'SILICON', 显卡: 'GPU', 整机: 'PC', 显示: 'DISPLAY', 存储: 'STORAGE', 产业: 'INDUSTRY' };

const CATEGORY_OUTLOOK = {
  展会: '展会日程只是时间表，真正值得关注的是发布会之后 24–48 小时里的完整规格、定价与上市窗口。本站会把官方信息与快讯分开标注，并用每 2 小时的快讯流追上后续。',
  芯片: '平台发布只是起点，真正影响购买决策的是整机价格、散热、续航与实测性能。对装机用户来说，现有 AM5 / LGA1851 在 2026-12 仍有明确的可选参考件，不必为“下一代”冻结所有需求。',
  显卡: '显卡行情同时受汇率、显存成本与渠道溢价影响。这里出现的是带日期的观察价，不是长期有效的官方建议零售价；下单前请以商品页为准。',
  整机: '展前预热不等于最终配置。CES 2027 开幕后的 24–48 小时通常会补齐价格、SKU 与上市窗口；如果某款产品是购买目标，建议把官方新闻稿与本站产品页一起追踪。',
  显示: '显示器的峰值亮度、刷新率与分区数只是起点，实际体验还取决于调校、抗反射、烧屏保障与接口带宽。参数“首发”与“能买到”之间，通常还隔着几个月。',
  存储: '存储新品的规格好看，不代表立刻值得买。QLC、无 DRAM 与 PCIe 5.0 的组合主打每瓦性能与 OEM 成本，持续写入与随机性能仍要看独立评测。',
  产业: '价格由供需决定，不由单条新闻决定。这里的数字是 2026 年 12 月的观察锚点，不是未来预测；做预算时请给内存与显卡留出波动空间。',
};

function articleBodyHTML(n) {
  const kp = n.keyPoints || [];
  const auto = n.auto;
  const outlook = n.analysis || CATEGORY_OUTLOOK[n.category] || CATEGORY_OUTLOOK.产业;
  let html = '';
  if (auto) {
    html += `<div class="article-disclosure">${icon('refresh', 12)} 本快讯由 GitHub Actions 自动抓取、关键词筛选与机器翻译生成。摘要与标题可能存在翻译偏差，关键信息请以原始来源为准；它不会改动产品库中的人工核验规格。</div>`;
  }
  html += `<p class="lead">${esc(n.summary || '')}</p>`;
  if (n.originalTitle && n.originalTitle !== n.title) {
    html += `<p style="font-size:12px;color:var(--dim)"><strong>原始标题：</strong>${esc(n.originalTitle)}</p>`;
  }
  if (kp.length) {
    html += `<div class="article-keypoints"><h2>${icon('list', 16)} 关键信息</h2><ul>${kp.map((p, i) => `<li><span class="kp-num">${String(i + 1).padStart(2, '0')}</span><span>${esc(p)}</span></li>`).join('')}</ul></div>`;
  }
  html += `<h2>编辑视角</h2><p>${esc(outlook)}</p>`;
  if (!auto) {
    html += `<p>这条信息的状态是<strong>${esc(newsKindInfo(n.kind).label)}</strong>。${n.kind === 'official-preview' ? '厂商已经官宣或预热，但 CES 2027 尚未开幕，最终规格、价格与上市时间仍可能调整。' : n.kind === 'official' ? '它来自官方发布或官方日程，属于已确认信息。' : n.kind === 'reported' ? '它来自可靠媒体的报道或泄露材料，厂商尚未确认。' : n.kind === 'analysis' ? '它是编辑基于公开信息的分析与估算，不是厂商公告。' : '请结合来源与后续官方信息判断。'}</p>`;
  }
  html += `<p>想把这条消息放回全景里看，可以回到<a href="#/products">产品库</a>按分类与品牌筛选，或者直接在<a href="#/build">模拟选装</a>里用 2026-12 的在售参考件核对预算。</p>`;
  return html;
}

export function renderArticle(id) {
  const { news, site } = getData();
  const n = getNews(id);
  if (!n) return renderNotFound('没有找到这篇新闻，可能链接有误，或该条目尚未收录。');
  const sorted = [...news.items].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  const idx = sorted.findIndex((x) => x.id === n.id);
  const newer = idx > 0 ? sorted[idx - 1] : null;
  const older = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null;
  const d = dateParts(n.publishedAt);
  const related = relatedNews(n, 3);
  const products = n.relatedProducts || [];
  const relProducts = products.map((id) => getProduct(id)).filter(Boolean);
  const glyph = CATEGORY_GLYPH[n.category] || 'NEWS';
  const kind = newsKindInfo(n.kind, n.auto);
  const cites = (n.sources || []).map((s) => `<a class="source-link" href="${esc(safeExternal(s.url))}" target="_blank" rel="noopener noreferrer"><span><span class="s-title">${esc(s.title || s.name)}</span><span class="s-meta">${esc(s.name || '')}${s.publishedAt ? ' · ' + esc(s.publishedAt) : ''}</span></span>${icon('arrowUpRight', 12)}</a>`).join('');
  const html = `<div class="container article-page">
    <div class="article-head">
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/">首页</a><span class="sep">/</span><a href="#/news">新闻</a><span class="sep">/</span><a href="#/news?cat=${encodeURIComponent(n.category || '')}">${esc(n.category || '资讯')}</a><span class="sep">/</span><span class="current">正文</span></nav>
      <div class="news-row-tags" style="justify-content:center;margin-top:15px">${newsKindsBadges(n)}${n.featured ? '<span class="badge badge--lime">编辑精选</span>' : ''}</div>
      <h1>${esc(n.title)}</h1>
      <p class="article-dek">${esc(cleanText(n.summary, 180))}</p>
      <div class="article-meta"><span>${esc(d.year)} 年 ${Number(d.month)} 月 ${Number(d.day)} 日 · ${esc(d.time)} CST</span><span class="sep"></span><span>来源 <b>${esc(newsSource(n))}</b></span><span class="sep"></span><span>约 ${readingMinutes((n.summary || '') + (n.keyPoints || []).join(''))} 分钟阅读</span>${n.auto ? '<span class="sep"></span><span>自动快讯</span>' : ''}</div>
    </div>
    <div class="article-banner" aria-hidden="true"><div class="ab-tag"><span class="k">${esc(n.category || 'INTELLIGENCE')} / CES 2027</span><span class="v">${esc(CATEGORY_GLYPH[n.category] || 'FRONTIER')}</span></div><span class="ab-glyph">${esc(glyph)}</span></div>
    <div class="article-layout">
      <article class="article-body">
        ${articleBodyHTML(n)}
        <div class="article-source-box">
          <div><span class="k">ORIGINAL SOURCE${n.sources?.length > 1 ? 'S' : ''}</span><p>${n.auto ? '本快讯的原始报道位于：' : '这条信息的原始来源位于：'}${n.sources?.length ? n.sources.map((s) => esc(s.name)).join('、') : '本站整理'}。${n.auto ? '建议对照英文原文核验。' : '点击右侧按钮查看原文。'}</p></div>
          <div style="display:flex;flex-wrap:wrap;gap:7px">${(n.sources || []).slice(0, 3).map((s, i) => `<a class="btn btn--ghost btn--sm" href="${esc(safeExternal(s.url))}" target="_blank" rel="noopener noreferrer">${i === 0 ? '阅读原文' : '来源 ' + (i + 1)} ${icon('arrowUpRight', 13)}</a>`).join('')}</div>
        </div>
        <div class="article-disclosure">${esc(site.site.independence)} 本文不构成投资或购买建议；展前信息可能变化，价格与规格以厂商最终公告为准。</div>
        <nav class="article-nav" aria-label="上一篇与下一篇">
          ${older ? `<a href="#/article/${esc(older.id)}"><span class="k">← 更早</span><span>${esc(cleanText(older.title, 48))}</span></a>` : '<span></span>'}
          ${newer ? `<a class="next" href="#/article/${esc(newer.id)}"><span class="k">更新 →</span><span>${esc(cleanText(newer.title, 48))}</span></a>` : '<span></span>'}
        </nav>
      </article>
      <aside class="article-aside">
        <div class="aside-card"><h3>${icon('link', 15)} 来源</h3>${cites ? `<div class="source-list">${cites}</div>` : '<p>由本站编辑整理。</p>'}<p style="margin-top:10px;font-size:10px;color:var(--dim)">数据截至 ${esc(site.method?.dataCutoff || '2026-12-26')}。外部链接会在新标签页打开。</p></div>
        ${relProducts.length ? `<div class="aside-card"><h3>${icon('box', 15)} 关联产品</h3><div class="related-mini">${relProducts.map((p) => `<a href="#/product/${esc(p.id)}"><span class="rm-dot"></span><span><strong>${esc(p.name)}</strong><span class="rm-meta">${esc(p.brand)} · ${esc(p.statusLabel)}</span></span></a>`).join('')}</div></div>` : ''}
        ${related.length ? `<div class="aside-card"><h3>${icon('news', 15)} 继续阅读</h3><div class="related-mini">${related.map((r) => `<a href="#/article/${esc(r.id)}"><span class="rm-dot"></span><span><strong>${esc(r.title)}</strong><span class="rm-meta">${esc(dateShort(r.publishedAt))} · ${esc(newsSource(r))}</span></span></a>`).join('')}</div></div>` : ''}
        <div class="aside-card"><h3>${icon('sparkles', 15)} 对这条新闻有疑问？</h3><p>让前沿助手基于本站资料解释来龙去脉，或把它和其他产品放在一起比较。</p><button type="button" class="btn btn--blue btn--wide btn--sm" data-ask="请解释这条新闻的要点和影响：${esc(n.title)}" style="margin-top:11px">${icon('message', 14)} 问前沿助手</button></div>
      </aside>
    </div>
  </div>`;
  return { html, after() {}, cleanup() {} };
}

/* ==========================================================================
   ABOUT
   ========================================================================== */

export function renderAbout() {
  const { site, products, news, parts } = getData();
  const counts = newsCounts();
  const ev = site.event;
  const agenda = ev.agenda || [];
  const faq = site.faq || [];
  const formula = parts.formula || {};
  const statusDefs = [
    { k: '官方发布', v: '厂商或 CES 官方已正式发布，或为已上市平台在 CES 的展示/议程。', c: 'badge--lime' },
    { k: '官方预热', v: '厂商已公告、预热或展前发布，但尚未在 CES 2027 正式发布 / 上市；规格与价格可能不完整。', c: 'badge--blue' },
    { k: '媒体报道', v: '可靠媒体引述消息源或泄露材料，厂商未确认。', c: 'badge--orange' },
    { k: '传闻', v: '仅有认证、商品页或推测线索，不能当作发布。', c: 'badge--red' },
  ];
  const html = `${pageHeader({
    crumb: [{ label: '首页', href: '#/' }, { label: '方法与来源' }],
    kicker: 'METHODOLOGY / 方法与来源',
    title: '把“不确定”，<br><span class="light">也写清楚。</span>',
    desc: '一份展前情报的可信度，不取决于它说得多确定，而取决于它是否愿意区分“已确认”“预计”“传闻”，以及是否为每一个数字留下回到来源的路。',
    meta: [
      `<span class="meta-chip">${icon('clock', 12)} 数据截至 <b>2026-12-26</b></span>`,
      `<span class="meta-chip">${icon('grid', 12)} ${products.total} 项产品 / 平台</span>`,
      `<span class="meta-chip">${icon('news', 12)} ${news.total} 条新闻</span>`,
      `<span class="meta-chip">${icon('sliders', 12)} ${Object.values(parts.parts).flat().length} 个选装参考件</span>`,
    ],
  })}
  <div class="container" style="padding-top:36px;padding-bottom:72px">
    <div class="prose-layout">
      <nav class="prose-nav" aria-label="本页目录">
        <a href="#/about" data-scroll-to="about-project">项目是什么</a>
        <a href="#/about" data-scroll-to="about-status">四种信息状态</a>
        <a href="#/about" data-scroll-to="about-price">价格口径</a>
        <a href="#/about" data-scroll-to="about-perf">性能与兼容估算</a>
        <a href="#/about" data-scroll-to="about-update">每 2 小时如何更新</a>
        <a href="#/about" data-scroll-to="about-ai">AI 如何工作</a>
        <a href="#/about" data-scroll-to="about-agenda">展前日历</a>
        <a href="#/about" data-scroll-to="about-sources">来源目录</a>
        <a href="#/about" data-scroll-to="about-faq">常见问题</a>
      </nav>
      <div class="prose">
        <section class="prose-block" id="about-project">
          <div class="eyebrow">01 / PROJECT</div><h2 style="margin-top:12px">这是什么</h2>
          <p>「CES 2027 · 计算前沿」是一个面向中文读者的独立展前情报站，只关注与个人计算有关的部分：AI 笔记本、游戏本、迷你主机、芯片平台、显示器与存储。它把截至 2026-12-26 可核实的官方发布、官方预热与可靠报道汇编成产品库，并用每 2 小时更新的新闻流追踪后续。</p>
          <p>它同时是一个可以“动手”的站点：模拟选装让你从在售参考件组装一台能用的电脑，实时看到 CNY 估算价、兼容校验与性能估算；前沿助手则基于本站资料回答问题，并明确说出哪些内容没有收录。</p>
          <div class="about-hero-stats"><div class="about-hero-stat"><b>${products.total}</b><span>项产品 / 平台线索，${products.brands.length} 个品牌</span></div><div class="about-hero-stat"><b>${counts.curated}<span style="font-size:14px;color:var(--dim)"> + ${counts.auto}</span></b><span>条人工精选 + 自动快讯</span></div><div class="about-hero-stat"><b>${site.feeds.length}</b><span>个公开 RSS / Atom 自动信源</span></div></div>
          <p style="margin-top:20px">${esc(site.site.independence)} 设计语言参考了消费电子与 AI 产品的暗色编辑风格，但所有界面、概念插画与文字均为本项目原创；不构成官方产品图或合作背书。</p>
        </section>
        <section class="prose-block" id="about-status">
          <div class="eyebrow">02 / STATUS</div><h2 style="margin-top:12px">四种信息状态，严格分开</h2>
          <div class="method-grid">${statusDefs.map((s, i) => `<div class="method-card"><div class="num">0${i + 1}</div><h4><span class="badge ${s.c}">${esc(s.k)}</span></h4><p>${esc(s.v)}</p></div>`).join('')}</div>
          <p>产品页与新闻页都显示状态。标为“官方预热”的产品可能尚未公布完整 SKU 或价格；标为“报道 / 传闻”的条目未经厂商确认，不能视为 CES 2027 的正式发布。我们对不确定条目保留置信度与口径提醒，并在后续官方信息出现时更新状态。</p>
          <p>截至 2026-12-26，CES 2027 尚未开幕。Acer 与 MSI 的整机信息暂无可靠一手来源，因此未收录；MSI 的 Z990 等主板预热收录在组件与平台线索中。</p>
        </section>
        <section class="prose-block" id="about-price">
          <div class="eyebrow">03 / PRICE</div><h2 style="margin-top:12px">价格：不把估算写成官方价</h2>
          <p>整机与平台：只录入有来源支撑的价格。截至 2026-12-26，本站收录的 CES 2027 整机绝大多数没有公布官方人民币价格，因此显示“待公布”。有海外参考价时仅在口径中保留（如 HP ElitePad G2i 13 的 US$2,719 起），<strong>不做汇率换算，也不冒充实售国行价</strong>。</p>
          <p>选装参考件：${esc(parts.priceDisclaimer)} ${esc(parts.priceMethod)}</p>
          <ul>
            <li><strong>价格锚点：</strong>CPU、GPU、内存、SSD 等均来自 2026-12 公开页面与媒体行情；标有价格置信度与波动区间。</li>
            <li><strong>为什么内存这么贵：</strong>2026 年 DRAM 合约价与 AI 服务器需求推高内存价格，32GB DDR5-6000 套装从年初约 480 元涨到 12 月约 2,900 元级别；本站参考锚点为 ¥3,299。</li>
            <li><strong>不含项目：</strong>运费、装机服务、操作系统、延保与地区差异。</li>
          </ul>
          <p>详见<a href="#/news/dram-price-crisis">内存行情分析</a>与<a href="#/news/gpu-price-divergence">显卡行情分析</a>。</p>
        </section>
        <section class="prose-block" id="about-perf">
          <div class="eyebrow">04 / PERFORMANCE & FIT</div><h2 style="margin-top:12px">性能与兼容：解释得通，比数字好看更重要</h2>
          <p><strong>整机：</strong>本站不生产跑分。产品页只引用厂商或来源公布的口径（如 NPU 70 TOPS、4K 360Hz、顺序读取 10.3GB/s），并明确标注“非本站实测”。厂商 TOPS 定义不同，不能直接横比。</p>
          <p><strong>模拟选装：</strong>${esc(formula.gamingIndex || '')} ${esc(formula.creationIndex || '')} ${esc(formula.fps || '')} ${esc(formula.disclaimer || '')}</p>
          <ul>
            <li>${esc(formula.peakPower || '')}</li>
            <li>${esc(formula.psu || '')}</li>
            <li>${esc(formula.prices || '')}</li>
          </ul>
          <p><strong>兼容校验：</strong>${(parts.compatibilityRules || []).slice(0, 5).map((r) => esc(r)).join('；')}。未自动校验项包括 BIOS 版本、背线空间、显卡越肩 / 厚度、电源线长与 CPU EPS 数量、扣具最终兼容列表；下单前请按具体商品页复核。</p>
          <details class="compat-details" open><summary>查看全部 ${parts.compatibilityRules?.length || 0} 条兼容规则</summary><div class="compat-list" style="margin-top:10px">${(parts.compatibilityRules || []).map((r) => `<div class="compat-item is-ok">${icon('check', 12)}<span>${esc(r)}</span></div>`).join('')}</div></details>
        </section>
        <section class="prose-block" id="about-update">
          <div class="eyebrow">05 / UPDATE</div><h2 style="margin-top:12px">每 2 小时，快讯如何更新</h2>
          <p>站点是纯静态的，部署在 GitHub Pages，没有需要常驻的服务器，也没有客户端追踪脚本。更新由仓库里的 GitHub Actions 完成：</p>
          <ul>
            <li><strong>计划：</strong><code>${esc(site.update.cron)}</code>（UTC，${esc(site.update.beijing)}）。GitHub 的 schedule 为最佳努力触发，可能延迟数分钟。</li>
            <li><strong>抓取：</strong>${site.feeds.length} 个公开 RSS / Atom 来源：${site.feeds.map((f) => esc(f.name)).join('、')}。</li>
            <li><strong>处理：</strong>仅保留电脑与 CES 2027 相关条目；按链接 / 标题跨源去重；英文标题与摘要机器翻译为中文；为快讯匹配相关产品；每轮最多追加少量新条目，保留历史。</li>
            <li><strong>失败保护：</strong>来源超时、限流或解析失败时跳过该来源；若本轮无有效新内容则保留上一次成功的数据，不清空新闻。自动快讯不会修改产品库中的人工核验规格与价格。</li>
            <li><strong>构建：</strong>数据校验通过后提交到主分支并部署 Pages；构建时间显示在页脚与新闻页。</li>
          </ul>
          <p>产品库的规格与价格属于人工核验内容，更新节奏取决于官方信息，不随快讯自动改写。相关快讯会自动挂到产品页，因此产品页的“相关快讯”也每 2 小时刷新。</p>
          <p><a href="${esc(site.update.workflowUrl)}" target="_blank" rel="noopener noreferrer">查看 GitHub Actions 运行记录 ↗</a> · <a href="${esc(site.site.github)}" target="_blank" rel="noopener noreferrer">查看站点源码 ↗</a></p>
        </section>
        <section class="prose-block" id="about-ai">
          <div class="eyebrow">06 / AI</div><h2 style="margin-top:12px">前沿助手如何工作</h2>
          <p>${esc(site.ai.intro)}</p>
          <ul>${(site.ai.architecture || []).map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
          <p><strong>隐私：</strong>${esc(site.ai.privacy)}</p>
          <p><strong>如何开启在线：</strong>打开右下角「问 AI」→ 底部「联网增强」→ 可选地点右上角齿轮填入自己的 DeepSeek API Key 与模型名（仅保存在当前浏览器会话的 <code>sessionStorage</code>）。未填 Key 时会尝试免费备用模型；任何在线失败都会自动回退到本地检索，而不是给出空回答。</p>
          <p><strong>局限：</strong>${esc(site.ai.limits)}</p>
          <button type="button" class="btn btn--blue btn--sm" data-ask="你能做什么？">${icon('sparkles', 14)} 直接问问前沿助手</button>
        </section>
        <section class="prose-block" id="about-agenda">
          <div class="eyebrow">07 / AGENDA</div><h2 style="margin-top:12px">CES 2027 展前日历</h2>
          <p>${esc(ev.start)} 至 ${esc(ev.end)}，${esc(ev.city)}；媒体日 ${(ev.mediaDays || []).map((d) => esc(d)).join('、')}。以下为截至资料截止日已确认或官方页面列出的主要安排（当地时间 PT）：</p>
          <div class="agenda-list">${agenda.map((a) => `<div class="agenda-row"><div class="agenda-time"><b>${esc(a.date)}</b><span>${esc(a.time || '')}</span></div><div class="agenda-main"><strong>${esc(a.event)}</strong>${a.location ? `<span>${esc(a.location)}</span>` : ''}${a.note ? `<p>${esc(a.note)}</p>` : ''}</div></div>`).join('')}</div>
          <p>官方日程可能调整，以 <a href="${esc(ev.officialUrl)}" target="_blank" rel="noopener noreferrer">ces.tech ↗</a> 为准。NVIDIA 未列入 CES 官方 Keynote 名单，以展区与议程为主；其是否举行新品发布会未确认。</p>
        </section>
        <section class="prose-block" id="about-sources">
          <div class="eyebrow">08 / SOURCES</div><h2 style="margin-top:12px">来源目录</h2>
          <p>以下为本项目主要引用的一手来源与一级媒体。每个产品页和文章页都附有该条目具体引用的来源链接与发布日期。</p>
          <div class="source-directory">${site.sources.map((s) => `<a href="${esc(safeExternal(s.url))}" target="_blank" rel="noopener noreferrer"><span>${esc(s.name)}<br><span style="color:var(--dim);font-size:9.5px;font-family:var(--font-mono);font-weight:400">${esc(s.note)}</span></span>${icon('arrowUpRight', 13)}</a>`).join('')}</div>
          <h3>自动更新信源</h3>
          <div class="source-directory">${site.feeds.map((f) => `<a href="${esc(safeExternal(f.siteUrl || f.url))}" target="_blank" rel="noopener noreferrer"><span>${esc(f.name)}<br><span style="color:var(--dim);font-size:9.5px;font-family:var(--font-mono);font-weight:400">${esc(f.language)} · RSS/Atom 自动抓取</span></span>${icon('arrowUpRight', 13)}</a>`).join('')}</div>
        </section>
        <section class="prose-block" id="about-faq">
          <div class="eyebrow">09 / FAQ</div><h2 style="margin-top:12px">常见问题</h2>
          <div class="faq">${faq.map((f, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
        </section>
        <section class="prose-block" id="about-art">
          <div class="eyebrow">10 / ART</div><h2 style="margin-top:12px">概念插画与商标</h2>
          <p>本站所有产品示意图均为编辑概念插画，用来表达产品类别、设计取向与规格特征，<strong>不是厂商官方产品图</strong>，不保证与最终外观一致。CES® 是 Consumer Technology Association 的注册商标；其他品牌与产品名称归各自权利人所有。</p>
          <p>如发现事实错误、来源缺失或图片/商标使用问题，欢迎通过 GitHub 仓库的 Issues 反馈。我们会核对并修正，而不是隐藏来源。</p>
        </section>
      </div>
    </div>
  </div>`;
  return {
    html,
    after(root) {
      root.addEventListener('click', (e) => {
        const a = e.target.closest('[data-scroll-to]');
        if (!a) return;
        e.preventDefault();
        const el = document.getElementById(a.dataset.scrollTo);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    cleanup() {},
  };
}

/* ==========================================================================
   NOT FOUND
   ========================================================================== */

export function renderNotFound(msg = '这个地址没有对应的内容。可能是链接有误，或页面已经移动。') {
  return {
    html: `<div class="container" style="padding-top:70px;padding-bottom:90px"><div class="empty-state" style="padding:80px 24px"><div class="empty-icon">${icon('search', 22)}</div><div class="eyebrow" style="justify-content:center;margin-bottom:10px">404 / SIGNAL LOST</div><h3 style="font-size:30px">这条信号丢失了。</h3><p>${esc(msg)}</p><div style="display:flex;justify-content:center;gap:9px;flex-wrap:wrap"><a class="btn btn--primary" href="#/">回到首页</a><a class="btn btn--ghost" href="#/products">浏览产品</a><a class="btn btn--ghost" href="#/news">查看新闻</a></div></div></div>`,
    after() {}, cleanup() {},
  };
}
