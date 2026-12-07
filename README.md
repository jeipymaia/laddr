# laddr 🪜

escada de modelos pro Claude Code: o chat fica no **sonnet** (barato) e só manda pro modelo caro o que é difícil.

| tarefa | quem faz |
|---|---|
| dia a dia (construir, mudar texto, cor) | sonnet, no próprio chat |
| busca no código, coisa repetitiva | ajudante haiku |
| visual, login, pagamento, bug cabeludo, code review | ajudante opus |
| planejar feature, auditoria de segurança | ajudante fable |

no primeiro pedido de cada chat ele pergunta quais degraus tu quer ligar.
em cima da caixa de texto aparece um painel com quanto cada modelo gastou hoje, e o botão `board ↗` abre o histórico no navegador.

## instalar

cola no terminal, uma linha de cada vez:

```bash
claude plugin marketplace add jeipymaia/laddr
```

```bash
claude plugin install laddr@laddr
```

depois manda `/reload-plugins` no Claude (ou fecha e abre de novo) e deixa o modelo padrão no **sonnet**.

pra atualizar:

```bash
claude plugin marketplace update laddr
```

```bash
claude plugin update laddr@laddr
```

## usar

- conversa normal no chat sonnet. quando for algo difícil, ele chama o ajudante sozinho e te avisa.
- quer um chat inteiro no opus? fala **"sobe"**.
- botão `● ladder` no painel liga/desliga a escada. `–` minimiza o painel.

## tirar

```bash
claude plugin uninstall laddr@laddr
```

os gastos anotados ficam em `~/.config/laddr` (pode apagar se quiser).
o painel lê os arquivos do app do Claude no Mac; em outro sistema o resto funciona, só a parte de sessões linkadas não.
