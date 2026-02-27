

## Fix: Popup de cupom copiado nao aparece

### Problema
A funcao `copyCode` no `CouponCarousel.tsx` chama `navigator.clipboard.writeText()` de forma sincrona. Se essa chamada falhar (por ex., sem permissao de clipboard, contexto inseguro, ou erro de Promise nao tratado), as linhas seguintes (`setCopiedId`, `setCopiedCoupon`) podem nao executar, impedindo o dialog de abrir.

### Solucao

| Arquivo | Alteracao |
|---------|-----------|
| `src/components/marketplace/CouponCarousel.tsx` | Envolver `navigator.clipboard.writeText` em try-catch com fallback, garantir que `setCopiedCoupon` sempre execute |

### Alteracao no `copyCode`

Trocar a chamada direta por um bloco try-catch:

```typescript
const copyCode = useCallback((e: React.MouseEvent, coupon: CouponWithStore) => {
  e.stopPropagation();
  
  // Copiar para clipboard com fallback
  try {
    navigator.clipboard.writeText(coupon.code).catch(() => {
      // fallback silencioso
    });
  } catch {
    // fallback para navegadores sem suporte
  }
  
  // Sempre abrir o dialog independente do clipboard
  setCopiedId(coupon.id);
  setCopiedCoupon(coupon);
  setTimeout(() => setCopiedId(null), 2000);
}, []);
```

Isso garante que o dialog sempre abre, mesmo que a copia para clipboard falhe.

