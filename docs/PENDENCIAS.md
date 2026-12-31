# Pendências e decisões — Central do Faturamento

## Fila aprovada
| # | Item | Tamanho | Situação |
|---|---|---|---|
| 1 | Alertas agrupados por unidade e tipo | M | publicado na v0.5.0; falta conferir com os dados reais |
| 2 | Tela de vínculos de convênio | M | pronto para começar |
| 3 | Relatório de pendências por unidade, para o gestor (Excel) | M | pronto para começar |
| 4 | Publicar a ferramenta no GitHub Pages (repositório público) | M | v0.4.0 guardada em `index.html`; site: https://leoemfs.github.io/central-faturamento/ |
| 5 | Conectar pastas do computador ou da rede pelo navegador (Edge/Chrome) | G | uma pasta por unidade feita na v0.10.0 (30/12/2026); falta conferir com as pastas reais; backup na pasta e parte 2 a fazer |
| 6 | Mesmo visual do Repasse Médico, com os aplicativos independentes | G | parte 1 publicada na v0.6.0; ajuste de fidelidade e ícones publicado na v0.6.1, falta conferir com os dados reais; parte 3 (Guia de uso) feita na v0.8.0; parte 2 a aprovar |
| 7 | Baixa em lote de recebimentos e entregas | M | feita na v0.7.0; falta conferir com os dados reais |
| 8 | Avisos na área superior, como no Repasse Médico | M | pedido em 30/12/2026; prévia antes |
| 9 | Painel do faturista (link próprio, telas simples) | G | parte 1a feita na v0.11.0 (30/12/2026): arquivo na pasta da unidade e painel só de consulta; falta conferir com as pastas reais; 1b e partes 2 a 4 a fazer |
| 10 | Tela de Não conformidades, lendo as NCs do Repasse Médico | G | feita na v0.9.0 (30/12/2026); falta conferir com a pasta real do Repasse |

### Ordem recomendada dos pedidos de 30/12/2026 (a aprovar)
Uma sessão por etapa, cada uma com prévia antes:
1. Item 5: uma pasta por unidade, «Sincronizar» e indicar o arquivo, com a faixa de avisos do item 8.
2. Quadro por unidade (situação de cada pasta e planilha), junto com o item 3.
3. Item 9, partes 1 a 4, uma por sessão.

### Item 5 — Conectar pastas (proposta, a aprovar na prévia)
- **Feito na v0.10.0 (30/12/2026)**: aba «Pastas das unidades» em Sincronização de dados (a tela ganhou as abas Pastas das unidades, Importar arquivos, Planilha padrão e Importações realizadas). Prévia simples aprovada pelo Leonardo: `previas/pastas-unidades/1-pastas-v1.png` nos arquivos do projeto. Teste: `node test/pastas.js`.
  - Como ficou: «Indicar pasta» uma vez por unidade; «Sincronizar todas» ou «Sincronizar» na linha. Acha os arquivos com o nome padrão e o código da unidade (todos os anos); sem nome padrão, lê só se houver uma única planilha na pasta; com mais de uma, pede «Indicar arquivo». Só lê as planilhas que mudaram (data de alteração diferente da última importação).
  - Grava direto quando não há dúvida. Dúvida (erro de leitura, código de outra unidade, coluna obrigatória faltando, convênio sem vínculo, remessa que sumiu) não grava: abre a prévia de sempre só com essas planilhas e deixa a lista em «Dúvidas da unidade».
  - Ficou para depois: backup do dia gravado na pasta (precisa de permissão de gravação) e o aviso no topo (item 8).
  - Convênio deixado «sem vínculo» de propósito volta como dúvida a cada sincronização. Se incomodar, criar uma opção «manter sem vínculo».
  - **A confirmar:** «sem atualização» depois de **15 dias** sem mudança na planilha (valor provisório, em `Pastas.DIAS_SEM_ATUALIZACAO`).
