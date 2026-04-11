

## Restringir CORS das Edge Functions ao seu domínio

### O que isso significa (resumo)

Hoje todas as suas 8 Edge Functions aceitam requisições de **qualquer site** (`Access-Control-Allow-Origin: *`). Ao restringir, apenas requisições vindas dos seus domínios serão aceitas pelo navegador. Isso impede que sites maliciosos usem o navegador dos seus usuários para chamar seu backend.

> **Nota:** CORS é proteção do navegador. Chamadas diretas via curl/servidor não são bloqueadas por CORS — para isso existem outras camadas (JWT, rate limiting, RLS) que você já tem.

### Seus domínios legítimos

| Domínio | Uso |
|---------|-----|
| `https://vitrine-digital-lovable.lovable.app` | Produção (publicado) |
| `https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app` | Preview do Lovable |

### O que será alterado

**7 Edge Functions** terão o CORS dinâmico (verifica o `Origin` da requisição contra uma lista permitida):

| Função | Chamada por |
|--------|------------|
| `admin-user-operations` | Painel admin |
| `ai-smart-ranking` | Loja/marketplace |
| `compress-image` | Upload de imagens |
| `create-user` | Cadastro admin |
| `generate-description` | Painel admin |
| `lookup-customer` | Checkout |
| `send-order-email` | Finalização de pedido |

**1 Edge Function mantém `*`:**
- `process-notifications` — chamada por cron job (não vem do navegador), mantém `*` pois usa autenticação por `x-cron-secret`

### Como será implementado

Em cada uma das 7 funções, o bloco estático:
```typescript
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  ...
};
```

Será substituído por uma função dinâmica:
```typescript
const ALLOWED_ORIGINS = [
  "https://vitrine-digital-lovable.lovable.app",
  "https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : "";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Vary": "Origin",
  };
}
```

E todas as referências a `corsHeaders` passam a usar `getCorsHeaders(req)`.

### Também no Vite (CSP)

O `vite.config.ts` já tem um CSP header para desenvolvimento. O `connect-src` já lista apenas seus domínios — nenhuma alteração necessária ali.

### Impacto

- **Zero impacto** para usuários finais — eles acessam pelo seu domínio
- **Bloqueia** qualquer site externo de fazer chamadas via navegador ao seu backend
- Se futuramente você adicionar um domínio customizado (ex: `minhavitrinedigital.com.br`), basta adicioná-lo à lista `ALLOWED_ORIGINS`

