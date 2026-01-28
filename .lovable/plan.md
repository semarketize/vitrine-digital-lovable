
## Correção: Seleção de Método de Pagamento

### Problema Identificado

O `useEffect` no `PaymentMethodSelector` está sendo executado repetidamente porque suas dependências (`enabledMethods`, `config`, `onMethodChange`) são recriadas a cada render:

1. **`onMethodChange`**: A função `handlePaymentMethodChange` no `CartSidebar` não está memorizada com `useCallback`
2. **`enabledMethods` e `config`**: São recalculados a cada render do componente

Isso causa comportamento inesperado onde o método parece "travado".

---

### Solução

**Arquivo:** `src/components/store/CartSidebar.tsx`

Memorizar a função `handlePaymentMethodChange` com `useCallback`:

```tsx
// Antes
const handlePaymentMethodChange = (method: PaymentMethodType, discount: number) => {
  setSelectedPaymentMethod(method);
  setPaymentDiscount(discount);
};

// Depois
const handlePaymentMethodChange = useCallback((method: PaymentMethodType, discount: number) => {
  setSelectedPaymentMethod(method);
  setPaymentDiscount(discount);
}, []);
```

**Arquivo:** `src/components/store/PaymentMethodSelector.tsx`

Usar `useMemo` para evitar recálculos desnecessários e ajustar o `useEffect`:

```tsx
// Memorizar config e enabledMethods
const config = useMemo(() => parsePaymentMethods(paymentConfig), [paymentConfig]);
const enabledMethods = useMemo(() => getEnabledMethods(config), [config]);

// useEffect com dependências estáveis
useEffect(() => {
  if (!selectedMethod && enabledMethods.length > 0) {
    const firstMethod = enabledMethods[0];
    const discount = calculatePaymentDiscount(subtotal, firstMethod, config);
    onMethodChange(firstMethod, discount);
  }
  // Apenas rodar quando selectedMethod mudar para null ou enabledMethods mudar
}, [enabledMethods.length, selectedMethod === null]);
```

---

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/CartSidebar.tsx` | Adicionar `useCallback` em `handlePaymentMethodChange` |
| `src/components/store/PaymentMethodSelector.tsx` | Adicionar `useMemo` e ajustar dependências do `useEffect` |

---

### Resumo Técnico

- **Causa raiz**: Dependências instáveis no `useEffect` causando re-execuções
- **Solução**: Estabilizar referências com `useCallback` e `useMemo`
- **Resultado**: Usuário poderá trocar de método de pagamento livremente
