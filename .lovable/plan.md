

## Plano: Novos Ícones de Pagamento com Ordem Personalizada

### Mudanças

1. **Copiar imagens para `src/assets/`**:
   - `money.webp` → Dinheiro
   - `boleto.webp` → Boleto
   - `pix.webp` → PIX
   - `cartao.webp` → Cartão (crédito e débito)

2. **Atualizar `src/lib/paymentMethods.ts`**:
   - Definir ordem fixa: `money`, `boleto`, `pix`, `credit`, `debit`
   - Exportar uma constante `PAYMENT_METHOD_ORDER` para garantir ordenação consistente

3. **Atualizar `src/components/store/PaymentMethodSelector.tsx`**:
   - Importar as imagens como assets
   - Substituir emojis por `<img>` com tamanho discreto (16x16 ou 20x20 pixels)
   - Usar a ordem definida ao renderizar os métodos
   - Aplicar opacidade sutil para ficar discreto

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/assets/` | Adicionar 4 imagens de ícones |
| `src/lib/paymentMethods.ts` | Adicionar ordem dos métodos |
| `src/components/store/PaymentMethodSelector.tsx` | Usar imagens e ordenar |

### Detalhes Técnicos

**Nova constante de ordem em `paymentMethods.ts`:**
```typescript
export const PAYMENT_METHOD_ORDER: PaymentMethodType[] = [
  'money',   // Dinheiro
  'boleto',  // Boleto
  'pix',     // PIX
  'credit',  // Cartão de Crédito
  'debit',   // Cartão de Débito
];
```

**Atualizar `getEnabledMethods` para respeitar ordem:**
```typescript
export function getEnabledMethods(config: PaymentMethods): PaymentMethodType[] {
  return PAYMENT_METHOD_ORDER.filter(method => config[method]?.enabled);
}
```

**Ícones discretos no selector:**
```tsx
// Importar imagens
import moneyIcon from "@/assets/money.webp";
import boletoIcon from "@/assets/boleto.webp";
import pixIcon from "@/assets/pix.webp";
import cartaoIcon from "@/assets/cartao.webp";

const PAYMENT_ICON_IMAGES: Record<PaymentMethodType, string> = {
  money: moneyIcon,
  boleto: boletoIcon,
  pix: pixIcon,
  credit: cartaoIcon,
  debit: cartaoIcon, // Mesmo ícone para crédito e débito
};

// Renderização discreta
<img 
  src={PAYMENT_ICON_IMAGES[method]} 
  alt="" 
  className="w-5 h-5 opacity-80"
/>
```

### Resultado Visual

```
┌─────────────────────────────────────────────┐
│ Forma de Pagamento                          │
│                                             │
│ ○ [🪙] Dinheiro                             │ ← Ícone pequeno e sutil
│                                             │
│ ○ [📃] Boleto Bancário                      │
│                                             │
│ ◉ [⬥] PIX - 5% OFF                         │ ← Destacado se selecionado
│     Você economiza R$ 5,00                  │
│                                             │
│ ○ [💳] Cartão de Crédito                    │
│     Em até 6x de R$ 16,67                   │
└─────────────────────────────────────────────┘
```

### Ordem de Implementação

1. Copiar as 4 imagens para `src/assets/`
2. Atualizar `paymentMethods.ts` com a ordem
3. Atualizar `PaymentMethodSelector.tsx` com imagens discretas

