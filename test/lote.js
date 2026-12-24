// Baixa em lote: recebimentos e entregas (dados fictícios). Uso: node test/lote.js (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }), er = [];
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    // 500 remessas de R$ 100; a cada 10, uma já paga. A remessa 1001 já tem observações da coordenação.
    await p.evaluate(async () => {
      const h = U.today(), ym = U.ymOf(h);
      await Config.set({ operador: 'Operador Exemplo' }, { audit: false });
      await Data.saveMany('unidades', [{ id: 'u1', nome: 'Unidade Centro', ativo: true }]); await Data.saveMany('faturistas', [{ id: 'f1', nome: 'Ana Exemplo de Nome Bem Comprido da Silva', ativo: true }]);
      await Data.saveMany('convenios', [1, 2].map(i => ({ id: 'c' + i, nome: 'Convênio ' + i, ativo: true })));
      await Data.saveMany('remessas', Array.from({ length: 500 }, (_, i) => ({ chave: 'r' + i, remessa: '' + (1000 + i), unidadeId: 'u1', faturistaId: 'f1', convenioId: 'c' + (1 + i % 2), competencia: ym, competenciaOrigem: i % 3 ? 'planilha' : 'estimada', dataFechamento: h, nfInterna: '' + i, valorNfInterna: 100, nfPrefeitura: '7000' + i, previsaoPagamento: U.addDays(h, -5), dataPagamento: i % 10 ? '' : h })));
      await Data.save('acompanhamento', { chave: 'r1', obsCoordenacao: 'anotação antiga', obsRecebimento: 'obs antiga' });
      await Data.saveMany('cronogramas', [3, 9, 15, 21].map((dia, i) => ({ id: 'k' + i, convenioId: 'c' + (1 + i % 2), ativo: true, unidadeIds: [], regra: { tipo: 'dia_fixo', dia, ajuste: 'manter', intervaloMeses: 1 }, defasagemCompetencia: 1, pagamento: {}, excecoes: [], vigenciaInicio: ym + '-01' })));
      location.hash = '#/previsoes/lista';
    });
    await p.waitForSelector('#pv-tbl tr.click'); await p.click('th[data-k=remessa]');
    const faixa = async s => (await p.textContent(s || '#pv-lote')).replace(/\s+/g, ' '), cx = n => p.locator(`[aria-label="Marcar remessa ${n}"]`), btn = t => p.locator('.modal-f .btn', { hasText: t });
    const ac = c => p.evaluate(c => Data.get('acompanhamento', c) || null, c), hoje = await p.evaluate(() => U.today()), hist = () => p.evaluate(() => Data.count('auditoria')), n = () => p.locator('.modal').count();

    ok((await p.locator('#pv-tbl th').allTextContents()).at(-1) === 'Pagamento' && await p.evaluate(() => { const w = document.querySelector('#pv-tbl .table-wrap'); return w.scrollWidth <= w.clientWidth; }) && (await p.textContent('#pv-tbl .sub.est')).endsWith(' est.'), 'coluna Pagamento cabe na tela de 1366, com nome comprido e competência estimada');
    ok((await p.locator('#pv-tbl tbody tr').first().textContent()).includes('Ana Exemplo'), 'faturista aparece embaixo da unidade');
    ok(await cx(1000).isDisabled() && await cx(1001).isEnabled(), 'remessa já paga não pode ser marcada'); ok(!(await p.isVisible('#pv-lote')), 'sem marcar, a faixa não aparece');
    await cx(1001).check(); await cx(1002).check(); ok(await n() === 0 && (await faixa()).includes('2 remessas marcadasR$ 200,00'), 'marcar não abre a remessa e soma em R$');
    await p.fill('#pv-q', '1003'); await cx(1003).check(); ok((await faixa()).includes('3 remessas marcadas') && (await faixa()).includes('2 fora da lista atual'), 'marcadas continuam ao pesquisar outra, com aviso');
    await p.fill('#pv-q', ''); ok(await cx(1001).isChecked() && await cx(1003).isChecked(), 'ao limpar a pesquisa, continuam marcadas');

    await p.click('[data-confirmar]'); const res = await p.evaluate(() => [...document.querySelectorAll('.lote-res tbody tr')].map(tr => [...tr.cells].map(c => c.textContent.replace(/\s/g, ' ')).join(' · ')).join(' | '));
    ok(res === 'Convênio 1 · 1 · R$ 100,00 | Convênio 2 · 2 · R$ 200,00 | Total · 3 · R$ 300,00', 'resumo por convênio e total: ' + res);
    await btn('Confirmar 3').click(); ok(await n() === 1 && (await p.textContent('.modal .err-list')).includes('Informe a data'), 'data é obrigatória');
    await p.fill('.modal [name=data]', await p.evaluate(() => U.addDays(U.today(), 1))); await btn('Confirmar 3').click(); ok((await p.textContent('.modal .err-list')).includes('futuro') && !(await ac('r2')), 'data no futuro não é aceita');
    const h0 = await hist(); await p.fill('.modal [name=data]', hoje); await p.fill('.modal [name=obs]', 'extrato'); await btn('Confirmar 3').click(); await p.waitForSelector('.toast button');
    const a1 = await ac('r1'), a2 = await ac('r2');
    ok(a1.dataRecebimento === hoje && a2.dataRecebimento === hoje && a2.valorRecebido === null, 'grava a data e deixa o valor recebido vazio');
    ok(a1.obsCoordenacao === 'anotação antiga' && a1.obsRecebimento === 'obs antiga\nextrato' && a2.obsRecebimento === 'extrato', 'observações antigas são mantidas');
    ok(await hist() === h0 + 3 && !(await p.isVisible('#pv-lote')) && await cx(1001).isDisabled(), 'uma linha de histórico por remessa, e as confirmadas saem da marcação');
    await p.evaluate(async h => { await Data.save('acompanhamento', { ...Data.get('acompanhamento', 'r3'), valorRecebido: 90 }); }, hoje);
    await p.click('.toast button'); await p.waitForSelector('.toast-warn');
    ok((await ac('r1')).obsRecebimento === 'obs antiga' && !(await ac('r1')).dataRecebimento && (await ac('r2')) === null, '«Desfazer» volta ao que era');
    ok((await ac('r3')).valorRecebido === 90 && (await p.locator('.toast-warn').last().textContent()).includes('1 registro mudou depois'), '«Desfazer» não mexe no que foi mudado depois, e avisa');
    await p.reload(); await p.waitForSelector('#pv-tbl tr.click'); ok(!(await ac('r1')).dataRecebimento && (await ac('r2')) === null && (await ac('r3')).valorRecebido === 90, 'continua assim ao reabrir');

    await p.click('th[data-k=remessa]'); await p.locator('[data-marca-todas]').check(); ok((await faixa()).includes('179 remessas marcadas') && (await faixa()).includes('Marcar as 449 da lista'), 'caixa do título marca só as 200 da tela, menos as pagas');
    await p.click('[data-todas]'); ok((await faixa()).includes('449 remessas marcadas') && await p.locator('#pv-lote [data-todas]').count() === 0, '«Marcar as … da lista» marca todas');
    await p.click('[data-confirmar]'); await p.fill('.modal [name=data]', hoje); const t = Date.now(); await btn('Confirmar 449').click(); await p.waitForSelector('.toast button'); ok(Date.now() - t < 3000, `449 de uma vez em ${Date.now() - t} ms`);
    ok(await p.evaluate(() => Rem.all().every(r => Rem.status(r).pag === 'confirmado')), 'todas confirmadas');

    // Entregas
    await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); location.hash = '#/cronogramas/lista'; }); await p.waitForSelector('#ent-tbl tr.click');
    await p.locator('#ent-tbl [data-marca]').first().check(); ok(await n() === 0 && (await faixa('#ent-lote')).includes('1 entrega marcada'), 'marcar entrega não abre a janela dela');
    await p.click('#ent-lote [data-todas]'); await p.click('[data-registrar]'); await p.fill('.modal [name=data]', hoje); await btn('Registrar 4 entregas').click(); await p.waitForSelector('.toast button');
    ok(await p.evaluate(h => { const e = Data.all('entregas'); return e.length === 4 && e.every(x => x.situacao === 'entregue' && x.dataEntrega === h && x.responsavel === 'Operador Exemplo' && x.convenioId && x.dataPrevista); }, hoje) && await p.locator('#ent-tbl [data-marca]:not(:disabled)').count() === 0, 'quatro entregas registradas com a mesma data');
    await p.click('.toast button'); await p.waitForFunction(() => !Data.count('entregas')); ok(await p.locator('#ent-tbl [data-marca]:not(:disabled)').count() === 4, '«Desfazer» também nas entregas');
    ok(!er.length, 'sem erros ' + er);
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); process.exit(falhas ? 1 : 0); }
})();
