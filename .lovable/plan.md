
## Plano: Corrigir Overflow de Texto nos Cards de Cupom

### Problema Identificado
Na imagem compartilhada, é possível ver que:
1. O nome da loja "Dea Personalizados.f..." está sendo truncado (OK, funciona)
2. O código do cupom "PAGAMENTOPIX10" está muito longo e pode ultrapassar a margem do card
3. Os elementos estão ficando muito colados, sem espaçamento adequado

### Arquivos a Modificar

| Arquivo | Problema |
|---------|----------|
| `src/components/marketplace/CouponCarousel.tsx` | Código do cupom sem limite de largura |
| `src/components/marketplace/business/MarketplaceBusinessCoupons.tsx` | Código do cupom sem limite de largura |
| `src/pages/MarketplaceCoupons.tsx` | Código do cupom sem limite de largura |

---

### Mudanças Propostas

#### 1. CouponCarousel.tsx (Linhas 286-304)

**Antes:**
```tsx
<div className="flex items-center justify-between">
  <p className="font-mono font-bold text-lg text-primary tracking-wider">
    {coupon.code}
  </p>
  <div ...>
```

**Depois:**
```tsx
<div className="flex items-center justify-between gap-2">
  <p className="font-mono font-bold text-base text-primary tracking-wide truncate flex-1 min-w-0">
    {coupon.code}
  </p>
  <div className="flex-shrink-0" ...>
```

Mudancas:
- Adiciona `gap-2` para espaçamento entre código e botão de copiar
- Reduz tamanho da fonte de `text-lg` para `text-base`
- Reduz tracking de `tracking-wider` para `tracking-wide`
- Adiciona `truncate flex-1 min-w-0` para limitar largura do código
- Adiciona `flex-shrink-0` no botão de copiar para não encolher

---

#### 2. MarketplaceBusinessCoupons.tsx (Linhas 202-222)

**Antes:**
```tsx
<div className="flex items-center justify-between">
  <p 
    className="font-mono font-bold text-lg tracking-wider"
    style={{ color: primaryColor }}
  >
    {coupon.code}
  </p>
  <div className="relative" onClick={(e) => copyCode(e, coupon)}>
```

**Depois:**
```tsx
<div className="flex items-center justify-between gap-2">
  <p 
    className="font-mono font-bold text-base tracking-wide truncate flex-1 min-w-0"
    style={{ color: primaryColor }}
  >
    {coupon.code}
  </p>
  <div className="relative flex-shrink-0" onClick={(e) => copyCode(e, coupon)}>
```

---

#### 3. MarketplaceCoupons.tsx (Linhas 457-462)

**Antes:**
```tsx
<div className="flex items-center gap-2 mt-4">
  <div className="flex-1 bg-white dark:bg-background border-2 border-dashed border-primary/30 dark:border-primary/50 rounded-lg px-3 py-2">
    <span className="font-mono font-bold text-primary">
      {coupon.code}
    </span>
  </div>
```

**Depois:**
```tsx
<div className="flex items-center gap-2 mt-4">
  <div className="flex-1 min-w-0 bg-white dark:bg-background border-2 border-dashed border-primary/30 dark:border-primary/50 rounded-lg px-3 py-2 overflow-hidden">
    <span className="font-mono font-bold text-primary block truncate">
      {coupon.code}
    </span>
  </div>
```

Mudancas:
- Adiciona `min-w-0 overflow-hidden` no container
- Adiciona `block truncate` no span do código

---

### Resumo das Correções

| Componente | Correção | Impacto |
|------------|----------|---------|
| CouponCarousel | `truncate`, fonte menor, gap | Código longo será truncado com "..." |
| MarketplaceBusinessCoupons | `truncate`, fonte menor, gap | Código longo será truncado com "..." |
| MarketplaceCoupons | `truncate`, overflow-hidden | Código longo será truncado com "..." |

### Resultado Visual Esperado

**Antes:**
```
┌──────────────────────────┐
│  10% OFF                 │
│  Online                  │
│  [logo] Dea Personaliz..│
│  PAGAMENTOPIX10 📋      │  ← Código ultrapassa margem
└──────────────────────────┘
```

**Depois:**
```
┌──────────────────────────┐
│  10% OFF                 │
│  Online                  │
│  [logo] Dea Personaliz..│
│  PAGAMENTO... 📋        │  ← Código truncado corretamente
└──────────────────────────┘
```

---

### Beneficios
- Evita quebra de layout em códigos de cupom longos
- Mantém espaçamento adequado entre elementos
- Experiência visual mais limpa e consistente
- Funciona em todos os tamanhos de tela
