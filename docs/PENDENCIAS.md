# Pendências e decisões — Central do Faturamento

## Fila aprovada
| # | Item | Tamanho | Situação |
|---|---|---|---|
| 1 | Alertas agrupados por unidade e tipo | M | construído na v0.5.0; falta testar com os dados reais e publicar |
| 2 | Tela de vínculos de convênio | M | pronto para começar |
| 3 | Relatório de pendências por unidade, para o gestor (Excel) | M | pronto para começar |
| 4 | Publicar a ferramenta no GitHub Pages (repositório público) | M | v0.4.0 guardada em `index.html`; site: https://leoemfs.github.io/central-faturamento/ |
| 5 | Conectar pastas do computador ou da rede pelo navegador (Edge/Chrome) | G | sessão própria, prévia antes |

### Item 5 — Conectar pastas (proposta, a aprovar na prévia)
- Parte 1: escolher a pasta uma vez, a ferramenta lembrar dela e um botão «Atualizar da pasta» listar as planilhas novas ou alteradas, com a prévia de importação de sempre. Backup do dia gravado na pasta.
- Parte 2: base compartilhada entre duas pessoas, com escolha nos conflitos.
- Nunca apagar, mover ou alterar as planilhas dos faturistas. Continua possível importar escolhendo arquivos.
- O navegador pode pedir para liberar o acesso de novo ao reabrir.

## Sugestões (não aprovadas)
- Não conformidades (G) e Indicadores (G): itens «futuro» do menu
- Convênio agrupador (UNIMED de todas as unidades) (M)
- Fechar e reabrir competência com justificativa (M)
- Lote e protocolo exigidos só nos convênios marcados no cadastro (P)
- Apelido da unidade no cadastro: Palhano = unidade 17 (P)

## Falta decidir
- Mostrar «Produção 10/2026 · Competência 11/2026»? Hoje a ferramenta usa o mês de atendimento.

## Decidido
- Alertas agrupados: «ciente» no grupo inteiro só para atenção e informativos, com confirmação da quantidade; críticos continuam um a um.
- v0.4.1: a ferramenta pode ser instalada como aplicativo (PWA) e abre sem internet; com internet, vale sempre a versão publicada. Ao lançar versão, rodar `node test/pwa.js` e `node test/alertas.js`.
- Repositório **público**, para publicar a ferramenta. Vão só código e documentação; antes de publicar, conferir se não há dado real no HTML, nas imagens e nos testes.
- Do arquivo local para o site: fazer backup no arquivo e restaurar no site (o navegador separa os dados por endereço).
- Planilha padrão obrigatória a partir de 2027; até lá, as atuais continuam sendo lidas.
- Abas da planilha padrão: Instruções, Remessas (sem coluna fixa) e Listas. Uma por ano: `Controle Faturamento - [código] - [unidade] - [ano].xlsx`.
- Só entram nas listas os convênios que têm este controle.
- LOTE e PROTOCOLO: opcionais; vazio ou N/P (não possui).
- «**» na NF Prefeitura: fora do padrão.
- Previsão vencida: até 30 dias, crítico; acima disso, atenção (pagamento não registrado).