- Parte 1: escolher a pasta uma vez, a ferramenta lembrar dela e um botão «Atualizar da pasta» listar as planilhas novas ou alteradas, com a prévia de importação de sempre. Backup do dia gravado na pasta.
- Parte 2: base compartilhada entre duas pessoas, com escolha nos conflitos.
- **Uma pasta por unidade** (pedido em 30/12/2026; amplia a parte 1): não existe pasta central, cada unidade tem a sua.
  - Ligar a pasta de cada unidade uma vez; «Atualizar das pastas» procura planilhas novas ou alteradas em todas e abre a prévia de sempre.
  - Objetivo (Leonardo, 30/12/2026): apertar «Sincronizar» e a ferramenta achar sozinha o .xlsx na pasta indicada e trazer os dados mais recentes, com menos trabalho manual.
  - Proposta, a aprovar: planilha sem dúvida grava direto e mostra um resumo; a prévia abre só quando houver dúvida (unidade ou convênio não reconhecido, coluna faltando, remessa que sumiu, dois arquivos possíveis).
  - Nome do arquivo diferente do esperado (pedido em 30/12/2026): a pessoa indica o arquivo da unidade e a ferramenta passa a procurar aquele. Se ele sumir ou mudar de nome, avisa e pede para indicar de novo; nunca escolhe no palpite.
  - Tela proposta: lista das unidades com a pasta de cada uma e «Indicar pasta» ou «Trocar»; um «Sincronizar» para todas e outro só para uma unidade. No fim, resumo (atualizadas, sem mudança, precisam de atenção).
  - A pasta já diz a unidade. Se o código dentro da planilha for de outra, avisar antes de gravar.
  - Só sincroniza com a ferramenta aberta e ao apertar o botão.
  - Quadro por unidade: pasta ligada ou não, data da última planilha e situação (em dia, sem atualização há X dias, falta ligar). Fazer depois das pastas; juntar com o «Quadro por unidade» das Sugestões.
  - A confirmar com o Leonardo: ele acessa as pastas de todas as unidades pelo computador dele, ou alguma planilha chega por e-mail ou Teams? De quanto em quanto tempo cada unidade deve atualizar (define o atraso)?
- Nunca apagar, mover ou alterar as planilhas dos faturistas. Continua possível importar escolhendo arquivos.
- O navegador pode pedir para liberar o acesso de novo ao reabrir.

### Item 8 — Avisos no topo (pedido em 30/12/2026, prévia antes)
- Referência (imagem do Leonardo): faixa arredondada no topo, entre o título e o operador, com bolinha e cor da situação, texto curto («Equivalências sincronizadas»), o caminho da pasta ou arquivo, um botão de ação («Sincronizar agora») e uma seta que abre mais. Refazer aqui, sem código em comum.
- Serve para avisos pequenos e rápidos do sistema. Um aviso por vez, o mais importante; a seta mostra os outros.
- Proposta de conteúdo, a aprovar: alertas críticos, planilha não encontrada na pasta da unidade, unidade sem atualização e backup atrasado. Clicar leva à tela certa.
- Exemplos: verde «Planilhas sincronizadas» (Sincronizar agora); amarelo «planilha não encontrada» (Indicar arquivo); vermelho «3 alertas críticos» (Ver).
- Os avisos de planilha e pasta dependem do item 5.

