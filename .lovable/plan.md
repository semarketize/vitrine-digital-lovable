

## Plano: Correção Completa do Erro ".map is not a function" na Loja SocialAds

### Diagnóstico Final

Após análise detalhada do código, identifiquei que o erro `m.map is not a function` persiste porque **ainda existem muitos pontos vulneráveis** onde `.map()`, `.filter()` ou `.forEach()` são chamados em dados externos sem verificação de tipo `Array.isArray()`.

O problema acontece especificamente na loja SocialAds devido a uma combinação de:
1. Dados retornando em formato inesperado (objeto ao invés de array)
2. Condições de corrida durante carregamento inicial  
3. Código minificado em produção (Terser) que não tem verificação de tipo adequada

---

### Arquivos a Modificar

| Arquivo | Linha(s) | Problema |
|---------|----------|----------|
| `src/components/store/OrderBumpCarousel.tsx` | 19-20 | `items.map()` sem verificação |
| `src/components/store/StoreSearchAutocomplete.tsx` | 62 | `products.filter()` sem verificação |
| `src/hooks/useSmartNotifications.ts` | 44 | `notifications.filter()` sem verificação |
| `src/hooks/useAvailabilityAlerts.ts` | 45, 188-194 | `alerts.forEach()` e `.filter()` sem verificação |
| `src/hooks/useOrderBumpProducts.ts` | 28 | `cartCategoryIds.filter()` sem verificação |
| `src/components/store/ProductCard.tsx` | Múltiplas | Verificações adicionais de segurança |

---

### Solução 1: OrderBumpCarousel.tsx (Linhas 19-20)

**Problema**: `items.map()` chamado diretamente sem verificar se `items` é um array válido.

```typescript
// ANTES (linha 19-20)
const cartProductIds = items.map(item => item.product.id);
const cartCategoryIds = [...new Set(items.map(item => item.product.category_id).filter(Boolean))];

// DEPOIS
const safeItems = Array.isArray(items) ? items : [];
const cartProductIds = safeItems.map(item => item.product?.id).filter(Boolean);
const cartCategoryIds = [...new Set(safeItems.map(item => item.product?.category_id).filter(Boolean))];
```

---

### Solução 2: StoreSearchAutocomplete.tsx (Linha 58-65)

**Problema**: `products.filter()` chamado sem verificar se `products` é um array.

```typescript
// ANTES
const suggestions = useMemo(() => {
  if (!value || value.length < 2) return [];
  
  const query = value.toLowerCase();
  return products
    .filter(p => p.name.toLowerCase().includes(query))
    .slice(0, 6);
}, [products, value]);

// DEPOIS
const suggestions = useMemo(() => {
  if (!value || value.length < 2) return [];
  
  // Verificação defensiva
  const safeProducts = Array.isArray(products) ? products : [];
  const query = value.toLowerCase();
  return safeProducts
    .filter(p => p?.name?.toLowerCase().includes(query))
    .slice(0, 6);
}, [products, value]);
```

---

### Solução 3: useSmartNotifications.ts (Linhas 43-45)

**Problema**: `notifications.filter()` chamado diretamente.

```typescript
// ANTES
const unreadNotifications = notifications.filter(n => !n.is_read);

// DEPOIS
const unreadNotifications = useMemo(() => {
  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  return safeNotifications.filter(n => !n.is_read);
}, [notifications]);
```

---

### Solução 4: useAvailabilityAlerts.ts (Linhas 43-50, 188-194)

**Problema**: `alerts.forEach()` e `alerts.filter()` chamados sem verificação.

```typescript
// ANTES (linha 43-50)
const alertsMap = useMemo(() => {
  const map = new Map<string, AvailabilityAlert>();
  alerts.forEach(alert => {
    if (alert.is_active) {
      map.set(`${alert.product_id}-${alert.alert_type}`, alert);
    }
  });
  return map;
}, [alerts]);

// DEPOIS
const alertsMap = useMemo(() => {
  const map = new Map<string, AvailabilityAlert>();
  const safeAlerts = Array.isArray(alerts) ? alerts : [];
  safeAlerts.forEach(alert => {
    if (alert?.is_active) {
      map.set(`${alert.product_id}-${alert.alert_type}`, alert);
    }
  });
  return map;
}, [alerts]);

// ANTES (linhas 188-194)
const activeAlerts = useMemo(() => 
  alerts.filter(a => a.is_active), 
  [alerts]
);

const notifiedAlerts = useMemo(() => 
  alerts.filter(a => !a.is_active && a.notified_at), 
  [alerts]
);

// DEPOIS
const activeAlerts = useMemo(() => {
  const safeAlerts = Array.isArray(alerts) ? alerts : [];
  return safeAlerts.filter(a => a?.is_active);
}, [alerts]);

const notifiedAlerts = useMemo(() => {
  const safeAlerts = Array.isArray(alerts) ? alerts : [];
  return safeAlerts.filter(a => !a?.is_active && a?.notified_at);
}, [alerts]);
```

---

### Solução 5: useOrderBumpProducts.ts (Linha 28)

**Problema**: `cartCategoryIds.filter()` chamado sem verificar se é array.

```typescript
// ANTES
const validCategoryIds = cartCategoryIds.filter(Boolean) as string[];

// DEPOIS
const safeCategories = Array.isArray(cartCategoryIds) ? cartCategoryIds : [];
const validCategoryIds = safeCategories.filter(Boolean) as string[];
```

---

### Solução 6: ProductCard.tsx - Verificações Adicionais

Adicionar verificação de optional chaining para `product.product_images`:

```typescript
// ANTES (linha 78)
const itemImage = item.variant?.image_url || item.product.product_images?.[0]?.image_url;

// Garantir que product_images é tratado com segurança em todos os locais
```

---

### Resumo das Mudanças

| Arquivo | Tipo de Correção |
|---------|------------------|
| `OrderBumpCarousel.tsx` | `Array.isArray()` antes de `.map()` |
| `StoreSearchAutocomplete.tsx` | `Array.isArray()` antes de `.filter()` |
| `useSmartNotifications.ts` | `Array.isArray()` antes de `.filter()` |
| `useAvailabilityAlerts.ts` | `Array.isArray()` antes de `.forEach()` e `.filter()` |
| `useOrderBumpProducts.ts` | `Array.isArray()` antes de `.filter()` |

---

### Detalhes Técnicos

A causa raiz deste problema é que em JavaScript/TypeScript, objetos também podem ter propriedade `length` e até mesmo métodos numéricos, mas não são iteráveis com `.map()`, `.filter()`, etc. Quando o React Query retorna dados em estado de erro ou durante transições, ele pode retornar valores que não são arrays verdadeiros.

A solução padrão defensiva é:

```typescript
const safeArray = Array.isArray(data) ? data : [];
```

Isso garante que:
1. Se `data` for um array válido, ele é usado diretamente
2. Se `data` for `null`, `undefined`, objeto, string ou qualquer outro tipo, um array vazio é retornado

---

### Passos de Verificação

Após implementação:
1. Publicar o projeto novamente
2. Limpar cache do navegador (Ctrl+Shift+R ou Cmd+Shift+R)
3. Acessar a loja SocialAds em `/store/socialads`
4. Verificar console do navegador para novos erros
5. Testar navegação entre produtos e seções da loja

