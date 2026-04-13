

## Auto-preenchimento de dados do cliente no pedido manual

### Problema
Ao lancar pedido manual, o lojista precisa digitar todos os dados do cliente manualmente. Queremos puxar dados automaticamente quando o telefone for digitado, mas com seguranca para nao puxar cadastro errado.

### Estrategia de seguranca (matching exato)

- O telefone sera normalizado removendo tudo que nao for digito
- A busca so dispara quando o telefone tiver **exatamente 10 ou 11 digitos** (DDD + numero)
- O match e feito por igualdade exata (`=`), nunca por LIKE ou parcial
- Prioridade: buscar primeiro na `store_customers` da propria loja, depois cross-store
- O lojista ve um indicador visual de que os dados foram sugeridos e pode editar antes de confirmar

### Alteracoes

| Arquivo | O que muda |
|---|---|
| `src/components/admin/CreateOrderDialog.tsx` | Adicionar debounce no campo telefone (500ms). Quando tiver 10-11 digitos, chamar a edge function `lookup-customer`. Se encontrar, preencher nome, documento, endereco e CEP automaticamente com indicador visual (badge "Dados sugeridos"). Lojista pode editar qualquer campo livremente |

### Fluxo

```text
1. Lojista digita telefone no campo "Telefone"
2. Ao atingir 10-11 digitos (com DDD), aguarda 500ms de inatividade
3. Chama lookup-customer com o telefone normalizado
4. Se encontrar: preenche nome, CPF/CNPJ, endereco, CEP
   - Mostra badge "Dados preenchidos automaticamente"
   - Campos permanecem editaveis
5. Se nao encontrar: nada muda, lojista preenche manualmente
```

### Detalhes tecnicos

- Usa `useDebounce` ja existente no projeto (`src/hooks/useDebounce.ts`)
- Chama `supabase.functions.invoke('lookup-customer', { body: { phone } })`
- Nao sobrescreve campos que o lojista ja preencheu manualmente (verifica se esta vazio antes de preencher)
- Badge visual some ao editar qualquer campo manualmente

