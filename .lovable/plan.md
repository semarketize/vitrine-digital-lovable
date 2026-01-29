

## Plano: Correção Definitiva do Erro ".map is not a function" na Loja SocialAds

### Causa Raiz Identificada

Após investigação detalhada, identifiquei que o erro `TypeError: p.map is not a function` ocorre em **`src/hooks/use-product-variants.ts`** na linha 87, onde `attributeTypes.map()` é chamado sem verificação `Array.isArray()`.

O fluxo do problema:
1. `ProductDetails.tsx` (linha 229) passa `product?.variant_attribute_types || []` como `attributeTypes`
2. Se `variant_attribute_types` é um **objeto JSON** (não um array), o `|| []` **não é acionado** porque objetos são truthy
3. O hook `use-product-variants.ts` chama `attributeTypes.map()` diretamente na linha 87
4. Como é um objeto e não um array, `map` não existe, causando o TypeError

Este é um problema de **dados de borda** onde o Supabase pode retornar JSON em formato de objeto em vez de array para campos JSONB vazios ou com valores default incorretos.

---

### Arquivos a Modificar

| Arquivo | Linha | Modificação |
|---------|-------|-------------|
| `src/hooks/use-product-variants.ts` | 87 | Adicionar `Array.isArray()` antes de `.map()` |
| `src/pages/ProductDetails.tsx` | 229 | Forçar array com `Array.isArray()` |

---

### Solução 1: use-product-variants.ts (Linha 82-97)

Adicionar verificação defensiva para garantir que `attributeTypes` seja sempre um array válido:

```typescript
// ANTES (linha 82-97)
const parsedVariantSettings: VariantSettingsType[] = useMemo(() => {
  if (useNewModel && variantSettings) {
    return variantSettings;
  }
  // Convert old attributeTypes to new format
  return attributeTypes.map(attr => ({
    id: attr.name,
    name: attr.name,
    values: attr.values || [],
    is_required: true,
    allow_multiple: false,
    is_addon: false,
    price_type: "fixed" as const,
    prices_per_value: {},
  }));
}, [useNewModel, variantSettings, attributeTypes]);

// DEPOIS
const parsedVariantSettings: VariantSettingsType[] = useMemo(() => {
  if (useNewModel && Array.isArray(variantSettings) && variantSettings.length > 0) {
    return variantSettings;
  }
  // DEFENSIVO: Garantir que attributeTypes seja um array antes de mapear
  const safeAttributeTypes = Array.isArray(attributeTypes) ? attributeTypes : [];
  return safeAttributeTypes.map(attr => ({
    id: attr?.name || '',
    name: attr?.name || '',
    values: Array.isArray(attr?.values) ? attr.values : [],
    is_required: true,
    allow_multiple: false,
    is_addon: false,
    price_type: "fixed" as const,
    prices_per_value: {},
  }));
}, [useNewModel, variantSettings, attributeTypes]);
```

---

### Solução 2: ProductDetails.tsx (Linha 229)

Forçar array explicitamente antes de passar para o hook:

```typescript
// ANTES (linha 229)
const attributeTypes = (product?.variant_attribute_types || []) as Array<{name: string, values: string[]}>;

// DEPOIS
const attributeTypes = (
  Array.isArray(product?.variant_attribute_types) 
    ? product.variant_attribute_types 
    : []
) as Array<{name: string, values: string[]}>;
```

---

### Verificações Adicionais no Hook

Também será necessário adicionar verificação na linha 77 para `variantSettings`:

```typescript
// ANTES (linha 77-79)
const useNewModel = useMemo(() => {
  return variantSettings && Array.isArray(variantSettings) && variantSettings.length > 0;
}, [variantSettings]);

// Já está correto - apenas confirmar que a verificação está funcionando
```

---

### Por que isso afeta apenas a SocialAds?

Mesmo que os dados na tabela pareçam corretos (arrays vazios `[]`), o problema pode ocorrer quando:

1. **React Query retorna dados em estado transitório** durante a primeira renderização
2. **Parsing de JSON falha** e retorna `{}` em vez de `[]`
3. **Cache desatualizado** que tinha formato de objeto

A verificação defensiva `Array.isArray()` previne todos esses cenários.

---

### Resumo das Mudanças

| Arquivo | Tipo de Correção | Risco |
|---------|------------------|-------|
| `use-product-variants.ts` | Adicionar `Array.isArray()` em linhas 78 e 87 | **Mínimo** - apenas verificação defensiva |
| `ProductDetails.tsx` | Forçar array na linha 229 | **Mínimo** - mesmo comportamento para arrays válidos |

---

### Verificação Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel (se aplicável)
3. Acessar `/store/socialads` em ambos os links
4. Verificar console do navegador para novos erros
5. Navegar pelos produtos para confirmar que tudo funciona

