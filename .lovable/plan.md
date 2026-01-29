
## Plano: Correção Definitiva do Erro ".map is not a function" na Loja SocialAds

### Problema Identificado

Após investigação exaustiva, identifiquei **três locais** no código que ainda podem causar o erro `TypeError: X.map is not a function`:

| Arquivo | Linha | Problema | Risco |
|---------|-------|----------|-------|
| `src/components/admin/OrderProductVariantSelector.tsx` | 79-80 | `.map()` sem `Array.isArray()` | **Alto** |
| `src/pages/ProductDetails.tsx` | 961 | `colors.map()` com verificação insuficiente | **Médio** |
| `src/components/store/ProductDetailsDialog.tsx` | 895 | `colors.map()` com verificação insuficiente | **Médio** |

### Causa Raiz

O JavaScript permite que objetos `{}` passem por verificações como `obj && obj.length` se o objeto tiver uma propriedade `length`. Campos JSONB do Supabase podem ocasionalmente retornar formatos inesperados (`{}` em vez de `[]`), causando o erro quando `.map()` é chamado.

A verificação correta deve **sempre** incluir `Array.isArray()`:

```typescript
// ❌ INCORRETO - objeto {} passa pela verificação
if (data && data.length > 0) {
  data.map(...)
}

// ✅ CORRETO - garante que é um array
if (Array.isArray(data) && data.length > 0) {
  data.map(...)
}
```

---

### Arquivos a Modificar

#### 1. OrderProductVariantSelector.tsx (Linha 79-80)

**Problema**: `product.variant_attribute_types.map()` sem verificação `Array.isArray()`.

**Antes**:
```typescript
if (product.variant_attribute_types) {
  return product.variant_attribute_types.map(attr => ({
```

**Depois**:
```typescript
if (product.variant_attribute_types && Array.isArray(product.variant_attribute_types)) {
  return product.variant_attribute_types.map(attr => ({
```

---

#### 2. ProductDetails.tsx (Linha 961)

**Problema**: `product.colors.map()` com verificação que não protege contra objetos.

**Antes**:
```typescript
{!product.has_variants && product.colors && product.colors.length > 0 && (
```

**Depois**:
```typescript
{!product.has_variants && Array.isArray(product.colors) && product.colors.length > 0 && (
```

---

#### 3. ProductDetailsDialog.tsx (Linha 895)

**Problema**: Mesmo problema do `ProductDetails.tsx`.

**Antes**:
```typescript
{!product.has_variants && product.colors && product.colors.length > 0 && (
```

**Depois**:
```typescript
{!product.has_variants && Array.isArray(product.colors) && product.colors.length > 0 && (
```

---

### Detalhes Técnicos

#### Por que isso afeta apenas a SocialAds?

A combinação específica de:
1. **Produtos com variantes** (`has_variants: true`)
2. **Campos JSONB** que podem retornar formatos inconsistentes durante estados de transição do React Query
3. **Cache local** que pode ter dados em formato legado

Quando o código tenta chamar `.map()` em um objeto `{}` em vez de um array `[]`, o erro `TypeError: X.map is not a function` é lançado.

#### Verificações Já Implementadas

Os arquivos a seguir **já possuem** verificações defensivas corretas:
- `use-product-variants.ts` - linha 87: `Array.isArray(attributeTypes)`
- `ProductDetails.tsx` - linha 229: `Array.isArray(product?.variant_attribute_types)`
- `useRecommendations.ts` - linhas 37, 42, 79: múltiplas verificações
- `useFavorites.ts` - linhas 51, 166, 171: verificações defensivas
- `useSmartRanking.ts` - linha 72: `Array.isArray(productFavorites)`
- `useSubscription.ts` - linha 93: `Array.isArray(userStores)`
- `MobileStoreSearchDrawer.tsx` - linha 110: `Array.isArray(products)`

---

### Resumo das Mudanças

| Arquivo | Tipo | Impacto nas Outras Lojas |
|---------|------|--------------------------|
| `OrderProductVariantSelector.tsx` | Verificação defensiva | **Nenhum** - apenas área admin |
| `ProductDetails.tsx` | Verificação defensiva | **Nenhum** - mesmo comportamento para arrays válidos |
| `ProductDetailsDialog.tsx` | Verificação defensiva | **Nenhum** - mesmo comportamento para arrays válidos |

---

### Passos Pós-Implementação

1. **Publicar o projeto** no Lovable
2. **Fazer novo deploy no Vercel** (trigger build manualmente ou via push)
3. **Testar `/store/socialads`** em ambos os links:
   - `id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app/store/socialads`
   - `minhavitrinedigital.com.br/store/socialads`
4. **Verificar console do navegador** para confirmar ausência de erros
5. **Navegar pelos produtos** para garantir que tudo funciona

---

### Garantia de Não Afetar Outras Lojas

As modificações propostas são **verificações defensivas adicionais** que:
- Não alteram o comportamento para dados válidos (arrays)
- Apenas previnem crashes quando dados inesperados são recebidos
- São práticas de programação defensiva padrão em TypeScript/JavaScript

Lojas com dados corretos continuarão funcionando exatamente como antes.
