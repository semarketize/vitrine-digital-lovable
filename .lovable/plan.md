

## Plano padrão Marketplace + CTA WhatsApp para plano completo

### Situação atual
- Existem 2 planos: **Básico** (marketplace only, `is_default: true`) e **Profissional** (acesso total)
- O `PlanSelector` exibe ambos os planos e pré-seleciona o "Profissional" como recomendado
- O trigger `assign_default_plan_to_user` já atribui o plano Básico automaticamente
- Na página `ParaEmpresas`, o lojista pode escolher livremente entre os planos

### O que será feito
Remover a seleção de planos do cadastro público. Todas as novas lojas entram no plano Básico (Marketplace). Para upgrade, exibir um CTA persuasivo com link para WhatsApp `(75) 9 9279-4737`.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/ParaEmpresas.tsx` | Remover `PlanSelector` do formulário de cadastro; remover validação de `selectedPlanId`; após criar loja, não fazer upsert de plano (deixar o trigger atribuir Básico automaticamente) |
| `src/components/admin/PlanSelector.tsx` | Reescrever: em vez de permitir seleção, exibir o plano atual (Básico) e um card CTA para o plano Profissional com botão "Falar no WhatsApp" linkando para `https://wa.me/5575992794737?text=...` com mensagem amigável e persuasiva |
| `src/pages/admin/MyPlan.tsx` | Atualizar o CTA de upgrade com mensagem mais persuasiva e direcionada ao WhatsApp `(75) 9 9279-4737` |
| `src/components/superadmin/CreateUserDialog.tsx` | Manter seletor de plano apenas no super admin (permite atribuir qualquer plano manualmente) |

### Detalhes

**ParaEmpresas.tsx:**
- Remover as 2 instâncias de `<PlanSelector>` (linhas ~764 e ~1149)
- Remover `selectedPlanId` do state e validações
- Remover o bloco de upsert em `user_subscriptions` (linhas ~476-490) — o trigger do banco já atribui o Básico
- Remover `!selectedPlanId` das condições de disabled dos botões de submit

**PlanSelector.tsx — transformar em componente informativo:**
- Mostrar card do plano Básico como "Seu plano atual" 
- Card do Profissional com lista de benefícios extras (Loja Própria, Gestão de Pedidos, Variantes, Zonas de Entrega, etc.)
- Botão verde WhatsApp: "Quero o Plano Profissional 🚀"
- Mensagem WhatsApp: `Olá! Tenho interesse no Plano Profissional da Vitrine Digital. Gostaria de saber mais sobre os benefícios e como fazer o upgrade! 😊`
- Este componente será usado na página `MyPlan` para mostrar upgrade

**MyPlan.tsx:**
- Substituir o CTA genérico de "Falar com Suporte" por CTA específico de upgrade com a mesma mensagem persuasiva

