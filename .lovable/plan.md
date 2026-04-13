

## Adicionar briefing para geração de descrição com IA

### Problema
Atualmente, ao clicar "Gerar com IA", o sistema envia apenas o nome do produto (e opcionalmente categoria). A descrição gerada é genérica e não reflete diferenciais, público-alvo ou tom desejado pelo lojista.

### Solução
Adicionar um mini-formulário de briefing (popover) que aparece ao clicar "Gerar com IA", onde o lojista informa contexto adicional antes de gerar. A descrição gerada terá tamanho ideal para e-commerce (2-3 frases, ~150-250 caracteres).

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/admin/ProductDialog.tsx` | Substituir o botão direto por um `Popover` com campos de briefing: **Público-alvo** (ex: "mulheres 25-40"), **Diferenciais** (ex: "feito à mão, algodão orgânico"), **Tom** (select: profissional/descontraído/luxo/jovem). Ao confirmar, envia tudo para a edge function |
| `src/components/admin/marketplace-only/MarketplaceProfileForm.tsx` | Mesma lógica de popover adaptada para perfil de empresa (campos: público-alvo, diferenciais, tom) |
| `supabase/functions/generate-description/index.ts` | Aceitar novos campos opcionais (`briefing`, `target_audience`, `tone`). Incorporar no prompt para gerar descrição personalizada. Ajustar prompt para limitar a 2-3 frases e ~150-250 caracteres, tamanho ideal para ficha de produto em e-commerce |

### Detalhes do Popover de briefing (ProductDialog)

```text
┌─────────────────────────────────┐
│ ✨ Gerar Descrição com IA       │
│                                 │
│ Diferenciais do produto         │
│ ┌─────────────────────────────┐ │
│ │ Ex: feito à mão, orgânico  │ │
│ └─────────────────────────────┘ │
│                                 │
│ Público-alvo                    │
│ ┌─────────────────────────────┐ │
│ │ Ex: mulheres 25-40 anos    │ │
│ └─────────────────────────────┘ │
│                                 │
│ Tom da descrição                │
│ [Profissional ▾]                │
│                                 │
│         [Gerar Descrição]       │
└─────────────────────────────────┘
```

- Todos os campos são opcionais (o lojista pode gerar rápido sem preencher nada)
- O botão original "Gerar com IA" abre o popover; dentro do popover tem o botão "Gerar Descrição"

### Prompt atualizado (edge function)

Para produtos, o prompt incluirá:
- Nome e categoria (já existente)
- Diferenciais, público-alvo e tom (novos, se fornecidos)
- Instrução clara: "Gere uma descrição de 2-3 frases (máximo 250 caracteres) otimizada para ficha de produto em e-commerce"

### Impacto
- Descrições muito mais relevantes e personalizadas
- Tamanho adequado para e-commerce (não muito longa, não genérica)
- Campos opcionais — não atrasa quem quer gerar rápido

