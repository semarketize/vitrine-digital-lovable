

## Plano: Correção do Seletor de Métodos de Pagamento - Permitir Mudar Seleção

### Problema Identificado

O usuário não consegue mudar a seleção do método de pagamento depois de escolher uma opção. Após análise do código, identifiquei que:

1. O `RadioGroup` do Radix UI tem um comportamento específico onde ele controla o estado internamente
2. Há um conflito entre:
   - O `onClick` no container div (linha 131) que chama `handleSelect` 
   - O `onValueChange` do `RadioGroup` (linha 110) que também deveria atualizar
   - O `Label` com `htmlFor` que conecta ao `RadioGroupItem`

3. O `RadioGroup` precisa que o valor seja **string vazia ou o valor correto** - quando `selectedMethod` é `null`, está passando `''`, que pode não corresponder a nenhum item

### Causa Raiz

O Radix UI RadioGroup espera que a atualização venha através do seu próprio `onValueChange`, mas o `onClick` no div externo está tentando atualizar o estado diretamente. Isso pode causar inconsistências entre o estado visual (controlado pelo Radix) e o estado do React.

### Arquivo a Modificar

| Arquivo | Problema |
|---------|----------|
| `src/components/store/PaymentMethodSelector.tsx` | Conflito entre `onClick` e `onValueChange` |

### Solução

Remover o `onClick` do container div e deixar apenas o `RadioGroup` controlar a seleção. O clique deve funcionar através do `Label` com `htmlFor` que já conecta ao `RadioGroupItem`.

**Código antes (linhas 122-132)**:
```tsx
return (
  <div
    key={method}
    className={cn(
      "relative rounded-lg border-2 transition-all duration-200 cursor-pointer",
      isSelected
        ? "border-primary bg-primary/5 shadow-sm"
        : "border-border hover:border-primary/50 hover:bg-muted/30"
    )}
    onClick={() => handleSelect(method)}
  >
```

**Código depois**:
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
```

E também remover o `Label` interno (linha 143-148) e substituir por um `span` para evitar labels aninhados:

**Antes**:
```tsx
<Label
  htmlFor={`payment-${method}`}
  className="font-medium cursor-pointer"
>
  {PAYMENT_METHOD_LABELS[method]}
</Label>
```

**Depois**:
```tsx
<span className="font-medium cursor-pointer">
  {PAYMENT_METHOD_LABELS[method]}
</span>
```

### Por que isso funciona?

1. **Usar `<label>` como container**: Transforma todo o card clicável em um label que naturalmente ativa o `RadioGroupItem` associado
2. **Remover `onClick` manual**: Deixa o Radix UI controlar completamente a seleção
3. **Substituir `Label` interno por `span`**: Evita labels aninhados (inválido em HTML) que causam comportamento imprevisível
4. **Mantém a semântica**: O `RadioGroup.onValueChange` continua funcionando normalmente

### Detalhes Técnicos

A mudança é mínima mas resolve o problema de forma definitiva:

1. Linha 123: Mudar `<div` para `<label`
2. Linha 124: Adicionar `htmlFor={`payment-${method}`}`
3. Linha 130: Adicionar `block` na className
4. Linha 131: Remover `onClick={() => handleSelect(method)}`
5. Linha 132: Mudar `>` para fechar normalmente
6. Linha 143-148: Substituir `<Label>` por `<span>`
7. Linha 188: Mudar `</div>` para `</label>`

### Impacto

- **Zero impacto** em outras funcionalidades
- Melhora a acessibilidade (label como container é semanticamente correto)
- Resolve definitivamente o problema de não conseguir mudar a seleção
