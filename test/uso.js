// Rapidez, lista de remessas e janelas (dados fictícios). Uso: node test/uso.js (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }), er = [];
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    await p.evaluate(async () => {
      const h = U.today(), ym = U.ymOf(h);
      await Config.set({ operador: 'Operador Exemplo' }, { audit: false });
      await Data.saveMany('unidades', [1, 2].map(i => ({ id: 'u' + i, nome: 'Unidade ' + i, codigo: '' + i, ativo: true })));
      await Data.saveMany('convenios', [1, 2, 10].map(i => ({ id: 'c' + i, nome: 'Convênio ' + i, ativo: true })));
      await Data.saveMany('remessas', Array.from({ length: 8000 }, (_, i) => ({ chave: 'r' + i, remessa: '' + (10000 + i), unidadeId: 'u' + (1 + i % 2), convenioId: 'c' + [1, 2, 10][i % 3], competencia: ym, nfInterna: '' + i, valorNfInterna: 100, nfPrefeitura: i % 9 ? '7' + i : '', previsaoPagamento: i % 7 ? U.addDays(h, i % 90 - 10) : '' })));
      location.hash = '#/previsoes/lista';
    });
    await p.waitForSelector('#pv-tbl tr.click');

    const ms = await p.evaluate(() => [1, 2, 3].map(() => { const t = performance.now(); Router.render(); return performance.now() - t; }).sort((a, b) => a - b)[1]);
    ok(ms < 400, `8 mil remessas abrem rápido (${Math.round(ms)} ms)`);
    ok((await p.textContent('.tabs a.on')) === 'Remessas (8.000)', 'número com ponto de milhar');
    ok((await p.textContent('#pv-tot')).replace(/\s/g, ' ').includes('8.000 remessas · R$ 800.000,00'), 'soma da lista em R$');
    await p.fill('#pv-q', '10001'); ok((await p.textContent('#pv-tot')).replace(/\s/g, ' ').startsWith('1 remessa · R$ 100,00'), 'a soma acompanha a pesquisa'); await p.fill('#pv-q', '');

    await p.click('th[data-k=convenio]'); await p.click('th[data-k=convenio]'); ok((await p.locator('#pv-tbl tbody td:nth-child(3)').first().textContent()) === 'Convênio 10', 'ordem numérica: 10 vem depois de 2');
    await p.click('th[data-k=remessa]'); await p.click('[data-more]');
    const lista = () => p.evaluate(() => [document.querySelector('#pv-tbl tbody td:nth-child(4)').firstChild.textContent, document.querySelectorAll('#pv-tbl tbody tr').length].join());
    ok((await lista()) === '10000,400', 'ordenado por remessa, com 400 na tela');
    const abrir = () => p.locator('#pv-tbl tr.click').first().click(), n = () => p.locator('.modal').count();
    await abrir(); await p.fill('.modal [name=obsCoordenacao]', 'teste'); await p.locator('.modal-f .btn-primary').click(); await p.waitForSelector('.toast-ok');
    ok((await lista()) === '10000,400', 'salvar mantém a ordem e a quantidade na tela');
    const pos = () => p.evaluate(() => Math.round(document.querySelector('#pv-tbl .table-wrap').scrollTop)), rolar = async () => { await p.evaluate(() => { document.querySelector('#pv-tbl .table-wrap').scrollTop = 4000; }); await p.waitForTimeout(80); };
    await rolar(); await p.click('[data-more]'); ok(await pos() === 4000, '«Mostrar mais» não volta ao topo'); await p.evaluate(() => Router.render()); ok(await pos() === 4000, 'salvar não volta ao topo');
    await p.click('[data-st=vencido]'); ok(await pos() === 0, 'trocar o filtro volta ao topo'); await p.click('[data-st=""]'); await p.click('[data-more]');
    const barra = await p.evaluate(() => { const t = document.querySelector('#pv-tbl .table-wrap'); t.scrollIntoView({ block: 'end' }); t.scrollTop = 3000; const c = t.getBoundingClientRect(), h = t.querySelector('th').getBoundingClientRect(), g = document.querySelector('.guia').getBoundingClientRect(); return { cab: Math.abs(h.top - c.top) < 3, livre: h.top >= g.bottom, dentro: c.bottom <= innerHeight + 1 }; });
    ok(barra.cab && barra.livre && barra.dentro, 'lista longa: cabeçalho preso e barra de rolagem na tela ' + JSON.stringify(barra));

    await abrir(); await p.keyboard.press('Escape'); ok(await n() === 0, 'sem digitar nada, Esc fecha direto');
    await abrir(); await p.fill('.modal [name=obsCoordenacao]', 'texto novo'); await p.keyboard.press('Escape'); ok(await n() === 2, 'com texto digitado, Esc pergunta antes');
    await p.keyboard.press('Escape'); ok(await n() === 1 && (await p.inputValue('.modal [name=obsCoordenacao]')) === 'texto novo', 'Esc na pergunta volta para a janela, com o texto');
    await p.locator('.modal [data-close]').click(); await p.locator('.modal-f .btn', { hasText: 'Sair sem salvar' }).click(); await p.waitForTimeout(50); ok(await n() === 0, '✕ e «Sair sem salvar» fecha');

    // Os alertas ficam guardados na memória: cada mudança precisa aparecer, e o resultado tem de ser igual ao cálculo do zero
    const r = await p.evaluate(async () => {
      const txt = () => JSON.stringify(Alerts.compute()), zero = () => { Rem.invalidate(); Alerts.invalidate(); return txt(); }, out = {};
      const passo = async (nome, fn) => { const antes = txt(); await fn(); const d = txt(); out[nome] = d !== antes && d === zero(); };
      const h = U.today(), R = c => Data.get('remessas', c), venc = Rem.all().find(r => Rem.status(r).pag === 'vencido').chave;
      await passo('remessa nova', () => Data.saveMany('remessas', [{ ...R('r1'), chave: 'x', remessa: 'X', previsaoPagamento: '' }]));
      await passo('remessa removida', () => Data.removeMany('remessas', ['x']));
      await passo('recebimento confirmado', () => Data.save('acompanhamento', { chave: venc, dataRecebimento: h }));
      const id = Alerts.compute()[0].id;
      await passo('marcar ciente', () => Alerts.marcarCiente(id)); await passo('desmarcar ciente', () => Alerts.marcarCiente(id, false));
      await passo('dias de aviso', () => Config.set({ marcosPagamento: [15, 3, 0] }));
      let u = h; while (!Cal.isBusiness(u) || u === h) u = U.addDays(u, 1);
      await passo('feriado novo', async () => { await Data.save('feriados', { id: u, data: u, descricao: 'Teste' }); Cal.setHolidays(Data.all('feriados')); });
      await passo('filtro', () => Filtros.set({ unidade: 'u1' })); await passo('limpar filtro', () => Filtros.set({ unidade: '' }));
      return out;
    });
    for (const [k, v] of Object.entries(r)) ok(v, 'alertas atualizam: ' + k);
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
