

## Melhorar sistema de Pedidos e Carrinhos Abandonados

### Problemas identificados

1. **Pedido manual vai para carrinho abandonado ou dá erro** — precisa investigar o fluxo do `CreateOrderDialog` e a função `create_order` para garantir que pedidos manuais caem corretamente na tabela `orders`
2. **Carrinhos abandonados sem Kanban** — atualmente exibidos apenas em tabela/lista, sem visão de pipeline como os pedidos
3. **Sem botão WhatsApp nos pedidos** — o `OrderDetailsDialog` e o `PipelineCard` não têm opção de enviar mensagem WhatsApp ao cliente

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/admin/sales-pipeline/PipelineCard.tsx` | Adicionar botão WhatsApp ao lado do botão de detalhes. Ao clicar, abre WhatsApp com mensagem contextual do pedido |
| `src/components/admin/OrderDetailsDialog.tsx` | Adicionar botão "Enviar WhatsApp" na seção de informações do cliente, usando `generateWhatsAppURL` de `lib/whatsapp.ts` |
| `src/pages/admin/Orders.tsx` | Na aba "Abandonados", adicionar toggle Kanban/Lista (igual aos pedidos). Criar board Kanban com colunas por status: Abandonado, Contatado, Recuperado, Perdido |
| `src/components/admin/abandoned-carts/AbandonedCartsPipelineBoard.tsx` | **Novo componente** — Kanban board para carrinhos abandonados com drag-and-drop entre colunas de status, similar ao `SalesPipelineBoard` |
| `src/components/admin/abandoned-carts/AbandonedCartPipelineCard.tsx` | **Novo componente** — Card draggable para cada carrinho no Kanban, mostrando nome, telefone, total e tempo desde abandono |
| `src/components/admin/CreateOrderDialog.tsx` | Investigar e corrigir qualquer issue que cause o pedido manual ir para carrinho abandonado em vez de `orders` |

### Detalhes do Kanban de Carrinhos Abandonados

```text
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  Abandonados │ │  Contatados  │ │ Recuperados  │ │   Perdidos   │
│  (amarelo)   │ │   (azul)     │ │   (verde)    │ │  (vermelho)  │
│              │ │              │ │              │ │              │
│ [Card drag]  │ │ [Card drag]  │ │ [Card drag]  │ │ [Card drag]  │
│ [Card drag]  │ │              │ │              │ │              │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

- Drag-and-drop atualiza o status no banco (`abandoned` -> `contacted` -> `recovered` / `lost`)
- Cada card mostra: nome do cliente, telefone, valor total, tempo desde abandono, botao WhatsApp
- Header de cada coluna mostra contagem e valor total

### WhatsApp nos Pedidos

- No `PipelineCard`: icone WhatsApp pequeno que abre conversa com mensagem formatada do pedido
- No `OrderDetailsDialog`: botao "Enviar via WhatsApp" que usa `formatOrderMessage` + `generateWhatsAppURL` do `lib/whatsapp.ts` (ja existente)
- Reutiliza toda a infraestrutura de WhatsApp que ja existe no projeto

### Investigacao do bug de pedido manual

- O `CreateOrderDialog` usa `supabase.rpc('create_order', ...)` que deveria inserir na tabela `orders`
- Verificar se a funcao RPC esta correta e se nao ha trigger criando entrada duplicada em `abandoned_carts`
- Se necessario, corrigir a logica para garantir separacao clara

