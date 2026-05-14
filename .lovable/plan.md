## Diagnóstico — causa raiz encontrada

A mensagem de erro do print é a chave de tudo:

```
Header 'Authorization' has invalid value: 'Bearer eyJhbGci...OB9k
VITE_SUPABASE_URL=https://trcnjujwlvdizhtryyks.supabase.co'
```

O token JWT enviado pelo browser **termina com `\nVITE_SUPABASE_URL=https://...`** anexado. Isso só pode acontecer se, ao colar a chave no painel da Vercel, foram colados **dois valores juntos no mesmo campo** (a chave + a próxima linha do `.env`).

Ou seja, o valor de `VITE_SUPABASE_PUBLISHABLE_KEY` na Vercel está assim:

```
eyJhbGciOiJIUzI1NiIs...AcX5-UBQhpWnbw6dzfbBAwe43Is_DT4Z0vApcLjOB9k
VITE_SUPABASE_URL=https://trcnjujwlvdizhtryyks.supabase.co
```

Quando o cliente Supabase manda o header, vai esse blob inteiro → Supabase recusa → **login falha, e qualquer query autenticada falha** (incluindo "Loja não encontrada", que vem da RLS bloqueando porque a sessão nunca se estabelece).

**Os erros de CSP no console são secundários** (Report-Only, não bloqueiam nada). Resolver depois.

---

## Correção (você precisa fazer na Vercel — não tem como eu mexer lá)

### 1. Ir em Vercel → Project → Settings → Environment Variables

Apagar e recriar **as 3 variáveis**, uma por uma, **colando só o valor** (sem incluir o nome da próxima variável junto):

| Nome (exato) | Valor (sem quebra de linha, sem espaços) |
|---|---|
| `VITE_SUPABASE_URL` | `https://trcnjujwlvdizhtryyks.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRyY25qdWp3bHZkaXpodHJ5eWtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyNDM2MDYsImV4cCI6MjA3NDgxOTYwNn0.AcX5-UBQhpWnbw6dzfbBAwe43Is_DT4Z0vApcLjOB9k` |
| `VITE_SUPABASE_PROJECT_ID` | `trcnjujwlvdizhtryyks` |

⚠️ Cada uma marcada para **Production** (e Preview/Development se usar).

### 2. Redeploy SEM cache

Vercel → Deployments → último → **⋯ → Redeploy** → desmarcar "Use existing Build Cache".

### 3. Validar

Depois do deploy, abrir `https://minhavitrinedigital.com.br`, F12 → Console. Esperado:
- ✅ Sem erro `Header 'Authorization' has invalid value`
- ✅ Login funciona
- ✅ Lojas carregam

---

## Depois que voltar a funcionar — o que eu faço aqui

Quando você confirmar que o login voltou, eu faço a **varredura completa** que você pediu:

1. **Limpar warnings de CSP** restantes no `vercel.json` (`upgrade-insecure-requests` em Report-Only é ignorado pelo browser; mover para enforcing depois de validar; permitir os domínios da Vercel Live + gpteng).
2. **Linter de segurança do banco** (`supabase--linter`) + scan de RLS para garantir que não há tabela exposta.
3. **Revisar Edge Functions** (`lookup-customer`, `admin-user-operations`, `create-user`) — verificar JWT, CORS, rate limit persistente.
4. **Auditar `ProtectedRoute` / `SuperAdminRoute` / `useUnifiedAuth`** — race conditions de auth ready.
5. **Garantir `.env` fora do Git** — confirmar `.gitignore` e dar o passo manual de `git rm --cached` + rotação se já tiver vazado.

## Detalhes técnicos

- Vite só expõe ao bundle do client variáveis com prefixo `VITE_`. Sem o prefixo, `import.meta.env.VITE_SUPABASE_URL` é `undefined` e o app nem carrega.
- Chaves `anon`/publishable são **públicas por design** — protegidas por RLS no banco, não por sigilo. Não tem ganho de segurança em escondê-las do bundle.
- A real chave secreta (`SUPABASE_SERVICE_ROLE_KEY`) **nunca** vai ao frontend — fica nos secrets das Edge Functions.

## Pergunta única antes de prosseguir

Você consegue **agora** abrir a Vercel, apagar e recriar as 3 env vars (uma por uma, valor limpo) e fazer o redeploy sem cache? Quando confirmar que o login voltou, eu inicio a varredura completa.