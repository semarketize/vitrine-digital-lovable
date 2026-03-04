

## Adicionar funcionalidade de trocar senha

### O que será feito

Criar um componente reutilizável de troca de senha e adicioná-lo nos dois perfis (cliente e lojista).

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/shared/ChangePasswordCard.tsx` | **Novo** — componente reutilizável com formulário de nova senha |
| `src/components/customer/ProfileTab.tsx` | Importar e renderizar o `ChangePasswordCard` após o card de dados pessoais |
| `src/pages/admin/Profile.tsx` | Importar e renderizar o `ChangePasswordCard` após o card de informações |

### Componente `ChangePasswordCard`

- Card com título "Alterar Senha"
- Campos: "Nova Senha" e "Confirmar Nova Senha"
- Validações: mínimo 6 caracteres, senhas devem coincidir
- Usa `supabase.auth.updateUser({ password })` para atualizar
- Toast de sucesso/erro
- Limpa os campos após sucesso
- Ícone de cadeado no título

### Posicionamento

- **ProfileTab (cliente)**: entre o card de dados pessoais e o `AddressListManager`
- **Profile (lojista)**: após o card principal de informações

