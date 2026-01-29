

## Plano: Correção Definitiva do Seletor de Métodos de Pagamento

### Problema Persistente

Mesmo após várias correções, o usuário ainda não consegue selecionar livremente os métodos de pagamento. Só consegue selecionar métodos que estão **abaixo** do atual na lista, mas não consegue voltar para métodos **acima**.

### Análise da Causa Raiz

Após análise detalhada, identifiquei que o problema está na **interação complexa entre o Radix UI RadioGroup e o gerenciamento manual de cliques**:

1. **Conflito de controlado vs não-controlado**: Ao usar `value={selectedMethod ?? undefined}`, quando `selectedMethod` é `null`, o Radix trata como componente não-controlado. Quando há um valor, ele muda para controlado. Essa transição causa comportamento imprevisível.

2. **Dois handlers de evento**: Há tanto `onClick` no container quanto `onValueChange` no RadioGroup, que podem conflitar.

3. **pointer-events-none no RadioGroupItem**: Isso impede que o RadioGroup gerencie corretamente seu estado interno, causando dessincronização.

### Solução Proposta

**Abandonar o Radix UI RadioGroup** e implementar uma solução simples usando apenas elementos HTML nativos (`input[type="radio"]`) com estilização customizada.

Esta abordagem:
- Elimina toda complexidade do Radix UI
- Dá controle total ao React state
- Usa elementos HTML nativos que funcionam de forma previsível
- Mantém a mesma aparência visual

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/components/store/PaymentMethodSelector.tsx` | Substituir RadioGroup por inputs nativos |

### Implementação Detalhada

#### Mudanças no código:

**1. Remover imports do RadioGroup (linha 6)**

De:
```tsx
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
```

Para:
```tsx
// RadioGroup removido - usando inputs nativos para garantir seleção livre
```

**2. Substituir o RadioGroup por uma div simples (linhas 91-95)**

De:
```tsx
<RadioGroup
  value={selectedMethod ?? undefined}
  onValueChange={(v) => handleSelect(v as PaymentMethodType)}
  className="space-y-2"
>
```

Para:
```tsx
<div className="space-y-2">
```

**3. Substituir RadioGroupItem por input[type="radio"] nativo (linhas 125-129)**

De:
```tsx
<RadioGroupItem
  value={method}
  id={`payment-${method}`}
  className="mt-1 pointer-events-none"
/>
```

Para:
```tsx
<input
  type="radio"
  name="payment-method"
  value={method}
  id={`payment-${method}`}
  checked={isSelected}
  onChange={() => handleSelect(method)}
  className="mt-1 h-4 w-4 text-primary border-primary focus:ring-primary cursor-pointer accent-primary"
/>
```

**4. Fechar com div ao invés de RadioGroup (linha 179)**

De:
```tsx
</RadioGroup>
```

Para:
```tsx
</div>
```

**5. Remover os handlers redundantes do container div (linhas 116-122)**

O `onClick` e `onKeyDown` no container div podem ser mantidos como fallback, mas agora o input nativo também responde corretamente aos cliques.

### Código Final do Loop de Renderização (linhas 96-178)

```tsx
{enabledMethods.map((method) => {
  const methodConfig = config[method];
  const discount = calculatePaymentDiscount(subtotal, method, config);
  const hasDiscount = discount > 0;
  const isSelected = selectedMethod === method;
  const isCredit = method === 'credit';
  const installments = isCredit ? calculateInstallments(subtotal, methodConfig) : [];
  const maxInstallments = installments.length > 0 ? installments[installments.length - 1] : null;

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
          className="mt-1 h-4 w-4 text-primary border-primary focus:ring-primary cursor-pointer accent-primary"
        />
        
        <div className="flex-1 min-w-0">
          {/* ... resto do conteúdo permanece igual ... */}
        </div>
      </div>
    </div>
  );
})}
```

### Por que essa solução funciona

1. **Input nativo**: O `<input type="radio">` HTML é simples, bem testado e funciona de forma previsível em todos os navegadores

2. **Atributo `checked`**: Controlado diretamente pelo React state (`isSelected = selectedMethod === method`)

3. **Atributo `name`**: Agrupa os radios garantindo que apenas um pode estar selecionado

4. **Sem conflitos de estado**: Não há mais camada intermediária do Radix UI gerenciando estado

5. **Handler único**: O `onChange` do input e o `onClick` do container ambos chamam `handleSelect(method)`, sem conflito

### Resultado Esperado

1. O usuário pode selecionar qualquer método de pagamento livremente
2. O usuário pode mudar de Pix para Dinheiro, de Boleto para Pix, etc.
3. O visual (borda, fundo, radio) atualiza corretamente ao mudar a seleção
4. O desconto é recalculado corretamente para cada método

### Passos Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel
3. Testar no checkout: selecionar Pix → mudar para Dinheiro → mudar para Boleto → voltar para Pix → voltar para Dinheiro