### Item 10 — Não conformidades vindas do Repasse Médico (feito na v0.9.0, 30/12/2026)
- **Feito na v0.9.0**: tela com Resumo, Lista de NCs e Pasta do Repasse; «Ligar pasta do Repasse» (o navegador lembra) e «Selecionar pasta» (lê uma vez). Teste: `node test/nc.js`.
- Valor retido = NCs abertas ou em tratativa que impactam o pagamento (regularizadas, em ressalva e não procede ficam fora).
- Situação nova cadastrada no Repasse que não seja aberta, ressalva, regularizada ou não procede conta como «em tratativa».
- **v0.10.2** (pedido de 30/12/2026): ao ligar uma pasta que não é a raiz (mês, NCs ou ano), a Central avisa que só lerá aquele pedaço e pede a raiz; a aba Pasta do Repasse e a faixa avisam enquanto estiver assim.
- **v0.10.1** (pedido de 30/12/2026): «Exportar planilha» na Lista de NCs, no esquema da planilha de NCs do Repasse (abas, colunas, cores, nome do arquivo), importável no Repasse. Nome do paciente e observação saem vazios. A Central passou a guardar título do laudo/estudo, médico e prestadores, para o Repasse reconhecer a mesma NC e não repetir (conferido com a importação do Repasse v3.0.0-alpha.121). NC sem número do atendimento pode repetir: a Central avisa. Em ressalva e Não procede ficam fora das abas, como no Repasse.
- **v0.9.1**: lê `situacoes` [{id, nome, base}] e `naturezas` [{id, nome}] do arquivo; os totais seguem a `base`. Sem esses campos, nomes padrão.
- Pedido (Leonardo, 30/12/2026): criar a tela de Não conformidades (hoje «futuro» no menu) para receber as NCs do Repasse Médico. A pasta de NCs do Repasse é mais estável que as pastas das unidades.
- Prévia simples aprovada («ficou bom»): `previas/nc-central/1-resumo-v1.png` e `2-lista-v1.png` nos arquivos do projeto. Abas **Resumo** (totais por situação, valor retido, quadros por unidade, natureza e faturista), **Lista de NCs** e **Pasta do Repasse**. Faixa no topo com a origem, a data da leitura e «Sincronizar agora».
- Como funciona: a pessoa indica uma vez a pasta raiz do Repasse; no «Sincronizar», a Central acha «AAAA-MM - Mês › 02 - Não conformidades › nao_conformidades.json» de cada competência e **só lê** (nunca grava nessa pasta). Conferir o `schema` do arquivo (`repasse-medico/nao-conformidades-sync`) e avisar se o formato mudar, em vez de ler errado.
- Guardar só: competência, unidade, convênio, responsável, natureza, situação, valor, datas, histórico e **número do atendimento**. **Nunca o nome do paciente** (escolha do coordenador na prévia; o Leonardo pode mudar). Observação livre: a confirmar, porque pode ter dado de paciente.
- Mudanças nas NCs continuam só no Repasse; aqui é leitura.
- Situações e naturezas vêm no próprio arquivo, a partir do Repasse v3.0.0-alpha.121 (PR 174 do repasse-medico): `"situacoes": [{"id","nome","base"}]` e `"naturezas": [{"id","nome"}]`. `base` é a situação de origem (aberta, enviada, tratativa, regularizada, nao-procede ou ressalva): **agrupar os totais pela base**. Ids cadastrados começam com `sit-` e `nat-`. O nome de «enviada» passou a ser «Encaminhada para tratativa». Arquivo gravado por versão anterior não traz esses campos: usar os nomes padrão. Não fixar a lista no código.
- **Futuro** (Leonardo, 30/12/2026): NCs vindas da **conciliação**. Já prever o campo «Origem» (Repasse, Conciliação) na lista e no filtro, e uma faixa por origem.
- Depois: levar as NCs de cada unidade ao painel do faturista (item 9).
- Exceção à regra «independente» do `CLAUDE.md` autorizada pelo Leonardo em 30/12/2026 (só a leitura desse arquivo).
- Observação livre: **não é guardada** até o Leonardo decidir (pode ter dado de paciente).

### Item 9 — Painel do faturista (prévia aprovada em 30/12/2026)
- **Parte 1a, feita na v0.11.0 (30/12/2026)**. Teste: `node test/painel.js`.
  - Central: quadro «Painel do faturista» na aba Pastas das unidades. Ligado (vem desligado), grava `central-faturista.json` na pasta de cada unidade ao sincronizar ou em «Gravar agora». Vão só os dados da unidade: remessas, convênios, cronogramas, entregas, confirmações, totais do MV, NCs (sem nome do paciente, que a Central não guarda, e sem observação livre) e a orientação do coordenador. Não vão histórico, backup nem caminhos de pasta.
  - Painel: o mesmo endereço com `?faturista`. Menu: Início, Cronograma, Notas e pagamentos, Não conformidades, Minhas unidades e Orientações. Reaproveita as telas da Central, **só consulta** (gravar mostra aviso) e não cria a base da Central no navegador. O faturista escolhe o nome e indica as pastas; «Atualizar» relê os arquivos.
  - Falta (parte 1b): links por pessoa com arquivo cifrado e a tela de acessos; cada faturista ver só o seu (hoje vê a unidade toda; os filtros existem); indicadores e planilha padrão no painel; guia de uso próprio (hoje um passo a passo em Orientações); esconder os botões de edição das telas reaproveitadas.
