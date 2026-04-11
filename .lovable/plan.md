

## Auditoria RLS Completa — Resultado e Plano de Correções

### Situação atual: RLS já está ativo

Boa notícia: **todas as 60 tabelas já têm RLS habilitado** com **185 políticas** configuradas. Não há tabela desprotegida. A estrutura de segurança está funcional.

Porém, a auditoria identificou **4 problemas** que precisam ser corrigidos para endurecer a segurança sem quebrar funcionalidades.

---

### Problema 1: Views sem `security_invoker` (4 views — ERRO do linter)

As 4 views públicas (`stores_public`, `marketplace_listings_public`, `marketplace_synced_items`, `marketplace_synced_coupons`) foram criadas **sem `security_invoker = on`**, o que significa que executam com as permissões do criador (owner), ignorando RLS.

**Correção:** Recriar cada view com `WITH (security_invoker = on)`.

---

### Problema 2: `FORCE ROW LEVEL SECURITY` ausente em 56 tabelas

Apenas 4 tabelas (`customer_addresses`, `customers`, `product_reviews`, `profiles`) possuem `FORCE ROW LEVEL SECURITY`. As outras 56 tabelas NÃO forçam RLS para o table owner, o que significa que se um atacante obtiver acesso como owner, ignora todas as políticas.

**Correção:** Aplicar `ALTER TABLE ... FORCE ROW LEVEL SECURITY` nas 56 tabelas restantes.

---

### Problema 3: Gap de visibilidade da tabela `stores` para autenticados

- **Anônimos:** podem ver qualquer loja não bloqueada ✅
- **Autenticados:** só veem lojas marketplace-visíveis + próprias + admin

Isso significa que um cliente logado **não consegue acessar** uma loja via link direto da vitrine se ela estiver com `is_marketplace_visible = false`. Anônimos conseguem, autenticados não.

**Correção:** Adicionar uma política para que usuários autenticados também vejam lojas não bloqueadas (mesma condição dos anônimos).

---

### Problema 4: Leaked Password Protection desativado

O linter flagou que a proteção contra senhas vazadas (HIBP) está desativada.

**Correção:** Ativar via ferramenta `configure_auth`.

---

### Plano de execução

| # | Ação | Tipo |
|---|------|------|
| 1 | Recriar 4 views com `security_invoker = on` | Migration |
| 2 | Aplicar `FORCE ROW LEVEL SECURITY` nas 56 tabelas | Migration |
| 3 | Adicionar política SELECT para autenticados verem lojas não bloqueadas na tabela `stores` | Migration |
| 4 | Ativar HIBP password protection | Auth config |

### Impacto nas funcionalidades

- **Nenhuma funcionalidade será quebrada.** As políticas existentes já estão corretas e cobrem todos os fluxos (guest checkout, store owner CRUD, admin panel, marketplace público).
- A adição de `FORCE ROW LEVEL SECURITY` é uma camada extra de proteção que não afeta o uso normal via SDK.
- A correção das views garante que elas respeitem as políticas RLS das tabelas base.
- A nova política de `stores` **resolve** o bug onde clientes logados não conseguem ver vitrines não-marketplace.

