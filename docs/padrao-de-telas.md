# Padrão de telas da Central (aprovado pelo Leonardo em 23/12/2026)

Mesma linha visual do Repasse Médico, com os aplicativos independentes: o padrão foi refeito aqui, sem código ou arquivo em comum. Quando o padrão mudar lá, a mudança só vem para cá se o Leonardo pedir.

## Níveis
- **Grupo** do menu (título) → **tela** (item do menu, abre uma guia no topo) → **aba** (linha abaixo do topo). Não existe aba dentro de aba: quando parecer preciso, vira outra tela.
- **Seção**: cartão com título. **Função**: botão. **Janela**: edição de um item só, com título e botões fixos.
- Teste para cada coisa nova: outro objeto → tela; outro jeito de ver o mesmo objeto → aba; bloco de informação → seção; algo que se faz → botão; editar um item → janela.

## Aparência
- **Cores:** sempre pelas variáveis do início do `index.html` (`--pri`, `--card`, `--bd`, `--tx`…). Cor fixa quebra o tema escuro.
- **Cores de situação** (crítico, atenção, em dia) têm significado e não mudam com a cor de destaque.
- **Botões:** um principal cheio (`btn-primary`) por tela; os outros contornados. Apagar sempre em vermelho e com confirmação.
- **Tabelas:** cabeçalho na cor de destaque. **Cartões:** borda e sombra leves.
- **Tabela longa:** rola dentro da tela, com o cabeçalho preso. **Números:** com ponto de milhar (`U.fmtInt`).
- **Marcar várias linhas:** opção `marcar` da tabela, faixa `.lote` acima dela, janela única (`Shared.janelaLote`) com resumo e aviso com «Desfazer».
- **Janela com formulário:** Esc e ✕ perguntam antes de descartar o que foi digitado; «Cancelar» fecha direto.
- **Topo:** título à esquerda, com «?» que abre o Guia de uso na seção da tela; operador e ações à direita; guias logo abaixo, presas no alto ao rolar. Em Aparência a pessoa pode prender o topo inteiro («Mais botões»); o que gruda no alto desconta `--preso`.
- **Guias:** Início fixo, no máximo 8; a aberta há mais tempo fecha sozinha.
- **Guia de uso:** índice com busca à esquerda e seção à direita (resumo, passo a passo, abas, situações, perguntas, cuidados). Os rótulos coloridos e as colunas da planilha vêm do próprio código, não são reescritos.
- **Menu:** recolhe no ☰ ou com Ctrl+B; em janela estreita começa recolhido. Contagem de críticos em vermelho.

## Fidelidade à família
- Repasse Médico, Contas a Pagar e Central devem parecer do mesmo projeto. Ao mexer numa peça que existe lá, **conferir medidas, textos e ícones no original**, não aproximar de memória.
- **Ícones do menu:** o mesmo desenho do Repasse para a mesma função (Início, Não conformidades, Configurações).
- **Ícone do aplicativo:** `icones/icone.svg`, com fundo azul-marinho, folha e círculo com $. O que é só da Central: as barras na folha e o anel de andamento. Os PNG são gerados dele, e o mesmo desenho está embutido no `index.html`.

## Preferências de cada pessoa
Tema, cor, menu e guias ficam só no navegador, com nomes que começam por `central-faturamento.` (o endereço é dividido com outros projetos).

## Conferência
`node test/visual.js` percorre todas as telas nos dois temas e acusa texto com pouco contraste ou área clara esquecida no escuro.
