

## Plano de Investigação e Correção do Timeout para Novos Usuários

### Resumo do Problema

Novos usuários estão experienciando `ERR_CONNECTION_TIMED_OUT` ou páginas em branco ao acessar o site pela primeira vez. O comportamento é **intermitente** - algumas rotas carregam normalmente, outras ficam travadas.

### Diagnóstico Realizado

| Verificação | Resultado |
|-------------|-----------|
| Homepage (`/`) | Carrega corretamente |
| Loja `/store/deapersonalizados` | Carrega corretamente (168 linhas HTML renderizado) |
| Loja `/store/socialads` | Travou (HTML retornado com `#root` vazio) |
| Vercel Authentication | Desativado pelo usuário |
| PWA Headers | Adicionados ao vercel.json |
| Chunk optimization | Implementado com manualChunks |

### Problema Identificado

O HTML retornado tem o `#root` **vazio**, indicando que o JavaScript **não executou** ou **travou durante a inicialização**. Isso pode ser causado por:

1. **Cold Start da Vercel** - Primeira requisição após período de inatividade demora mais
2. **Bundle JavaScript grande** - ~1-2MB para carregar antes de renderizar
3. **Timeout do fetch-website** - A ferramenta captura antes do JS terminar
4. **Service Worker interferindo** - PWA pode estar interceptando requisições

### Solução Proposta

#### Etapa 1: Aumentar o timeout do fallback no index.html

O timeout atual de 15 segundos pode não ser suficiente para conexões lentas em cold starts.

```html
<!-- Fallback: 20 segundos em vez de 15 -->
setTimeout(function() { ... }, 20000);
```

#### Etapa 2: Desabilitar completamente o PWA para rotas de loja

Adicionar configuração no `vite.config.ts` para excluir rotas `/store/*` do caching do Service Worker:

```typescript
workbox: {
  navigateFallbackDenylist: [
    /^\/api/,
    /^\/supabase/,
    /^\/store\/.*/,  // NOVO: Excluir páginas de loja
    /\.js$/,
    /\.css$/,
    /\.json$/
  ],
}
```

#### Etapa 3: Adicionar preload hints críticos

No `index.html`, adicionar preload para os chunks mais importantes:

```html
<link rel="modulepreload" href="/src/main.tsx">
```

#### Etapa 4: Verificar deploy no Vercel

Após as alterações, é necessário:
1. **Publicar** no Lovable
2. **Trigger novo deploy** na Vercel (ou aguardar sync)
3. **Testar em aba anônima** no domínio de produção

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `index.html` | Aumentar timeout do fallback de 15s para 20s |
| `vite.config.ts` | Excluir `/store/*` do navigateFallbackDenylist |

### Resultado Esperado

1. Páginas de loja não serão interceptadas pelo Service Worker
2. Usuários terão mais tempo para carregar antes de ver mensagem de erro
3. Carregamento mais rápido com preload hints

### Considerações Importantes

**Se o problema persistir após estas mudanças:**

O timeout pode ser causado por fatores externos como:
- Latência de rede do usuário
- Cold start do edge function da Vercel
- Rate limiting ou throttling do ISP

Nesse caso, considerar:
- Implementar SSR (Server-Side Rendering) com framework como Next.js
- Usar CDN adicional para assets estáticos
- Implementar streaming/progressive hydration

