

## Reformular o PDV — Mais intuitivo, com histórico e linguagem clara

### Problemas atuais
- Terminologia técnica ("Sangria", "Suprimento") confunde o lojista
- Sem histórico de caixas anteriores — só mostra o caixa aberto
- Sem guia/explicação para quem nunca usou PDV
- Layout não prioriza as ações mais comuns
- Movimentações recentes mostram pouca informação (sem horário, sem tipo legível)

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/admin/PDV.tsx` | Refatoração completa: (1) Adicionar abas **"Caixa Atual"** e **"Histórico"**. (2) Renomear "Suprimento" → "Entrada de Dinheiro" e "Sangria" → "Retirada de Dinheiro". (3) Adicionar card de boas-vindas/explicação quando caixa fechado, com bullets explicando o que é o PDV. (4) Na aba Histórico, listar caixas fechados com data, valor abertura, fechamento, diferença e status (bateu/sobrou/faltou). (5) Movimentações recentes com horário e label legível |
| `src/components/admin/pdv/CashMovementDialog.tsx` | Renomear labels: "Sangria" → "Retirada de Dinheiro", "Suprimento" → "Entrada de Dinheiro". Placeholders mais claros |
| `src/components/admin/pdv/CashRegisterSummary.tsx` | Renomear "Sangrias" → "Retiradas", "Suprimentos" → "Entradas". Adicionar tooltip/explicação em cada item |
| `src/components/admin/pdv/CloseCashRegister.tsx` | Melhorar texto explicativo no dialog de fechamento |
| `src/components/admin/pdv/OpenCashRegister.tsx` | Adicionar explicação: "Informe quanto dinheiro físico está no caixa agora" |
| `src/components/admin/pdv/CashRegisterHistory.tsx` | **Novo componente** — Tabela com histórico de todos os caixas fechados: data abertura/fechamento, valor abertura, valor esperado, valor declarado, diferença (com badge colorido: verde "Bateu", amarelo "Sobra", vermelho "Falta"), botão para expandir e ver movimentações daquele turno |

### Detalhes da aba "Histórico"

```text
┌──────────────────────────────────────────────────────────┐
│ [Caixa Atual]  [Histórico]                               │
├──────────────────────────────────────────────────────────┤
│ Data         │ Abertura │ Esperado │ Declarado │ Status  │
│ 12/04 08:00  │ R$ 200   │ R$ 850   │ R$ 850    │ ✅ Bateu│
│ 11/04 08:30  │ R$ 150   │ R$ 720   │ R$ 700    │ 🔴 -20 │
│ 10/04 09:00  │ R$ 200   │ R$ 500   │ R$ 510    │ 🟡 +10 │
└──────────────────────────────────────────────────────────┘
```

### Mapa de renomeações

| Atual | Novo |
|-------|------|
| Suprimento | Entrada de Dinheiro |
| Sangria | Retirada de Dinheiro |
| Movimentações recentes | Movimentações do turno |
| Saldo atual | Saldo em caixa |

### Card explicativo (quando caixa fechado)

Aparece no lugar do botão solitário "Abrir Caixa":
- Título: "Ponto de Venda (PDV)"
- Bullets: "Registre vendas presenciais", "Controle entradas e retiradas de dinheiro", "Acompanhe o saldo do caixa em tempo real", "Veja o histórico completo de todos os turnos"
- Botão grande "Abrir Caixa" + link "Ver histórico de caixas anteriores"

### Impacto
- Linguagem acessível para lojistas sem experiência com PDV
- Histórico permite conferência e auditoria por dia/turno
- Referências: Via Varejo (terminologia simples), Bling (histórico de caixas em tabela)

