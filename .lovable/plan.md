

## Adicionar popup de sucesso ao copiar cupom no MarketplaceBusinessCoupons

### Alteracoes

| Arquivo | O que muda |
|---------|-----------|
| `src/components/marketplace/business/MarketplaceBusinessCoupons.tsx` | Adicionar prop `storeWhatsapp`, importar `CouponCopiedDialog`, substituir toast por dialog ao copiar, adicionar state `copiedCoupon`, renderizar o dialog |
| `src/pages/MarketplaceBusinessProfile.tsx` | Passar `storeWhatsapp={profile.whatsapp}` e demais props (storeName, storeSlug, citySlug) ao `MarketplaceBusinessCoupons` |

### Detalhes

**MarketplaceBusinessCoupons:**
- Nova prop: `storeWhatsapp?: string | null`
- Novo state: `copiedCoupon` (tipo `Coupon | null`)
- No `copyCode`: remover toast, usar try-catch no clipboard, setar `copiedCoupon` para abrir o dialog
- Renderizar `CouponCopiedDialog` com as props existentes (storeName, storeSlug, citySlug, storeWhatsapp, storeId) e o `formatDiscount` para o label
- Analytics: trackear `coupon_copied`, `coupon_click_whatsapp`, `coupon_click_store` via o dialog (ja implementado no CouponCopiedDialog)

**MarketplaceBusinessProfile.tsx:**
- Passar `storeWhatsapp={profile.whatsapp}`, `storeName={profile.business_name}`, `storeSlug={profile.slug}`, `citySlug={citySlug}` ao componente de cupons (alguns ja sao passados, verificar quais faltam)

