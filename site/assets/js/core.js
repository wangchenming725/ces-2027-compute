/* Core helpers: icons, escaping, formatting, storage, small UI utilities. */

const ICON_PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
  bookmarkCheck: '<path d="M6 4h12v17l-6-4-6 4V4Z"/><path d="m9 9 2 2 4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
  sparkles: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15ZM5 3l.6 1.6L7 5l-1.4.4L5 7l-.6-1.6L3 5l1.4-.4L5 3Z"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 9-12h-7l1-8Z"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  message: '<path d="M21 12a8.4 8.4 0 0 1-8.6 8.2 9.3 9.3 0 0 1-3.5-.7L4 21l1.4-4.2A7.9 7.9 0 0 1 3.6 12 8.4 8.4 0 0 1 12.2 3.8 8.4 8.4 0 0 1 21 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2A5 5 0 0 0 12 4l-1 1M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1-1"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M12 11 6.6 17.4M12 11l5.4 6.4"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  motherboard: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="6" height="6" rx="1"/><path d="M16 8h2M16 12h2M7 17h10"/>',
  gpu: '<rect x="2" y="4" width="20" height="14" rx="2"/><circle cx="7.5" cy="11" r="2.5"/><circle cx="16.5" cy="11" r="2.5"/><path d="M6 21v-3M18 21v-3"/>',
  memory: '<rect x="2" y="7" width="20" height="10" rx="1.5"/><path d="M6 9v6M10 9v6M14 9v6M18 9v6M5 17v2M9 17v2M15 17v2M19 17v2"/>',
  ssd: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/><circle cx="16" cy="17" r=".7" fill="currentColor"/>',
  cooler: '<rect x="5" y="5" width="14" height="14" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8M6 2v3M18 2v3M6 19v3M18 19v3"/>',
  case: '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><circle cx="12" cy="8" r="2"/><path d="M9 13h6M9 17h4"/>',
  psu: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 9h3M14 12h3M14 15h3"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10M4 12h4M12 12h8"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="10" cy="12" r="2"/>',
  ticket: '<path d="M4 7a2 2 0 0 0 0 4v2a2 2 0 0 0 0 4v2h16v-2a2 2 0 0 0 0-4v-2a2 2 0 0 0 0-4V5H4v2Z"/><path d="M14 7v10"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 14h2"/>',
  circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  circleAlert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  news: '<path d="M4 5h13a1 1 0 0 1 1 1v13H5a1 1 0 0 1-1-1V5ZM18 9h2v8a2 2 0 0 1-2 2M8 9h6M8 13h6M8 17h4"/>',
  box: '<path d="m21 8-9-5-9 5 9 5 9-5ZM3 8v8l9 5 9-5V8M12 13v8"/>',
};

export function icon(name, size = 16, cls = '') {
  const p = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const esc = escapeHtml;

export function safeExternal(url) {
  if (typeof url !== 'string') return '#';
  try {
    const u = new URL(url, location.href);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
  } catch {}
  return '#';
}

export function isSafeLocal(href) {
  return typeof href === 'string' && /^#\/(product|article|news|products|build|about|ask)?/.test(href);
}

const STATUS_MAP = {
  official: { label: '官方发布', cls: 'official', badge: 'badge--lime' },
  'official-preview': { label: '官方预热', cls: 'official-preview', badge: 'badge--blue' },
  reported: { label: '媒体报道', cls: 'reported', badge: 'badge--orange' },
  rumor: { label: '传闻', cls: 'rumor', badge: 'badge--red' },
};

export function statusInfo(status) {
  return STATUS_MAP[status] || { label: '待核实', cls: 'reported', badge: 'badge--muted' };
}

export const NEWS_KIND = {
  official: { label: '官方', cls: 'badge--lime' },
  'official-preview': { label: '展前发布', cls: 'badge--blue' },
  reported: { label: '报道', cls: 'badge--orange' },
  rumor: { label: '传闻', cls: 'badge--red' },
  analysis: { label: '分析', cls: 'badge--muted' },
  flash: { label: '自动快讯', cls: 'badge--blue' },
};

export function newsKindInfo(kind, auto = false) {
  if (auto) return { label: '自动快讯', cls: 'badge--blue' };
  return NEWS_KIND[kind] || { label: '资讯', cls: 'badge--muted' };
}

export const NEWS_CATEGORIES = ['展会', '芯片', '显卡', '整机', '显示', '存储', '产业'];

export function formatCny(value, { decimals } = {}) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  const d = decimals ?? (Number.isInteger(n) ? 0 : 2);
  return '¥' + new Intl.NumberFormat('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 2) }).format(n);
}

export function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('zh-CN').format(Number(value));
}

export const CST_TZ = 'Asia/Shanghai';

export function dateParts(iso) {
  const d = new Date(iso || Date.now());
  if (Number.isNaN(d.getTime())) return { day: '--', month: '—', year: '', date: '--', time: '' };
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: CST_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const time = new Intl.DateTimeFormat('zh-CN', { timeZone: CST_TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  const monthEn = new Intl.DateTimeFormat('en-US', { timeZone: CST_TZ, month: 'short' }).format(d).toUpperCase();
  return { day, month, year, date: `${year}.${month}.${day}`, time, monthEn, iso: d.toISOString() };
}

export function dateLong(iso) {
  const p = dateParts(iso);
  return `${p.year} 年 ${Number(p.month)} 月 ${Number(p.day)} 日`;
}

export function dateShort(iso) {
  const p = dateParts(iso);
  return `${Number(p.month)} 月 ${Number(p.day)} 日`;
}

export function relativeTime(iso) {
  const d = new Date(iso).getTime();
  if (!Number.isFinite(d)) return '';
  const diff = Date.now() - d;
  if (diff < 0) return '即将';
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} 小时前`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days} 天前`;
  return dateShort(iso);
}

export function nextUpdateAt(now = Date.now()) {
  const d = new Date(now);
  // Cron: 23 */2 * * * (UTC) → at odd UTC hours, minute 23.
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  for (let add = 0; add <= 2; add++) {
    const base = new Date(Date.UTC(y, m, day + add, 0, 23, 0));
    for (const hour of [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23]) {
      const t = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hour, 23, 0));
      if (t.getTime() > now + 5000) return t;
    }
  }
  return new Date(now + 2 * 3600 * 1000);
}

export function nextUpdateLabel(now = Date.now()) {
  const d = nextUpdateAt(now);
  const time = new Intl.DateTimeFormat('zh-CN', { timeZone: CST_TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  const day = new Intl.DateTimeFormat('zh-CN', { timeZone: CST_TZ, month: '2-digit', day: '2-digit' }).format(d);
  return `${day} ${time}`;
}

export function debounce(fn, wait = 120) {
  let t;
  const wrapped = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(t);
  return wrapped;
}

export function loadLocal(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
}

export async function copyText(text, okMessage = '已复制到剪贴板') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(okMessage);
    return true;
  } catch {
    toast('复制失败，请手动选择文本');
    return false;
  }
}

export function readingMinutes(text) {
  const len = String(text || '').replace(/\s+/g, '').length;
  return Math.max(1, Math.round(len / 360));
}

export function uniqueBy(arr, key) {
  const seen = new Set();
  return arr.filter((x) => {
    const k = typeof key === 'function' ? key(x) : x[key];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'auto' });
}
