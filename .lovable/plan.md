

## Refinar formulário de cadastro de usuários no Super Admin

### Problemas identificados

1. **Segmento de negócio** — campo é um input de texto livre, mas deveria usar o `SegmentSelector` que já existe e carrega as categorias cadastradas na plataforma (com suporte a subcategorias)
2. **Conflito Telefone vs WhatsApp** — existem dois campos separados (telefone pessoal + WhatsApp da loja), mas o WhatsApp é o canal principal de pedidos. Para lojistas, o telefone pessoal deveria ser automaticamente tratado como WhatsApp, eliminando a duplicidade e confusão
3. **Campo "phone" obrigatório para clientes mas redundante para lojistas** — para lojistas, o mais importante é o WhatsApp da loja, não o telefone pessoal separado

### Alterações planejadas

| Arquivo | O que muda |
|---------|-----------|
| `src/components/superadmin/CreateUserDialog.tsx` | Trocar input de texto do segmento pelo `SegmentSelector`; unificar telefone/whatsapp para lojistas; reorganizar campos |
| `supabase/functions/create-user/index.ts` | Ajustar para usar whatsapp como campo principal (sem fallback para phone separado) |

### Detalhes das mudanças

**CreateUserDialog — campos para lojistas:**
- Remover campo "Telefone" separado quando tipo for lojista — manter apenas "WhatsApp" como obrigatório (é o contato principal da loja e onde recebe pedidos)
- Para clientes, manter campo "Telefone" normalmente
- Trocar input de "Segmento de negócio" pelo componente `SegmentSelector` (já usado no cadastro público `ParaEmpresas`)
- Tornar WhatsApp obrigatório para lojistas (não opcional)
- Tornar Segmento obrigatório para lojistas

**Edge function `create-user`:**
- Para lojistas: usar `whatsapp` como campo principal do telefone (salvar tanto em `customers.phone` quanto em `stores.whatsapp`)
- Remover lógica de fallback `whatsapp || phone` — WhatsApp é o dado primário

**Reorganização dos campos do lojista:**
1. Nome Completo
2. Email
3. Senha
4. WhatsApp (obrigatório — usado como telefone pessoal e da loja)
5. Nome da Loja
6. Slug
7. Cidade
8. Segmento (SegmentSelector com categorias/subcategorias)
9. Descrição (opcional)
10. Plano

