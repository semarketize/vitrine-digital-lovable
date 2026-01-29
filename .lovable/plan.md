

## Plano: Correção do Seletor de Métodos de Pagamento - Permitir Seleção Livre

### Problema Identificado

O usuário consegue selecionar apenas métodos que estão abaixo na lista, mas não consegue voltar para métodos anteriores. Após análise detalhada do código, identifiquei duas causas:

#### Causa 1: useEffect com dependências problemáticas

O `useEffect` nas linhas 55-66 tem `subtotal` e `config` como dependências:

```typescript
useEffect(() => {
  if (!selectedMethod && enabledMethods.length > 0 && !hasAutoSelected.current) {
    hasAutoSelected.current = true;
    const firstMethod = enabledMethods[0];
    const discount = calculatePaymentDiscount(subtotal, firstMethod, config);
    onMethodChange(firstMethod, discount);
  }
  // Reset the flag if selectedMethod becomes null (cart cleared, etc.)
  if (selectedMethod === null) {
    hasAutoSelected.current = false;
  }
}, [enabledMethods, selectedMethod, subtotal, config, onMethodChange]);
```

**Problema:** Quando o usuário muda o método de pagamento, o `paymentDiscount` muda, o que pode afetar cálculos no componente pai e causar re-renderizações que disparam o `useEffect` novamente.

#### Causa 2: Propagação de eventos do label

Quando o usuário clica no `<label>`, o clique propaga para o `RadioGroupItem` associado. Porém, com o Radix UI, há uma **race condition** onde o evento do label pode interferir com a gestão interna do estado do RadioGroup.

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/PaymentMethodSelector.tsx` | Refatorar para seleção livre |

### Solução Proposta

**1. Remover auto-seleção e deixar sem nenhum método selecionado por padrão**

O usuário pediu explicitamente:
> "E de repente, não vim com nenhum método de pagamento selecionado por padrão, pode vim pro usuário vazio"

**2. Simplificar a estrutura removendo o `<label>` wrapper**

Usar `div` com `onClick` novamente, mas de forma correta que não conflite com o RadioGroup.

**3. Usar `defaultValue` ao invés de `value` controlado (não recomendado para React)**

Ou manter controlado mas garantir que a propagação de eventos esteja correta.

### Implementação Detalhada

#### Mudança 1: Remover o useEffect de auto-seleção (linhas 54-66)

```typescript
// REMOVER ESTE BLOCO COMPLETAMENTE:
// Track if we've already auto-selected to prevent re-runs
const hasAutoSelected = useRef(false);

// Auto-select first method ONLY if none selected and we haven't auto-selected yet
useEffect(() => {
  if (!selectedMethod && enabledMethods.length > 0 && !hasAutoSelected.current) {
    hasAutoSelected.current = true;
    const firstMethod = enabledMethods[0];
    const discount = calculatePaymentDiscount(subtotal, firstMethod, config);
    onMethodChange(firstMethod, discount);
  }
  // Reset the flag if selectedMethod becomes null (cart cleared, etc.)
  if (selectedMethod === null) {
    hasAutoSelected.current = false;
  }
}, [enabledMethods, selectedMethod, subtotal, config, onMethodChange]);
```

**Resultado:** Nenhum método virá pré-selecionado. O usuário escolhe livremente.

#### Mudança 2: Simplificar o rendering (linhas 122-185)

Trocar o `<label>` por `<div>` e adicionar `onClick` de volta, mas usando `stopPropagation` para evitar conflitos:

```tsx
return (
  <div
    key={method}
    className={cn(
      "relative rounded-lg border-2 transition-all duration-200 cursor-pointer block",
      isSelected
        ? "border-primary bg-primary/5 shadow-sm"
        : "border-border hover:border-primary/50 hover:bg-muted/30"
    )}
    onClick={(e) => {
      e.stopPropagation();
      handleSelect(method);
    }}
  >
    <div className="flex items-start gap-3 p-3">
      <RadioGroupItem
        value={method}
        id={`payment-${method}`}
        className="mt-1 pointer-events-none"
      />
      ...
    </div>
  </div>
);
```

**Mudança chave:** Adicionar `pointer-events-none` no `RadioGroupItem` para que ele sirva apenas como indicador visual, e o `onClick` do container controle a seleção.

#### Mudança 3: Remover import não utilizado

Remover `useEffect` e `useRef` do import se não forem mais necessários.

### Código Final Proposto

Linhas 1-10 (imports):
```typescript
import { useMemo } from "react";  // Removido useState, useEffect, useRef
```

Linhas 47-71:
```typescript
export const PaymentMethodSelector = ({
  paymentConfig,
  subtotal,
  selectedMethod,
  onMethodChange,
}: PaymentMethodSelectorProps) => {
  // Memoize config and enabledMethods to prevent unnecessary recalculations
  const config = useMemo(() => parsePaymentMethods(paymentConfig), [paymentConfig]);
  const enabledMethods = useMemo(() => getEnabledMethods(config), [config]);

  // SEM useEffect de auto-seleção - usuário escolhe livremente

  const handleSelect = (method: PaymentMethodType) => {
    const discount = calculatePaymentDiscount(subtotal, method, config);
    onMethodChange(method, discount);
  };

  if (enabledMethods.length === 0) {
    return null;
  }
```

Linhas 122-140 (container do método):
```tsx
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
    <RadioGroupItem
      value={method}
      id={`payment-${method}`}
      className="mt-1 pointer-events-none"
    />
```

E fechar com `</div>` ao invés de `</label>` na linha 185.

### Resultado Esperado

1. O usuário abre o checkout e nenhum método de pagamento vem pré-selecionado
2. O usuário pode clicar em qualquer método para selecioná-lo
3. O usuário pode mudar para qualquer outro método, para cima ou para baixo, sem restrições
4. O visual (borda, fundo) atualiza corretamente ao mudar a seleção
5. O desconto é recalculado corretamente para cada método

### Impacto

- **Zero quebra de funcionalidade** - apenas melhora a UX
- **Mantém acessibilidade** - adicionado `role="button"`, `tabIndex`, e handler de teclado
- **Resolve definitivamente** - removendo a auto-seleção e usando gerenciamento de clique controlado

### Passos Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel
3. Testar no checkout: selecionar Pix → mudar para Dinheiro → mudar para Cartão → voltar para Pix

