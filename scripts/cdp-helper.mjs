/* Minimal Chrome DevTools Protocol client for local QA (Node 24 WebSocket). */
export async function connect(port = 9222) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = targets.find((t) => t.type === 'page');
  if (!target) throw new Error('No page target');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let seq = 0;
  const pending = new Map();
  const listeners = new Map();
  const consoleMessages = [];
  const exceptions = [];
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      consoleMessages.push({ type: msg.params.type, text: msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ') });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      exceptions.push(d.exception?.description || d.text || 'exception');
    }
    if (msg.method === 'Log.entryAdded') {
      consoleMessages.push({ type: msg.params.entry.level, text: msg.params.entry.text });
    }
    for (const fn of listeners.get(msg.method) || []) fn(msg.params);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const once = (method) => new Promise((resolve) => {
    const fn = (p) => { listeners.set(method, (listeners.get(method) || []).filter((x) => x !== fn)); resolve(p); };
    listeners.set(method, [...(listeners.get(method) || []), fn]);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

  async function evaluate(expression, { awaitPromise = true } = {}) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (res.exceptionDetails) {
      throw new Error('evaluate failed: ' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
    }
    return res.result?.value;
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(expression, timeout = 10000, interval = 120) {
    if (/^[.#\[]/.test(String(expression).trim())) expression = `!!document.querySelector(${JSON.stringify(expression)})`;
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try { if (await evaluate(expression)) return true; } catch {}
      await sleep(interval);
    }
    throw new Error('waitFor timeout: ' + expression.slice(0, 140));
  }
  async function goto(url, waitExpr = 'document.querySelector("#viewRoot")') {
    await send('Page.navigate', { url });
    await sleep(500);
    await waitFor(waitExpr, 12000);
    await sleep(700);
  }
  async function screenshot(path, { fullPage = false, width = 1440, height = 1000 } = {}) {
    if (!fullPage) {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      await (await import('node:fs/promises')).writeFile(path, Buffer.from(r.data, 'base64'));
      return;
    }
    const metrics = await send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize;
    const r = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Math.min(width, Math.ceil(size.width)), height: Math.min(12000, Math.ceil(size.height)), scale: 1 },
    });
    await (await import('node:fs/promises')).writeFile(path, Buffer.from(r.data, 'base64'));
  }
  async function setViewport(width, height, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await sleep(250);
  }
  async function click(selector) {
    const ok = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return false; e.click(); return true; })()`);
    if (!ok) throw new Error('click: not found ' + selector);
    await sleep(280);
  }
  async function type(selector, value, { input = true, enter = false } = {}) {
    const ok = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return false; e.focus(); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); ${enter ? "e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));" : ''} return true; })()`);
    if (!ok) throw new Error('type: not found ' + selector);
    await sleep(300);
  }
  function clearErrors() { consoleMessages.length = 0; exceptions.length = 0; }
  return { send, once, evaluate, sleep, waitFor, goto, screenshot, setViewport, click, type, consoleMessages, exceptions, clearErrors, close: () => ws.close() };
}
