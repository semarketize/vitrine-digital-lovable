

## Diagnóstico: Warning de Chunk Size e Impacto no Timeout

### O que significa o warning `build.chunkSizeWarningLimit`?

Este warning indica que um ou mais arquivos JavaScript gerados no build estão **acima de 500KB** (limite padrão do Vite). Chunks grandes causam:

1. **Download lento** - Especialmente em conexões móveis 3G/4G
2. **Parse/execução demorada** - JavaScript precisa ser compilado pelo navegador
3. **Maior probabilidade de timeout** - Conexões instáveis podem falhar durante o download

### Bibliotecas Pesadas Identificadas

| Biblioteca | Tamanho Estimado | Onde é usada | Impacto na Loja |
|------------|------------------|--------------|-----------------|
| **recharts** | ~500KB+ | Admin/SuperAdmin (8 arquivos) | Baixo (lazy loaded) |
| **framer-motion** | ~150KB+ | Store, StoreLayout, PageTransition (22 arquivos) | **ALTO** |
| **@radix-ui/** (conjunto) | ~200KB+ | Todo o projeto | Médio |
| **jspdf + jspdf-autotable** | ~400KB+ | Admin/Reports | Baixo (lazy loaded) |

### Problema Principal: framer-motion no caminho crítico

O `framer-motion` está sendo usado em:
- `Store.tsx` (linha 4) - Página principal da loja
- `StoreLayout.tsx` (linha 4) - Layout da loja
- `PageTransition.tsx` - Transições de página

Isso significa que **novos usuários precisam baixar ~150KB extras** apenas para animações decorativas.

### Solução Proposta

#### Etapa 1: Otimizar manualChunks no vite.config.ts

Separar bibliotecas pesadas em chunks dedicados para melhor cache:

```typescript
manualChunks: {
  'react-vendor': ['react', 'react-dom', 'react-router-dom'],
  'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-select', '@radix-ui/react-toast'],
  'supabase-vendor': ['@supabase/supabase-js'],
  'charts-vendor': ['recharts'],           // NOVO: Isolar recharts
  'motion-vendor': ['framer-motion'],       // NOVO: Isolar framer-motion
}
```

#### Etapa 2: Aumentar chunkSizeWarningLimit

Para evitar warnings falsos após otimização:

```typescript
build: {
  chunkSizeWarningLimit: 600, // Aumentar para 600KB
  // ...
}
```

#### Etapa 3: (Opcional) Remover framer-motion das páginas de loja

Substituir animações do `framer-motion` por CSS puro em:
- `Store.tsx` - Usar `@keyframes` CSS
- `PageTransition.tsx` - Usar CSS transitions

Isso reduziria ~150KB do bundle crítico.

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `vite.config.ts` | Adicionar novos manualChunks + aumentar chunkSizeWarningLimit |

### Resultado Esperado

1. Chunks mais granulares e menores
2. Melhor cache hit rate (bibliotecas em chunks separados)
3. Sem warning de chunk size no build
4. Potencial redução de ~150KB no bundle crítico (se remover framer-motion)

### Impacto no Problema de Timeout

Esta otimização **pode ajudar** a reduzir timeouts porque:
- Chunks menores = downloads mais rápidos
- Melhor paralelização de downloads
- Cache mais eficiente para usuários recorrentes

Porém, **não resolve diretamente** o problema de timeout para novos usuários se as correções anteriores (cache-buster + headers Vercel + PWA desabilitado) não foram publicadas ainda.

### Recomendação

1. **Primeiro**: Publicar as correções anteriores e testar
2. **Segundo**: Se o problema persistir, implementar otimização de chunks
3. **Terceiro**: Considerar remover framer-motion do caminho crítico

