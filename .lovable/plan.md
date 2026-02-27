

## Adicionar analytics de cliques WhatsApp nos cards do marketplace

Os cards `FeaturedStoreCard` e `MarketplaceStoreCard` ja tem botao WhatsApp mas nao rastreiam cliques. Vou adicionar o tracking usando `trackMarketplaceEvent` com evento `link_click_whatsapp` e source `card_button`, igual ao padrao do `MarketplaceWhatsAppButton`.

### Alteracoes

| Arquivo | Alteracao |
|---------|-----------|
| `src/components/marketplace/FeaturedStoreCard.tsx` | Adicionar prop `storeId?: string`, importar `trackMarketplaceEvent`, chamar tracking no onClick do botao WhatsApp |
| `src/components/marketplace/MarketplaceStoreCard.tsx` | Adicionar prop `storeId?: string`, importar `trackMarketplaceEvent`, chamar tracking no onClick do botao WhatsApp |
| `src/components/marketplace/FeaturedStoresSection.tsx` | Passar `storeId={store.id}` ao `FeaturedStoreCard` |
| `src/components/marketplace/AllStoresSection.tsx` | Passar `storeId={listing.id}` ao `FeaturedStoreCard` |
| `src/pages/MarketplaceCategory.tsx` | Passar `storeId={store.id}` ao `MarketplaceStoreCard` |

### Detalhes

No onClick do botao WhatsApp de cada card, antes de abrir o link:
```typescript
trackMarketplaceEvent({
  storeId: storeId,
  eventType: 'link_click_whatsapp',
  eventData: { source: 'card_button' }
});
```

O tracking usa a tabela `store_analytics` existente. Risco baixo — apenas adiciona chamada de analytics ao clique.

