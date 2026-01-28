

## Plano: Correção Abrangente do Erro ".map is not a function"

### Diagnóstico Atualizado

O erro persiste porque existem **múltiplos pontos vulneráveis** onde `.map()`, `.filter()` ou `.slice()` são chamados sem verificação de tipo. As correções anteriores não cobriram todos os locais.

**Arquivos identificados com problemas:**

| Arquivo | Linha(s) | Problema |
|---------|----------|----------|
| `src/hooks/useFavorites.ts` | 165-172 | `favorites.filter()` sem verificar se é array |
| `src/hooks/useRecommendations.ts` | 37, 41 | `productFavorites.map()` e `storeFavorites.map()` sem verificação |
| `src/hooks/useViewHistory.ts` | 106 | `viewHistory.map()` sem verificação |
| `src/components/store/FeaturedProducts.tsx` | 74 | `products.map()` sem verificação |
| `src/components/store/ProductGrid.tsx` | 34 | `products.map()` sem verificação |
| `src/components/store/RecommendedProducts.tsx` | 47 | `recommendedProducts.filter()` sem verificação |
| `src/components/store/BasedOnFavorites.tsx` | 60 | `basedOnFavorites.slice().map()` sem verificação |

---

### Solução 1: useFavorites.ts (Linhas 165-172)

Adicionar verificação `Array.isArray()` antes dos `.filter()`:

```typescript
const productFavorites = useMemo(() => {
  const safeFavorites = Array.isArray(favorites) ? favorites : [];
  return safeFavorites.filter(f => f?.product_id !== null);
}, [favorites]);

const storeFavorites = useMemo(() => {
  const safeFavorites = Array.isArray(favorites) ? favorites : [];
  return safeFavorites.filter(f => f?.store_id !== null);
}, [favorites]);
```

---

### Solução 2: useRecommendations.ts (Linhas 36-42)

Proteger as operações `.map()`:

```typescript
const favoriteCategoryIds = useMemo(() => {
  const safeArray = Array.isArray(productFavorites) ? productFavorites : [];
  return safeArray.map((f) => f.product_id).filter(Boolean);
}, [productFavorites]);

const favoriteStoreIds = useMemo(() => {
  const safeArray = Array.isArray(storeFavorites) ? storeFavorites : [];
  return safeArray.map((f) => f.store_id).filter(Boolean);
}, [storeFavorites]);
```

---

### Solução 3: useViewHistory.ts (Linha 106)

Adicionar verificação:

```typescript
const recentProductIds = useMemo(() => {
  const safeHistory = Array.isArray(viewHistory) ? viewHistory : [];
  return safeHistory.map((item) => item.productId);
}, [viewHistory]);
```

---

### Solução 4: FeaturedProducts.tsx (Linha 32 e 74)

Adicionar verificação antes do `.map()`:

```typescript
// Linha 32 - já existe, mas adicionar verificação extra
if (!Array.isArray(products) || products.length === 0) return null;

// Linha 74 permanece igual pois a verificação acima protege
{products.map((product, index) => {
```

---

### Solução 5: ProductGrid.tsx (Linhas 18 e 34)

Melhorar verificação:

```typescript
// Linha 18
if (!Array.isArray(products) || products.length === 0) return null;
```

---

### Solução 6: RecommendedProducts.tsx (Linha 47)

Adicionar verificação:

```typescript
const safeProducts = Array.isArray(recommendedProducts) ? recommendedProducts : [];
const validProducts = safeProducts.filter(
  (p) => p && p.id && typeof p.name === "string"
);
```

---

### Solução 7: BasedOnFavorites.tsx (Linha 46 e 60)

Adicionar verificação:

```typescript
// Verificação antes de usar slice().map()
const safeProducts = Array.isArray(basedOnFavorites) ? basedOnFavorites : [];

// E no render:
{safeProducts.slice(0, limit).map((product) => {
```

---

### Resumo das Mudanças

| Arquivo | Tipo de Correção |
|---------|------------------|
| `useFavorites.ts` | `Array.isArray()` antes de `.filter()` |
| `useRecommendations.ts` | `Array.isArray()` antes de `.map()` |
| `useViewHistory.ts` | `Array.isArray()` antes de `.map()` |
| `FeaturedProducts.tsx` | `Array.isArray()` na verificação inicial |
| `ProductGrid.tsx` | `Array.isArray()` na verificação inicial |
| `RecommendedProducts.tsx` | `Array.isArray()` antes de `.filter()` |
| `BasedOnFavorites.tsx` | `Array.isArray()` antes de `.slice().map()` |

---

### Passos de Verificação

Após implementação:
1. Publicar o projeto novamente
2. Limpar cache do navegador (Ctrl+Shift+R)
3. Acessar `/store/socialads`
4. Verificar console do navegador para novos erros

---

### Causa Raiz Identificada

O erro `m.map is not a function` ocorre quando:
1. Dados retornam em formato inesperado do Supabase (objeto em vez de array)
2. Condições de corrida durante carregamento inicial
3. Código minificado não tem verificação de tipo adequada

A solução é adicionar verificações **defensivas** em todos os pontos onde operações de array são realizadas em dados externos.

