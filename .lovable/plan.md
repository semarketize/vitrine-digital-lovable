
## Plano: Correção Focada do Erro na Loja SocialAds

### Diagnóstico Final

Após análise detalhada, identifiquei a **causa raiz exata** do problema:

**O hook `useRecommendations.ts` filtra produtos exigindo `is_published === true` no perfil de marketplace.** Quando a loja SocialAds não tem seu perfil de marketplace publicado, esse filtro remove todos os produtos dos componentes `RecentlyViewed` e `RecommendedProducts`, retornando arrays vazios ou causando erros de renderização.

O erro `m.map is not a function` pode ocorrer em dois locais que ainda precisam de verificação defensiva:
1. **MobileStoreSearchDrawer.tsx** - `products.filter()` sem `Array.isArray()`

---

### Arquivos a Modificar (APENAS 2)

| Arquivo | Modificação | Impacto |
|---------|-------------|---------|
| `src/hooks/useRecommendations.ts` | Remover filtro `is_published` quando `storeId` é fornecido | **Crítico** - Causa raiz |
| `src/components/store/MobileStoreSearchDrawer.tsx` | Adicionar `Array.isArray()` antes de `.filter()` | Prevenção |

---

### Solução 1: useRecommendations.ts (Linhas 79-83, 151-155, 219-223)

**Problema**: O filtro exige `marketplace_business_profiles.is_published === true` mesmo quando o usuário está dentro de uma loja específica (não no marketplace).

**Solução**: Quando `storeId` é fornecido (usuário está na vitrine), **não aplicar o filtro** `is_published`:

```typescript
// ANTES (linha 79-83)
const filtered = (data || []).filter((p: any) => {
  if (!p || !p.id || typeof p.current_price !== "number") return false;
  const profile = p.stores?.marketplace_business_profiles;
  return profile && profile.is_published === true;
});

// DEPOIS
const filtered = (data || []).filter((p: any) => {
  if (!p || !p.id || typeof p.current_price !== "number") return false;
  // Se estamos dentro de uma loja específica (storeId fornecido), 
  // NÃO verificar marketplace profile - mostrar produtos da loja mesmo sem perfil publicado
  if (storeId) return true;
  // Para o marketplace geral, exigir perfil publicado
  const profile = p.stores?.marketplace_business_profiles;
  return profile && profile.is_published === true;
});
```

Esta mesma lógica precisa ser aplicada nas linhas:
- **79-83** (recentlyViewedProducts)
- **151-155** (basedOnFavorites)
- **219-223** (recommendedProducts)

---

### Solução 2: MobileStoreSearchDrawer.tsx (Linha 110-114)

**Problema**: `products.filter()` chamado sem verificar se `products` é um array válido.

```typescript
// ANTES (linha 110-114)
const filteredProducts = searchQuery.trim()
  ? products.filter((product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 8)
  : [];

// DEPOIS
const filteredProducts = searchQuery.trim()
  ? (Array.isArray(products) ? products : [])
      .filter((product) =>
        product?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 8)
  : [];
```

---

### Por que isso afeta APENAS a SocialAds?

A loja SocialAds é a **única loja sem perfil de marketplace publicado** (`is_published: false`). Quando o usuário acessa `/store/socialads`:

1. A página carrega o `RecentlyViewed` component
2. `RecentlyViewed` chama `useRecommendations({ storeId })`
3. O hook busca produtos, mas filtra por `is_published === true`
4. Como a SocialAds não tem perfil publicado, os produtos são filtrados
5. Isso pode causar erro ou comportamento inesperado no render

---

### Resumo das Mudanças

| Arquivo | Tipo | Risco |
|---------|------|-------|
| `useRecommendations.ts` | Lógica condicional | **Baixo** - apenas altera comportamento para vitrines diretas |
| `MobileStoreSearchDrawer.tsx` | Verificação defensiva | **Mínimo** - não afeta funcionalidade |

---

### Garantia de Não Afetar Outras Lojas

1. **Marketplace** (`/:city` ou `/feira-de-santana`): Continua exigindo `is_published === true` para mostrar lojas
2. **Vitrines Diretas** (`/store/:slug`): Agora ignora o filtro `is_published`, mostrando produtos da loja corretamente
3. **Verificações defensivas**: Adicionadas apenas onde faltavam, não alteram funcionalidade

---

### Verificação Pós-Implementação

1. Republicar o projeto
2. Acessar `/store/socialads` - deve carregar normalmente
3. Verificar que outras lojas continuam funcionando
4. Testar o marketplace para garantir que continua filtrando lojas não publicadas
