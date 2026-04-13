

## Criar aba de Clientes (CRM) no painel admin da loja

### Contexto
Atualmente, os dados de clientes existem apenas na tabela `orders` (nome, telefone, documento) e na tabela `customers` (para usuários cadastrados). Não existe uma visão consolidada de clientes por loja nem uma página de CRM no admin.

### Solução

Criar uma tabela `store_customers` que consolida automaticamente os dados de compradores de cada loja, e uma nova página "Clientes" no admin com funcionalidades de CRM.

### Alterações no banco de dados

**Nova tabela `store_customers`:**
- `id` (uuid, PK)
- `store_id` (uuid, FK stores) 
- `customer_name` (text)
- `customer_phone` (text, normalizado)
- `customer_email` (text, nullable)
- `customer_document` (text, nullable)
- `delivery_address` (text, nullable)
- `delivery_zip_code` (text, nullable)
- `notes` (text, nullable) — notas do lojista
- `tags` (text[], nullable) — tags para segmentação (ex: "VIP", "recorrente")
- `total_orders` (int, default 0)
- `total_spent` (numeric, default 0)
- `last_order_at` (timestamptz, nullable)
- `first_order_at` (timestamptz, nullable)
- `created_at`, `updated_at`
- UNIQUE(store_id, customer_phone)

**RLS:** Lojista vê apenas seus clientes (`store_id` = loja do `auth.uid()`)

**Trigger em `orders`:** Ao inserir novo pedido, faz UPSERT em `store_customers` com os dados do comprador, atualizando contadores e data do último pedido.

**Migration para popular dados existentes:** Rodar um INSERT com os dados consolidados dos pedidos já existentes.

### Alterações no frontend

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/admin/Customers.tsx` | **Nova página** — Lista de clientes com busca, filtros, métricas (total de clientes, recorrentes, ticket médio). Cada cliente mostra: nome, telefone, total de pedidos, total gasto, último pedido. Botão WhatsApp e botão "Ver detalhes" |
| `src/pages/admin/AdminLayout.tsx` | Adicionar link "Clientes" no submenu "Gestão" (ícone Users, ao lado de Pedidos) |
| `src/App.tsx` | Adicionar rota `/admin/customers` |
| `supabase/functions/lookup-customer/index.ts` | Atualizar para também buscar na tabela `store_customers` (cross-store), priorizando dados mais recentes |

### Detalhes da página Clientes

```text
┌─────────────────────────────────────────────┐
│ Clientes                        [Exportar]  │
├─────────────────────────────────────────────┤
│ [🔍 Buscar por nome ou telefone...]        │
│                                             │
│ 📊 Métricas rápidas:                       │
│ Total: 48  │  Recorrentes: 12  │  Ticket: R$65 │
│                                             │
│ ┌──────────────────────────────────────────┐│
│ │ Nome      │ Tel    │ Pedidos │ Gasto │ 📱││
│ │ Kamila P. │ 75...  │ 3      │ R$285 │ WA ││
│ │ Brenda M. │ 75...  │ 1      │ R$54  │ WA ││
│ └──────────────────────────────────────────┘│
└─────────────────────────────────────────────┘
```

- Clicar no cliente abre Sheet lateral com: dados completos, histórico de pedidos, notas do lojista, tags
- Botão WhatsApp em cada cliente
- Campo de notas editável no detalhe
- Tags editáveis (para futuro sistema de fidelidade/campanhas)

### Sobre o auto-preenchimento cross-store

O `lookup-customer` já faz busca cross-store na tabela `orders`. Vamos melhorá-lo para também buscar em `store_customers`, que terá dados mais consolidados e atualizados (incluindo email e notas de endereço). Quando o cliente digitar o telefone em qualquer loja, os dados mais recentes serão puxados automaticamente.

### Impacto
- Cada loja terá seu CRM próprio com dados dos compradores
- Super admin (Vitrine) tem acesso à base completa via RLS
- Base preparada para futuras features: fidelidade, campanhas, segmentação
- Auto-preenchimento no checkout fica mais robusto com dados consolidados

