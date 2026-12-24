// Guia de uso: acompanha as telas e abas do código, links, nomes de botões e busca. Uso: node test/guia.js [pasta das imagens] (precisa do Playwright com Chromium)
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch(), arq = path.join(__dirname, '..', 'index.html');
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: process.argv[2] ? 2 : 1 }), er = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + arq); await p.waitForSelector('#dash-alerts');
    await p.evaluate(async () => { await Config.set({ operador: 'Operador Exemplo' }, { audit: false }); await Data.save('convenios', { id: 'c1', nome: 'Convênio 1', ativo: true }, { audit: false }); Router.render(); });
    const ir = async h => { await p.evaluate(h => { location.hash = h; }, '#/' + h); await p.waitForTimeout(60); };
    const lista = () => p.locator('.gu-item').allTextContents();

    // Toda tela pronta do menu tem seção, e as abas do guia são as do código (mesma chave, nome e ordem)
    const telas = await p.evaluate(() => ROUTES.filter(r => !r.future && r.id !== 'guia').map(r => ({ id: r.id, nome: r.title }))), semSecao = [], abasErradas = [], destinos = new Set(['guia']);
    for (const t of telas) {
      await ir(t.id); destinos.add(t.id);
      const abas = await p.locator('.tabs a').evaluateAll(l => l.map(a => [a.getAttribute('href').split('/').pop(), a.textContent.replace(/\s*\([\d.]+\)$/, '')])); abas.forEach(a => destinos.add(t.id + '/' + a[0]));
      const s = await p.evaluate(id => { const s = Guia.SECOES.find(x => x.rota === id && x.grupo !== 'comece' && x.grupo !== 'consulta'); return s && (s.abas || []).map(a => a.slice(0, 2)); }, t.id);
      if (!s) semSecao.push(t.nome); else if (JSON.stringify(s) !== JSON.stringify(abas)) abasErradas.push(`${t.nome}: tela ${JSON.stringify(abas)}, guia ${JSON.stringify(s)}`);
    }
    ok(telas.length === 6 && !semSecao.length, 'toda tela do menu está no guia ' + semSecao); ok(!abasErradas.length, 'abas do guia iguais às das telas ' + abasErradas.join(' | '));

    // Links, situações e nomes entre «»
    const g = await p.evaluate(() => ({ ids: Guia.SECOES.map(s => s.id), txt: JSON.stringify(Guia.SECOES), rotas: Guia.SECOES.map(s => s.rota).filter(Boolean), sinais: Object.fromEntries(Guia.SECOES.flatMap(s => s.sinais || []).map(([, g, l]) => [g, l.map(x => x[0]).sort()])), st: Object.fromEntries(['pag', 'nf', 'entrega'].map(k => [k, Object.keys(ST[k]).sort()])) }));
    g.ids.forEach(i => destinos.add('guia/' + i));
    const links = [...g.txt.matchAll(/\]\(#\/([^)]*)\)/g)].map(m => m[1]).concat(g.rotas), quebrados = [...new Set(links)].filter(l => !destinos.has(l));
    ok(links.length > 40 && !quebrados.length, `${links.length} links levam a telas que existem ` + quebrados); ok(new Set(g.ids).size === g.ids.length, 'seções sem nome repetido');
    ok(Object.keys(g.st).every(k => JSON.stringify(g.st[k]) === JSON.stringify(g.sinais[k])), 'toda situação de pagamento, NF e entrega está explicada');
    const fonte = fs.readFileSync(arq, 'utf8'), corte = fonte.indexOf('\nconst Guia = ('), codigo = (fonte.slice(0, corte) + fonte.slice(fonte.indexOf('ROUTER ====', corte))).replace(/\$\{icon\([^)]*\)\} /g, '');
    const nomes = [...new Set([...g.txt.matchAll(/«([^»]+)»/g)].map(m => m[1].replace(/\s*…$/, '')))], livres = ['AGUARDANDO', 'em lote']; // exemplos, não são botões
    const sumidos = nomes.filter(n => !livres.includes(n) && !codigo.includes(n)); ok(nomes.length > 50 && !sumidos.length, `${nomes.length} nomes entre «» existem nas telas ` + sumidos.map(s => `«${s}»`));

    // Todas as seções abrem, com o texto inteiro
    const ruins = [];
    for (const id of g.ids) {
      await ir('guia/' + id); const t = await p.textContent('#gu-sec'), titulo = await p.evaluate(id => Guia.SECOES.find(s => s.id === id).titulo, id);
      if ((await p.textContent('.gu-cab h2')) !== titulo || (await p.locator('.gu-item.on').count()) !== 1 || /undefined|null|\*\*[\p{L}\d]|\]\(|\[object/u.test(t) || t.length < 400) ruins.push(id);
      if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], `guia-${id}.png`), fullPage: true });
    }
    ok(g.ids.length === 13 && !ruins.length, 'as 13 seções abrem com o texto inteiro ' + ruins);
    await ir('guia/planilha'); ok(await p.locator('#gu-sec .tbl tbody tr').count() === await p.evaluate(() => Leitura.PADRAO.length), 'planilha padrão mostra todas as colunas');
    ok((await p.textContent('.gu-cab .chip')).includes('v' + await p.evaluate(() => Guia.ATUALIZADO)) && await p.evaluate(() => Guia.ATUALIZADO.localeCompare(APP_VERSION, 'en', { numeric: true }) <= 0), 'versão da última atualização à vista');

    // Navegação
    await ir('guia'); ok((await p.textContent('.gu-cab h2')) === 'O mês em 6 passos' && (await lista()).length === 13, 'abre em «O mês em 6 passos», com o índice completo');
    await p.evaluate(() => window.scrollTo(0, 500)); await p.locator('.gu-item', { hasText: 'Previsões de pagamento' }).click(); await p.waitForTimeout(80);
    ok(await p.evaluate(() => location.hash === '#/guia/previsoes' && window.scrollY === 0), 'escolher no índice abre a seção no alto');
    await p.locator('.gu-def a', { hasText: 'Conferência com o MV' }).click(); await p.waitForTimeout(80); ok((await p.evaluate(() => location.hash)) === '#/previsoes/conferencia', 'nome da aba leva à aba');
    await p.locator('.guia a', { hasText: 'Guia de uso' }).click(); await p.waitForTimeout(80); ok((await p.textContent('.gu-cab h2')) === 'Previsões de pagamento', 'a guia do topo volta para a mesma seção');
    await p.locator('.gu-cab .btn').click(); await p.waitForTimeout(80); ok((await p.textContent('#page-title')) === 'Previsões de pagamento', '«Abrir …» leva à tela');
    await ir('guia/computador'); ok((await p.textContent('.gu-cab .btn')).includes('Abrir Backup e restauração'), '«Abrir …» diz o nome da aba');

    // «?» ao lado do título: leva à seção da tela, mesmo com uma busca antiga no guia
    const semAjuda = []; await p.evaluate(() => { UIState.guiaBusca = 'xyzxyz'; });
    for (const [rota, sec] of [...telas.map(t => [t.id, t.id]), ['previsoes/conferencia', 'previsoes'], ['configuracoes/backup', 'computador']]) {
      await ir(rota); await p.locator('#btn-ajuda').click(); await p.waitForTimeout(60);
      if (await p.evaluate(() => location.hash) !== '#/guia/' + sec || await p.textContent('.gu-cab h2') !== await p.evaluate(id => Guia.SECOES.find(s => s.id === id).titulo, sec) || await p.inputValue('#gu-q')) semAjuda.push(rota);
      if (rota === 'previsoes/conferencia') { await p.locator('.guia a', { hasText: 'Previsões' }).click(); await p.waitForTimeout(60); if (await p.evaluate(() => location.hash) !== '#/' + rota) semAjuda.push('volta a ' + rota); }
      await p.evaluate(() => { UIState.guiaBusca = 'xyzxyz'; });
    }
    ok(!semAjuda.length, '«?» abre o guia na seção de cada tela, e a guia do topo volta para a mesma aba ' + semAjuda);
    const sobrando = []; for (const r of ['guia', 'procedimentos', 'nao-conformidades', 'indicadores']) { await ir(r); if (await p.locator('#btn-ajuda').isVisible()) sobrando.push(r); }
    ok(!sobrando.length, '«?» não aparece no próprio guia nem nas telas futuras ' + sobrando); await p.evaluate(() => { UIState.guiaBusca = ''; });

    // Busca: sem acento, em qualquer parte do texto, com a resposta já aberta
    await ir('guia'); await p.fill('#gu-q', 'GLOSA'); ok((await lista()).some(t => t === 'Glossário') && (await lista()).length < 13, 'busca reduz o índice');
    await p.fill('#gu-q', 'duas pessoas'); ok((await lista()).join() === 'Instalar, backup e outro computador' && await p.locator('.gu-faq[open]').count() === 1, 'busca acha a pergunta e abre a resposta');
    await p.fill('#gu-q', 'competencia estimada'); ok((await lista()).includes('Previsões de pagamento'), 'busca sem acento');
    await p.fill('#gu-q', 'xyzxyz'); ok((await lista()).length === 0 && (await p.textContent('#gu-lista')).includes('Nada encontrado'), 'busca sem resultado avisa');
    await p.fill('#gu-q', ''); ok((await lista()).length === 13 && await p.evaluate(() => document.activeElement.id) === 'gu-q', 'limpar a busca traz tudo de volta');

    await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(150); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'cabe em janela estreita');
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
