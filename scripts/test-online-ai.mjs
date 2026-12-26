import { connect } from './cdp-helper.mjs';
const BASE = 'https://wangchenming725.github.io/ces-2027-compute/';
const c = await connect();
try {
  await c.goto(BASE, '.hero');
  await c.click('#chatFab');
  await c.waitFor('document.getElementById("chatPanel").classList.contains("is-open")');
  await c.waitFor('document.querySelectorAll("#chatMessages .msg--bot").length >= 1');
  await c.click('#chatSettingsBtn');
  const settingsOpen = await c.evaluate(`!document.getElementById('chatSettings').hidden`);
  console.log('settings panel opens:', settingsOpen);
  await c.click('#chatSettingsClose');
  const before = await c.evaluate(`document.querySelectorAll('#chatMessages .msg--bot').length`);
  await c.evaluate(`(() => { const el = document.getElementById('chatOnline'); el.checked = true; el.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  console.log('online toggle label:', await c.evaluate(`document.getElementById('chatModeLabel').innerText`));
  await c.type('#chatInput', 'CES 2027 与电脑有关的发布，最值得关注的三个看点是什么？');
  await c.evaluate(`document.getElementById('chatForm').requestSubmit()`);
  await c.waitFor(`document.querySelectorAll('#chatMessages .msg--bot').length > ${before}`, 45000);
  await c.waitFor(`!document.getElementById('chatSend').disabled`, 45000);
  await c.sleep(500);
  const r = await c.evaluate(`({tag: [...document.querySelectorAll('#chatMessages .msg--bot .msg-status')].pop().innerText, last: [...document.querySelectorAll('#chatMessages .msg--bot .msg-bubble')].pop().innerText.slice(0,480), msgs: document.querySelectorAll('#chatMessages .msg').length})`);
  console.log(JSON.stringify(r, null, 2));
  console.log('console errors', c.consoleMessages.filter((m) => ['error', 'assert'].includes(m.type)).length, 'exceptions', c.exceptions.length);
} catch (e) {
  console.log('ONLINE AI TEST ERROR', e.message || e);
  console.log('console', c.consoleMessages.slice(-5));
  console.log('exceptions', c.exceptions.slice(-3));
  process.exitCode = 1;
} finally { c.close(); }
