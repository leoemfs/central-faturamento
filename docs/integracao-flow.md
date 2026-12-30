# Central do Faturamento dentro do Flow — documento para a TI

> Registrado em 30/12/2026, a pedido do Leonardo. **Plano futuro: nada disto foi construído.** O que está em «Como é hoje» foi conferido no código; o que está em «Proposta» depende da TI e do Flow, que não foi analisado aqui.

**Objetivo:** abrir a ferramenta por dentro do Flow, o sistema da empresa, com o login do Flow e os dados em um backend nos servidores da empresa, sem depender do GitHub para funcionar.

O mesmo plano vale para três ferramentas **independentes** (Central do Faturamento, Repasse Médico e Contas a Pagar). Cada uma tem o seu documento e pode entrar no Flow em momento diferente.

## Como é hoje
- Só front-end: `index.html` único (cerca de 400 KB, com CSS, JavaScript e a planilha modelo dentro), mais `sw.js`, `manifest.webmanifest` e `icones/`. **Não tem etapa de montagem**: publicar é copiar esses arquivos.
- Não usa bibliotecas externas nem servidor. Leitura de `.xlsx` feita pelo próprio navegador.
- Entrada: planilhas dos faturistas (`.xlsx`) e exportação do Power BI/MV (`.xlsx`). Saída: Excel, CSV e backup em JSON.
- Uma pessoa por navegador. O «operador» é um nome digitado, sem login.

### Onde ficam os dados
IndexedDB `central-gestao-faturamento` (versão 2). Preferências de tela no `localStorage`, com nomes `central-faturamento.*` e `cgf.*`; não precisam ir para o servidor.

| Base | Chave | Conteúdo |
|---|---|---|
| `config` | chave | Parâmetros gerais |
| `unidades`, `convenios`, `faturistas` | id | Cadastros, com nomes alternativos e vínculos |
| `remessas` | chave | Linha da planilha: unidade, convênio, faturista, competência, fechamento, NFs, lote, protocolo, entrega, previsão, pagamento, valores, glosa e observações |
| `acompanhamento` | chave da remessa | Recebimento e observações da coordenação (não pode ser apagado por importação) |
| `cronogramas`, `entregas`, `feriados` | id / key / id | Regras de prazo, entregas feitas e feriados |
| `mvRemessas`, `mvPendencias` | remessa / id | Totais do MV por remessa e competência |
| `importacoes`, `layouts` | id | Histórico e regras de leitura |
| `alertasEstado`, `auditoria` | id | Alertas vistos e histórico de alterações |
| `notificacoes`, `procedimentos` | id | Reservadas |

### Onde trocar para o backend
No `index.html`, o módulo `DB` é o único que fala com o IndexedDB: `getAll`, `put`, `del`, `delMany`, `trocar` (várias bases em uma transação), `exportAll` e `replaceAll`. O módulo `Data` (cópia em memória) e as telas usam só ele. Trocar o `DB` por um que chame a API preserva o resto; falta acrescentar o controle de versão por registro e a atualização do que outros mudaram.

### Já planejado, e como fica no Flow
- Pastas por unidade (item 5 de `PENDENCIAS.md`): continua útil para ler as planilhas; com backend, os dados deixam de depender da pasta.
- Painel do faturista e acessos (item 9): **com o login do Flow, o link pessoal e o arquivo cifrado na pasta deixam de ser necessários.** O perfil «faturista» e as unidades dele passam a ser conferidos no servidor. Se o Flow já tiver data, vale adiar essa parte para não construir duas vezes.
- Perfis previstos: coordenador (tudo) e faturista (só as próprias unidades e remessas; valores e glosas conforme a permissão).

## Proposta: três fases
| Fase | O que muda | O que a TI faz | O que muda no app |
|---|---|---|---|
| **1. Hospedar** | O app abre em um endereço interno, por um item de menu do Flow. Os dados continuam onde estão hoje | Publica os arquivos estáticos com https e coloca o acesso atrás do login do Flow | Nada ou quase nada |
| **2. Backend** | Os dados saem do navegador e vão para o banco da empresa; todos veem o mesmo, na hora | API, banco, perfis, backup | Troca só a camada que grava e lê; telas e regras ficam |
| **3. Integração** | O app busca direto do MV o que hoje vem de arquivo | Consultas ou serviço de leitura do MV | Importação automática no lugar do arquivo |

Cada fase funciona sozinha. Recomendação: começar pela 1 e só passar à 2 com o login do Flow definido.

