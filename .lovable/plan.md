
## Plano: Pagamentos Opcionais com Alerta de Configuração

### Problema Atual

O sistema atual aplica um comportamento padrão (`DEFAULT_PAYMENT_METHODS` com PIX e Dinheiro) mesmo quando a loja nunca configurou nada. Isso pode causar confusão porque:
- Lojistas veem métodos que nunca configuraram
- Clientes veem opções que o lojista pode não aceitar

### Comportamento Desejado

1. **Lojas sem configuração**: Checkout funciona como antes (sem seletor de pagamento)
2. **Lojas com configuração**: Checkout exibe o seletor com as opções configuradas
3. **Dashboard**: Exibe alerta incentivando a configuração de pagamentos

---

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/lib/paymentMethods.ts` | Adicionar função para verificar se loja tem configuração explícita |
| `src/components/store/PaymentMethodSelector.tsx` | Não exibir quando não há configuração explícita |
| `src/components/store/CartSidebar.tsx` | Ajustar condição de exibição |
| `src/components/admin/PaymentConfigAlert.tsx` | **NOVO** - Alerta para configurar pagamentos |
| `src/pages/admin/Dashboard.tsx` | Adicionar alerta de pagamentos |
| `src/components/admin/settings/SettingsOverview.tsx` | Adicionar card de status para Pagamentos |

---

### Mudança 1: Função para Verificar Configuração Explícita

**Arquivo:** `src/lib/paymentMethods.ts`

Adicionar função que diferencia "configurado explicitamente" de "padrão":

```typescript
/**
 * Check if the store has explicitly configured payment methods
 * Returns false if payment_methods is null/undefined (never configured)
 */
