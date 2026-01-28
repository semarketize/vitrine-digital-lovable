

## Plano: Sistema Completo de Métodos de Pagamento

### Visão Geral

Implementar um sistema completo de configuração de métodos de pagamento que permita ao lojista:
1. Definir quais métodos aceita (PIX, Cartão, Boleto, Dinheiro)
2. Configurar descontos específicos por método (ex: 5% no PIX)
3. Configurar regras de parcelamento no cartão
4. Aplicar automaticamente no checkout e na mensagem do WhatsApp

---

### Arquitetura do Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                    ADMIN - Configurações                        │
├─────────────────────────────────────────────────────────────────┤
│  Nova aba "Pagamentos" em Settings.tsx                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 💳 Métodos de Pagamento                                  │   │
│  │                                                           │   │
│  │ ☑ PIX                                                     │   │
│  │   └── Desconto: 5% | Observação: "Chave: email@..."      │   │
│  │                                                           │   │
│  │ ☑ Cartão de Crédito                                      │   │
│  │   └── Parcelas: até 6x | Mínimo: R$ 100,00               │   │
│  │                                                           │   │
│  │ ☑ Boleto Bancário                                        │   │
│  │   └── Desconto: 3%                                        │   │
│  │                                                           │   │
│  │ ☑ Dinheiro                                                │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    VITRINE - Checkout                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 💰 Forma de Pagamento                                     │   │
│  │                                                           │   │
│  │  ┌─────────────────────────────────────────────┐         │   │
│  │  │ ◉ PIX - 5% de desconto!                     │ ← badge │   │
│  │  │   Você economiza R$ 4,50                    │         │   │
│  │  └─────────────────────────────────────────────┘         │   │
│  │                                                           │   │
│  │  ┌─────────────────────────────────────────────┐         │   │
│  │  │ ○ Cartão de Crédito                         │         │   │
│  │  │   Em até 6x de R$ 15,00                     │         │   │
│  │  └─────────────────────────────────────────────┘         │   │
│  │                                                           │   │
│  │  ┌─────────────────────────────────────────────┐         │   │
│  │  │ ○ Boleto - 3% de desconto                   │         │   │
│  │  │   Você economiza R$ 2,70                    │         │   │
│  │  └─────────────────────────────────────────────┘         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Subtotal: R$ 90,00                                              │
│  Desconto PIX: -R$ 4,50                                         │
│  Total: R$ 85,50 ← aplicado automaticamente                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    WhatsApp - Mensagem                           │
├─────────────────────────────────────────────────────────────────┤
│  💵 Forma de Pagamento: PIX                                      │
│  💸 Desconto PIX: -R$ 4,50                                       │
│  *Total: R$ 85,50*                                               │
└─────────────────────────────────────────────────────────────────┘
```

---

### Fase 1: Estrutura de Dados

#### 1.1 Atualizar coluna `payment_methods` na tabela `stores`

Atualmente, `payment_methods` é um array simples: `["pix", "money"]`

**Nova estrutura JSONB:**
```json
{
  "pix": {
    "enabled": true,
    "discount_type": "percentage",
    "discount_value": 5,
    "description": "Chave PIX: email@loja.com"
  },
  "credit": {
    "enabled": true,
    "max_installments": 6,
    "min_installment_value": 50,
    "min_order_for_installments": 100,
    "installment_description": "Sem juros"
  },
  "debit": {
    "enabled": true,
    "discount_type": null,
    "discount_value": 0
  },
  "boleto": {
    "enabled": true,
    "discount_type": "percentage",
    "discount_value": 3,
    "description": "Vencimento em 3 dias úteis"
  },
  "money": {
    "enabled": true,
    "discount_type": null,
    "discount_value": 0
  }
}
```

#### 1.2 Adicionar coluna `payment_method` na tabela `orders`

```sql
ALTER TABLE orders ADD COLUMN payment_method text;
ALTER TABLE orders ADD COLUMN payment_discount numeric(10,2) DEFAULT 0;
```

---

### Fase 2: Interface do Lojista (Admin)

#### 2.1 Novo componente: `PaymentMethodsEditor.tsx`

**Localização:** `src/components/admin/PaymentMethodsEditor.tsx`

**Funcionalidades:**
- Toggle para ativar/desativar cada método
- Configuração de desconto (% ou valor fixo)
- Configuração de parcelamento para cartão
- Campo de descrição/observações
- Preview em tempo real

**UI/UX:**
- Cards expansíveis para cada método
- Badges visuais (ex: "5% OFF" no PIX)
- Ícones representativos (PIX, 💳, 📄, 💵)
- Validação em tempo real

#### 2.2 Nova aba em Settings.tsx: "Pagamentos"

Adicionar na lista de tabs:
```tsx
<TabsTrigger value="payments">
  <CreditCard className="w-4 h-4" />
  Pagamentos
