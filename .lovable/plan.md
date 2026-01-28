
## Plano: Diagnóstico e Correção do Erro na Loja SocialAds

### Diagnóstico Final

Após investigação detalhada, identifiquei dois problemas:

---

### Problema 1: Domínio Customizado Desatualizado (Vercel)

O projeto tem configuração Vercel (`vercel.json`) que indica que o domínio customizado `minhavitrinedigital.com.br` está hospedado no **Vercel** separadamente do Lovable.

| URL | Hospedagem | Status |
|-----|------------|--------|
| `vitrine-digital-lovable.lovable.app` | Lovable | **Atualizado** com correções |
| `minhavitrinedigital.com.br` | **Vercel** | **Desatualizado** - versão antiga |

**Solução**: O deploy no Vercel precisa ser atualizado manualmente. As correções feitas aqui no Lovable **não são automaticamente refletidas** no domínio customizado hospedado no Vercel.

---

### Problema 2: Verificações Defensivas Adicionais Necessárias

Mesmo após as correções anteriores, ainda existem locais que precisam de verificação `Array.isArray()`:

| Arquivo | Linha | Problema |
|---------|-------|----------|
| `useSmartRanking.ts` | 72 | `productFavorites.map()` sem verificação |
| `useSubscription.ts` | 94, 97 | `userStores?.map()` pode falhar se undefined |

---

### Solução Proposta

**Passo 1**: Adicionar verificações defensivas adicionais em `useSmartRanking.ts`

Alterar linha 72:
```typescript
// ANTES
favoriteProducts: productFavorites.map(f => f.product_id).filter(Boolean),

// DEPOIS
favoriteProducts: (Array.isArray(productFavorites) ? productFavorites : [])
  .map(f => f.product_id)
  .filter(Boolean),
```

**Passo 2**: Adicionar verificação em `useSubscription.ts`

Alterar linhas 94 e 97:
```typescript
// Linha 94: queryKey já usa optional chaining, mas precisamos garantir
queryKey: ["user-resource-counts", userId, (userStores || []).map(s => s.id)],

// Linha 97: Adicionar verificação
const safeStores = Array.isArray(userStores) ? userStores : [];
const storeIds = safeStores.map(s => s.id);
```

---

### Passos para Resolver

1. **Aplicar correções defensivas** nos arquivos mencionados acima
2. **Publicar no Lovable** (atualiza `vitrine-digital-lovable.lovable.app`)
3. **Atualizar o Vercel** - Para que `minhavitrinedigital.com.br` receba as correções, você precisa:
   - Acessar o dashboard do Vercel
   - Fazer um novo deploy (trigger a build)
   - Ou, se o Vercel está conectado ao GitHub, fazer push das alterações para o repositório

---

### Verificação de Funcionamento no Preview

Testei a loja SocialAds no preview do Lovable e **não encontrei erros**. Isso confirma que:
- O código atual no Lovable está funcionando
- O problema está apenas no deploy Vercel desatualizado

---

### Detalhes Técnicos

A loja SocialAds Members tem:
- **3 produtos ativos** com preços válidos
- **Perfil de marketplace publicado** (`is_published: true`)
- **Dados corretos** no banco de dados

O erro `m.map is not a function` ocorre na versão antiga do código que ainda está no Vercel, onde as verificações `Array.isArray()` não foram implementadas.
