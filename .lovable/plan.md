

## Ajuste do Indicador de Cupons para Cupons Privados

### Problema

O indicador de cupons no header da loja (o ícone com badge "1") conta **todos** os cupons ativos, incluindo os privados. Quando a loja tem apenas cupons privados, o indicador mostra que existem cupons, mas ao clicar, aparece "Nenhum cupom disponível" -- uma experiência inconsistente.

### Causa

No arquivo `src/components/store/StoreLayout.tsx` (linha 145-150), a query que conta os cupons para o badge **não filtra** por `show_on_store = true`.

### Correção

Uma única alteração em **1 arquivo**:

| Arquivo | Alteração |
|---------|-----------|
| `src/components/store/StoreLayout.tsx` | Adicionar `.eq("show_on_store", true)` na query de contagem de cupons (linha 150) |

A query passará de:
```
.eq("is_active", true)
.or("valid_until.is.null,valid_until.gte.now()")
```

Para:
```
.eq("is_active", true)
.eq("show_on_store", true)
.or("valid_until.is.null,valid_until.gte.now()")
```

### Resultado

- Lojas com apenas cupons privados: indicador **não aparece**
- Lojas com cupons públicos + privados: indicador mostra apenas a contagem dos públicos
- Cupons privados continuam funcionando normalmente no checkout quando o código é digitado manualmente

### Risco
Baixo -- é apenas adicionar um filtro extra na contagem.