</TabsTrigger>
```

#### 2.3 Atualizar SettingsOverview.tsx

Adicionar card de status para "Pagamentos":
```tsx
{
  id: "payments",
  title: "Formas de Pagamento",
  description: "PIX, cartão, boleto e dinheiro",
  icon: CreditCard
}
```

---

### Fase 3: Interface do Cliente (Checkout)

#### 3.1 Novo componente: `PaymentMethodSelector.tsx`

**Localização:** `src/components/store/PaymentMethodSelector.tsx`

**Funcionalidades:**
- Exibir métodos configurados pelo lojista
- Destacar métodos com desconto (badge sutil)
- Mostrar economia calculada em tempo real
- Mostrar opções de parcelamento
- Seleção exclusiva (radio buttons estilizados)

**UI/UX:**
- Cards visuais com ícones
- Badge "🔥 X% OFF" para descontos
- Texto secundário com economia: "Economize R$ X,XX"
- Animação suave na seleção
- Cores do design system

#### 3.2 Atualizar CartSidebar.tsx

1. Adicionar state para método de pagamento selecionado
2. Buscar configurações de pagamento da loja
3. Calcular desconto baseado no método selecionado
4. Aplicar desconto no total
5. Incluir método de pagamento no payload do pedido

**Mudanças no fluxo:**
```
Subtotal → Frete → Cupom → [NOVO] Desconto Pagamento → Total
```

#### 3.3 Exibir informações de parcelamento

Para cartão de crédito:
```
Em até 6x de R$ 15,00 sem juros
Pedido mínimo para parcelamento: R$ 100,00
```

---

### Fase 4: Mensagem WhatsApp

#### 4.1 Atualizar `src/lib/whatsapp.ts`

Adicionar novos campos na interface:
```typescript
export interface OrderForWhatsApp {
  // ...campos existentes...
  payment_method?: string;
  payment_discount?: number;
}
```

Atualizar `formatOrderMessage`:
```typescript
// Adicionar seção de pagamento
const paymentInfo = order.payment_method
  ? `💳 *Forma de Pagamento:* ${formatPaymentMethod(order.payment_method)}\n`
  : '';

// Se tiver desconto de pagamento
const paymentDiscountText = order.payment_discount > 0
  ? `Desconto (${formatPaymentMethod(order.payment_method)}): -R$ ${formatCurrency(order.payment_discount)}\n`
  : '';
