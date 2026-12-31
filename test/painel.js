// Painel do faturista: a Central grava o arquivo da unidade e o painel (?faturista) só consulta. Dados fictícios. Uso: node test/painel.js [pasta das imagens]
const path = require('path'); const { chromium } = require('playwright'); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log((v ? '✔ ' : '✘ ') + t); };
(async () => {
  const b = await chromium.launch(), arq = 'file://' + path.join(__dirname, '..', 'index.html');
  try {
    const nova = async (q = '') => { const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: process.argv[2] ? 2 : 1 }), er = [];
      p.setDefaultTimeout(6000); p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
      await p.clock.install({ time: new Date('2026-12-30T12:00:00') }); await p.goto(arq + q); await p.waitForTimeout(400); return { p, er }; };
    const ir = async (p, h) => { await p.evaluate(h => { location.hash = h; }, '#/' + h); await p.waitForTimeout(100); };

    // 1) Central: liga o painel, sincroniza as pastas e grava o arquivo de cada unidade
    const { p, er } = await nova(); await p.waitForSelector('#dash-alerts');
    const arquivos = await p.evaluate(async () => {
      XL.read = async buf => JSON.parse(new TextDecoder().decode(buf));
      const planilha = (rems, conv) => JSON.stringify({ sheets: [{ name: 'Remessas', state: 'visible', rows: [['REMESSA', 'CONVÊNIO', 'NF INTERNA', 'VALOR NF INTERNA'], ...rems.map(r => [r, conv, 'NF' + r, 100])].map((c, i) => ({ n: i + 1, c })) }] });
      window.gravados = {};
      const pasta = (id, name, arquivos) => ({ kind: 'directory', name, queryPermission: async () => 'granted',
        getFileHandle: async (n, o) => { if (!o?.create) throw new Error('não existe'); return { createWritable: async () => { let t = ''; return { write: async x => { t += x; }, close: async () => { gravados[id + '/' + n] = t; } }; } }; },
        async *entries() { for (const a of arquivos) yield [a.name, a]; } });
      const arq = (name, txt) => ({ kind: 'file', name, getFile: async () => new File([txt], name, { lastModified: Date.parse('2026-12-29T10:00:00') }) });
      const ps = { u1: pasta('u1', 'P01', [arq('Controle Faturamento - 01 - Centro - 2026.xlsx', planilha(['11111'], 'CONVENIO A'))]), u2: pasta('u2', 'P02', [arq('Controle Faturamento - 02 - Norte - 2026.xlsx', planilha(['22221'], 'CONVENIO B'))]) };
      Pastas.io.obter = async id => ps[id] || null;
      await Data.save('unidades', { id: 'u1', codigo: '1', nome: 'Centro', ativo: true, aliases: [] }, { audit: false }); await Data.save('unidades', { id: 'u2', codigo: '2', nome: 'Norte', ativo: true, aliases: [] }, { audit: false });
      await Data.save('convenios', { id: 'c1', nome: 'CONVENIO A', ativo: true, aliases: [], unidadeIds: ['u1'] }, { audit: false }); await Data.save('convenios', { id: 'c2', nome: 'CONVENIO B', ativo: true, aliases: [], unidadeIds: ['u2'] }, { audit: false });
      await Data.save('faturistas', { id: 'f1', nome: 'Faturista Um', ativo: true, unidadeIds: ['u1'] }, { audit: false });
      await Data.saveMany('ncs', [{ id: 'repasse:n1', origem: 'repasse', competencia: '2026-12', unidade: 'CENTRO', unidadeCod: '1', idAtendimento: '9001', convenio: 'CONVENIO A', natureza: 'nao-lancado', situacao: 'aberta', valor: 80, impactaPagamento: true, historico: [] },
        { id: 'repasse:n2', origem: 'repasse', competencia: '2026-12', unidade: 'NORTE', unidadeCod: '2', idAtendimento: '9002', convenio: 'CONVENIO B', natureza: 'nao-lancado', situacao: 'aberta', valor: 50, impactaPagamento: true, historico: [] }]);
      await Config.set({ pastasUn: { u1: { pasta: 'P01' }, u2: { pasta: 'P02' } }, painelFaturista: { ativo: true, orientacao: { texto: 'Priorizem o convênio A.', data: '2026-12-29' } } }, { audit: false });
      await Pastas.sincronizar(); document.querySelectorAll('.modal-backdrop').forEach(m => m.remove());
      return gravados;
    });
    const a1 = JSON.parse(arquivos['u1/central-faturista.json'] || '{}');
    ok(Object.keys(arquivos).length === 2, 'arquivo do painel gravado na pasta de cada unidade');
    ok(a1.schema === Painel_SCHEMA() && a1.unidadeId === 'u1', 'arquivo identificado (formato e unidade)');
    ok(a1.stores.remessas.length === 1 && a1.stores.remessas[0].remessa === '11111' && a1.stores.ncs.length === 1 && a1.stores.ncs[0].idAtendimento === '9001', 'só os dados da unidade: remessas e NCs dela');
    console.log((arquivos['u1/central-faturista.json'].match(/.{40}("paciente"|"obs"|"auditoria"|"pastasUn"|P01).{40}/g)||[]).join('\n')); ok(!/"paciente"|"auditoria"|"pastasUn"|P01/.test(arquivos['u1/central-faturista.json']) && a1.stores.ncs.every(n => !('obs' in n)), 'sem nome de paciente, observação da NC, histórico nem caminho das pastas');
    ok(a1.orientacao?.texto === 'Priorizem o convênio A.', 'leva a orientação do coordenador');
    await ir(p, 'sincronizacao/pastas'); ok((await p.textContent('#pf-card')).includes('gravado em 2 de 2 pastas'), 'cartão do painel mostra onde foi gravado');
    ok(!er.length, 'Central sem erros ' + er.join(' | ')); await p.close();

    // 2) Painel do faturista: sem pastas, abre em Minhas unidades
    const f = await nova('?faturista'); const q = f.p;
    ok((await q.textContent('#page-title')) === 'Minhas unidades' && (await q.textContent('.brand-nome b')) === 'Painel do Faturista', 'sem pastas: abre em Minhas unidades');
    const menu = await q.locator('#nav a span').allTextContents();
    ok(JSON.stringify(menu) === JSON.stringify(['Início', 'Cronograma', 'Notas e pagamentos', 'Não conformidades', 'Minhas unidades', 'Orientações']), 'menu próprio, sem Sincronização nem Configurações ' + menu);
    await q.evaluate(async txt => {
      const h = { kind: 'directory', name: 'P01', queryPermission: async () => 'granted', getFileHandle: async n => { if (n !== Painel.ARQ) throw new Error('x'); return { getFile: async () => new File([txt], n) }; } };
      const vazia = { kind: 'directory', name: 'P09', queryPermission: async () => 'granted', getFileHandle: async () => { throw new Error('não existe'); } };
      Painel.fio.todas = async () => [{ n: 'fat:1', h }, { n: 'fat:2', h: vazia }]; await Painel.carregar(); Router.render();
    }, arquivos['u1/central-faturista.json']);
    ok((await q.textContent('#view')).includes('1 · Centro') && (await q.textContent('#view')).includes('Sem dados do coordenador'), 'lista as pastas: a da unidade com dados e a sem arquivo');
    await q.selectOption('[data-fp="quem"]', 'Faturista Um'); await q.waitForTimeout(80);
    ok((await q.textContent('#oper')).includes('Faturista Um') && await q.evaluate(() => localStorage.getItem('central-faturista-quem')) === 'Faturista Um', 'escolhe quem está usando');
    ok((await q.textContent('#fat-faixa')).includes('30/12/2026'), 'data dos dados do coordenador à vista');
    await ir(q, 'previsoes'); ok((await q.textContent('#view')).includes('11111') && !(await q.textContent('#view')).includes('22221'), 'Notas e pagamentos mostra só a unidade dele');
    await ir(q, 'nao-conformidades/lista'); const nct = await q.textContent('#view');
    ok(nct.includes('9001') && !nct.includes('9002') && !(await q.locator('[data-nc="ligar"]').count()) && !nct.includes('Pasta do Repasse'), 'NCs só da unidade, sem ligar a pasta do Repasse');
    await ir(q, 'inicio'); ok((await q.textContent('#page-title')) === 'Início', 'Início abre');
    await ir(q, 'cronogramas'); ok((await q.textContent('#page-title')) === 'Cronograma', 'Cronograma abre');
    await ir(q, 'orientacoes'); ok((await q.textContent('#view')).includes('Priorizem o convênio A.'), 'Orientações mostra a do coordenador');
    const bloqueio = await q.evaluate(async () => { try { await Data.save('remessas', { chave: 'x' }); return 'gravou'; } catch (e) { return e.message; } });
    ok(/só consulta/.test(bloqueio), 'painel não grava dados: só consulta');
    ok(await q.evaluate(() => indexedDB.databases().then(l => !l.some(d => d.name === DB.NAME))), 'não cria a base da Central neste navegador');
    if (process.argv[2]) { await ir(q, 'entrada'); await q.screenshot({ path: path.join(process.argv[2], 'painel-entrada.png'), fullPage: true }); await ir(q, 'inicio'); await q.screenshot({ path: path.join(process.argv[2], 'painel-inicio.png'), fullPage: true }); }
    ok(!f.er.length, 'painel sem erros ' + f.er.join(' | '));
  } catch (e) { falhas++; console.log('✘ ' + e.message); } finally { await b.close(); }
  console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
})();
function Painel_SCHEMA() { return 'central-faturamento/painel-faturista'; }
