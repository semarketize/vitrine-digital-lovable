

## Corrigir fluxo de cliente → lojista

### Problema raiz

No `handleSignup` (linha 379), o `signupSchema` sempre valida `email` e `password`. Quando o usuário já está logado (`isLoggedInWithoutStore = true`), esses campos estão ocultos na UI, então `signupEmail` e `signupPassword` ficam vazios → validação falha silenciosamente (os erros são setados mas os campos não estão visíveis) → nada acontece.

Além disso, no `handleLogin` (linha 251), quando o usuário faz login e não tem loja, o código faz `signOut()` e mostra erro, impedindo que a flag `isLoggedInWithoutStore` seja ativada via login.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/pages/ParaEmpresas.tsx` | 2 correções |

**1. `handleSignup` (linhas 379-399):** Quando `isLoggedInWithoutStore` é true, usar um schema alternativo sem `email` e `password`:

```typescript
const schemaToUse = isLoggedInWithoutStore 
  ? signupSchema.omit({ email: true, password: true })
  : signupSchema;

const dataToValidate = isLoggedInWithoutStore
  ? { storeName, whatsapp, zipCode, state: stateValue, city, businessSegment, description: description || undefined }
  : { storeName, whatsapp, zipCode, state: stateValue, city, businessSegment, description: description || undefined, email: signupEmail, password: signupPassword };

const result = schemaToUse.safeParse(dataToValidate);
```

**2. `handleLogin` (linhas 251-262):** Em vez de fazer `signOut()` quando não tem loja, setar `isLoggedInWithoutStore = true` e manter o usuário logado para que ele possa criar a loja:

```typescript
if (!storeData) {
  setIsLoggedInWithoutStore(true);
  setCurrentUserEmail(data.user.email || "");
  toast.info("Você ainda não tem uma loja. Complete o cadastro abaixo!");
  setIsLoading(false);
  return;
}
```

