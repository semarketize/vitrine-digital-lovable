

## Aprimorar gestão de usuários no Super Admin

### Situação atual
O painel já possui CreateUserDialog (cria cliente ou lojista via edge function) e EditUserDialog (edita nome/telefone e reseta senha). Porém há lacunas importantes.

### O que falta para ser robusto e completo

**1. CreateUserDialog - campos faltantes para lojistas**
- Cidade, segmento de negócio e descrição da loja (campos que o ParaEmpresas coleta mas o admin não)
- Criar perfil no marketplace automaticamente ao criar lojista

**2. EditUserDialog - muito limitado**
- Só edita nome e telefone de clientes
- Não permite editar dados de lojistas (nome da loja, WhatsApp, cidade, segmento)
- Não permite editar email do usuário

**3. Edge function `create-user` - campos faltantes**
- Não recebe city, business_segment, description
- Não cria marketplace_business_profiles automaticamente

**4. Edge function `admin-user-operations` - limitada**
- Só atualiza nome e telefone
- Precisa suportar atualização de dados da loja

**5. Funcionalidade de deletar usuários inexistente**
- Não há como remover um usuário do sistema

### Alterações planejadas

| Arquivo | O que muda |
|---------|-----------|
| `supabase/functions/create-user/index.ts` | Adicionar campos city, business_segment, description; criar marketplace_business_profiles ao criar lojista |
| `supabase/functions/admin-user-operations/index.ts` | Adicionar ações update_store, delete_user; suportar edição de dados da loja |
| `src/components/superadmin/CreateUserDialog.tsx` | Adicionar campos cidade, segmento e descrição para lojistas |
| `src/components/superadmin/EditUserDialog.tsx` | Reescrever com abas: dados pessoais, dados da loja (se lojista), segurança; permitir editar todos os campos relevantes |
| `src/pages/superadmin/Users.tsx` | Adicionar botão de deletar usuário com diálogo de confirmação; melhorar detalhes do usuário |

### Detalhes técnicos

**Edge function `create-user` - novos campos:**
```typescript
// Adicionar ao insert da store:
city: body.city,
business_segment: body.business_segment,
description: body.description,

// Após criar store, criar perfil marketplace:
await supabaseAdmin.from('marketplace_business_profiles').insert({
  store_id: newStore.id,
  name: body.store_name,
  city: body.city,
  whatsapp: body.whatsapp || body.phone,
  business_segment: body.business_segment,
  description: body.description,
  use_store_data: true,
});
```

**Edge function `admin-user-operations` - novas ações:**
- `update_store`: atualiza nome, whatsapp, cidade, segmento na tabela stores
- `delete_user`: deleta via `supabaseAdmin.auth.admin.deleteUser()` (cascade limpa customers, stores etc.)

**CreateUserDialog - novos campos para lojista:**
- Cidade (input texto)
- Segmento de negócio (input texto)
- Descrição (textarea, opcional)

**EditUserDialog - reformulação:**
- Tab "Informações Pessoais": nome, telefone (para quem tem perfil customer)
- Tab "Loja" (condicional): nome da loja, whatsapp, cidade, segmento
- Tab "Segurança": reset de senha (já existe)

**Users.tsx - deletar usuário:**
- Botão com ícone Trash no menu de ações
- AlertDialog com confirmação dupla (digitar email para confirmar)
- Chama edge function `admin-user-operations` com action `delete_user`