- Pedido: a Central continua sendo o painel do coordenador; o faturista abre um link com telas mais simples, escolhe a unidade dele (às vezes mais de uma, com vários convênios) e vê controle, indicadores, guia de uso, recomendações e orientações do coordenador.
- Limite: o link sozinho abre vazio, porque os dados ficam só no navegador do coordenador.
- Proposta: ao sincronizar, a Central grava um arquivo pequeno de dados na pasta de cada unidade (sem mexer nas planilhas); o faturista abre o link, indica a pasta de cada unidade dele uma vez e o painel junta tudo. Quem não acessa a pasta não vê os dados. Sem servidor.
- Parte 1: link, acessos, Início, pendências, cronograma, indicadores, orientações, planilha padrão e guia. A planilha continua sendo o lugar de preencher.
- Parte 2: Meu fluxo do mês e Andamento na Central (o painel passa a gravar o arquivo do faturista).
- Parte 3: Passo a passo com PDF.
- Parte 4: respostas do faturista («ciente», «resolvido», observação).
- Descartado, salvo decisão do Leonardo: servidor com login, que muda a regra «nada é enviado para fora do navegador».
- Decidido em 30/12/2026: o faturista pode ver valores em R$ e glosas da unidade dele.
- Conteúdo possível: faturado, recebido, glosado e a receber por unidade e convênio (contas a confirmar). As orientações são escritas pelo coordenador na Central.
- Mostra os dados da última sincronização do coordenador, com a data à vista.
- Cuidado: quem acessa a pasta da unidade também vê os valores; conferir os acessos antes de ligar o painel.
- Decidido em 30/12/2026: todos os faturistas usam Edge ou Chrome. Mesma identidade visual da Central, com menu próprio; o faturista indica quem está usando.
- **Prévia aprovada em 30/12/2026** (dados fictícios): imagens em `docs/previas/painel-faturista/`. Ampliada no mesmo dia com fluxo, planilha, passo a passo, guia e andamento. Menu do faturista: Início, Minhas pendências, Meu fluxo do mês, Cronograma, Notas e pagamentos, Indicadores, Unidades e convênios, Planilha padrão, Passo a passo, Orientações, Guia de uso.
- **Pedidos de 30/12/2026 para o painel:**
  - Cada faturista vê **só o seu**; o coordenador vê o de todos (aba Andamento). Proposta: opção por pessoa para ver também as remessas dos colegas, para cobrir férias.
  - Início com indicadores, afazeres e cronograma em calendário.
  - Meu fluxo do mês: o faturista monta as etapas uma vez (dia útil, dia fixo, dia da semana ou antes do prazo do convênio), com lembrete; repete todo mês, pulando fins de semana e feriados. Prazos dos convênios vêm do coordenador.
  - Planilha padrão: baixar por unidade e ano, com nome, código e listas certos. Proposta: «Conferir minha planilha» aponta erros antes da sincronização.
  - Passo a passo: páginas criadas pelo faturista (índice, títulos, passos, avisos, imagens), por exemplo para a entrega de cada convênio, com exportação em PDF pelo próprio navegador. Avisar para não colocar dado de paciente nem senha. Pode alimentar a tela futura «Procedimentos» da Central (a decidir).
  - Guia de uso próprio, passo a passo.
  - Tudo que o faturista cria é gravado em arquivo separado dele na pasta da unidade; a planilha nunca é alterada. A Central lê ao sincronizar, e o painel lê a Central ao «Atualizar»: não é na hora.
