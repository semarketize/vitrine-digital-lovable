

## Direcionar todo cadastro de empresas para WhatsApp

### Situação atual
- A página `ForMerchants.tsx` tem ~10 botões/links "Cadastrar Minha Loja" que direcionam para `/para-empresas/auth?tab=signup`
- A página `ParaEmpresas.tsx` tem um formulário completo de cadastro com ~1200 linhas
- Outros locais (CustomerAuth, ProtectedRoute) também linkam para `/para-empresas/auth`

### O que será feito
Substituir todos os links de cadastro por redirecionamento ao WhatsApp `(75) 9 9279-4737`. Manter apenas o login para lojistas já cadastrados.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/ForMerchants.tsx` | Trocar todos os links de cadastro (`/para-empresas/auth?tab=signup`) por link WhatsApp com mensagem persuasiva. Manter links de "Entrar" apontando para `/para-empresas/auth` |
| `src/pages/ParaEmpresas.tsx` | Remover aba de cadastro (signup). Manter apenas aba de login. Adicionar banner/CTA para cadastro via WhatsApp |
| `src/components/ProtectedRoute.tsx` | Trocar link "Cadastrar Minha Loja" por link WhatsApp |

### Detalhes

**WhatsApp URL:** `https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊`

**ForMerchants.tsx:**
- ~8 instâncias de `Link to="/para-empresas/auth?tab=signup"` → trocar por `<a href={whatsappUrl} target="_blank">`
- Manter botões "Entrar" apontando para `/para-empresas/auth`
- Adicionar ícone de WhatsApp nos botões de cadastro

**ParaEmpresas.tsx:**
- Remover `TabsTrigger` de signup e todo o `TabsContent` de signup
- Manter apenas login
- Adicionar seção abaixo do login: "Ainda não tem conta? Fale conosco pelo WhatsApp" com botão verde

**ProtectedRoute.tsx:**
- Linha ~117: trocar link de cadastro por link WhatsApp

