// Não conformidades lidas do Repasse Médico (dados fictícios). Uso: node test/nc.js [pasta das imagens] (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
const nc = (id, x) => ({ id, competencia: '2026-12', categoria: 'convenio', natureza: 'nao-lancado', situacao: 'aberta', unidade: 'CENTRO', unidadeCod: '1', paciente: 'PACIENTE FICTICIO', idAtendimento: '100' + id.slice(-1),
  titulo: 'TITULO ' + id, data: '2026-12-05', convenio: 'CONVENIO A', modalidade: 'US', responsavel: 'Faturista A', valor: 100, impactaPagamento: true, obs: 'OBSERVACAO LIVRE', detalhe: 'DETALHE', criadaEm: '2026-12-10T10:00:00.000Z',
  historico: [{ em: '2026-12-10T10:00:00.000Z', por: 'Op', acao: 'registrada (manual)' }, { em: '2026-12-11T10:00:00.000Z', por: 'Op', acao: 'alterou obs', mudancas: [{ campo: 'obs', de: '', para: 'SEGREDO' }] }], ...x });
const arquivo = (comp, itens, extra = {}) => JSON.stringify({ schema: 'repasse-medico/nao-conformidades-sync', versaoSchema: 1, motor: '3.0.0', atualizadoEm: '2026-12-30T14:10:00.000Z', atualizadoPor: 'Op', competencia: comp, itens, dispensados: [], ...extra });
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: process.argv[2] ? 2 : 1 }), er = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.clock.install({ time: new Date('2026-12-30T12:00:00') });
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    const ir = async h => { await p.evaluate(h => { location.hash = h; }, '#/' + h); await p.waitForTimeout(80); };

    ok(await p.evaluate(() => !ROUTES.find(r => r.id === 'nao-conformidades').future), 'Não conformidades saiu de «futuro» no menu');
    await ir('nao-conformidades'); ok((await p.textContent('#view')).includes('Nenhuma NC lida ainda'), 'sem leitura: pede para ligar a pasta');

    // Arquivos: dez/2026 com três NCs (uma em situação nova, com nome vindo do arquivo), nov/2026 com uma, e dois com problema
    const dez = arquivo('2026-12', [nc('nc1'), nc('nc2', { situacao: 'encaminhada', unidade: 'NORTE', unidadeCod: '2', responsavel: 'Faturista B', valor: 50.5 }), nc('nc3', { situacao: 'regularizada', natureza: 'nova-natureza', valor: 30 }),
      nc('nc4', { situacao: 'ressalva', natureza: 'duplicidade', valor: 70 }), nc('nc5', { situacao: 'sit-ressalva', valor: 20 })],
      { situacoes: [{ id: 'encaminhada', nome: 'Encaminhada para tratativa' }, { id: 'sit-ressalva', nome: 'Ressalva cadastrada', base: 'ressalva' }], naturezas: [{ id: 'nova-natureza', nome: 'Natureza cadastrada' }] });
    const nov = arquivo('2026-11', [nc('nc9', { competencia: '2026-11', situacao: 'nao-procede' })]);
    const r = await p.evaluate(async ([dez, nov]) => {
      const lidos = [NC.lerArquivo(dez, 'R\\02 - Repasse 2026\\2026-12 - Dezembro\\02 - Não conformidades\\nao_conformidades.json'), NC.lerArquivo(nov, 'R\\2026-11\\nao_conformidades.json'),
        NC.lerArquivo('{x', 'ruim.json'), NC.lerArquivo(JSON.stringify({ schema: 'repasse-medico/nao-conformidades-sync', versaoSchema: 2, competencia: '2026-10', itens: [] }), 'novo.json')];
      await NC.aplicar(lidos, 'R');
      return { n: Data.count('ncs'), txt: JSON.stringify(Data.all('ncs')), avisos: Config.get().ncSync.avisos, erros: lidos.filter(l => !l.ok).map(l => l.erro) };
    }, [dez, nov]);
    ok(r.n === 6, 'seis NCs lidas de duas competências');
    ok(!/PACIENTE FICTICIO|OBSERVACAO LIVRE|DETALHE|SEGREDO|"paciente"|"obs"/.test(r.txt), 'nome do paciente, observação e detalhe das alterações não são guardados');
    ok(r.txt.includes('"idAtendimento":"1001"'), 'número do atendimento é guardado');
    ok(r.avisos.length === 2 && /JSON/.test(r.erros[0]) && /formato novo/.test(r.erros[1]), 'arquivo inválido e formato novo viram aviso, sem ler errado');
    ok(await p.evaluate(() => Data.get('ncs', 'repasse:nc1').historico.every(h => !('mudancas' in h))), 'histórico sem os valores alterados');

    // Resumo
    await ir('nao-conformidades/resumo'); const cards = await p.locator('.nc-card b').allTextContents();
    ok(JSON.stringify(cards.slice(0, 5)) === JSON.stringify(['1', '2', '1', '1', '0']), 'totais da competência mais recente, situação cadastrada pela base (ressalva) ' + cards);
    ok(cards[5].replace(/\s/g, ' ') === 'R$ 150,50', 'valor retido só das abertas e em tratativa que impactam o pagamento ' + cards[5]);
    ok((await p.textContent('#view')).includes('Natureza cadastrada'), 'nome de natureza nova vem do arquivo');
    ok(await p.evaluate(() => NC.nomeSit('sit-ressalva') === 'Ressalva cadastrada' && NC.grupo('sit-ressalva') === 'ressalva' && NC.nomeSit('enviada') === 'Encaminhada para tratativa'), 'situação cadastrada: nome do arquivo e totais pela base');
    ok((await p.locator('[data-t="unid"] tbody tr').count()) === 2 && (await p.locator('[data-t="resp"] tbody tr').count()) === 2, 'quadros por unidade e por responsável');
    ok((await p.textContent('.nc-faixa')).includes('só leitura'), 'faixa avisa que é só leitura');

    // Lista e filtros
    await p.locator('[data-t="unid"] tbody tr', { hasText: '02 - NORTE' }).click(); await p.waitForTimeout(80);
    ok(await p.evaluate(() => location.hash) === '#/nao-conformidades/lista' && (await p.locator('[data-t="lista"] tbody tr').count()) === 1, 'clicar na unidade abre a lista filtrada');
    ok((await p.textContent('[data-t="lista"]')).includes('Encaminhada para tratativa'), 'situação nova com o nome do arquivo');
    await p.selectOption('[data-f="unid"]', ''); await p.waitForTimeout(80); await p.selectOption('[data-f="comp"]', '*'); await p.waitForTimeout(80);
    ok((await p.locator('[data-t="lista"] tbody tr').count()) === 6, 'todas as competências');
    await p.fill('[data-f="q"]', '1009'); await p.waitForTimeout(400); ok((await p.locator('[data-t="lista"] tbody tr').count()) === 1, 'busca pelo atendimento');
    await p.fill('[data-f="q"]', ''); await p.waitForTimeout(400);
    await p.locator('[data-t="lista"] tbody tr', { hasText: '1001' }).click(); await p.waitForTimeout(80);
    ok((await p.textContent('.modal')).includes('registrada (manual)') && !(await p.textContent('.modal')).includes('PACIENTE'), 'detalhe mostra o histórico, sem paciente');
    await p.keyboard.press('Escape');

    // Planilha no esquema do Repasse (dez/2026): sem paciente, com as abas e colunas do Repasse
    await p.selectOption('[data-f="comp"]', ''); await p.waitForTimeout(80);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('[data-nc="xlsx"]').click()]);
    const x = await p.evaluate(async b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const w = await XL.read(u.buffer); return w.sheets.map(s => ({ nome: s.name, rows: s.rows.map(r => r.c.map(v => v instanceof Date ? { d: v.toISOString() } : v)) })); },
      require('fs').readFileSync(await dl.path()).toString('base64'));
    ok(/^NAO_CONFORMIDADES_12-2026_/.test(dl.suggestedFilename()), 'nome do arquivo com a competência, como no Repasse ' + dl.suggestedFilename());
    ok(JSON.stringify(x.map(s => s.nome)) === JSON.stringify(['PARTICULAR', 'CONVENIOS (FAT)', 'Correção de prestadores', 'Indicadores']), 'abas do Repasse');
    const conv = x[1].rows; ok(conv[0][2] === 'NOME DO PACIENTE' && conv[0][3] === 'ID-ATENDIMENTO' && conv[0][10] === 'SITUAÇÃO', 'colunas do Repasse');
    ok(conv.length === 4 && !JSON.stringify(x).includes('PACIENTE FICTICIO') && !JSON.stringify(x).includes('OBSERVACAO'), 'sem ressalva, sem paciente e sem observação');
    ok(conv.some(r => r[6] === 'TITULO ' + 'nc1' && r[1] === 'PROCEDIMENTO NÃO LANÇADO NA CONTA' && r[5] && typeof r[5] === "object"), 'título do laudo, natureza e data como no Repasse');

    // Nova leitura: troca as NCs da competência lida; a outra continua
    await p.evaluate(async dez => { await NC.aplicar([NC.lerArquivo(dez, 'R\\2026-12\\nao_conformidades.json')], 'R'); }, arquivo('2026-12', [nc('nc1', { situacao: 'regularizada' })]));
    ok(await p.evaluate(() => Data.count('ncs') === 2 && Data.get('ncs', 'repasse:nc1').situacao === 'regularizada' && !!Data.get('ncs', 'repasse:nc9')), 'nova leitura troca só a competência lida');

    // Pasta do Repasse: só entra nas pastas do caminho
    await ir('nao-conformidades/pasta'); ok((await p.locator('[data-t="arqs"] tbody tr').count()) === 2, 'aba Pasta do Repasse lista os arquivos lidos');
    ok(await p.evaluate(() => ['02 - Repasse 2026', '2026-12 - Dezembro', '02 - Não conformidades', 'Competências', 'Comp_12-2026'].every(NC.pastaDoCaminho) && !['01 - Sistema', '05 - Relatórios de repasse MV', '04 - Planilhas de conferência'].some(NC.pastaDoCaminho)), 'busca só nas pastas de ano, mês e NCs');
    ok(await p.evaluate(() => ['', 'App repasse médico', 'Repasse'].every(n => NC.tipoPasta(n) === 'raiz') && NC.tipoPasta('2026-12 - Dezembro') === 'mes' && NC.tipoPasta('02 - Não conformidades') === 'nc' && NC.tipoPasta('03 - Repasse 2027') === 'ano'), 'reconhece pasta raiz, de ano, de mês e de NCs');
    ok(await p.evaluate(() => NC.pastaDoCaminho('03 - Repasse 2027') && NC.pastaDoCaminho('2027-01 - Janeiro')), 'a raiz acha também as competências de 2027');
    await p.evaluate(async () => { await Config.set({ ncSync: { ...Config.get().ncSync, pasta: '02 - Não conformidades' } }, { audit: false }); }); await ir('nao-conformidades/resumo'); await ir('nao-conformidades/pasta');
    ok((await p.textContent('#view')).includes('A pasta ligada é a pasta de NCs de uma competência só') && (await p.textContent('.nc-faixa')).includes('só um pedaço'), 'pasta de um mês ligada: aviso para trocar pela raiz');
    ok(await p.evaluate(() => DB.STORES.ncs === 'id'), 'NCs entram no backup (tabela ncs)');
    if (process.argv[2]) for (const t of ['resumo', 'lista', 'pasta']) { await ir('nao-conformidades/' + t); await p.screenshot({ path: path.join(process.argv[2], `nc-${t}.png`), fullPage: true }); }
    ok(!er.length, 'sem erros no console ' + er.join(' | '));
  } finally { await b.close(); }
  console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
})();
