// Alertas agrupados no Início (dados fictícios). Uso: node test/alertas.js [imagem.png] (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }), er = [];
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForFunction(() => document.querySelector('#dash-alerts'));
    // Unidade 2: 400 sem NF Prefeitura e sem previsão (800 alertas) + 3 vencidas (críticas). Unidade 10: 5 sem previsão.
    await p.evaluate(async () => {
      const h = U.today(), base = { competencia: U.ymOf(h), nfInterna: '123', valorNfInterna: 100, nfPrefeitura: '555', convenioTexto: 'Convênio Fictício' };
      await Data.saveMany('unidades', [{ id: 'u2', nome: 'Unidade 2', ativo: true }, { id: 'u10', nome: 'Unidade 10', ativo: true }]);
      const R = [];
      for (let i = 0; i < 400; i++) R.push({ ...base, chave: 'a' + i, remessa: 'A' + i, unidadeId: 'u2', nfPrefeitura: '' });
      for (let i = 0; i < 3; i++) R.push({ ...base, chave: 'v' + i, remessa: 'V' + i, unidadeId: 'u2', previsaoPagamento: U.addDays(h, -10) });
      for (let i = 0; i < 5; i++) R.push({ ...base, chave: 'b' + i, remessa: 'B' + i, unidadeId: 'u10' });
      await Data.saveMany('remessas', R); Router.render(); App.refreshChrome();
    });
    const grupo = t => p.locator('.al-tg', { hasText: t }), n = s => p.locator(s).count();
    const conta = () => p.evaluate(() => { const l = Alerts.compute().filter(a => !a.ciente), G = Alerts.agrupar(l); return { total: l.length, crit: l.filter(a => a.prioridade === 'critico').length, soma: [...G.criticos, ...G.demais].flatMap(u => u.tipos).reduce((s, t) => s + t.itens.length, 0) }; });
    const c0 = await conta();
    ok(c0.total > 800 && c0.soma === c0.total && c0.crit === 3, `todos os alertas entram em um grupo, uma vez só (${c0.total})`);
    ok(await n('.alert') === 0 && await n('.al-tg[aria-expanded=true]') === 0, 'grupos começam fechados');
    ok((await p.locator('.al-sec').first().textContent()).includes('Críticos (3)'), 'críticos no topo, com contagem');
    const nomes = await p.locator('.al-g.u .al-tg > span:first-of-type').allTextContents();
    ok(nomes.indexOf('Unidade 2') > 0 && nomes.indexOf('Unidade 2') < nomes.indexOf('Unidade 10'), 'unidades em ordem: ' + nomes.join(' | '));
    await grupo('Unidade 2 ·').click();
    ok(await n('.alert.p-critico') === 3 && await n('[data-ciente-grupo]') === 0, 'crítico abre e não tem «ciente» no grupo');
    await p.locator('.alert.p-critico [data-ciente]').first().click(); await p.waitForFunction(() => document.querySelectorAll('.alert.p-critico').length === 2);
    ok((await conta()).crit === 2, 'crítico marcado um a um');
    await grupo(/^Unidade 2\d*$/).click(); await grupo('NF Prefeitura não informada').click();
    ok(await n('.alert.p-atencao') === 50, 'mostra 50 por vez'); await p.click('[data-mais]'); ok(await n('.alert.p-atencao') === 100, '«Mostrar mais» traz mais 50');
    if (process.argv[2]) await p.locator('.grid-2 > .card').nth(1).screenshot({ path: process.argv[2] });
    await p.click('[data-ciente-grupo]'); await p.locator('.modal-f .btn', { hasText: 'Cancelar' }).click(); ok((await conta()).total === c0.total - 1, 'cancelar não marca nada');
    await p.click('[data-ciente-grupo]'); ok((await p.textContent('.modal-b')).includes('400 alertas'), 'confirmação mostra a quantidade');
    await p.locator('.modal-f .btn-primary').click(); await p.waitForSelector('.toast-ok');
    const c1 = await conta(); ok(c1.total === c0.total - 401 && c1.crit === 2, 'marca os 400 do grupo e mantém os críticos');
    await p.reload(); await p.waitForFunction(() => document.querySelector('.al-tg')); ok((await conta()).total === c1.total, 'continua marcado ao reabrir');
    await p.evaluate(async () => { await Data.saveMany('remessas', [{ ...Data.get('remessas', 'a0'), chave: 'novo', remessa: 'NOVA' }]); Router.render(); });
    ok((await conta()).total === c1.total + 2, 'alerta novo aparece normalmente');
    await p.check('#al-cientes'); await grupo(/^Unidade 2\d/).click(); ok((await grupo('NF Prefeitura não informada').textContent()).includes('400 cientes'), '«mostrar cientes» traz os marcados no grupo');
    await grupo('NF Prefeitura não informada').click(); await p.locator('.alert.ciente [data-ciente]').first().click(); await p.waitForTimeout(200);
    ok((await conta()).total === c1.total + 3, 'dá para desmarcar um a um');
    await p.locator('.alert.in .body').first().click(); ok(await n('.modal') === 1, 'clicar no alerta abre a remessa');
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
