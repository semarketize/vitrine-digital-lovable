

## Dashboard de Metricas de Cupons no Painel Admin

### Objetivo
Adicionar uma secao de analytics de cupons no componente `MarketplaceAnalytics` existente, mostrando metricas de conversao do fluxo: cupom copiado → clique WhatsApp/Vitrine.

### Alteracoes

| Arquivo | O que muda |
|---------|-----------|
| `src/components/admin/MarketplaceAnalytics.tsx` | Expandir query para incluir eventos `coupon_copied`, `coupon_click_whatsapp`, `coupon_click_store`. Adicionar secao visual com cards de metricas de cupons e taxa de conversao |

### Detalhes

**Novos dados na query:**
- Adicionar `coupon_copied`, `coupon_click_whatsapp`, `coupon_click_store` ao filtro `in("event_type", [...])`
- Contar cada tipo no `stats`

**Nova secao visual (abaixo das stats existentes):**
- Card "Metricas de Cupons" com:
  - Cupons copiados (total)
  - Cliques WhatsApp (via cupom)
  - Cliques Vitrine (via cupom)
  - Taxa de conversao: `(whatsapp + vitrine) / copiados * 100`%
- Barra de progresso visual para a taxa de conversao
- Mostrar secao apenas se houver pelo menos 1 evento de cupom

### Abordagem
Tudo dentro do componente existente `MarketplaceAnalytics.tsx` — sem criar novos arquivos ou rotas. Reutiliza o mesmo pattern visual dos stat cards ja existentes.

