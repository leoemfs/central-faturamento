// Visual, menu, guias e aparência (dados fictícios). Uso: node test/visual.js [pasta das imagens] (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: process.argv[2] ? 2 : 1 }), er = [];
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    await p.evaluate(async () => {
      const h = U.today(), ym = U.ymOf(h);
      await Config.set({ operador: 'Operador Exemplo' }, { audit: false });
      await Data.saveMany('unidades', [{ id: 'u1', nome: 'Unidade Centro', codigo: '1', ativo: true }, { id: 'u2', nome: 'Unidade Norte', codigo: '2', ativo: true }]);
      await Data.saveMany('faturistas', [{ id: 'f1', nome: 'Faturista A', ativo: true }]);
      await Data.saveMany('convenios', [1, 2, 3].map(i => ({ id: 'c' + i, nome: 'Convênio ' + i, codigo: '' + i, aliases: [], unidadeIds: ['u1'], modalidades: [], ativo: i < 3 })));
      await Data.saveMany('cronogramas', [5, 20, 28].map((dia, i) => ({ id: 'k' + i, convenioId: 'c' + (i + 1), ativo: true, unidadeIds: [], regra: { tipo: 'dia_fixo', dia, ajuste: 'manter', intervaloMeses: 1 }, defasagemCompetencia: 1, pagamento: { tipo: 'nao_definido' }, excecoes: [], vigenciaInicio: ym + '-01' })));
      await Data.saveMany('remessas', Array.from({ length: 30 }, (_, i) => ({ chave: 'r' + i, remessa: '' + (900 + i), unidadeId: 'u' + (1 + i % 2), convenioId: 'c' + (1 + i % 3), convenioTexto: 'Convênio', competencia: ym, nfInterna: i % 4 ? '' + i : '', valorNfInterna: 1000 + i, nfPrefeitura: i % 5 ? '7' + i : '', previsaoPagamento: i % 6 ? U.addDays(h, i % 12 - 5) : '' })));
      Router.render();
    });
    const ir = async h => { await p.evaluate(h => { location.hash = h; }, '#/' + h); await p.waitForTimeout(150); };
    const guias = () => p.locator('.guia a').allTextContents();
    const css = (s, k) => p.locator(s).first().evaluate((e, k) => getComputedStyle(e)[k], k);

    ok((await p.locator('.grupo-nav').allTextContents()).join() === 'Trabalho do mês,Configurações,Em breve', 'menu em três grupos');
    ok(await p.locator('#nav a').count() === 10 && (await p.textContent('#oper')) === 'Operador Exemplo', 'todas as telas no menu e operador no topo');

    ok((await guias()).join() === 'Início' && await p.locator('.guia button').count() === 0, 'começa só com Início, sem fechar');
    await ir('previsoes/conferencia'); await ir('convenios'); await ir('previsoes/conferencia');
    ok((await guias()).join() === 'Início,Previsões de pagamento,Convênios', 'cada tela abre uma guia, sem repetir');
    await ir('convenios'); await p.locator('.guia a', { hasText: 'Previsões' }).click(); ok((await p.evaluate(() => location.hash)) === '#/previsoes/conferencia', 'a guia volta para a aba em que estava');
    await p.click('[data-fechar=convenios]'); ok((await guias()).length === 2 && (await p.textContent('#page-title')) === 'Previsões de pagamento', 'fechar outra guia não muda a tela');
    await p.click('[data-fechar=previsoes]'); await p.waitForTimeout(150); ok((await guias()).join() === 'Início' && (await p.textContent('#page-title')) === 'Início', 'fechar a guia aberta volta para a anterior');
    for (const r of ['cronogramas', 'previsoes', 'sincronizacao', 'convenios', 'configuracoes', 'procedimentos', 'nao-conformidades', 'indicadores']) await ir(r);
    const g8 = await guias(); ok(g8.length === 8 && !g8.includes('Cronogramas de entrega') && g8[0] === 'Início', 'no máximo 8; a mais antiga fecha');
    await p.reload(); await p.waitForSelector('.guia'); ok((await guias()).length === 8, 'guias continuam ao reabrir');

    await p.click('#btn-menu'); ok((await p.locator('.sidebar').boundingBox()).width === 64, '☰ recolhe o menu');
    await p.reload(); await p.waitForSelector('.guia'); ok((await p.locator('.sidebar').boundingBox()).width === 64, 'menu continua recolhido ao reabrir');
    await p.keyboard.press('Control+b'); ok((await p.locator('.sidebar').boundingBox()).width === 256, 'Ctrl+B abre o menu');
    await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(200); ok((await p.locator('.sidebar').boundingBox()).width === 64, 'janela estreita recolhe sozinha');
    await p.setViewportSize({ width: 1366, height: 900 });

    await ir('configuracoes/geral'); await p.click('label:has([name=ap-cor][value=vinho])'); ok(await css('#op-save', 'backgroundColor') === 'rgb(140, 47, 69)', 'cor de destaque muda na hora');
    await p.click('label:has([name=ap-tema][value=dark])'); await p.reload(); await p.waitForSelector('#ap-card'); ok(await css('body', 'backgroundColor') === 'rgb(18, 24, 33)' && await p.isChecked('[name=ap-cor][value=vinho]'), 'tema escuro e cor continuam ao reabrir');
    const alto = async () => { await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(100); return p.evaluate(() => { const c = q => document.querySelector(q).getBoundingClientRect(), t = c('.topbar'), g = c('.guias'), r = { y: scrollY, topo: t.top, cola: Math.abs(g.top - t.bottom) < 1.5, guias: g.top }; window.scrollTo(0, 0); return r; }); };
    const solto = await alto(); ok(solto.y > 200 && solto.topo < -50 && Math.abs(solto.guias) < 1, 'topo solto: só as guias ficam no alto');
    await p.click('label:has([name=ap-topo][value=preso])'); await p.reload(); await p.waitForSelector('#ap-card'); const preso = await alto(); ok(preso.y > 200 && preso.topo === 0 && preso.cola, 'topo preso: título e guias ficam no alto, também ao reabrir');
    await p.setViewportSize({ width: 1366, height: 500 }); ok((await alto()).topo < -50, 'janela baixa: o topo volta a subir'); await p.setViewportSize({ width: 1366, height: 900 });
    await ir('previsoes/lista'); ok(await p.evaluate(() => { const t = document.querySelector('#pv-tbl .table-wrap'); t.scrollIntoView({ block: 'end' }); const r = t.querySelector('th').getBoundingClientRect().top >= document.querySelector('.guias').getBoundingClientRect().bottom; window.scrollTo(0, 0); return r; }), 'topo preso não cobre o cabeçalho da tabela'); await ir('configuracoes/geral');
    await p.click('#ap-padrao'); ok(await p.isChecked('[name=ap-topo][value=solto]') && await p.evaluate(() => document.documentElement.dataset.topo) === 'solto', '«Voltar ao padrão» solta o topo'); ok(await css('body', 'backgroundColor') === 'rgb(243, 246, 250)' && await css('#op-save', 'backgroundColor') === 'rgb(31, 95, 153)', '«Voltar ao padrão» volta ao claro e azul');
    await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(200); ok(await css('body', 'backgroundColor') === 'rgb(18, 24, 33)', 'automático segue o Windows'); await p.emulateMedia({ colorScheme: 'light' }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => Object.keys(localStorage).every(k => /^(central-|cgf)/.test(k))), 'nomes próprios no navegador: ' + await p.evaluate(() => Object.keys(localStorage).join(', ')));

    // Contraste do texto e áreas claras esquecidas, em todas as telas, nos dois temas
    const ruins = () => p.evaluate(() => {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const L = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
      const fundo = e => { const cam = []; for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3]) cam.push(c); if (c[3] > .99) break; } let r = [255, 255, 255]; for (const c of cam.reverse()) r = r.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return r; };
      const out = new Set();
      for (const e of document.querySelectorAll('body *')) {
        if (!e.checkVisibility({ opacityProperty: true }) || e.closest('svg,option,.dim,.ciente,.future,:disabled,.toast') || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const f = fundo(e), t = rgba(getComputedStyle(e).color), a = L(t), z = L(f), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05);
        if (r < 4) out.add(`${e.tagName}.${e.className} ${r.toFixed(1)} «${e.textContent.trim().slice(0, 20)}»`);
        if (document.documentElement.dataset.theme === 'dark' && z > .6 && !e.closest('.guia.on,.btn-primary,.btn-danger,th,.dn')) out.add('claro: ' + e.className);
      }
      return [...out];
    });
    for (const tema of ['light', 'dark']) {
      await p.evaluate(t => { Aparencia.gravar('tema', t); Aparencia.aplicar(); }, tema); const x = [];
      for (const r of ['inicio', 'cronogramas/calendario', 'cronogramas/lista', 'cronogramas/regras', 'previsoes/lista', 'previsoes/conferencia', 'previsoes/regras', 'sincronizacao', 'convenios', 'configuracoes/geral', 'configuracoes/unidades', 'configuracoes/faturistas', 'configuracoes/feriados', 'configuracoes/leitura', 'configuracoes/backup', 'configuracoes/auditoria', 'guia/previsoes', 'guia/planilha', 'guia/computador', 'procedimentos', 'nao-conformidades', 'indicadores']) {
        await ir(r); if (/lista$/.test(r)) await p.locator('[data-marca]:not(:disabled)').first().check(); (await ruins()).forEach(v => x.push(r + ' → ' + v));
        if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], `${tema}-${r.replace('/', '-')}.png`) });
      }
      await ir('convenios'); await p.click('#cv-new'); (await ruins()).forEach(v => x.push('janela → ' + v));
      if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], `${tema}-janela.png`) });
      await p.locator('.modal-f .btn', { hasText: 'Cancelar' }).click();
      ok(!x.length, `tema ${tema}: texto legível em todas as telas` + (x.length ? '\n   ' + [...new Set(x)].join('\n   ') : ''));
    }
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
