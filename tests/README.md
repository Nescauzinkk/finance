# Testes do Kivo

Duas verificações rápidas, para rodar sempre que mudar algo importante:

```
cd tests
npm install        # só na primeira vez
npm test
```

- **smoke.test.js** abre o app inteiro de mentirinha (banco e gráficos falsos), em 3 cenários de dados
  (normal, usuário novo sem nada e dados "feios"), visita todas as telas, clica em todos os controles nos
  dois temas e falha se houver erro de execução ou texto estranho (`undefined`, `NaN`, `[object Object]`).
  Também confere se Dashboard, Lançamentos e Relatórios abrem no mesmo período.
- **cycles.test.js** testa a lógica dos ciclos (janelas, rótulos, acumulado, projeção, compromissos que terminam),
  inclusive uma verificação de propriedade: 12 ciclos seguidos não deixam buraco nem sobreposição e somam o período inteiro.
- **budget.test.js** testa o orçamento por categoria: gasto x limite por ciclo, as fronteiras (79,9% dentro, 80% e 100% atenção, acima de 100% estourou), a ordem, os alertas, a aba e o cartão do Dashboard.
- **invoice-bank.test.js** testa o ajuste da fatura pelo total do banco (cria, atualiza sem duplicar, remove, banco menor, bordas).
- **alerts.test.js** prova que o alerta de equilíbrio usa o ciclo e não o mês de calendário.
- **simulator.test.js** testa o simulador "e se eu comprar isso?": saídas à vista e parceladas (regras de fatura), saldo com a compra, resumo antes/depois, desenho e dica do gráfico.
- **allowance.test.js** testa o teto diário (quanto pode gastar por dia), inclusive a prova de que o valor previsto para amanhã é o que aparece amanhã.
- **flow.test.js** testa o fluxo do dinheiro: agrupamentos, totais, geometria do diagrama e as listas detalhadas.
- **planner.test.js** testa a renda simulada, várias simulações juntas, a faixa de variação do gráfico e o clique que leva ao dia.
- **sim-report.test.js** testa o Simulador dos Relatórios (variação de receita e despesa por ciclo, em 12 ciclos, em tela cheia).
- **goals.test.js** testa as metas: o aporte sai de uma conta (e o patrimônio não muda), resgate, desfazer, exclusão, histórico de saldo, reserva do "posso gastar" e fluxo.
- **quick-add.test.js** testa o lançamento rápido: onde cada tipo de despesa vai parar (conta, cartão à vista, parcelado, todo mês), receita, transferência, validações e a dica do cartão.
- **edit-entry.test.js** testa a edição de lançamentos no mesmo formato do "+ Novo": conversão do formulário, validações e o efeito de trocar conta/cartão, tipo e situação.
- **indicators.test.js** testa os indicadores gerenciais (poupança, metas, compromissos, essenciais, reserva, endividamento, cartão, variação): contas, semáforos, casos sem dados e a tela.
- **dash-home.test.js** testa o Dashboard: o teto por dia no cartão principal (em ciclo, mês e 30 dias, igual ao do Orçamento) e o cartão de saúde financeira.
- **lanc-list.test.js** testa a lista de lançamentos: grupos por dia, total do dia, texto da linha e as ações de cada tipo.
- **browser/** (opcional, Python + Playwright): abre o app num navegador de verdade e confere o que o jsdom não vê (nada estoura a largura, menus visíveis, formulários cabem). Veja `browser/README.md`.
- **css-theme.test.js** confere o CSS e o `index.html`: variáveis definidas, nada do neon antigo,
  contraste de cores nos temas escuro e claro e o script que escolhe o tema antes de a página aparecer.

Não testa a aparência (cores, espaçamento): isso só o olho vê.
