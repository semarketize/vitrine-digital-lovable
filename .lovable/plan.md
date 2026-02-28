

## Corrigir: plano selecionado ignorado na criação de loja

### Problema raiz

Existe um trigger no banco de dados (`on_store_created_assign_user_plan`) que é disparado automaticamente quando uma loja é criada. Esse trigger insere uma subscription com o plano **Básico** (marcado como `is_default = true`).

Logo depois, o código tenta inserir a subscription com o plano que o usuário realmente escolheu (Profissional), mas como a tabela `user_subscriptions` tem uma **constraint UNIQUE em `user_id`**, o insert falha silenciosamente -- o erro é capturado e ignorado no catch (linha 486-489).

Resultado: o usuário sempre fica com o plano Básico, independente do que selecionou.

### Solução

Trocar o `INSERT` por um `UPSERT` (insert com `ON CONFLICT ... DO UPDATE`) no código de criação da subscription, para que se o trigger já criou com o plano padrão, o código sobrescreva com o plano correto.

### Alteração

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/ParaEmpresas.tsx` | Trocar `.insert()` por `.upsert()` na criação da subscription (linhas 477-484) |

### Detalhe técnico

```typescript
// De:
const { error: subscriptionError } = await supabase
  .from("user_subscriptions")
  .insert({
    user_id: userId,
    plan_id: selectedPlanId,
    status: 'active',
    assigned_by: userId
  });

// Para:
const { error: subscriptionError } = await supabase
  .from("user_subscriptions")
  .upsert({
    user_id: userId,
    plan_id: selectedPlanId,
    status: 'active',
    assigned_by: userId
  }, { onConflict: 'user_id' });
```

Isso garante que o plano selecionado pelo usuário sempre prevaleça, mesmo que o trigger já tenha inserido o plano padrão.

