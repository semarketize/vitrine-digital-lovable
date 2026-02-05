
# Plano de Correção: Inconsistências e Vulnerabilidades

## Resumo Executivo

Análise do repositório revelou **5 problemas principais** que requerem correção. A maioria são inconsistências de documentação e configuração, com uma vulnerabilidade de segurança média na edge function de ranking.

---

## 1. README vs Rotas Reais - Documentação Desatualizada

### Problema Confirmado
| README.md | App.tsx Real |
|-----------|--------------|
| `/auth` | `/cliente/auth` |
| `/marketplace/loja/:slug` | `/:city/negocio/:slug` ou `/:city/:slug` |
| `/marketplace/categoria/:slug` | `/:city/categoria/:categorySlug` |
| `/marketplace/:citySlug` | `/:city` |
| `/store/:slug/produto/:id` | `/store/:slug/product/:productId` |

### Causa
Documentação não foi atualizada quando as rotas foram refatoradas para arquitetura baseada em cidade.

### Arquivos a Alterar
- `README.md` - Linhas 447-467

### Impacto/Risco
- **Impacto**: Baixo (apenas documentação)
- **Risco**: Baixo
- **Esforço**: 15 min

### Correção Proposta
Atualizar a seção "Rotas da Aplicação" do README.md para refletir as rotas atuais.

---

## 2. Links de Notificação Incorretos (process-notifications)

### Problema Confirmado
```typescript
// Linha 137 - process-notifications/index.ts
link_url: `/loja/${storeSlug}`,
```

A rota `/loja/:slug` **não existe** no App.tsx. As rotas corretas são:
- `/store/:slug` - Vitrine direta da loja
- `/:city/negocio/:slug` - Perfil no marketplace

### Causa
Edge function criada antes da refatoração de rotas.

### Arquivos a Alterar
- `supabase/functions/process-notifications/index.ts` - Linha 137

### Impacto/Risco
- **Impacto**: Alto (notificações levam a página 404)
- **Risco**: Médio (afeta experiência do usuário)
- **Esforço**: 10 min

### Correção Proposta
```typescript
// Usar /store/:slug como rota universal que sempre funciona
link_url: `/store/${storeSlug}`,
```

### Teste Recomendado
Chamar a edge function e verificar que a URL gerada resolve corretamente.

---

## 3. Buckets Desatualizados (compress-image vs README)

### Problema Confirmado
| README.md (linha 384) | Edge Function (linha 10) |
|-----------------------|--------------------------|
| `product-images` ✓ | `product-images` ✓ |
| `store-logos` ✓ | `store-logos` ✓ |
| `store-banners` ✓ | `store-banners` ✓ |
| `marketplace-banners` ✗ | (não existe) |
| `category-images` ✗ | (não existe) |
| `highlight-images` ✗ | (não existe) |
| (não documentado) | `marketing-assets` ✓ |

### Causa
README documenta buckets que nunca foram implementados ou foram removidos.

### Arquivos a Alterar
- `README.md` - Linhas 382-385

### Impacto/Risco
- **Impacto**: Baixo (documentação incorreta)
- **Risco**: Baixo
- **Esforço**: 5 min

### Correção Proposta
Atualizar README para listar buckets corretos: `product-images`, `store-logos`, `store-banners`, `marketing-assets`

---

## 4. Validação Base64 - NÃO É UM PROBLEMA

### Análise
Após revisar o código, descobri que:

1. **A edge function `compress-image` NÃO é usada pelo frontend**
2. O frontend usa `supabase.storage.from().upload()` diretamente com arquivos `File`
3. A compressão é feita localmente via `browser-image-compression`
4. Não há envio de Data URLs `data:image/...;base64,...`

### Conclusão
**Não há bug aqui.** A edge function existe mas não é chamada pelo frontend atual. Se for usada no futuro, a validação base64 está correta pois exige dados puros, não Data URLs.

### Recomendação
Considerar remover a edge function `compress-image` se não for utilizada, ou documentar seu uso pretendido.

---

## 5. Falta de Autenticação em ai-smart-ranking (VULNERABILIDADE)

### Problema Confirmado
```toml
# supabase/config.toml linha 18-19
[functions.ai-smart-ranking]
verify_jwt = false
```

A função está exposta publicamente sem nenhuma validação de JWT no código. Qualquer pessoa pode:
1. Fazer requisições ilimitadas
2. Consumir créditos da API Lovable AI
3. Potencial ataque de negação de serviço

### Análise de Risco
A função é de **leitura apenas** (apenas ordena IDs de produtos) e não modifica dados. Mas consome recursos de IA pagos.

### Arquivos a Alterar
- `supabase/functions/ai-smart-ranking/index.ts`

### Impacto/Risco
- **Impacto**: Médio (consumo de créditos, possível DoS)
- **Risco**: Médio
- **Esforço**: 20 min

### Correção Proposta
Adicionar validação de JWT seguindo o padrão de `compress-image`:

```typescript
// Após linha 22, adicionar:
const authHeader = req.headers.get("authorization");
if (!authHeader) {
  return new Response(
    JSON.stringify({ rankedProductIds: productIds }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

const supabase = createClient(supabaseUrl, supabaseKey);
const token = authHeader.replace("Bearer ", "");
const { data, error } = await supabase.auth.getClaims(token);

if (error || !data?.claims) {
  // Retornar ordem original para usuários não autenticados
  return new Response(
    JSON.stringify({ rankedProductIds: productIds }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
```

### Teste Recomendado
Chamar a função sem token e verificar que retorna ordem original sem consumir IA.

---

## Resumo de Ações

| # | Item | Prioridade | Esforço | Requer Migration |
|---|------|------------|---------|------------------|
| 1 | README rotas | Baixa | 15 min | Não |
| 2 | process-notifications link_url | **Alta** | 10 min | Não |
| 3 | README buckets | Baixa | 5 min | Não |
| 4 | Validação base64 | N/A | - | N/A (não é bug) |
| 5 | ai-smart-ranking auth | **Média** | 20 min | Não |

### Ordem de Implementação Recomendada
1. **process-notifications** (afeta usuários ativamente)
2. **ai-smart-ranking** (segurança)
3. **README** (documentação)

---

## Seção Técnica

### Arquivos Modificados

```text
supabase/functions/process-notifications/index.ts
├── Linha 137: `/loja/${storeSlug}` → `/store/${storeSlug}`

supabase/functions/ai-smart-ranking/index.ts  
├── Linhas 19-25: Adicionar validação JWT com fallback gracioso

README.md
├── Linhas 447-467: Atualizar tabela de rotas públicas
├── Linhas 382-385: Corrigir lista de buckets
```

### Impacto em Schema/Migrations
Nenhuma alteração de schema necessária. Todas as correções são em código e documentação.