- **Acessos dos faturistas** (pedido em 30/12/2026): tela nova na Central em que o coordenador libera, remove e cria link novo para encaminhar, um link por pessoa.
  - Proposta técnica, a testar antes: o arquivo da pasta vai cifrado e cada link traz a chave da pessoa. Remover ou criar link novo troca a chave na próxima sincronização.
  - Limites: sem servidor, a remoção só vale depois de sincronizar; quem guardou cópia de um arquivo antigo e tem o link antigo ainda abre aquela cópia; quem recebe o link de outra pessoa e tem acesso à pasta também entra. Ao desligar alguém, tirar também o acesso à pasta. A Central não sabe quem abriu nem quando.
- A confirmar: se todos acessam **e podem gravar** na pasta da unidade; se um passo a passo pode ser compartilhado com os colegas.

### Não conformidades do Repasse Médico na Central (pedido em 30/12/2026, só registrado; tamanho G)
- Pedido: a Central lê as NCs da pasta do Repasse Médico, mostra ao coordenador os indicadores e a lista, e distribui por unidade (e daí ao painel do faturista, item 9). Ocupa o item «Não conformidades», hoje «futuro».
- Esperar a tela de NCs do Repasse ficar pronta: os campos ainda estão mudando.
- Como é hoje no Repasse: um arquivo por competência, `02 - Não conformidades/nao_conformidades.json` na pasta do mês, com unidade, convênio, natureza e situação de cada NC. A Central só leria esse arquivo, nunca gravaria nele.
- Depende do item 5 (ler pastas).
- Decidido em 30/12/2026 (troca a decisão anterior do mesmo dia): **mostrar o nome do paciente** nas NCs, junto com o ID do atendimento, para facilitar a pesquisa dos laudos. CPF continua de fora.
- Cuidados propostos: o nome vale só para as NCs (da exportação do Power BI continuam só totais); seguir o prazo do Repasse (nome apagado depois de 60 dias, no padrão), também no arquivo do faturista; cada faturista vê só as NCs das unidades dele; backup sem os nomes, ou com aviso; nunca no GitHub.
- A confirmar: abrir exceção na regra de independência só para essa leitura (código continua separado); quais NCs vão para o faturista (convênio, particular, correção de prestador) e se ele responde ou só consulta.

### Item 6 — Mesmo visual do Repasse Médico (parte 1 aprovada em 23/12/2026)
Referência: `docs/padrao-de-telas.md` e `src/styles.css` do repositório `repasse-medico` (vistos na v3.0.0-alpha.115). O padrão é **refeito aqui**, sem arquivo ou código em comum; dados e regras não mudam.
- Parte 1, aparência (**feita na v0.6.0**; regras em `docs/padrao-de-telas.md`): cores, menu lateral (grupos com título, recolher para só ícones), topo, botões, cartões, abas, tabelas, avisos e janelas, mais as **guias** no topo (telas abertas em abas, pedido de 23/12/2026), tema escuro e cor de destaque.
- Parte 2, navegação: busca Ctrl+K no menu, subitens no menu e favoritos.
- Parte 3, extras: Guia de uso (**feita na v0.8.0**).
- Fica próprio da Central: nome, ícone, itens do menu e conteúdo das telas.

### O que dá para reaproveitar do Repasse Médico (levantado em 23/12/2026, v3.0.0-alpha.116; nada aprovado)
Reaproveitar o **método**, refeito aqui; sem código, arquivo ou pasta em comum.

| Ideia | Como é no Repasse | Onde entra aqui | Tamanho |
|---|---|---|---|
| Aparência em Configurações | tema automático, claro ou escuro; 5 cores de destaque; topo que some ou fica preso ao rolar; «Voltar ao padrão»; vale só no navegador da pessoa | tema e cor feitos na v0.6.0; topo ao rolar feito na v0.8.3 | P |
| Selo «só sua» / «da equipe» | mostra se a configuração é da pessoa ou compartilhada | item 5, parte 2 | P |
| Backup diário na pasta | um por dia ao abrir, relido depois de gravar, mantém os últimos 30 e lista para restaurar | item 5, parte 1 | M |
| Restaurar por partes | mostra o que há no arquivo e a pessoa escolhe; guarda antes uma cópia do estado atual | item 5, parte 1 | M |
| Criar pastas padronizadas | mostra antes o que vai criar; nunca apaga, move nem substitui (grava « (2)») | item 5, parte 1; estrutura a definir com o Leonardo | M |
| Gravar os Excel na pasta | opção no lugar de Downloads | item 5, parte 1 | P |
| Sincronização entre duas pessoas | compara a minha versão, a da pasta e a última em comum; só o que os dois mudaram vira escolha; confere a data antes de gravar e relê depois | item 5, parte 2 (referência: `docs/padrao-sincronizacao.md` do Repasse) | G |
| Aviso «Nova versão publicada» | confere ao abrir e a cada 30 min; botão «Atualizar agora» | versão junto com outra mudança | P |
| Testes automáticos no GitHub | rodam a cada envio | junto com a próxima versão | P |

