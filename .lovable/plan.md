
## Investigação Avançada: Timeout para Novos Usuários no Vercel

### Resumo do Problema

O problema de `ERR_CONNECTION_TIMED_OUT` para novos usuários no domínio Vercel (minhavitrinedigital.com.br) **não está diretamente relacionado aos métodos de pagamento**, mas as diversas correções e tentativas feitas podem ter introduzido efeitos colaterais. 

O código de métodos de pagamento está correto e não causa problemas de inicialização. O problema está em **camadas de infraestrutura e scripts de inicialização**.

---

### Análise das Possíveis Causas Restantes

| Causa | Probabilidade | Explicação |
|-------|---------------|-------------|
| **PWA Service Worker** | Alta | O `vite-plugin-pwa` registra um SW que pode interceptar requisições antes do app carregar |
| **Supabase Client Initialization** | Média | A inicialização do cliente Supabase pode bloquear se houver problema de rede |
| **Cold Start + Large Bundle** | Média | Combinação de cold start do Vercel + bundle pesado |
| **Conflito Cache Buster + SW** | Média | Scripts concorrentes manipulando cache |

---

### Próximas Etapas de Investigação

#### 1. Verificar Deploy no Vercel

Antes de fazer mais alterações, precisamos confirmar que as alterações feitas já estão no Vercel:

**Ações do usuário:**
- Publicar o projeto no Lovable (se ainda não fez)
- Acessar o dashboard do Vercel e verificar:
  - Data/hora do último deploy
  - Se houve erros no build
  - Logs de acesso para ver se há padrão de erro

#### 2. Testar em Ambiente Controlado

**Testes a realizar:**
1. **Teste A**: Acessar `vitrine-digital-lovable.lovable.app/store/[slug]` em aba anônima
2. **Teste B**: Acessar `minhavitrinedigital.com.br/store/[slug]` em aba anônima
3. **Comparar**: Se A funciona e B não, o problema é específico do Vercel/domínio

#### 3. Possíveis Correções Adicionais

Se o problema persistir após publicação, as seguintes correções podem ser necessárias:

---

### Correção A: Desabilitar PWA Temporariamente

O Service Worker pode estar interceptando requisições e causando timeout. Podemos desabilitá-lo temporariamente para testar:

**Arquivo**: `vite.config.ts`
```typescript
// Desabilitar PWA temporariamente para debug
VitePWA({
  registerType: 'prompt',
  injectRegister: false, // <-- Desabilita o registro automático do SW
  // ... resto da config
})
```

---

### Correção B: Adicionar Timeout para Supabase

A inicialização do Supabase pode estar travando. Podemos adicionar um timeout:

**Arquivo**: `src/App.tsx` (ou criar um wrapper)
```typescript
// Adicionar timeout para inicialização
useEffect(() => {
  const timeout = setTimeout(() => {
    if (!window.__SUPABASE_READY__) {
      console.error('[App] Supabase initialization timeout');
      // Forçar reload
      window.location.reload();
    }
  }, 10000);
  
  supabase.auth.getSession().then(() => {
    window.__SUPABASE_READY__ = true;
    clearTimeout(timeout);
  });
  
  return () => clearTimeout(timeout);
}, []);
```

---

### Correção C: Simplificar Lazy Loading

O `lazyWithRetry` pode estar causando problemas. Podemos simplificar:

**Arquivo**: `src/App.tsx`
- Carregar `Store.tsx` eagerly (não lazy) para rotas de loja
- Remover a lógica de retry que faz reload

---

### Correção D: Verificar Headers de DNS/CDN no Vercel

**Arquivo**: `vercel.json`

Adicionar headers para evitar problemas de CORS/CDN:
```json
{
  "source": "/(.*)",
  "headers": [
    {
      "key": "X-DNS-Prefetch-Control",
      "value": "on"
    }
  ]
}
```

---

### Plano de Ação Recomendado

| Etapa | Ação | Responsável |
|-------|------|-------------|
| 1 | Verificar se as alterações foram publicadas | Usuário |
| 2 | Fazer novo deploy no Vercel (se automático, verificar logs) | Usuário |
| 3 | Testar em aba anônima no Lovable (.lovable.app) | Usuário |
| 4 | Testar em aba anônima no Vercel (minhavitrinedigital.com.br) | Usuário |
| 5 | Reportar resultados | Usuário |
| 6 | Se problema persistir: Implementar Correção A (desabilitar PWA) | Eu |
| 7 | Se ainda persistir: Implementar Correções B, C, D | Eu |

---

### Diagnóstico de Erros Salvos

O código atual salva erros não tratados no `localStorage`. Você pode verificar se há erros:

1. Abra o console do navegador (F12)
2. Execute: `JSON.parse(localStorage.getItem('unhandled_errors'))`
3. Isso mostrará os últimos 5 erros não tratados

---

### Seção Técnica: Por que o problema pode ter surgido após os métodos de pagamento?

As alterações nos métodos de pagamento **não causam diretamente** o problema de timeout. Porém, o processo de debugging e correção pode ter:

1. **Aumentado o tamanho do bundle** com imports adicionais (imagens .webp)
2. **Introduzido mais Service Worker updates** que forçam reload
3. **Criado conflitos de cache** entre versões do app

O código de métodos de pagamento em si é **seguro e não bloqueia a inicialização**:
- `parsePaymentMethods()` é síncrono e rápido
- `PaymentMethodSelector` só renderiza após o carrinho abrir
- `StoreFooter` só renderiza após a página carregar

---

### Conclusão

O problema mais provável é uma **combinação de fatores**:
1. PWA Service Worker agressivo
2. Cache buster causando reload para novos usuários (já corrigido, aguardando deploy)
3. Cold start do Vercel em plano gratuito

**Próximo passo imediato**: Confirmar que as alterações foram publicadas e testar novamente. Se o problema persistir, implementaremos a Correção A (desabilitar PWA temporariamente).