## Fase 1: requisitos do servidor
- Servidor de arquivos estáticos (IIS, Nginx, Apache ou o próprio Flow). Não precisa de Node, PHP ou banco.
- **https com certificado aceito pelos computadores da empresa.** Em http comum (fora de `localhost`) o navegador desliga recursos que o app usa ou vai usar: instalação como aplicativo, abertura sem internet e acesso a pastas.
- Tipos de arquivo: `.html` text/html, `.js` e `.mjs` text/javascript, `.webmanifest` application/manifest+json, todos em UTF-8. O IIS costuma não conhecer `.mjs` e `.webmanifest`: cadastrar.
- `index.html`, `sw.js` e `versao.json` (quando existirem) com `Cache-Control: no-cache`, para a versão nova chegar.
- Cada ferramenta em uma pasta própria (ex.: `/apps/central-faturamento/`). Os caminhos do app são relativos; não precisa de regra de reescrita.
- Navegador: Edge ou Chrome atualizado. O app não chama nenhum endereço externo; o servidor pode ficar sem saída para a internet.
- **Abrir em aba própria ou no mesmo endereço do Flow.** Dentro de um quadro (iframe) de outro endereço, o navegador bloqueia a escolha de pastas e separa os dados guardados.
- Se houver política de segurança (CSP): o código e o estilo estão dentro do `index.html`; a política precisa permitir script e estilo da própria página (`'unsafe-inline'`, ou um hash refeito a cada versão), `data:` e `blob:` para imagens e downloads.
- **O endereço definitivo deve ser decidido antes.** O navegador guarda os dados por endereço: ao mudar, cada pessoa faz backup no antigo e restaura no novo.

## Fase 2: backend (ponto de partida para a TI)
Pode ser feito na tecnologia que o Flow já usa. O app precisa de poucas operações, em JSON:

| Operação | Para quê |
|---|---|
| `GET /api/central-faturamento/eu` | Usuário do Flow, perfil e unidades permitidas |
| `GET /api/central-faturamento/{base}?desde=N` | Ler uma base inteira ou só o que mudou depois da versão N |
| `POST /api/central-faturamento/lote` | Gravar ou excluir vários registros de uma vez, **em uma transação** (tudo ou nada) |
| `GET /api/central-faturamento/{base}/{chave}/historico` | Quem mudou, quando, antes e depois |

Regras que o app espera:
- **Controle de versão por registro.** Cada gravação informa a versão que leu; se outra pessoa mudou no meio, a API responde 409 com a versão atual e o app deixa escolher. Nunca sobrescrever em silêncio.
- **O usuário vem do login do Flow**, nunca de um nome digitado. Permissão conferida no servidor, em toda chamada.
- Exclusão lógica (marcar como excluído) e histórico que não pode ser editado.
- Datas em `AAAA-MM-DD`, competência em `AAAA-MM`, valores decimais (nunca texto).

Banco, para começar simples e sem prender o app a um banco específico:
```
registro  (app, base, chave, conteudo_json, versao, excluido, atualizado_por, atualizado_em)   chave única: app + base + chave
historico (id, app, base, chave, acao, antes_json, depois_json, usuario, data_hora)
acesso    (usuario_flow, app, perfil, unidade)
```
Bases que precisarem de relatório ou consulta pesada podem virar tabelas próprias depois.

## Segurança e LGPD
- Guarda totais por remessa, nomes de faturistas e valores financeiros. **Nunca guarda nome ou CPF de paciente**; a exportação do MV pode conter, e o app descarta ao ler. No backend, manter assim: não enviar o arquivo original ao servidor.
- Só rede interna ou VPN, https, backup diário com teste de restauração e registro de acesso.
- Separar homologação e produção. Testar com dados fictícios.
- Os repositórios no GitHub são **públicos**: têm só código e documentação. Endereços internos, senhas, chaves e dados reais ficam com a TI, fora deles. Com a hospedagem na empresa, avaliar deixar os repositórios privados ou levar o código para o servidor de código da empresa.

## Migração
1. Cada pessoa exporta o backup no endereço antigo.
2. A TI importa o backup (JSON com `schemaVersion` e `stores`, uma lista por base) para o banco; na fase 1, basta restaurar na tela Configurações › Backup.
3. Conferir as quantidades e totais dos dois lados antes de liberar.
4. Deixar o endereço antigo só com um aviso do endereço novo.

## Atualização de versão
Copiar os arquivos da pasta do projeto (versão em `APP_VERSION`, no `index.html`). Sugestão: publicar primeiro em homologação, o Leonardo confere, a TI copia para produção e guarda a versão anterior para poder voltar.

## O que a TI precisa responder
- O Flow é feito em quê, e como ele abre outro sistema: item de menu, aba nova ou quadro (iframe)?
- Como o app recebe o usuário logado (sessão, token, AD/SSO)? O Flow já tem perfis e unidades por usuário?
- Qual servidor, banco e endereço interno? Já existe certificado?
- Quem publica versões novas, e como: cópia de pasta ou processo automático?
- O acesso é só na rede interna ou também por VPN?
- Qual a política de backup, retenção e registro de acesso?
- Na fase 3: dá para ler o MV por consulta ou serviço, e quem autoriza?

## Regra para o que for construído daqui em diante
- Não escrever o endereço do site fixo no código.
- Manter gravação e leitura em um lugar só do código, para trocar pelo backend sem mexer nas telas.
- Todo registro novo com chave estável, quem mudou e quando.
