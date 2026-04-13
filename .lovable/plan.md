

## Corrigir funcionalidade de criar pedido manual

### Problema identificado

O `CreateOrderDialog` passa `null` para campos que o TypeScript define como `string` obrigatório (`p_coupon_code`, `p_delivery_address`, `p_delivery_zip_code`). Isso causa erro no cliente Supabase ao tentar chamar a RPC `create_order`.

Além disso, existem **duas versões** da função `create_order` no banco (uma com `p_payment_method`/`p_payment_discount`, outra sem), o que pode causar ambiguidade na resolução do overload.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/admin/CreateOrderDialog.tsx` | Substituir `null` por string vazia (`''`) nos campos `p_coupon_code`, `p_delivery_address`, `p_delivery_zip_code` para compatibilidade com os tipos TypeScript. A função no banco já trata strings vazias corretamente (o coupon check usa `IS NOT NULL`, que não dispara para string vazia — precisa ajustar para `IS NOT NULL AND p_coupon_code != ''`) |
| Migration SQL | Unificar as duas funções `create_order` em uma só (a versão com `p_payment_method`/`p_payment_discount` com defaults), e dropar a versão antiga sem esses campos. Ajustar a validação de coupon para `p_coupon_code IS NOT NULL AND p_coupon_code != ''` |

### Detalhes técnicos

**No frontend** (`CreateOrderDialog.tsx`):
- `p_coupon_code`: trocar `coupon.isValid ? coupon.code : null` → `coupon.isValid ? coupon.code : ''`
- `p_delivery_address`: trocar `null` → `''`
- `p_delivery_zip_code`: trocar `null` → `''`

**No banco** (migration):
- Dropar a versão sem `p_payment_method`/`p_payment_discount` para eliminar ambiguidade de overload
- Na versão restante, ajustar o check de cupom: `IF p_coupon_code IS NOT NULL AND p_coupon_code != '' THEN`
- Ajustar check de endereço: `IF p_delivery_address IS NOT NULL AND p_delivery_address != '' THEN`

