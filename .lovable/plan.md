

## Correção do Botão do Carrinho Cortado em Nomes de Loja Grandes

### Problema Identificado

No header da loja, quando o nome é muito grande (ex: "Dea Personalizados.fsa"), o botão do carrinho fica cortado/escondido fora da tela no mobile. Isso acontece porque:

1. O lado esquerdo do header (logo + nome) tem `flex-shrink-0` que impede de encolher
2. O lado direito (botões de busca, cupons e carrinho) também tem `flex-shrink-0`
3. Não há limite máximo de largura (`max-width`) no container do nome da loja
4. O `truncate` no nome não funciona porque o container pai não permite encolhimento

### Solução Proposta

Modificar o layout do header para garantir que:
- O lado direito (carrinho, busca, cupons) **SEMPRE** fique visível
- O nome da loja seja truncado corretamente quando necessário
- A UX permaneça refinada e profissional

### Modificações no `StoreHeader.tsx`

| Alteração | Antes | Depois |
|-----------|-------|--------|
| Container esquerdo | `flex-shrink-0 min-w-0` | `min-w-0 flex-1` (permite encolher e ocupar espaço restante) |
| Container do nome | `min-w-0 flex-1` | `min-w-0` com `max-w-[120px] sm:max-w-[200px] md:max-w-none` |
| Link logo + nome | `min-w-0` | `min-w-0 overflow-hidden` |
| Título h1 | `truncate` | `truncate max-w-full` |
| Badge "Verificada" | Sem alteração | Pode ser ocultada no mobile extremo se necessário |

### Lógica da Solução

```
Mobile pequeno (< 360px):
┌─────────────────────────────────────────┐
│ ☰  🖼️  Nome trun...  🔍  🎟️  🛒        │
└─────────────────────────────────────────┘

Mobile normal (360-640px):
┌─────────────────────────────────────────┐
│ ☰  🖼️  Nome da Loja T...  🔍  🎟️  🛒  │
│        ✓ Verificada                     │
└─────────────────────────────────────────┘

Tablet/Desktop (> 640px):
┌─────────────────────────────────────────────────┐
│ ☰  🖼️  Nome Completo da Loja    [Buscar...]  🎟️  🛒 Carrinho │
│        ✓ Verificada                                           │
└─────────────────────────────────────────────────────────────────┘
```

### Código das Modificações

**Linha 92** - Container esquerdo:
```tsx
// De:
<div className="flex items-center gap-2 sm:gap-4 flex-shrink-0 min-w-0">

// Para:
<div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
```

**Linha 107** - Link do logo/nome:
```tsx
// De:
<a className="flex items-center gap-2 sm:gap-4 min-w-0">

// Para:
<a className="flex items-center gap-2 sm:gap-4 min-w-0 overflow-hidden">
```

**Linha 133** - Container do nome:
```tsx
// De:
<div className="flex flex-col justify-center min-w-0 flex-1">

// Para:
<div className="flex flex-col justify-center min-w-0 max-w-[120px] xs:max-w-[150px] sm:max-w-[200px] md:max-w-none">
```

**Linha 134** - Título h1:
```tsx
// De:
<h1 className="text-base sm:text-lg lg:text-xl font-bold leading-tight truncate text-slate-900">

// Para (sem mudança necessária, o truncate funcionará com o max-width no pai)
```

### Resultado Esperado

1. ✅ O botão do carrinho **SEMPRE** ficará visível, independente do tamanho do nome
2. ✅ Nomes longos serão truncados com "..." de forma elegante
3. ✅ O layout se adapta progressivamente do mobile ao desktop
4. ✅ A experiência permanece profissional e refinada
5. ✅ O badge "Verificada" continua visível em telas maiores

### Arquivo Modificado

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/StoreHeader.tsx` | Ajustar classes CSS para layout flexível responsivo |

