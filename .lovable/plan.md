
## Plano: Correção Definitiva do Seletor de Métodos de Pagamento

### Problema Persistente

Mesmo após implementarmos inputs HTML nativos (`<input type="radio">`), o problema de seleção ainda persiste. O usuário só consegue selecionar métodos que estão **abaixo** do atual, mas não consegue voltar para métodos que estão **acima**.

### Análise Profunda da Causa Raiz

Após análise extensiva do código, identifiquei que o problema **não está** no componente `PaymentMethodSelector` em si, mas na **interação entre múltiplos handlers de evento**:

1. **Dois handlers competindo**:
   - O `onClick` no container `<div>` 
   - O `onChange` no `<input type="radio">`

2. **Bubbling de eventos**: Quando o usuário clica no radio button, o evento dispara `onChange` no input E `onClick` no container pai (bubbling). Isso pode causar double-calls ou race conditions.

3. **React event pooling**: Em alguns casos, o React pode re-usar objetos de eventos, causando comportamento inesperado quando há múltiplos handlers.

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/PaymentMethodSelector.tsx` | Unificar handlers e prevenir propagação |

### Solução Proposta

A correção definitiva é **remover a redundância de handlers** e garantir que apenas UM handler processe a seleção:

1. **Manter o `onClick` no container** como handler único de seleção visual
2. **Adicionar `e.stopPropagation()` no `onChange` do input** para prevenir bubbling
3. **Fazer o input ser puramente visual** (usando `readOnly` ou removendo `onChange` se necessário)

OU a alternativa mais simples:

1. **Remover o `onClick` do container** completamente
2. **Usar `<label>` com `htmlFor`** para que cliques em qualquer parte acionem o radio
3. **Deixar apenas o `onChange` do input** controlar a seleção

### Implementação Detalhada

**Opção escolhida**: Usar `<label>` como wrapper com `htmlFor` apontando para o input. Isso é a forma mais semântica e confiável de HTML.

#### Mudanças no código (linhas 101-176):

De:
```tsx
return (
  <div
    key={method}
    role="button"
    tabIndex={0}
    className={cn(
      "relative rounded-lg border-2 transition-all duration-200 cursor-pointer block",
      isSelected
        ? "border-primary bg-primary/5 shadow-sm"
        : "border-border hover:border-primary/50 hover:bg-muted/30"
    )}
    onClick={() => handleSelect(method)}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSelect(method);
      }
    }}
  >
    <div className="flex items-start gap-3 p-3">
      <input
        type="radio"
        name="payment-method"
        value={method}
        id={`payment-${method}`}
        checked={isSelected}
        onChange={() => handleSelect(method)}
        className="mt-1 h-4 w-4 border-primary focus:ring-primary cursor-pointer accent-primary"
      />
```

Para:
```tsx
return (
  <label
    key={method}
    htmlFor={`payment-${method}`}
    className={cn(
      "relative rounded-lg border-2 transition-all duration-200 cursor-pointer block",
      isSelected
        ? "border-primary bg-primary/5 shadow-sm"
        : "border-border hover:border-primary/50 hover:bg-muted/30"
    )}
  >
    <div className="flex items-start gap-3 p-3">
      <input
        type="radio"
        name="payment-method"
        value={method}
        id={`payment-${method}`}
        checked={isSelected}
        onChange={() => handleSelect(method)}
        className="mt-1 h-4 w-4 border-primary focus:ring-primary cursor-pointer accent-primary"
      />
```

E fechar com `</label>` ao invés de `</div>`.

**Mudanças específicas**:
- Linha 102: `<div` → `<label`
- Linha 103: Adicionar `htmlFor={`payment-${method}`}`
- Linhas 104-105: Remover `role="button"` e `tabIndex={0}` (não necessário em label)
- Linhas 112-118: Remover completamente os handlers `onClick` e `onKeyDown` do container
- Linha 176: `</div>` → `</label>`

### Por que esta solução funciona

1. **`<label htmlFor="id">`**: É a forma nativa e padrão do HTML para associar cliques em qualquer área a um input. O navegador cuida de toda a lógica internamente.

2. **Handler único**: Apenas o `onChange` do input é chamado, eliminando qualquer race condition ou double-call.

3. **Sem eventos duplicados**: O `<label>` não precisa de `onClick` separado - o clique no label já dispara o `onChange` do input associado.

4. **Acessibilidade nativa**: Labels funcionam corretamente com screen readers e navegação por teclado sem código adicional.

### Resultado Esperado

1. O usuário pode selecionar qualquer método de pagamento livremente
2. O usuário pode mudar de Pix para Dinheiro, de Cartão para Boleto, etc.
3. Seleção para cima e para baixo funciona igualmente
4. O visual (borda, fundo, radio) atualiza corretamente
5. O desconto é recalculado corretamente

### Código Final Completo

Linhas 101-177 do PaymentMethodSelector.tsx:

```tsx
return (
  <label
    key={method}
    htmlFor={`payment-${method}`}
    className={cn(
      "relative rounded-lg border-2 transition-all duration-200 cursor-pointer block",
      isSelected
        ? "border-primary bg-primary/5 shadow-sm"
        : "border-border hover:border-primary/50 hover:bg-muted/30"
    )}
  >
    <div className="flex items-start gap-3 p-3">
      <input
        type="radio"
        name="payment-method"
        value={method}
        id={`payment-${method}`}
        checked={isSelected}
        onChange={() => handleSelect(method)}
        className="mt-1 h-4 w-4 border-primary focus:ring-primary cursor-pointer accent-primary"
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <img src={PAYMENT_ICON_IMAGES[method]} alt="" className="w-5 h-5 opacity-80" />
          <span className="font-medium cursor-pointer">
            {PAYMENT_METHOD_LABELS[method]}
          </span>
          
          {hasDiscount && (
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400 text-[10px] shrink-0">
              <Tag className="w-3 h-3 mr-0.5" />
              {methodConfig?.discount_type === 'percentage'
                ? `${methodConfig.discount_value}% OFF`
                : `R$ ${formatCurrencyBR(methodConfig?.discount_value || 0)} OFF`
              }
            </Badge>
          )}
        </div>

        {/* Discount savings message */}
        {hasDiscount && (
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
            Você economiza R$ {formatCurrencyBR(discount)}
          </p>
        )}

        {/* Credit card installments info */}
        {isCredit && maxInstallments && maxInstallments.installments > 1 && (
          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
            <CreditCard className="w-3 h-3" />
            <span>
              Em até {maxInstallments.installments}x de R$ {formatCurrencyBR(maxInstallments.value)}
              {methodConfig?.installment_description && ` ${methodConfig.installment_description}`}
            </span>
          </div>
        )}

        {/* Description/instructions */}
        {methodConfig?.description && (
          <p className="text-[11px] text-muted-foreground mt-1 flex items-start gap-1">
            <Info className="w-3 h-3 mt-0.5 shrink-0" />
            {methodConfig.description}
          </p>
        )}
      </div>
    </div>
  </label>
);
```

### Passos Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel
3. Testar no checkout: 
   - Selecionar Pix → mudar para Dinheiro ✓
   - Mudar para Boleto → voltar para Pix ✓
   - Selecionar Cartão → voltar para Dinheiro ✓