- Cuidado: os dois sites ficam em `leoemfs.github.io`, e o navegador guarda os dados por endereço. Toda chave nova da Central precisa de nome próprio, para não misturar com as do Repasse.
- Não trazer: regras de repasse, equivalências TUSS, modelos de exportação e as pastas do Repasse.

## v0.6.2 — rapidez e acabamento (24/12/2026, falta conferir com os dados reais)
Medido com 12 mil remessas fictícias:
- Previsões de pagamento abria em 1 s e agora abre em menos de 0,1 s (a demora era a ordenação da tabela). Trocar de tela: de 50 a 140 ms para menos de 30 ms; os alertas só são recalculados quando algum dado muda.
- Previsões: soma em R$ do que está filtrado ou pesquisado; salvar uma remessa mantém a ordem e a quantidade na tela.
- Tabelas longas: cabeçalho preso e barra de rolagem à vista. Números com ponto de milhar.
- Janelas: Esc ou ✕ com algo digitado pergunta antes de descartar.

## v0.7.0 — baixa em lote (prévia aprovada em 24/12/2026)
- Previsões: caixa em cada linha, faixa com quantidade e soma em R$, «Marcar as … da lista» e uma data de recebimento para todas. As marcadas continuam ao trocar pesquisa ou filtro, com aviso de quantas estão fora da lista atual.
- Lista de entregas: igual, com a data da entrega; o protocolo é preenchido depois, em cada uma.
- Colunas de Previsões: faturista embaixo da unidade e competência embaixo da remessa («est.» = estimada), para a coluna Pagamento caber em 1366 px. Não dá mais para ordenar por essas duas; os filtros continuam.
- Corrigido da v0.6.2: «Mostrar mais» e salvar uma remessa jogavam a lista de volta ao topo.

## v0.8.0 — Guia de uso (prévia aprovada em 24/12/2026)
- Item novo no menu, em Configurações, com 13 seções: começar (o mês em 6 passos, primeira vez, menu), uma por tela, instalar e backup, planilha padrão, glossário e perguntas. Busca sem acento, botão que abre a tela e links para cada aba.
- Refeito aqui, no método do Repasse, sem código em comum. Falta o Leonardo ler e dizer o que não ficou claro.
- Atualizar junto com cada mudança de tela (regra no `CLAUDE.md`; teste `test/guia.js`).

## v0.8.1 — vínculo de convênio inativado (pedido em 24/12/2026)
- Corrigido: ao importar depois de inativar um convênio, as remessas dele que não estão no MV ficavam «sem vínculo» ou passavam, sem aviso, para um convênio ativo de nome parecido. Agora continuam no convênio inativo, enquanto o nome na planilha for o mesmo.
- Só mudam de convênio se um ativo tiver exatamente aquele nome ou nome alternativo, se o nome mudar na planilha ou se a pessoa escolher outro na prévia.
- Remessa nova não entra sozinha em convênio inativo; escolhido na prévia, agora fica valendo (antes se perdia).
- Vínculo perdido antes desta versão não volta sozinho: escolher o convênio na prévia da próxima importação.

## v0.8.2 — «?» em cada tela (pedido em 24/12/2026)
- Ao lado do título, abre o Guia de uso na seção daquela tela; em Backup e restauração, na seção de backup. Não aparece no próprio guia nem nas telas futuras.
- Tela nova ganha o «?» sozinha quando tiver seção no guia com o mesmo nome interno.

