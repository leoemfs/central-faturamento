// Instalação e abertura sem internet. Uso: node test/pwa.js (precisa do Playwright com Chromium)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'); const { chromium } = require('playwright');
const raiz = path.join(__dirname, '..'), base = '/central-faturamento/'; let trocar = false, falhas = 0;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
const srv = http.createServer((q, r) => {
  const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(base, '') || 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let d = fs.readFileSync(f); if (trocar && f.endsWith('index.html')) d = d.toString().replace(/APP_VERSION = '[^']+'/, "APP_VERSION = '9.9.9'");
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(d);
});
srv.listen(0, async () => {
  const url = `http://localhost:${srv.address().port}${base}`, b = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'pwa-')));
  try {
    const p = b.pages()[0], er = []; p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.waitForTimeout(500);
    const s = await b.newCDPSession(p), m = await s.send('Page.getAppManifest'), i = await s.send('Page.getInstallabilityErrors');
    ok(m.url.endsWith('manifest.webmanifest') && !m.errors.length, 'dados de instalação válidos');
    const pend = i.installabilityErrors.map(x => x.errorId).filter(x => x !== 'in-incognito'); ok(!pend.length, 'navegador aceita instalar ' + pend);
    ok(await p.evaluate(async () => { location.hash = '#/configuracoes/geral'; await new Promise(r => setTimeout(r, 200)); const b = document.getElementById('btn-instalar'); const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.pediu = 1; }; window.dispatchEvent(e); const v = !b.hidden; b.click(); return v && window.pediu === 1; }), 'botão «Instalar aplicativo» aparece e abre o pedido');
    await p.evaluate(() => Data.save('unidades', { id: 'u1', nome: 'Unidade Fictícia', ativo: true }));
    trocar = true; await p.reload(); await p.waitForTimeout(500); ok((await p.textContent('#brand-versao')).includes('9.9.9'), 'versão nova entra logo ao recarregar');
    await new Promise(r => { srv.close(r); srv.closeAllConnections(); });
    const er0 = er.length; await p.goto(url + '#/convenios'); await p.reload(); await p.waitForTimeout(700);
    ok((await p.textContent('#page-title')) === 'Convênios' && await p.evaluate(() => Data.count('unidades') === 1), 'abre sem internet, com os dados');
    ok(!er0, 'sem erros no site ' + er.slice(0, er0));
    const q = await b.newPage(), e2 = []; q.on('pageerror', e => e2.push(e.message)); q.on('console', m => m.type() === 'error' && e2.push(m.text()));
    await q.goto('file://' + path.join(raiz, 'index.html') + '#/configuracoes/geral'); await q.waitForTimeout(500);
    ok(!e2.length && await q.isHidden('#btn-instalar'), 'arquivo local continua abrindo, sem o botão ' + e2);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); srv.close(); process.exit(falhas ? 1 : 0); }
});