```

#### 4.2 Atualizar OrderSuccessModal.tsx

Exibir forma de pagamento selecionada no resumo do pedido.

---

### Fase 5: Atualizar RPC `create_order`

Adicionar parâmetros:
```sql
p_payment_method text,
p_payment_discount numeric
```

E incluir no INSERT:
```sql
payment_method,
payment_discount
```

---

### Arquivos a Criar

| Arquivo | Descrição |
|---------|-----------|
| `src/components/admin/PaymentMethodsEditor.tsx` | Editor de métodos de pagamento |
| `src/components/store/PaymentMethodSelector.tsx` | Seletor no checkout |
| `src/lib/paymentMethods.ts` | Utilitários (cálculos, formatação) |

---

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `src/pages/admin/Settings.tsx` | Nova aba "Pagamentos" |
| `src/components/admin/settings/SettingsOverview.tsx` | Card de status |
| `src/components/store/CartSidebar.tsx` | Integrar seletor de pagamento |
| `src/components/store/OrderSuccessModal.tsx` | Exibir forma de pagamento |
| `src/lib/whatsapp.ts` | Incluir pagamento na mensagem |
| `src/components/store/StoreFooter.tsx` | Ajustar exibição de métodos |
| Migration SQL | Estrutura do banco |

---

### Detalhes Técnicos

#### Estrutura do `PaymentMethodsEditor`

```typescript
interface PaymentMethodConfig {
  enabled: boolean;
  discount_type?: 'percentage' | 'fixed' | null;
  discount_value?: number;
  description?: string;
  // Específico para cartão
  max_installments?: number;
  min_installment_value?: number;
  min_order_for_installments?: number;
  installment_description?: string;
}

interface PaymentMethods {
  pix?: PaymentMethodConfig;
  credit?: PaymentMethodConfig;
  debit?: PaymentMethodConfig;
  boleto?: PaymentMethodConfig;
  money?: PaymentMethodConfig;
}
```

#### Função de cálculo de desconto

```typescript
function calculatePaymentDiscount(
  subtotal: number,
  method: string,
  config: PaymentMethodConfig
): number {
  if (!config.enabled || !config.discount_value) return 0;
  
  if (config.discount_type === 'percentage') {
    return subtotal * (config.discount_value / 100);
  }
  
  return config.discount_value;
}
```

#### Função de cálculo de parcelas

```typescript
function calculateInstallments(
  total: number,
  config: PaymentMethodConfig
): { installments: number; value: number }[] {
  const results = [];
  const max = config.max_installments || 1;
  const minValue = config.min_installment_value || 0;
  const minOrder = config.min_order_for_installments || 0;
  
  if (total < minOrder) return [{ installments: 1, value: total }];
  
  for (let i = 1; i <= max; i++) {
    const value = total / i;
    if (value >= minValue || i === 1) {
      results.push({ installments: i, value });
    }
  }
  
  return results;
}
```

---

### Migração de Dados Legado

O campo `payment_methods` atual é um array simples. A migration deve:
1. Converter array antigo para nova estrutura
2. Manter compatibilidade no StoreFooter

```sql
-- Migrar dados existentes
UPDATE stores
SET payment_methods = jsonb_build_object(
  'pix', jsonb_build_object('enabled', payment_methods ? 'pix'),
  'credit', jsonb_build_object('enabled', payment_methods ? 'credit'),
  'debit', jsonb_build_object('enabled', payment_methods ? 'debit'),
  'boleto', jsonb_build_object('enabled', payment_methods ? 'boleto'),
  'money', jsonb_build_object('enabled', payment_methods ? 'money')
)
WHERE payment_methods IS NOT NULL 
  AND jsonb_typeof(payment_methods) = 'array';
```

---

### Ordem de Implementação

1. **Migration SQL** - Adicionar `payment_method` e `payment_discount` em `orders`
2. **`paymentMethods.ts`** - Utilitários e tipos
3. **`PaymentMethodsEditor.tsx`** - Interface do admin
4. **`Settings.tsx`** - Integrar nova aba
5. **`SettingsOverview.tsx`** - Card de status
6. **`PaymentMethodSelector.tsx`** - Seletor no checkout
7. **`CartSidebar.tsx`** - Integrar seletor e cálculos
8. **`whatsapp.ts`** - Atualizar mensagem
9. **`OrderSuccessModal.tsx`** - Exibir forma de pagamento
10. **RPC `create_order`** - Adicionar novos campos

---

### Benefícios

- Elimina necessidade de cupons manuais para desconto PIX
- Experiência de checkout mais clara e informativa
- Lojista tem controle total sobre suas formas de pagamento
- Cliente vê economia em tempo real
- Mensagem do WhatsApp completa e profissional
- Histórico de pedidos com forma de pagamento registrada

