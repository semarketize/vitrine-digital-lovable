

## Separar barra de busca mobile do banner de boas-vindas

### Problema
A barra de busca mobile está dentro do bloco condicional `{isAuthenticated && displayName && ...}`, então só aparece para usuários logados.

### Solução
Separar o bloco em duas partes:
1. **Banner de boas-vindas** — continua condicional (só para logados)
2. **Barra de busca mobile** — sempre visível para todos os usuários, fora do condicional

### Alteração

**`src/components/marketplace/MarketplaceHeader.tsx`** (linhas 264-282):

Reestruturar para:
```
{/* Welcome banner - only for authenticated */}
{isAuthenticated && displayName && (
  <div className="w-full">
    <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
      <h2>Olá, {displayName.split(" ")[0]} 👋</h2>
    </div>
  </div>
)}

{/* Mobile search bar - always visible */}
<div className="md:hidden w-full">
  <div className="container mx-auto px-3 sm:px-4 py-3">
    <div onClick={() => setShowMobileSearch(true)} ...>
      <Search />
      <span>O que você está procurando?</span>
    </div>
  </div>
</div>
```

Ajuste de espaçamento: quando o banner de boas-vindas estiver visível, a busca não precisa de padding-top extra; quando não estiver, adicionar padding adequado.

