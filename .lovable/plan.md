## Diagnóstico

O problema reportado ("clientes não conseguem finalizar pedidos") foi reproduzido pelo log do banco:

```
ERROR: Total do pedido não corresponde ao valor calculado
```

### Causa raiz

Em `src/components/store/CartSidebar.tsx`, o desconto do PIX está sendo enviado **duas vezes** para a função `create_order`:

```ts
// linha 459
const totalDiscount = appliedDiscount + paymentDiscount; // já inclui PIX

// linhas 682-688
p_discount_amount: totalDiscount,     // contém PIX
p_payment_discount: paymentDiscount   // contém PIX de novo
```

O servidor recalcula o total como:
```
total = subtotal + shipping - p_discount_amount - p_payment_discount
```

Exemplo do print enviado pelo usuário (subtotal R$ 45, frete R$ 10, PIX 5% = R$ 2,25):
- Frontend mostra/envia total = 52,75
- Servidor calcula 45 + 10 − 2,25 − 2,25 = **50,50**
- Diferença > 0,01 → 400 e pedido bloqueado

Qualquer cliente que escolher PIX (ou outra forma com desconto) cai nesse erro. Cartão sem desconto passa porque `paymentDiscount = 0`.

## Correção

Arquivo: `src/components/store/CartSidebar.tsx`

1. Enviar para a RPC apenas o desconto de cupom em `p_discount_amount` (separado do desconto de pagamento):
   - `p_discount_amount: appliedDiscount` (em vez de `totalDiscount`)
   - `p_payment_discount: paymentDiscount` (mantém)
   - `p_total_amount: total` (mantém — continua batendo com o cálculo do servidor)

2. No `checkoutData` passado para `onCheckout`, manter `discount_amount: totalDiscount` para a UI de confirmação não mudar (é só exibição). Alternativamente normalizar para `appliedDiscount` + `payment_discount` separados se algum consumidor depender disso — verificar uso em `onCheckout` antes de decidir.

## Verificação

1. Reproduzir um checkout com PIX no preview → pedido deve criar sem 400.
2. Conferir no banco que `orders.discount_amount` reflete só o cupom e `orders.payment_discount` o PIX (já é o comportamento da RPC).
3. Testar também: sem desconto, só cupom, só PIX, cupom + PIX, cartão de crédito.

## Detalhes técnicos

- A função `create_order` (migration `20260509185710`) faz `v_calculated_total = v_calculated_subtotal + v_safe_shipping - COALESCE(p_discount_amount,0) - v_safe_payment_discount` e compara com `p_total_amount` com tolerância de 0,01. Não vamos mexer na função — a lógica server-side está correta e segura.
- Nenhum outro arquivo chama `create_order` com `p_payment_discount` (PDV e CreateOrderDialog do admin não passam esse campo), então o fix é localizado.
