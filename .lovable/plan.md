

## Adicionar botão WhatsApp nos cards das vitrines

### Alterações

| Arquivo | Ação |
|---------|------|
| `src/components/marketplace/FeaturedStoreCard.tsx` | Adicionar prop `whatsapp?`, renderizar botão WhatsApp no card |
| `src/components/marketplace/MarketplaceStoreCard.tsx` | Adicionar prop `whatsapp?`, renderizar botão WhatsApp no card |
| `src/components/marketplace/FeaturedStoresSection.tsx` | Buscar `whatsapp` dos stores e passar para o card |
| `src/components/marketplace/AllStoresSection.tsx` | Passar `whatsapp` do listing para o card |
| `src/pages/MarketplaceCity.tsx` | Já usa `select("*")`, `whatsapp` já vem - só tipar |
| `src/pages/MarketplaceCategory.tsx` | Adicionar `whatsapp` no select da query e passar para o card |

### Detalhes Técnicos

- O botão será um ícone pequeno do WhatsApp posicionado no canto inferior direito do card
- Ao clicar, abre `wa.me` com a mensagem: "Encontrei o seu negócio na Vitrine Digital e tenho interesse no seu produto/serviço. Pode me ajudar?"
- O clique no botão usa `e.stopPropagation()` e `e.preventDefault()` para não navegar para a página do negócio
- Só aparece se a loja tem WhatsApp cadastrado
- Usa `normalizePhoneBR` do `src/lib/whatsapp.ts` existente
- A view `marketplace_listings_public` já possui a coluna `whatsapp`
- Para `FeaturedStoresSection`, adicionar `whatsapp` no select do join com `stores`

### Risco
Baixo - adição de funcionalidade visual sem alterar fluxos existentes.