## v0.8.3 — topo preso ao rolar (pedido em 30/12/2026)
- Configurações › Geral › Aparência: «Mais tela» (só as guias presas, como era; continua o padrão) ou «Mais botões» (título, operador e botões também presos). Em janela com menos de 600 px de altura, só as guias.

## Sugestões (não aprovadas)
Levantadas em 24/12/2026, na ordem recomendada:
- **Quadro por unidade** (M): uma linha por unidade com fechamento, NF e previsão pendentes, vencidas em R$ e data da última planilha; clicar aplica o filtro. Usa as mesmas contas do item 3 da fila: fazer juntos.
- **Busca Ctrl+K** (M): já prevista no item 6, parte 2; achar também remessa, NF e convênio.
- **Indicadores, parte 1** (G): onde as remessas param (fechamento → NF → pagamento, em dias e R$), pagas até a previsão, glosa e faturado × recebido por competência. As datas já vêm das planilhas; regras de cada conta a confirmar.

Futuro (pergunta do Leonardo em 30/12/2026):
- **Entrar no Flow, o sistema da empresa** (pedido em 30/12/2026): documento para a TI em `docs/integracao-flow.md`, com o que publicar, o backend proposto, migração e perguntas. Decidir antes de construir os links e o arquivo cifrado do painel do faturista (item 9): com o login do Flow eles deixam de ser necessários.
- **Hospedar no servidor da empresa**, sem depender do GitHub (é a fase 1 do Flow). Etapa A (P/M, com a TI): publicar os mesmos arquivos em um endereço interno **com https** (sem ele o navegador não libera pastas, instalação nem os links cifrados). Migrar com backup e restauração; indicar as pastas de novo e refazer os links dos faturistas. Etapa B (G, projeto à parte): servidor com login e banco de dados, para sincronizar na hora; muda a regra «sem servidor».
- Cuidado desde já: não escrever o endereço do site fixo no código; o link do faturista deve usar o endereço em que a Central está aberta.

Anteriores:
- Não conformidades (G): item «futuro» do menu
- Convênio agrupador (UNIMED de todas as unidades) (M)
- Fechar e reabrir competência com justificativa (M)
- Lote e protocolo exigidos só nos convênios marcados no cadastro (P)
- Apelido da unidade no cadastro: Palhano = unidade 17 (P)

## Falta decidir
- Mostrar «Produção 10/2026 · Competência 11/2026»? Hoje a ferramenta usa o mês de atendimento.

## Decidido
- Baixa em lote: o valor recebido fica **vazio**; remessa já paga não pode ser marcada; data no futuro não é aceita; observações antigas são mantidas; uma linha de histórico por registro; «Desfazer» por 12 segundos, sem mexer no que foi mudado depois.
- Alertas agrupados: «ciente» no grupo inteiro só para atenção e informativos, com confirmação da quantidade; críticos continuam um a um.
- v0.4.1: a ferramenta pode ser instalada como aplicativo (PWA) e abre sem internet; com internet, vale sempre a versão publicada. Ao lançar versão, rodar `node test/pwa.js`, `node test/alertas.js`, `node test/visual.js`, `node test/uso.js`, `node test/lote.js`, `node test/guia.js`, `node test/vinculo.js`, `node test/nc.js`, `node test/pastas.js` e `node test/painel.js`.
- Repositório **público**, para publicar a ferramenta. Vão só código e documentação; antes de publicar, conferir se não há dado real no HTML, nas imagens e nos testes.
- Do arquivo local para o site: fazer backup no arquivo e restaurar no site (o navegador separa os dados por endereço).
- Planilha padrão obrigatória a partir de 2027; até lá, as atuais continuam sendo lidas.
- Abas da planilha padrão: Instruções, Remessas (sem coluna fixa) e Listas. Uma por ano: `Controle Faturamento - [código] - [unidade] - [ano].xlsx`.
- Só entram nas listas os convênios que têm este controle.
- LOTE e PROTOCOLO: opcionais; vazio ou N/P (não possui).
- «**» na NF Prefeitura: fora do padrão.
- Previsão vencida: até 30 dias, crítico; acima disso, atenção (pagamento não registrado).