export function hasExplicitPaymentConfig(raw: unknown): boolean {
  // Se for null/undefined, nunca foi configurado
  if (!raw) return false;
  
  // Se for array vazio ou objeto vazio, consideramos não configurado
  if (Array.isArray(raw) && raw.length === 0) return false;
  if (typeof raw === 'object' && Object.keys(raw as object).length === 0) return false;
  
  // Qualquer outro valor significa configuração explícita
  return true;
}
```

---

### Mudança 2: PaymentMethodSelector Respeita Configuração

**Arquivo:** `src/components/store/PaymentMethodSelector.tsx`

O componente já retorna `null` quando não há métodos habilitados. A mudança será no CartSidebar para não passar configuração falsa.

---

### Mudança 3: CartSidebar Só Exibe Quando Configurado

**Arquivo:** `src/components/store/CartSidebar.tsx`

**Antes (linha 980-987):**
```tsx
{(store as any)?.payment_methods && (
  <PaymentMethodSelector
    paymentConfig={(store as any).payment_methods}
    ...
  />
)}
```

**Depois:**
```tsx
{hasExplicitPaymentConfig((store as any)?.payment_methods) && (
  <PaymentMethodSelector
    paymentConfig={(store as any).payment_methods}
    ...
  />
)}
```

Isso garante que:
- `payment_methods: null` → Não exibe (nunca configurou)
- `payment_methods: {}` → Não exibe (objeto vazio)
- `payment_methods: { pix: { enabled: true } }` → Exibe

---

### Mudança 4: Novo Componente de Alerta

**Arquivo:** `src/components/admin/PaymentConfigAlert.tsx` (NOVO)

```tsx
import { AlertTriangle, ArrowRight, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface PaymentConfigAlertProps {
  hasPaymentConfig: boolean;
  className?: string;
}

export function PaymentConfigAlert({ hasPaymentConfig, className }: PaymentConfigAlertProps) {
  const navigate = useNavigate();

  // Não exibir se já está configurado
  if (hasPaymentConfig) {
    return null;
  }

  return (
    <Alert className={`border-blue-500/50 bg-blue-50 text-blue-900 
      dark:bg-blue-950/30 dark:text-blue-200 dark:border-blue-500/30 ${className}`}>
      <CreditCard className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      <AlertTitle className="text-blue-800 dark:text-blue-300 font-semibold">
        Configure as formas de pagamento
      </AlertTitle>
      <AlertDescription className="mt-2 text-blue-700 dark:text-blue-300/90">
        <p className="mb-3">
          Defina quais formas de pagamento você aceita (PIX, cartão, boleto, dinheiro) 
          e configure descontos especiais para incentivar seus clientes.
        </p>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 border-blue-600/50 text-blue-700 hover:bg-blue-100 
            dark:border-blue-500/50 dark:text-blue-300 dark:hover:bg-blue-900/50"
          onClick={() => navigate("/admin/settings?tab=payments")}
        >
          Configurar pagamentos
          <ArrowRight className="h-3 w-3" />
        </Button>
      </AlertDescription>
    </Alert>
  );
}
```

---

### Mudança 5: Dashboard Exibe Alerta

**Arquivo:** `src/pages/admin/Dashboard.tsx`

Adicionar import e renderização do alerta, similar ao `DeliveryConfigAlert`:

```tsx
import { PaymentConfigAlert } from "@/components/admin/PaymentConfigAlert";
import { hasExplicitPaymentConfig } from "@/lib/paymentMethods";

// Na query da store, já temos payment_methods
// Adicionar após o DeliveryConfigAlert existente:
<PaymentConfigAlert 
  hasPaymentConfig={hasExplicitPaymentConfig(store?.payment_methods)} 
/>
```

---

### Mudança 6: SettingsOverview Inclui Status de Pagamentos

**Arquivo:** `src/components/admin/settings/SettingsOverview.tsx`

Adicionar seção de pagamentos no overview:

```tsx
// Adicionar no status
payments: {
  complete: hasExplicitPaymentConfig(store?.payment_methods),
  summary: hasExplicitPaymentConfig(store?.payment_methods)
    ? `${getEnabledMethods(parsePaymentMethods(store?.payment_methods)).length} método(s) configurado(s)`
    : "Configure as formas de pagamento aceitas",
},

// Adicionar na lista de sections
{ 
  id: "payments", 
  title: "Formas de Pagamento", 
  description: "PIX, cartão, boleto e descontos",
  icon: CreditCard 
},
```

---

### Fluxo Visual

```
┌─────────────────────────────────────────────────────────────────┐
│                    Dashboard (Loja sem config)                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ 💳 Configure as formas de pagamento                     │    │
│  │                                                          │    │
│  │ Defina quais formas de pagamento você aceita (PIX,      │    │
│  │ cartão, boleto, dinheiro) e configure descontos.        │    │
│  │                                                          │    │
│  │ [Configurar pagamentos →]                                │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    Checkout (Loja sem config)                    │
├─────────────────────────────────────────────────────────────────┤
│  Nome: ___________________                                       │
│  Telefone: _______________                                       │
│  Endereço: _______________                                       │
│                                                                  │
│  [SEM seletor de pagamento - comportamento antigo]               │
│                                                                  │
│  Subtotal: R$ 100,00                                             │
│  Total: R$ 100,00                                                │
│  [Finalizar Compra]                                              │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    Checkout (Loja COM config)                    │
├─────────────────────────────────────────────────────────────────┤
│  Nome: ___________________                                       │
│  Telefone: _______________                                       │
│                                                                  │
│  💰 Forma de Pagamento                                           │
│  ┌─────────────────────────────────────────────┐                │
│  │ ◉ PIX - 5% de desconto!                     │                │
│  │   Você economiza R$ 5,00                    │                │
│  └─────────────────────────────────────────────┘                │
│  ┌─────────────────────────────────────────────┐                │
│  │ ○ Cartão de Crédito                         │                │
│  │   Em até 6x de R$ 16,67                     │                │
│  └─────────────────────────────────────────────┘                │
│                                                                  │
│  Subtotal: R$ 100,00                                             │
│  Desconto PIX: -R$ 5,00                                          │
│  Total: R$ 95,00                                                 │
│  [Finalizar Compra]                                              │
└─────────────────────────────────────────────────────────────────┘
```

---

### Resumo das Alterações

| Cenário | Antes | Depois |
|---------|-------|--------|
| Loja sem config - Dashboard | Nenhum alerta | Alerta incentivando configuração |
| Loja sem config - Checkout | Exibiria PIX/Dinheiro default | Não exibe seletor (como antes) |
| Loja com config - Dashboard | Nenhum alerta | Nenhum alerta |
| Loja com config - Checkout | Exibe métodos configurados | Exibe métodos configurados |
| Settings Overview | 5 seções | 6 seções (+ Pagamentos) |

---

### Ordem de Implementação

1. **`paymentMethods.ts`** - Adicionar `hasExplicitPaymentConfig()`
2. **`PaymentConfigAlert.tsx`** - Criar componente de alerta
3. **`CartSidebar.tsx`** - Usar `hasExplicitPaymentConfig()` na condição
4. **`Dashboard.tsx`** - Adicionar alerta de pagamentos
5. **`SettingsOverview.tsx`** - Adicionar card de status para pagamentos
