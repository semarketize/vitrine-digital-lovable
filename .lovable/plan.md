

## Plano: Correção Definitiva - Verificações Defensivas Globais

### Problema Identificado

Após investigação detalhada, encontrei que:
1. O relacionamento `marketplace_business_profiles` é tratado inconsistentemente (às vezes como array, às vezes como objeto)
2. Em `useSmartRanking.ts` linha 103, há um `.map()` sem verificação `Array.isArray()`
3. Em `MarketplacePromotions.tsx` linha 97, o perfil é tratado como objeto quando deveria ser array

### Arquivos a Modificar

| Arquivo | Linha | Problema |
|---------|-------|----------|
| `src/hooks/useSmartRanking.ts` | 99, 103 | Adicionar `Array.isArray(products)` |
| `src/pages/MarketplacePromotions.tsx` | 95-98 | Corrigir tratamento de `marketplace_business_profiles` |
| `src/hooks/useRecommendations.ts` | 85-86, 161-162, 234-235 | Corrigir tratamento de `marketplace_business_profiles` como array |

### Solução 1: useSmartRanking.ts

Adicionar verificação defensiva nas linhas 99-103:

```typescript
// ANTES
const rankedProducts = useMemo(() => {
  if (!products || products.length === 0) return products;
  if (!rankedIds || rankedIds.length === 0) return products;
  const productMap = new Map(products.map(p => [p.id, p]));

// DEPOIS
const rankedProducts = useMemo(() => {
  if (!products || !Array.isArray(products) || products.length === 0) return products;
  if (!rankedIds || rankedIds.length === 0) return products;
  const productMap = new Map(products.map(p => [p.id, p]));
```

### Solução 2: MarketplacePromotions.tsx (linhas 95-98)

Corrigir para tratar como array:

```typescript
// ANTES
const profile = s.marketplace_business_profiles;
return profile && profile.is_published === true;

// DEPOIS
const profile = s.marketplace_business_profiles;
return Array.isArray(profile) && profile.length > 0 && profile[0].is_published === true;
```

### Solução 3: useRecommendations.ts (múltiplas linhas)

Corrigir o tratamento de `marketplace_business_profiles` para ser consistente como array em todas as ocorrências (linhas 85-86, 161-162, 234-235):

```typescript
// ANTES
const profile = p.stores?.marketplace_business_profiles;
return profile && profile.is_published === true;

// DEPOIS
const profile = p.stores?.marketplace_business_profiles;
const profileArray = Array.isArray(profile) ? profile : (profile ? [profile] : []);
return profileArray.length > 0 && profileArray[0]?.is_published === true;
```

### Resumo

As modificações são verificações defensivas que:
- Garantem que arrays são validados antes de `.map()`
- Tratam o relacionamento `marketplace_business_profiles` de forma consistente
- Não afetam o comportamento para dados válidos

### Passos Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel
3. Limpar cache do navegador e testar `/store/socialads`

