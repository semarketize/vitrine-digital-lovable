

## Plano: Exibir Variações dos Produtos nos Pedidos Lançados Internamente

### Problema Identificado
Quando um pedido é criado pelo painel administrativo (lançamento interno), as variações selecionadas dos produtos não aparecem na listagem de pedidos porque:

1. **Banco de dados**: A função `create_order` ignora o `variant_name` enviado pelo frontend e tenta buscar da tabela `product_variants`. Para produtos com o modelo novo de variações (`variant_settings`), não existe registro nessa tabela, então o campo fica `NULL`.

2. **Interface**: O `OrderDetailsDialog` (detalhes do pedido no admin) não exibe o campo `variant_name`, mesmo quando ele está disponível.

---

### Arquivos a Modificar

| Arquivo | Tipo | Alteração |
|---------|------|-----------|
| **Migration SQL** | Banco | Atualizar função `create_order` para usar `variant_name` do payload |
| `src/components/admin/OrderDetailsDialog.tsx` | Frontend | Exibir `variant_name` nos itens do pedido |

---

### Mudança 1: Atualizar Função `create_order` no Banco

A função atual na linha 341 usa:
```sql
v.variant_name,  -- Busca da tabela product_variants
```

Será alterada para usar o valor do payload com fallback:
```sql
COALESCE(item->>'variant_name', v.variant_name),  -- Prioriza o payload, fallback para product_variants
```

**Lógica:**
- Se o frontend enviar `variant_name` no payload, usa esse valor
- Caso contrário, tenta buscar da tabela `product_variants` (modelo antigo)
- Isso garante compatibilidade com ambos os modelos de variações

---

### Mudança 2: Exibir Variações no `OrderDetailsDialog`

**Antes (linha 143-146):**
```tsx
<div key={item.id} className="flex justify-between text-sm p-2 rounded-lg hover:bg-muted/50 transition-colors">
  <span>{item.quantity}x {item.product_name}</span>
  <span className="font-medium">R$ {item.total_price.toLocaleString(...)}</span>
</div>
```

**Depois:**
```tsx
<div key={item.id} className="flex justify-between text-sm p-2 rounded-lg hover:bg-muted/50 transition-colors">
  <div className="flex-1 min-w-0">
    <span>{item.quantity}x {item.product_name}</span>
    {item.variant_name && (
      <div className="text-xs text-muted-foreground mt-0.5">
        {item.variant_name}
      </div>
    )}
  </div>
  <span className="font-medium flex-shrink-0 ml-2">
    R$ {item.total_price.toLocaleString(...)}
  </span>
</div>
```

---

### Resultado Visual Esperado

**Antes:**
```
┌─────────────────────────────────────────────────┐
│ 📦 Itens do Pedido                              │
├─────────────────────────────────────────────────┤
│ 2x Camiseta Básica                    R$ 79,80  │
│ 1x Caderno Personalizado              R$ 45,00  │
└─────────────────────────────────────────────────┘
```

**Depois:**
```
┌─────────────────────────────────────────────────┐
│ 📦 Itens do Pedido                              │
├─────────────────────────────────────────────────┤
│ 2x Camiseta Básica                    R$ 79,80  │
│   tamanho: M | cor: Azul                        │
│ 1x Caderno Personalizado              R$ 45,00  │
│   tema: Unicórnio | capa: Rosa                  │
└─────────────────────────────────────────────────┘
```

---

### Detalhes Técnicos

#### Migration SQL
```sql
-- Atualizar função create_order para usar variant_name do payload
CREATE OR REPLACE FUNCTION public.create_order(...)
  -- Na parte de INSERT INTO order_items:
  COALESCE(item->>'variant_name', v.variant_name),  -- Prioriza payload
```

#### Frontend - OrderDetailsDialog
```tsx
// Linha 142-147 - Exibir variant_name abaixo do nome do produto
{item.variant_name && (
  <div className="text-xs text-muted-foreground mt-0.5">
    {item.variant_name}
  </div>
)}
```

---

### Impacto

| Componente | Impacto |
|------------|---------|
| Pedidos lançados internamente | ✅ Variações salvas corretamente |
| Pedidos via checkout | ✅ Continua funcionando (já passa variant_name) |
| OrderDetailsDialog (admin) | ✅ Exibe variações |
| OrdersTab (área do cliente) | ✅ Já exibe (sem alteração necessária) |
| Histórico de pedidos | ⚠️ Pedidos antigos continuarão sem variações (dados não existem) |

---

### Ordem de Implementação

1. **Migration SQL** - Atualizar a função `create_order` para salvar o `variant_name` do payload
2. **OrderDetailsDialog** - Adicionar exibição do `variant_name` nos itens

