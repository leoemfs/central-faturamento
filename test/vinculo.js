// Vínculo da remessa com convênio inativado (dados fictícios). Uso: node test/vinculo.js [pasta da imagem] (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } }), er = []; p.setDefaultTimeout(6000);
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    await p.evaluate(async () => {
      document.getElementById('toast-root').remove(); const d = document.createElement('div'); d.id = 'toast-root'; d.style.pointerEvents = 'none'; document.body.append(d);
      await Data.saveMany('unidades', [{ id: 'u1', nome: 'Unidade Centro', codigo: '1', ativo: true }]);
      await Data.saveMany('convenios', [{ id: 'cx', nome: 'Saude Azul', aliases: ['AZUL PLENO'], unidadeIds: ['u1'], ativo: true }, { id: 'cy', nome: 'Vida Verde', aliases: [], unidadeIds: ['u1'], ativo: true }]);
      await Data.saveMany('mvRemessas', [{ remessa: '10009', unidadeId: 'u1', convenioId: 'cx', porCompetencia: {}, nfs: [], faturistas: [] }]);
      // planilha montada na memória, como a leitura do Excel devolve
      window.lote = linhas => { const wb = { sheets: [{ name: 'Remessas', state: 'visible', rows: [['REMESSA', 'CONVÊNIO', 'NF INTERNA', 'VALOR NF INTERNA'], ...linhas].map((c, i) => ({ n: i + 1, c })) }] }, arquivo = 'Controle Faturamento - 1 - Unidade Centro - 2026.xlsx'; return [{ arquivo, nomeArquivo: arquivo, mapa: {}, erro: null, unidadeId: 'u1', parsed: ImportFat.parse(wb, arquivo) }]; };
      window.importar = async (linhas, mapa) => { const l = lote(linhas); l[0].mapa = mapa || {}; await ImportFat.confirmar(l); };
      window.vinc = rem => { const r = Data.get('remessas', 'u1|' + rem); return r ? r.convenioId || '' : null; };
      window.situacao = async (id, ativo) => Data.save('convenios', { ...Data.get('convenios', id), ativo });
    });
    const roda = f => p.evaluate(f), base = `[['10001', 'Saude Azul', 1, 100], ['10002', 'AZUL PLENO', 2, 200], ['10003', 'Vida Verde', 3, 300], ['10009', 'Azul', 9, 900]]`;
    const todas = () => roda(() => ['10001', '10002', '10003', '10009'].map(vinc).join());

    await roda(`importar(${base})`); ok(await todas() === 'cx,cx,cy,cx', 'convênio ativo: vínculo pelo nome, pelo nome alternativo e pelo MV');
    await roda(() => situacao('cx', false)); await roda(`importar(${base})`); ok(await todas() === 'cx,cx,cy,cx', 'inativado: importar a mesma planilha mantém o vínculo');
    await roda(() => Linker.relinkAll()); ok(await todas() === 'cx,cx,cy,cx', 'inativado: importar o Power BI (refaz os vínculos) também mantém');
    await roda(() => importar([['10001', 'Saude Azul', 1, 150], ['10002', 'AZUL PLENO', 2, 200], ['10003', 'Vida Verde', 3, 300], ['10004', 'Saude Azul', 4, 400]]));
    ok(await roda(() => vinc('10001') === 'cx' && Data.get('remessas', 'u1|10001').valorNfInterna === 150), 'remessa alterada na planilha: atualiza o valor e mantém o vínculo');
    ok(await roda(() => vinc('10004')) === '', 'remessa nova não entra sozinha no convênio inativo');
    await roda(() => importar([['10001', 'Vida Verde', 1, 150], ['10002', 'AZUL PLENO', 2, 200], ['10004', 'Saude Azul', 4, 400]])); ok(await roda(() => vinc('10001')) === 'cy', 'convênio corrigido na planilha: vale o novo');

    await roda(async () => { await Data.save('convenios', { id: 'cz', nome: 'Azul Pleno Nacional', aliases: [], unidadeIds: ['u1'], ativo: true }); await Linker.relinkAll(); });
    ok(await roda(() => vinc('10002')) === 'cx', 'convênio ativo só de nome parecido não toma a remessa');

    // Prévia
    await roda(() => Views._previaFat(lote([['10002', 'AZUL PLENO', 2, 200], ['10004', 'Saude Azul', 4, 400]])));
    // pela 1ª coluna: a caixa de escolha repete os nomes de todos os convênios
    const linha = t => p.locator('.modal tr', { has: p.locator(`td:first-child:text-is("${t}")`) }), etiqueta = async t => (await linha(t).locator('.chip').allTextContents()).join('|');
    ok(await etiqueta('AZUL PLENO') === 'mantido (convênio inativo)' && await linha('AZUL PLENO').locator('select').inputValue() === 'cx', 'prévia mostra o vínculo mantido');
    ok(await etiqueta('Saude Azul') === 'sem vínculo', 'prévia pede a escolha só para a remessa nova');
    if (process.argv[2]) await p.locator('.modal details', { hasText: 'nomes na planilha' }).screenshot({ path: path.join(process.argv[2], 'vinculo-previa.png') });
    await linha('Saude Azul').locator('select').selectOption('cx'); await p.locator('.modal-f .btn-primary').click(); await p.waitForFunction(() => !document.querySelector('.modal'));
    ok(await roda(() => vinc('10004')) === 'cx', 'convênio inativo escolhido na prévia fica valendo');
    await roda(() => Views._previaFat(lote([['10002', 'AZUL PLENO', 2, 200], ['10004', 'Saude Azul', 4, 400], ['10005', 'Saude Azul', 5, 500]])));
    ok(await etiqueta('Saude Azul') === '1 mantido (convênio inativo)|sem vínculo', 'mesmo nome com remessa antiga e nova: mostra as duas situações'); await p.locator('.modal-f .btn-ghost').click();

    await roda(async () => { await Data.save('convenios', { ...Data.get('convenios', 'cx'), aliases: [] }); await Data.save('convenios', { ...Data.get('convenios', 'cy'), aliases: ['AZUL PLENO'] }); await Linker.relinkAll(); });
    ok(await roda(() => vinc('10002')) === 'cy' && await roda(() => vinc('10004')) === 'cx', 'nome alternativo passado para outro convênio: a remessa vai para ele');
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
