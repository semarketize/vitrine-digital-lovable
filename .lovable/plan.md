

## Implementar funcionalidade de PDV (Ponto de Venda)

### O que ja existe

O sistema ja tem uma base solida para vendas:
- Criacao de pedidos manuais (`CreateOrderDialog`) com selecao de produtos, variantes, cupons
- Metodos de pagamento configurados (PIX, dinheiro, cartao, boleto, debito) com descontos por forma
- Tabela `orders` com `payment_method`, `payment_discount`
- Tabela `store_customers` com CRM
- Pipeline de vendas com Kanban
- Relatorios de vendas com graficos

### O que falta para ser um PDV completo

| Funcionalidade | Descricao |
|---|---|
| **Tela dedicada de PDV** | Interface otimizada para venda rapida, sem menus extras, foco em adicionar produtos e finalizar |
| **Controle de caixa (abertura/fechamento)** | Registrar abertura com valor inicial, fechamento com conferencia, historico de caixas |
| **Registro de entradas e saidas avulsas** | Sangrias (retirada de dinheiro) e suprimentos (entrada de dinheiro) durante o dia |
| **Resumo financeiro do caixa** | Total vendido por forma de pagamento, quantidade de vendas, troco, sangrias, saldo final |
| **Busca rapida de produtos** | Campo de busca com autocomplete instantaneo para agilizar a venda |
| **Recibo simplificado** | Gerar recibo para impressao ou compartilhamento via WhatsApp |

### Alteracoes no banco de dados

**Nova tabela `cash_registers`:**
- `id`, `store_id`, `opened_by` (uuid), `opened_at`, `closed_at`
- `opening_amount` (valor inicial do caixa)
- `closing_amount` (valor declarado no fechamento)
- `expected_amount` (valor calculado pelo sistema)
- `difference` (diferenca entre declarado e esperado)
- `status` (open/closed)
- `notes`
- RLS: lojista ve apenas seus caixas

**Nova tabela `cash_movements`:**
- `id`, `cash_register_id`, `store_id`, `type` (sale/withdrawal/supply/refund)
- `amount`, `payment_method`, `description`, `order_id` (nullable, link com pedido se for venda)
- `created_at`, `created_by`
- RLS: lojista ve apenas seus movimentos

**Trigger:** Ao criar pedido, se houver caixa aberto para a loja, inserir automaticamente um `cash_movement` do tipo `sale`

### Alteracoes no frontend

| Arquivo | O que muda |
|---|---|
| `src/pages/admin/PDV.tsx` | **Nova pagina** — Tela de PDV com: busca rapida de produtos, lista de itens da venda, selecao de forma de pagamento, botao finalizar, resumo do caixa aberto |
| `src/components/admin/pdv/OpenCashRegister.tsx` | Dialog para abrir caixa com valor inicial |
| `src/components/admin/pdv/CloseCashRegister.tsx` | Dialog para fechar caixa com conferencia e resumo |
| `src/components/admin/pdv/CashMovementDialog.tsx` | Dialog para registrar sangria ou suprimento |
| `src/components/admin/pdv/CashRegisterSummary.tsx` | Card com resumo do caixa atual (vendas, sangrias, saldo) |
| `src/components/admin/pdv/PDVProductSearch.tsx` | Busca instantanea de produtos com autocomplete |
| `src/components/admin/pdv/SaleReceipt.tsx` | Componente de recibo para impressao |
| `src/pages/admin/AdminLayout.tsx` | Adicionar link "PDV" no menu (icone de caixa registradora) |
| `src/App.tsx` | Adicionar rota `/admin/pdv` |

### Fluxo do PDV

```text
1. Lojista abre o caixa (informa valor inicial)
2. Tela de venda rapida:
   - Busca produto > adiciona a lista > define quantidade
   - Seleciona forma de pagamento
   - Finaliza venda (cria pedido + movimento de caixa)
   - Opcional: gera recibo
3. Durante o dia: registra sangrias e suprimentos
4. No final: fecha o caixa (informa valor em caixa, sistema calcula diferenca)
```

### Detalhes da tela de PDV

```text
┌─────────────────────────────────────────────────────┐
│ PDV - Caixa #12 (aberto as 08:00)     [Fechar Caixa]│
├──────────────────────┬──────────────────────────────┤
│ [Buscar produto...]  │  Resumo do Caixa             │
│                      │  Vendas: R$ 1.250,00          │
│ Produto A   x2  R$50│  Sangrias: -R$ 200,00         │
│ Produto B   x1  R$30│  Suprimentos: +R$ 100,00      │
│ [-] [+] [Remover]    │  Saldo: R$ 1.150,00           │
│                      │                              │
│ Subtotal: R$ 130,00  │  [+ Sangria] [+ Suprimento]  │
│ Desconto: -R$ 10,00  │                              │
│ Total: R$ 120,00     │                              │
│                      │                              │
│ Pagamento: [PIX] [$$]│                              │
│ Cliente: (opcional)  │                              │
│                      │                              │
│ [FINALIZAR VENDA]    │                              │
└──────────────────────┴──────────────────────────────┘
```

### Impacto
- Lojistas podem usar o sistema como PDV fisico
- Controle financeiro completo de entradas e saidas por turno/dia
- Vendas do PDV alimentam o mesmo pipeline de pedidos e CRM
- Dados de caixa servem para relatorios financeiros futuros
- Recibos podem ser impressos ou enviados via WhatsApp

