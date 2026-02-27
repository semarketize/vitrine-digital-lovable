

## Adicionar campo de busca mobile abaixo da saudação

### Alteração

| Arquivo | O que muda |
|---------|-----------|
| `src/components/marketplace/MarketplaceHeader.tsx` | Dentro do bloco "Welcome banner", adicionar um input de busca fake (visual) visível apenas no mobile (`md:hidden`), abaixo do "Olá, [Nome] 👋". Ao clicar, abre o `MobileSearchModal` existente via state. |

### Detalhes

- Adicionar `import { MobileSearchModal }` e state `showMobileSearch`
- Abaixo do `<h2>` de saudação, renderizar um `div` com `className="md:hidden mt-3"` contendo um elemento estilizado como input (ícone Search + texto "O que você está procurando?") com `onClick` que seta `showMobileSearch = true`
- Renderizar `<MobileSearchModal isOpen={showMobileSearch} onClose={...} />`
- Estilo: rounded-xl, bg-muted, ícone de lupa à esquerda, texto placeholder em `text-muted-foreground` — visual idêntico ao search bar da imagem de referência
- Só aparece quando o usuário está autenticado (dentro do mesmo bloco condicional da saudação)

