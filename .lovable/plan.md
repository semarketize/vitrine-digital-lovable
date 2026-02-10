

# Cupom Privado: Visibilidade na Vitrine Store

## Problema Atual

Quando o lojista cria um cupom, ele pode escolher se aparece no **Marketplace** (toggle "Exibir no Marketplace" ja existe). Porém, **na vitrine da loja** (`/store/:slug`), todos os cupons ativos aparecem sem nenhum filtro de visibilidade. Isso impede que o lojista crie cupons privados para clientes específicos.

## Solução

Adicionar um novo campo `show_on_store` na tabela `discount_coupons` e um novo toggle no formulário de criação/edição de cupons. A vitrine da loja passará a filtrar apenas cupons com `show_on_store = true`.

## O que muda para o lojista

- No formulário de cupom, aparecerão **dois toggles** de visibilidade:
  - **Exibir na Vitrine da Loja** - controla se aparece na página da loja (`/store/:slug`)
  - **Exibir no Marketplace** - controla se aparece no marketplace (já existe)
- Ambos vêm **ativados por padrão** para manter compatibilidade
- Para criar um cupom privado, o lojista desativa ambos os toggles
- O cupom privado continua funcionando normalmente quando o cliente digita o código no carrinho

## Alterações Necessárias

### 1. Migration: Novo campo no banco de dados

Adicionar coluna `show_on_store` (boolean, default `true`) na tabela `discount_coupons`.

### 2. Formulário de Cupom (CouponDialog.tsx)

- Adicionar estado `showOnStore` (default: `true`)
- Carregar valor existente ao editar cupom
- Incluir no objeto `couponData` ao salvar
- Adicionar novo toggle "Exibir na Vitrine da Loja" na seção de visibilidade, ao lado do toggle de marketplace já existente

### 3. Vitrine da Loja - StoreCouponsModal.tsx

- Adicionar filtro `.eq("show_on_store", true)` na query que busca cupons

### 4. Página do Negócio no Marketplace - MarketplaceBusinessCoupons.tsx

- Na query de `discount_coupons` (via `storeId`), adicionar filtro `.eq("show_on_marketplace", true)` (atualmente não filtra)

### 5. Listagem Admin - Coupons.tsx

- Exibir badge indicando visibilidade na vitrine (similar ao badge de marketplace que já existe)

## Detalhes Tecnicos

| Item | Arquivo | Alteracao |
|------|---------|-----------|
| Migration | SQL | `ALTER TABLE discount_coupons ADD COLUMN show_on_store boolean DEFAULT true` |
| Formulario | `src/components/admin/CouponDialog.tsx` | Novo toggle + estado + salvar campo |
| Vitrine Store | `src/components/store/StoreCouponsModal.tsx` | `.eq("show_on_store", true)` na query |
| Marketplace | `src/components/marketplace/business/MarketplaceBusinessCoupons.tsx` | `.eq("show_on_marketplace", true)` na query de store coupons |
| Listagem Admin | `src/pages/admin/Coupons.tsx` | Badge visual de visibilidade na vitrine |

### Impacto
- **Risco**: Baixo (campo novo com default `true` nao quebra cupons existentes)
- **Esforco**: 20-30 minutos
- **Requer migration**: Sim (1 coluna nova)

