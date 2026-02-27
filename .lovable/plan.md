

## Adicionar analytics de conversão no CouponCopiedDialog

### Contexto
O dialog de cupom copiado já existe mas não rastreia quando o usuário clica em "WhatsApp" ou "Ir para a Vitrine". Vamos usar o sistema de analytics existente (`trackMarketplaceEvent`) para registrar esses cliques.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/lib/marketplaceAnalytics.ts` | Adicionar 3 novos event types: `coupon_copied`, `coupon_click_whatsapp`, `coupon_click_store` |
| `src/components/marketplace/CouponCopiedDialog.tsx` | Adicionar `storeId` como prop, chamar `trackMarketplaceEvent` nos handlers de WhatsApp, Vitrine, e ao abrir o dialog |
| `src/components/marketplace/CouponCarousel.tsx` | Passar `storeId` para o `CouponCopiedDialog` |

### Detalhes

**Novos event types no `MarketplaceEventType`:**
- `coupon_copied` — quando o dialog abre (cupom foi copiado)
- `coupon_click_whatsapp` — clique no botão WhatsApp do dialog
- `coupon_click_store` — clique no botão "Ir para a Vitrine"

Cada evento inclui `event_data` com `coupon_code` e `discount_label` para análise.

**CouponCopiedDialog:**
- Nova prop `storeId: string`
- No `handleWhatsApp`: chamar `trackMarketplaceEvent` com `coupon_click_whatsapp`
- No `handleGoToStore`: chamar `trackMarketplaceEvent` com `coupon_click_store`
- Ao abrir (useEffect com `open`): chamar `trackMarketplaceEvent` com `coupon_copied`

**CouponCarousel:**
- Passar `storeId={copiedCoupon?.store.id || ""}` ao `CouponCopiedDialog`

