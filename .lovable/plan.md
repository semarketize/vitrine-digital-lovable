# Correção: bloqueio de usuários, cadastros abertos e e-mails invisíveis

## O que foi confirmado na investigação

**Sobre o usuário `2b987bb6-...661587`**
- E-mail: `minhavitrine.onlinedigital@gmail.com`
- Conta criada em **27/07/2026 22:39**, e-mail confirmado, provedor "email" (autocadastro pelo formulário do site — não foi criado por admin)
- Último acesso: **05/08/2026 20:07**
- Loja criada em 31/07: "Minha Vitrine Digital" (`minha-vitrine-digital`), não bloqueada
- **Não possui nenhum papel administrativo** (`user_roles` vazio para ele). Não houve invasão nem escalação de privilégio — ele apenas usou uma porta que está aberta por design.

**Por que o e-mail aparece como "não cadastrado"**
A tela de Usuários monta a lista a partir das tabelas `customers`, `stores` e `user_roles`. O e-mail só existe em `customers`. Quem se cadastra pelo formulário de lojista **nunca ganha registro em `customers`** — logo, fica sem e-mail na listagem. Hoje há **4 contas nessa situação** (4 lojas sem registro de cliente correspondente).

**Por que bloquear não funciona**
1. A suspensão de usuário grava `is_suspended` em `customers`. Como esses lojistas não têm registro em `customers`, **não há o que suspender**.
2. Mesmo quando existe, `is_suspended` **não é verificado em lugar nenhum** do app — é apenas um rótulo visual no painel.
3. O bloqueio de loja grava `is_blocked` em `stores`, mas a proteção de rota do painel (`ProtectedRoute`) só verifica "o usuário tem uma loja?" — **ignora completamente `is_blocked`**. Por isso o lojista bloqueado continua entrando em `/admin`.
4. As políticas de acesso ao banco permitem que o dono leia e edite a própria loja **mesmo bloqueada**.

**Por que ele conseguiu se cadastrar**
Existe um formulário público de cadastro de lojista em `/para-empresas/auth` que chama o cadastro de conta e insere a loja direto. A política do banco também permite que qualquer usuário autenticado crie a própria loja. Nada bloqueia isso hoje. (Nos últimos 30 dias houve apenas 1 cadastro novo — esse.)

---

## O que será feito

### 1. Fechar o cadastro público de lojista
- Remover o formulário de criação de conta/loja de `/para-empresas/auth`, mantendo apenas o **login** e o botão "Cadastrar via WhatsApp" (conforme a regra de onboarding assistido do projeto).
- Restringir no banco a criação de loja: apenas o próprio usuário **e** somente quando um administrador tiver liberado, ou exclusivamente via função administrativa. Cadastro passa a ser 100% pela área do Super Admin / WhatsApp.
- Desativar o autocadastro no serviço de autenticação (`disable_signup`), mantendo o cadastro de **cliente comprador** funcionando através de fluxo próprio caso você queira preservá-lo — confirmarei esse ponto antes de aplicar.

### 2. Fazer o bloqueio realmente bloquear
- Criar uma verificação central de status de conta que considere: `stores.is_blocked`, `customers.is_suspended` e banimento na autenticação.
- `ProtectedRoute` (painel do lojista) passa a barrar acesso quando a loja está bloqueada, exibindo tela de "Conta suspensa" com contato de suporte, e encerrando a sessão.
- Ajustar as políticas do banco: dono de loja bloqueada perde permissão de editar loja, produtos, pedidos e cupons (leitura restrita, escrita negada). Administradores continuam com acesso total.
- Ação de bloqueio no Super Admin passa a também **banir a conta na autenticação** (via função de servidor com privilégio administrativo), invalidando as sessões ativas imediatamente.

### 3. Tornar todos os usuários visíveis com e-mail
- Ampliar a função de servidor `admin-user-operations` com uma ação `list_users` que lê a base de autenticação (fonte real dos e-mails) e cruza com `customers`, `stores`, `user_roles` e assinaturas.
- A tela `/superadmin/users` passa a consumir essa lista: **nenhum usuário fica invisível ou sem e-mail**, incluindo contas órfãs.
- Adicionar coluna/etiqueta "Conta órfã" (sem registro de cliente) e ação para regularizar o cadastro.

### 4. Suspensão de usuário que funciona para qualquer conta
- Mover a ação de suspender/banir para a função de servidor, operando sobre a conta de autenticação (banimento) — funciona mesmo sem registro em `customers`.
- Manter `is_suspended` sincronizado quando o registro existir, para exibição.
- Registrar tudo em `admin_audit_logs`.

### 5. Regularizar os dados existentes
- Criar registro em `customers` para as 4 contas órfãs, preenchendo e-mail a partir da base de autenticação.
- Deixar a criação desse registro automática dali em diante (gatilho no cadastro), para não voltar a acontecer.

---

## Detalhes técnicos

**Arquivos alterados**
- `src/pages/ParaEmpresas.tsx` — remover aba/lógica de signup, manter login + CTA WhatsApp
- `src/components/ProtectedRoute.tsx` — checar bloqueio/suspensão e encerrar sessão
- `src/hooks/useAdminStore.ts` — expor `is_blocked`
- `src/pages/superadmin/Users.tsx` — consumir `list_users` da função de servidor; exibir e-mail real e etiqueta de conta órfã
- `src/pages/superadmin/Stores.tsx` — bloqueio passa a chamar a função de servidor (banimento + `is_blocked`)
- `supabase/functions/admin-user-operations/index.ts` — novas ações `list_users`, `ban_user`, `unban_user`, `block_store`
- Novo: `src/lib/accountStatus.ts` (verificação central)

**Migração de banco**
- Substituir a política de criação de loja `Users can insert own store` por uma versão restritiva
- Adicionar cláusula de loja não bloqueada nas políticas de escrita de `stores`, `products`, `orders`, `discount_coupons`
- Gatilho para criar `customers` automaticamente no cadastro de nova conta
- Preencher os 4 registros faltantes em `customers`

**Configuração de autenticação**
- `disable_signup = true` (ou manter aberto só para o fluxo de comprador, conforme sua confirmação)

---

## Ponto que preciso confirmar antes de aplicar

Ao desativar o autocadastro na autenticação, o cadastro de **cliente comprador** (`/cliente/auth`) também para de funcionar, pois usa o mesmo mecanismo. Duas opções:

- **A)** Desativar o autocadastro por completo — todo cadastro (lojista e comprador) passa a ser criado pelo Super Admin.
- **B)** Manter o autocadastro aberto para compradores e bloquear apenas a criação de lojas pela política do banco (lojista só nasce pelo Super Admin).

Recomendo a **opção B**, que fecha a brecha real (criação de loja) sem derrubar a captação de compradores no marketplace.
