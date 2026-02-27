

## Popup de sucesso ao copiar cupom no CouponCarousel

### Contexto
Atualmente, ao copiar um cupom no carrossel da homepage do marketplace, aparece apenas um toast pequeno. O usuario fica sem saber o que fazer. Vamos substituir isso por um popup (Dialog) de sucesso com instrucoes claras e botoes de acao.

### Alteracoes

| Arquivo | O que muda |
|---------|-----------|
| `src/components/marketplace/CouponCopiedDialog.tsx` | **Novo componente** — Dialog de sucesso que aparece ao copiar o cupom |
| `src/components/marketplace/CouponCarousel.tsx` | Buscar `whatsapp` do store, ao copiar abrir o Dialog em vez de apenas toast |

### Novo componente: CouponCopiedDialog

Um Dialog que mostra:
- Checkmark animado + "Cupom copiado!"
- Codigo do cupom em destaque
- Instrucoes de uso baseadas no `usage_type` (online, presencial, ambos)
- Botao WhatsApp verde com mensagem formatada incluindo o codigo do cupom (ex: "Oi! Vi na Vitrine Digital que voces tem o cupom {CODE} de {DISCOUNT}. Gostaria de saber mais!")
- Botao "Ir para a Vitrine" que navega para `/{citySlug}/{storeSlug}` — **somente aparece se a loja tem vitrine digital** (neste carrossel todas tem, pois vem de `discount_coupons` com `store_id`)
- Se nao tiver whatsapp, mostra apenas o botao da vitrine

### Dados necessarios

A query do CouponCarousel ja busca as stores de `stores_public`, mas nao inclui `whatsapp`. Basta adicionar `whatsapp` no `storeMap`:

```
storeMap: { id, name, slug, logo_url, business_segment, whatsapp }
```

E atualizar a interface `CouponWithStore` para incluir `whatsapp?: string` no objeto `store`.

### Fluxo do usuario

```text
1. Usuario clica no icone de copiar no card do cupom
2. Codigo e copiado para a area de transferencia
3. Dialog abre com sucesso + instrucoes
4. Usuario escolhe:
   - "WhatsApp" → abre WhatsApp com mensagem formatada
   - "Ir para a Vitrine" → navega para a loja
   - Fechar → volta ao marketplace
```

### Props do CouponCopiedDialog

```typescript
interface CouponCopiedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  couponCode: string;
  discountLabel: string; // "10% OFF" ou "R$ 5,00 OFF"
  usageType?: "online" | "in_store" | "both" | null;
  storeName: string;
  storeSlug: string;
  storeWhatsapp?: string | null;
  citySlug: string;
}
```

