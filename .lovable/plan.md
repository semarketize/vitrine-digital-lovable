

## Plano: Correção do Erro ".map is not a function" na Loja SocialAds

### Diagnóstico Completo

Após análise detalhada, identifiquei duas questões distintas:

**1. Sobre o Marketplace (Feira de Santana)**
- A loja SocialAds tem `is_published: false` no perfil de marketplace
- Por isso ela **corretamente** NÃO aparece na listagem de `/feira-de-santana`
- Para aparecer no marketplace, você precisa publicar o perfil em Administração → Marketplace

**2. Sobre a Vitrine Direta (/store/socialads)**
- O erro `m.map is not a function` indica que dados estão chegando em formato inesperado
- A minificação do código (Terser) renomeia variáveis para letras como `m`, dificultando debug
- Verificações defensivas insuficientes em alguns componentes

---

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/ProductCard.tsx` | Adicionar `Array.isArray()` para `colors` |
| `src/lib/productUtils.ts` | Adicionar verificação `Array.isArray()` |
| `src/hooks/useFavorites.ts` | Garantir que `favorites` seja sempre array |
| `src/components/shared/StaggeredList.tsx` | Adicionar try-catch defensivo |

---

### Solução 1: ProductCard.tsx (linha 178)

**Problema**: `product.colors && product.colors.length > 0` não verifica se é realmente um array.

```typescript
// ANTES
{product.colors && product.colors.length > 0 && (
  <div className="flex items-center gap-1.5">
    {product.colors.slice(0, 4).map(...)}
  </div>
)}

// DEPOIS
{Array.isArray(product.colors) && product.colors.length > 0 && (
  <div className="flex items-center gap-1.5">
    {product.colors.slice(0, 4).map(...)}
  </div>
)}
```

---

### Solução 2: productUtils.ts (linha 16)

**Problema**: A função não verifica se `images` é realmente um array antes de chamar `.sort()`.

```typescript
// ANTES
export function sortProductImages<T extends ProductImage>(images: T[]): T[] {
  if (!images || images.length === 0) return [];
  return [...images].sort(...);
}

// DEPOIS
export function sortProductImages<T extends ProductImage>(images: T[]): T[] {
  if (!images || !Array.isArray(images) || images.length === 0) return [];
  return [...images].sort(...);
}
```

---

### Solução 3: useFavorites.ts (linha 50)

**Problema**: O hook assume que `favorites` sempre será um array, mas em edge cases pode não ser.

```typescript
// ANTES
const { productFavoritesMap, storeFavoritesMap } = useMemo(() => {
  const productMap = new Map<string, Favorite>();
  const storeMap = new Map<string, Favorite>();
  
  favorites.forEach(fav => {
    if (fav.product_id) productMap.set(fav.product_id, fav);
    if (fav.store_id) storeMap.set(fav.store_id, fav);
  });
  
  return { productFavoritesMap: productMap, storeFavoritesMap: storeMap };
}, [favorites]);

// DEPOIS
const { productFavoritesMap, storeFavoritesMap } = useMemo(() => {
  const productMap = new Map<string, Favorite>();
  const storeMap = new Map<string, Favorite>();
  
  // Garantir que favorites é um array válido
  const safeFavorites = Array.isArray(favorites) ? favorites : [];
  
  safeFavorites.forEach(fav => {
    if (fav?.product_id) productMap.set(fav.product_id, fav);
    if (fav?.store_id) storeMap.set(fav.store_id, fav);
  });
  
  return { productFavoritesMap: productMap, storeFavoritesMap: storeMap };
}, [favorites]);
```

---

### Solução 4: StaggeredList.tsx (linha 44)

**Problema**: `React.Children.toArray()` pode falhar em casos extremos.

```typescript
// ANTES
export const StaggeredList = ({ children, className, maxStagger }: StaggeredListProps) => {
  const validChildren = React.Children.toArray(children).filter(Boolean);
  
  if (validChildren.length === 0) {
    return null;
  }
  // ...
};

// DEPOIS
export const StaggeredList = ({ children, className, maxStagger }: StaggeredListProps) => {
  let validChildren: React.ReactNode[] = [];
  
  try {
    const childArray = React.Children.toArray(children);
    validChildren = Array.isArray(childArray) ? childArray.filter(Boolean) : [];
  } catch (error) {
    console.warn('[StaggeredList] Error processing children:', error);
    return null;
  }
  
  if (validChildren.length === 0) {
    return null;
  }
  // ...
};
```

---

### Resumo Técnico

| Problema | Causa Provável | Solução |
|----------|----------------|---------|
| `.map is not a function` | Dados retornados em formato inesperado (objeto em vez de array) | Verificações `Array.isArray()` |
| Código minificado dificulta debug | Terser renomeia variáveis | Manter `drop_console: false` temporariamente |
| Erro apenas na SocialAds | Condição de corrida ou dados em cache corrompidos | Verificações defensivas |

### Ordem de Implementação

1. Adicionar `Array.isArray()` em `ProductCard.tsx`
2. Adicionar `Array.isArray()` em `productUtils.ts`
3. Adicionar verificação defensiva em `useFavorites.ts`
4. Adicionar try-catch em `StaggeredList.tsx`
5. Testar a loja SocialAds em `/store/socialads`

