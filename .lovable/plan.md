

## Adicionar toggle de Super Admin (promover/rebaixar)

### Alteração

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/superadmin/Users.tsx` | Adicionar mutation `demoteFromAdminMutation` que deleta a role `admin` do `user_roles`. Alterar o botão na tabela: se `is_admin`, mostrar botão "Rebaixar" (vermelho) que remove a role; se não é admin, manter o botão "Promover" existente. Adicionar confirmação via `AlertDialog` antes de rebaixar. Impedir que o admin rebaixe a si mesmo. |

### Detalhes

- Nova mutation `demoteFromAdminMutation`: faz `DELETE` em `user_roles` onde `user_id = userId` e `role = 'admin'`, registra no `admin_audit_logs`
- State `userToDemote` + `demoteDialogOpen` para controlar o AlertDialog de confirmação
- No bloco de ações (linhas 595-605), trocar a lógica:
  - Se `user.is_admin` e não é o próprio usuário logado → botão "Rebaixar" com ícone `Shield` e estilo destrutivo
  - Se `!user.is_admin` → manter botão "Promover" atual
- AlertDialog de confirmação com texto explicando que o usuário perderá acesso ao painel master

