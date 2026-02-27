

## Redesign dos botões WhatsApp nos cards + mostrar bairro

### Problema atual
- Botão WhatsApp é um ícone circular pequeno (7-8px), difícil de clicar
- Mostra apenas a cidade, que é vago — o bairro é mais útil para o usuário

### Alterações

| Arquivo | Alteração |
|---------|-----------|
| **Migration SQL** | Adicionar coluna `neighborhood` na view `marketplace_listings_public` |
| `src/components/marketplace/FeaturedStoreCard.tsx` | Adicionar prop `neighborhood?`, mostrar bairro ao lado do MapPin, transformar botão WhatsApp em botão retangular com texto "WhatsApp" estilo da imagem de referência |
| `src/components/marketplace/MarketplaceStoreCard.tsx` | Mesmas alterações: prop `neighborhood?`, mostrar bairro, botão WhatsApp maior com texto |
| `src/components/marketplace/FeaturedStoresSection.tsx` | Buscar `neighborhood` do join com stores e passar para o card |
| `src/components/marketplace/AllStoresSection.tsx` | Adicionar `neighborhood` na interface e passar para o card |
| `src/pages/MarketplaceCity.tsx` | `neighborhood` já vem pelo `select("*")` da view atualizada |
| `src/pages/MarketplaceCategory.tsx` | Adicionar `neighborhood` no select e passar para o card |

### Detalhes Técnicos

**View SQL** — recriar `marketplace_listings_public` incluindo `neighborhood`:
```sql
CREATE OR REPLACE VIEW marketplace_listings_public AS
SELECT id, slug, name, description, logo_url, business_segment,
       city, state, neighborhood, created_at,
       rating_average AS store_rating_average,
       rating_count AS store_rating_count,
       CASE WHEN store_id IS NOT NULL THEN 'store' ELSE 'business' END AS listing_type,
       is_published, banner_url, whatsapp, store_id
FROM marketplace_business_profiles mbp
WHERE is_published = true;
```

**Botão WhatsApp** — de ícone circular pequeno para botão retangular:
```text
Antes:  [●]  (ícone 7px circular)
Depois: [ 💬 WhatsApp ]  (botão retangular verde com texto)
```

**Localização** — exibir bairro com fallback para cidade:
```text
Antes:  📍 João Pessoa
Depois: 📍 Mangabeira (ou cidade se bairro não existir)
```

**FeaturedStoresSection** — adicionar `neighborhood` no select do join:
```
stores!inner(id, slug, name, ..., neighborhood, whatsapp, ...)
```

