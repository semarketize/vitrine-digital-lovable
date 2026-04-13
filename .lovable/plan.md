

## Corrigir geração de descrição com IA

### Problema identificado

A Edge Function `generate-description` usa `supabase.auth.getClaims(token)` para validar o JWT do usuário, mas importa `@supabase/supabase-js@2.39.3` — uma versão antiga que **não tem o método `getClaims`**. Isso faz a função retornar 401 (Não autorizado) para todas as requisições, independente do usuário estar logado.

Confirmado pelo teste direto: a função retorna `{"error":"Não autorizado"}` com status 401.

### Solução

Atualizar a Edge Function para usar uma versão mais recente do SDK que suporta `getClaims`, e adicionar um fallback com `getUser()` caso `getClaims` falhe.

### Alteração

**Arquivo: `supabase/functions/generate-description/index.ts`**

1. Atualizar import do SDK: `@supabase/supabase-js@2.49.4` (versão que suporta `getClaims`)
2. Adicionar fallback: se `getClaims` falhar, tentar `getUser()` como alternativa
3. Melhorar log de erro para facilitar debug futuro

### Impacto
- Restaura a funcionalidade de geração de descrição com IA
- Funciona tanto no ProductDialog quanto no MarketplaceProfileForm
- Zero impacto para outras funcionalidades

