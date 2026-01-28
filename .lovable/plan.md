

## Plano: Exibir Detalhes Completos dos Produtos nos Carrinhos Abandonados

### Problema Identificado

Na imagem compartilhada, o modal "Detalhes do Carrinho" mostra apenas "Produto" genérico com preço R$ 0,00, em vez dos dados reais do produto. Isso ocorre porque:

1. **Salvamento**: Os dados são salvos com nomes diferentes (`product_name`, `unit_price`) do que o parser espera (`name`, `price`)
2. **Imagem**: O código tenta usar `item.product.image_url` que não existe (deveria usar `product_images[0].image_url`)
3. **Variações**: Os atributos da variante (`attributes`) não são salvos junto com o carrinho

---

### Arquivos a Modificar

| Arquivo | Alteração |
|---------|-----------|
| `src/components/store/CartSidebar.tsx` | Salvar imagem e attributes corretamente |
| `src/components/admin/abandoned-carts/AbandonedCartsTable.tsx` | Corrigir parseCartItems para mapear os campos corretos |

---

### Mudança 1: Corrigir `saveAbandonedCart` no CartSidebar.tsx

**Linhas 136-144 - Antes:**
```tsx
const cartItems = items.map(item => ({
  product_id: item.product.id,
  product_name: item.product.name,
  variant_id: item.variant?.id || null,
  variant_name: item.variant?.variant_name || null,
  quantity: item.quantity,
  unit_price: item.product.current_price + (item.variant?.price_adjustment || 0),
  image_url: item.product.image_url || null,  // ❌ Não existe
}));
```

**Depois:**
```tsx
const cartItems = items.map(item => ({
  product_id: item.product.id,
  product_name: item.product.name,
  variant_id: item.variant?.id || null,
  variant_name: item.variant?.variant_name || null,
  variant_sku: item.variant?.sku || null,
  variant_attributes: item.variant?.attributes || null,
  quantity: item.quantity,
  unit_price: item.product.current_price + (item.variant?.price_adjustment || 0),
  image_url: item.variant?.image_url || item.product.product_images?.[0]?.image_url || null,
}));
```

**Alterações:**
- Adiciona `variant_sku` para mostrar o SKU da variação
- Adiciona `variant_attributes` para salvar os atributos selecionados
- Corrige `image_url` para buscar da variante ou de `product_images[0]`

---

### Mudança 2: Corrigir `parseCartItems` no AbandonedCartsTable.tsx

**Linhas 231-241 - Antes:**
```tsx
const parseCartItems = (items: unknown): CartItem[] => {
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => ({
    id: item.id || "",
    name: item.name || "Produto",          // ❌ Campo errado
    quantity: item.quantity || 1,
    price: item.price || 0,                 // ❌ Campo errado
    variant: item.variant,                   // ❌ Espera objeto, mas está flat
    image: item.image,                       // ❌ Campo errado
  }));
};
```

**Depois:**
```tsx
const parseCartItems = (items: unknown): CartItem[] => {
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => ({
    id: item.product_id || item.id || "",
    name: item.product_name || item.name || "Produto",
    quantity: item.quantity || 1,
    price: item.unit_price || item.price || 0,
    variant: item.variant_id || item.variant_name || item.variant_attributes ? {
      id: item.variant_id,
      name: item.variant_name,
      sku: item.variant_sku,
      attributes: item.variant_attributes,
    } : item.variant,
    image: item.image_url || item.image,
  }));
};
```

**Alterações:**
- Mapeia `product_name` → `name` (com fallback)
- Mapeia `unit_price` → `price` (com fallback)
- Mapeia `image_url` → `image` (com fallback)
- Reconstrói o objeto `variant` a partir dos campos flat salvos

---

### Resultado Visual Esperado

**Antes:**
```
┌─────────────────────────────────────────────────┐
│ 📦 Itens do Carrinho (1)                        │
├─────────────────────────────────────────────────┤
│ Produto                                         │
│ Qtd: 1                              R$ 0,00     │
└─────────────────────────────────────────────────┘
```

**Depois:**
```
┌─────────────────────────────────────────────────┐
│ 📦 Itens do Carrinho (1)                        │
├─────────────────────────────────────────────────┤
│ [📷] Produto de Teste 2                         │
│      Preto                                      │
│      tamanho: M • cor: Preto                    │
│      SKU: ABC123                                │
│      Qtd: 1                         R$ 45,00    │
└─────────────────────────────────────────────────┘
```

---

### Resumo das Correções

| Componente | Campo | Antes | Depois |
|------------|-------|-------|--------|
| CartSidebar | imagem | `item.product.image_url` | `item.variant?.image_url \|\| item.product.product_images?.[0]?.image_url` |
| CartSidebar | variant_sku | ❌ não salvava | `item.variant?.sku` |
| CartSidebar | variant_attributes | ❌ não salvava | `item.variant?.attributes` |
| AbandonedCartsTable | name | `item.name` | `item.product_name \|\| item.name` |
| AbandonedCartsTable | price | `item.price` | `item.unit_price \|\| item.price` |
| AbandonedCartsTable | image | `item.image` | `item.image_url \|\| item.image` |
| AbandonedCartsTable | variant | `item.variant` | Reconstruído de campos flat |

---

### Impacto

| Cenário | Impacto |
|---------|---------|
| Novos carrinhos abandonados | ✅ Dados completos salvos e exibidos |
| Carrinhos abandonados existentes | ⚠️ Continuarão com dados parciais (não temos como migrar) |
| Mensagens WhatsApp de recuperação | ✅ Já usam `product_name` corretamente |
| Performance | ✅ Sem impacto (mesmo volume de dados) |

---

### Benefícios
- Comerciante vê o nome real do produto no carrinho abandonado
- Comerciante vê a variação selecionada (tamanho, cor, etc.)
- Comerciante vê a imagem do produto para identificação visual
- Comerciante vê o preço correto de cada item
- Facilita muito a recuperação de vendas perdidas

