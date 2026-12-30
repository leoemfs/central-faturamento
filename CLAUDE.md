# Central de Gestão do Faturamento — regras de trabalho

Aplicação local (um HTML, sem internet) para a coordenação do faturamento acompanhar unidades, convênios, entregas e pagamentos.
O dono, Leonardo, **não é desenvolvedor**: usa, testa e pede melhorias. Responda em **português simples e curto**, com uma recomendação clara.

## Por onde começar (economia)
1. Leia `docs/PENDENCIAS.md`: fila aprovada, decisões e o que falta decidir.
2. Procure com `grep` o trecho exato e abra só os arquivos do item. Não releia o projeto todo.
3. **Orçamento de uso:** até **10% do limite semanal por dia**, mais 2% só para anotações. Antes de construir item M ou G, pergunte em uma linha quantos % já foram usados hoje e diga o tamanho. Passou de 10%: só registrar. O Claude não vê o medidor; o número vem do Leonardo.

## Tamanho do pedido (dizer em uma linha antes de construir)
- **P**: texto, cor, ajuste pontual. Sem prévia. Teste só do que mudou.
- **M**: regra, tela pequena, 2 a 5 arquivos. Prévia se mexe na tela. Testes do que mudou + 1 que cubra o caso.
- **G**: tela ou módulo novo, efeito amplo. Prévia sempre. **Sessão nova só para ele**; avisar antes e propor dividir.

Prévia: perguntar antes se **navegável** (mais cara) ou **simples** (mais barata). Só construir depois de aprovada.
Ideia nova no meio de outra tarefa: anotar em `docs/PENDENCIAS.md`, sem construir.
Várias mudanças P/M na mesma versão. Uma sessão por vez mexendo no repositório.

## Sessões
- Propor sessão nova quando a conversa passar de umas 5 tarefas ou 2 dias, quando o assunto mudar ou quando vier um item G.
- Lembrar dos comandos em uma linha no fim da resposta, quando servirem, sem repetir em respostas seguidas:
  - **/nova-sessao** + assunto: monta a mensagem da próxima sessão.
  - **/encerrar-sessao**: só confere se a sessão pode ser encerrada.
  - **/excluir-sessao**: se não houver nada aberto, arquiva a sessão.
- Arquivo que não foi enviado ao GitHub some quando a sessão troca de computador. Enviar antes de encerrar qualquer entrega.

## Regras do projeto
- **Independente** do Repasse Médico e do Central Pessoal: sem código, dados ou arquivos em comum. Eles servem só de referência de método e visual.
  - Única exceção (autorizada em 30/12/2026): a tela Não conformidades **só lê** o `nao_conformidades.json` do Repasse Médico, nunca grava na pasta dele. O código continua separado.
- Funciona sem internet, sem servidor e sem CDN. Nada é enviado para fora do navegador.
- **Dados reais nunca vão para o GitHub** (planilhas, exportação do Power BI, backups): ficam em `dados/`, fora do Git. Testes versionados usam dados fictícios.
- Da exportação do Power BI guardam-se só totais; nunca nome ou CPF de paciente.
- A importação não apaga: preserva confirmações, observações e histórico.
- Não inventar regra de faturamento: confirmar com o Leonardo e registrar em `docs/PENDENCIAS.md`.
- Planilha dos faturistas não leva indicadores do gestor (sem abas de resumo ou pendências).
- **Guia de uso:** mudou algo que a pessoa vê ou faz (tela, aba, botão, aviso, configuração)? Atualizar o guia **no mesmo PR**: texto em `SECOES`, no módulo `Guia` do `index.html`, e subir `ATUALIZADO`. `node test/guia.js` falha se uma tela, aba, link ou nome de botão ficar desatualizado.

## Git
- PR para `main`; antes de abrir, juntar `origin/main`. Sempre mandar o link do PR.
- PR só de documentação (`docs/`, `README.md`, `CLAUDE.md`, `.claude/`): o Claude pode mesclar. PR com código: só quando o Leonardo pedir.
