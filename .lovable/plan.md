

## Plano: Correção Definitiva do Erro de Payment Methods no StoreFooter

### Causa Raiz Identificada

O erro `TypeError: p.map is not a function` ocorre no **`StoreFooter.tsx`** linha 314 quando:

1. O lojista configura métodos de pagamento no painel administrativo
2. O sistema salva no formato de **objeto** (novo formato): `{ pix: { enabled: true }, credit: { enabled: true } }`
3. O `StoreFooter.tsx` tenta usar `store.payment_methods || ['pix', 'money']`
4. Como objetos são truthy em JavaScript, o fallback `['pix', 'money']` **não é aplicado**
5. A variável `paymentMethods` se torna um objeto, não um array
6. Chamar `.map()` em um objeto causa o erro fatal

### Arquivo a Modificar

| Arquivo | Linha | Problema |
|---------|-------|----------|
| `src/components/store/StoreFooter.tsx` | 109 e 314 | `.map()` chamado em objeto em vez de array |

### Solução

Usar as funções já existentes `parsePaymentMethods()` e `getEnabledMethods()` de `src/lib/paymentMethods.ts` que convertem corretamente ambos os formatos (array legado e objeto novo) para um array de métodos habilitados.

**Código antes (linha 109)**:
```typescript
// Payment methods
const paymentMethods = store.payment_methods || ['pix', 'money'];
```

**Código depois**:
```typescript
import { parsePaymentMethods, getEnabledMethods } from "@/lib/paymentMethods";

// Payment methods - usar funções que lidam com ambos os formatos (array e objeto)
const paymentMethods = getEnabledMethods(parsePaymentMethods(store.payment_methods));
```

### Por que isso funciona?

1. **`parsePaymentMethods()`**: Converte qualquer formato (array, objeto, null) para o formato `PaymentMethods` padronizado
2. **`getEnabledMethods()`**: Retorna um array de strings `PaymentMethodType[]` com apenas os métodos habilitados, na ordem correta

### Detalhes da Implementação

1. Adicionar import no topo do arquivo:
   ```typescript
   import { parsePaymentMethods, getEnabledMethods } from "@/lib/paymentMethods";
   ```

2. Alterar linha 109:
   ```typescript
   const paymentMethods = getEnabledMethods(parsePaymentMethods(store.payment_methods));
   ```

3. A tipagem da interface `StoreFooterProps` também precisa ser atualizada para aceitar o novo formato:
   ```typescript
   payment_methods?: string[] | Record<string, any> | null;
   ```

### Passos Pós-Implementação

1. Publicar o projeto no Lovable
2. Fazer novo deploy no Vercel para sincronizar com o domínio customizado
3. Limpar cache do navegador
4. Testar `/store/socialads` e `/store/testando`

### Garantia de Não Afetar Outras Lojas

Esta correção é **100% retrocompatível**:
- Lojas com formato antigo (array `["pix", "money"]`) continuam funcionando
- Lojas com novo formato (objeto `{ pix: { enabled: true } }`) passam a funcionar corretamente
- Lojas sem configuração recebem o default `['pix', 'money']`

