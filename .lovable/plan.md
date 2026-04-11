

## Auto-preenchimento de dados do cliente pelo telefone no checkout

### O que será feito
Quando o cliente digitar o telefone no checkout, o sistema busca automaticamente os dados da última compra feita com aquele número (nome, CPF/CNPJ, endereço) e preenche os campos. Funciona mesmo sem login, em qualquer loja da Vitrine Digital.

### Como funciona
1. O cliente digita o telefone no campo do checkout
2. Após digitar um número válido (10-11 dígitos), o sistema faz uma busca rápida
3. Se encontrar pedidos anteriores, preenche automaticamente: nome, documento, endereço
4. O cliente pode editar qualquer campo antes de finalizar
5. Uma mensagem sutil aparece: "Dados preenchidos com base na sua última compra"

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `supabase/functions/lookup-customer/index.ts` | **Novo** — Edge function que busca dados do último pedido por telefone. Retorna nome, documento, endereço sem expor dados sensíveis demais |
| `src/components/store/CartSidebar.tsx` | Adicionar lógica de auto-preenchimento: quando o telefone tiver 10-11 dígitos, chama a edge function e preenche os campos. Mostra indicador visual de "dados encontrados" |

### Segurança
- A busca é feita via edge function (não expõe a query no cliente)
- Retorna apenas dados não-sensíveis (nome, documento parcial mascarado no log, endereço)
- Rate limiting na edge function para prevenir enumeração
- Não retorna dados se o telefone não existir (sem indicação de existência para atacantes)
- O telefone é sanitizado antes da busca

### Detalhes técnicos

**Edge function `lookup-customer`:**
- Recebe `{ phone: string }` (apenas dígitos, 10-11 chars)
- Busca o pedido mais recente com aquele telefone na tabela `orders`
- Retorna `{ found: true, name, document, address, zip_code, city, state, neighborhood, street }` ou `{ found: false }`
- Usa service role para acessar orders sem RLS

**CartSidebar.tsx:**
- Adicionar estado `isLookingUp` e `customerFound`
- No `onChange` do telefone, após debounce de 800ms e validação de 10-11 dígitos, chamar a edge function
- Se encontrar dados, preencher `customerName`, `customerDocument`, e campos de endereço
- Mostrar badge "Dados preenchidos automaticamente" que some após 5 segundos
- Não sobrescrever campos que o usuário já preencheu manualmente

