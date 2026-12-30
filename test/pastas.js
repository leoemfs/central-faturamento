// Pastas das unidades (dados fictícios, pastas simuladas). Uso: node test/pastas.js [pasta das imagens] (precisa do Playwright com Chromium)
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: process.argv[2] ? 2 : 1 }), er = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.clock.install({ time: new Date('2026-12-30T12:00:00') });
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForSelector('#dash-alerts');
    const ir = async h => { await p.evaluate(h => { location.hash = h; }, '#/' + h); await p.waitForTimeout(80); };
    await p.evaluate(async () => {
      // Planilha simulada: o conteúdo do arquivo é o JSON da pasta de trabalho, lido no lugar do .xlsx
      XL.read = async buf => JSON.parse(new TextDecoder().decode(buf));
      window.planilha = (rems, conv = 'CONVENIO A') => JSON.stringify({ sheets: [{ name: 'Remessas', state: 'visible', rows: [['REMESSA', 'CONVÊNIO', 'NF INTERNA', 'VALOR NF INTERNA'], ...rems.map(r => [r, conv, 'NF' + r, 100])].map((c, i) => ({ n: i + 1, c })) }] });
      window.gravacoes = 0;
      const arq = (name, txt, lastModified) => ({ kind: 'file', name, getFile: async () => new File([txt], name, { lastModified }), createWritable: async () => { gravacoes++; throw new Error('não pode gravar'); } });
      window.pastas = {};
      window.pasta = (id, name, arquivos) => { pastas[id] = { kind: 'directory', name, queryPermission: async () => 'granted', removeEntry: async () => { gravacoes++; }, getFileHandle: async () => { gravacoes++; throw new Error('x'); },
        async *entries() { for (const a of arquivos) yield [a.name, a]; } }; };
      window.arq = arq;
      Pastas.io.obter = async id => pastas[id] || null;
      for (const [id, codigo, nome] of [['u1', '1', 'Centro'], ['u2', '2', 'Norte'], ['u3', '3', 'Sul'], ['u4', '4', 'Leste'], ['u5', '5', 'Oeste']]) await Data.save('unidades', { id, codigo, nome, ativo: true, aliases: [] }, { audit: false });
      await Data.save('convenios', { id: 'c1', nome: 'CONVENIO A', ativo: true, aliases: [], unidadeIds: [] }, { audit: false });
      const t = Date.parse('2026-12-29T10:00:00');
      pasta('u1', 'P01 Centro', [arq('Controle Faturamento - 01 - Centro - 2026.xlsx', planilha(['11111', '11112']), t), arq('~$Controle Faturamento - 01 - Centro - 2026.xlsx', 'x', t), arq('notas.txt', 'x', t)]);
      pasta('u2', 'P02 Norte', [arq('Faturamento Norte v2.xlsx', planilha(['22221']), t), arq('Rascunho.xlsx', planilha(['99999']), t)]);
      pasta('u3', 'P03 Sul', [arq('Controle Faturamento - 03 - Sul - 2026.xlsx', planilha(['33331'], 'CONVENIO DESCONHECIDO'), t)]);
      pasta('u5', 'P05 Oeste', [arq('Controle Faturamento - 05 - Oeste - 2026.xlsx', planilha(['55551']), Date.parse('2026-12-01T10:00:00'))]);
      await Config.set({ pastasUn: { u1: { pasta: 'P01 Centro' }, u2: { pasta: 'P02 Norte' }, u3: { pasta: 'P03 Sul' }, u5: { pasta: 'P05 Oeste' } } }, { audit: false });
    });

    await ir('sincronizacao'); ok(await p.locator('.tabs a.on').textContent() === 'Pastas das unidades', 'Sincronização abre na aba Pastas das unidades');
    ok((await p.locator('#pu-tbl tbody tr').count()) === 5, 'uma linha por unidade');
    await p.locator('[data-pu="todas"]').click(); await p.waitForFunction(() => Config.get().pastasUnSinc && [...document.querySelectorAll('.modal h3')].some(h => /Prévia/.test(h.textContent)));
    const r = await p.evaluate(() => ({ s: Object.fromEntries(Object.entries(Config.get().pastasUn).map(([k, v]) => [k, v.sinc?.situacao])), rem: Data.all('remessas').map(x => x.remessa).sort(), mot: Config.get().pastasUn.u3.sinc.motivos, titulo: document.querySelector('.modal h3').textContent, arqPrevia: [...document.querySelectorAll('.modal .card-h h3')].map(h => h.textContent) }));
    ok(r.s.u1 === 'atualizada' && JSON.stringify(r.rem) === JSON.stringify(['11111', '11112', '55551']), 'planilha sem dúvida grava direto (o ~$ e o .txt ficam de fora) ' + JSON.stringify(r));
    ok(r.s.u2 === 'escolher', 'dois arquivos fora do padrão: pede para indicar, sem escolher no palpite');
    ok(r.s.u3 === 'atencao' && /CONVENIO DESCONHECIDO/.test(r.mot.join(' ')) && !r.rem.includes('33331'), 'convênio não reconhecido: nada gravado e a dúvida fica anotada');
    ok(/Prévia da importação/.test(r.titulo) && r.arqPrevia.length === 1 && /03 - Sul/.test(r.arqPrevia[0]), 'a prévia de sempre abre só com a planilha em dúvida');
    await p.locator('.modal [data-close]').click(); await p.waitForTimeout(80); if (await p.locator('.modal').count()) { await p.locator('.modal-f .btn', { hasText: /Sair|Fechar|Descartar/ }).first().click().catch(() => {}); }
    await ir('sincronizacao/pastas');
    const chips = await p.locator('#pu-tbl tbody tr').evaluateAll(l => l.map(tr => tr.querySelector('.chip')?.textContent));
    ok(JSON.stringify(chips) === JSON.stringify(['Atualizada', 'Indicar o arquivo', 'Precisa de atenção', 'Falta ligar', 'Sem atualização há 29 dias']), 'situação de cada unidade, com dias sem atualização ' + chips);
    ok((await p.textContent('#view')).includes('Dúvidas da 3 · Sul'), 'quadro com as dúvidas da unidade');

    // Indicar arquivo da unidade 2
    await p.locator('#pu-tbl [data-pu="arquivo"][data-un="u2"]').click(); await p.waitForSelector('.modal [name="pu-arq"]');
    ok((await p.locator('.modal [name="pu-arq"]').count()) === 3, 'lista as planilhas da pasta e a opção do nome padrão');
    await p.locator('.modal label', { hasText: 'Faturamento Norte v2.xlsx' }).click(); await p.locator('.modal-f .btn', { hasText: 'Usar este arquivo' }).click(); await p.waitForTimeout(400);
    const r2 = await p.evaluate(() => ({ c: Config.get().pastasUn.u2, rem: Data.all('remessas').map(x => x.remessa) }));
    ok(r2.c.arquivo === 'Faturamento Norte v2.xlsx' && r2.c.sinc.situacao === 'atualizada' && r2.rem.includes('22221') && !r2.rem.includes('99999'), 'passa a ler só o arquivo indicado');

    // De novo: sem mudança. Depois o arquivo indicado some
    const r3 = await p.evaluate(async () => { const s = await Pastas.sincronizar(['u1', 'u2']); return s; });
    ok(r3.u1.situacao === 'sem-mudanca' && r3.u2.situacao === 'sem-mudanca', 'planilha igual à anterior não é lida de novo');
    const r4 = await p.evaluate(async () => { pasta('u2', 'P02 Norte', [arq('Rascunho.xlsx', planilha(['99999']), 1)]); return (await Pastas.sincronizar(['u2'])).u2; });
    ok(r4.situacao === 'nao-encontrada' && /não está mais na pasta/.test(r4.detalhe), 'arquivo indicado sumiu: avisa e pede de novo');

    // Remessa que sumiu e código de outra unidade: vão para a prévia
    const r5 = await p.evaluate(async () => { document.querySelectorAll('.modal-backdrop').forEach(m => m.remove());
      pasta('u1', 'P01 Centro', [arq('Controle Faturamento - 01 - Centro - 2026.xlsx', planilha(['11111']), Date.parse('2026-12-30T09:00:00'))]);
      const a = (await Pastas.sincronizar(['u1'])).u1; document.querySelectorAll('.modal-backdrop').forEach(m => m.remove());
      pasta('u4', 'P04 Leste', [arq('Planilha Leste.xlsx', JSON.stringify({ sheets: [{ name: 'Instruções', state: 'visible', rows: [{ n: 1, c: ['Código da unidade', '3'] }] }, ...JSON.parse(planilha(['44441'])).sheets] }), 1)]);
      await Config.set({ pastasUn: { ...Config.get().pastasUn, u4: { pasta: 'P04 Leste' } } }, { audit: false });
      const b4 = (await Pastas.sincronizar(['u4'])).u4; document.querySelectorAll('.modal-backdrop').forEach(m => m.remove());
      return { a, b4, aus: Data.get('remessas', 'u1|11112')?.ausente, rem: Data.all('remessas').map(x => x.remessa) }; });
    ok(r5.a.situacao === 'atencao' && /sumiu/.test(r5.a.motivos.join(' ')) && !r5.aus, 'remessa que sumiu não é marcada sem a prévia');
    ok(r5.b4.situacao === 'atencao' && /outra unidade/.test(r5.b4.motivos.join(' ')) && !r5.rem.includes('44441'), 'planilha única na pasta é lida; código de outra unidade vai para a prévia, sem gravar');
    ok(await p.evaluate(() => gravacoes) === 0, 'nada é gravado, movido ou apagado nas pastas');

    // Navegador sem pastas
    await p.evaluate(() => { window.showDirectoryPicker = undefined; }); await ir('inicio'); await ir('sincronizacao/pastas');
    ok((await p.textContent('#view')).includes('Este navegador não deixa ligar pastas') && await p.locator('[data-pu="todas"]').isDisabled(), 'sem Edge ou Chrome: avisa e manda para Importar arquivos');
    for (const t of ['arquivos', 'planilha', 'importacoes']) { await ir('sincronizacao/' + t); }
    ok(await p.locator('#in-fat').count() === 0 && await p.locator('#imp-tbl').count() === 1, 'as outras abas abrem');
    if (process.argv[2]) { await ir('sincronizacao/pastas'); await p.screenshot({ path: path.join(process.argv[2], 'pastas.png'), fullPage: true }); }
    ok(!er.length, 'sem erros no console ' + er.join(' | '));
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); }
  console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
})();
