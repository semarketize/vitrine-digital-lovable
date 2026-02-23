
## Melhoria na Busca de CEP - Resiliência e Feedback

### Diagnóstico

Testei a funcionalidade de busca de CEP diretamente na loja e ela **esta funcionando corretamente**:
- CEP `01001-000` (Sao Paulo): endereco encontrado com sucesso (Praca da Se, Se, SP)
- CEP `44001-000`: ViaCEP retorna `{"erro": "true"}` - este CEP nao existe na base do ViaCEP

A API ViaCEP respondeu com status 200 em ambos os casos. O problema reportado pode ser causado por:
1. CEPs que nao existem na base do ViaCEP (nem todo CEP eh valido)
2. Problemas de rede transientes no lado do usuario
3. O PWA/Service Worker cacheando respostas antigas de erro

### Melhorias Propostas

Para tornar o sistema mais robusto e dar melhor feedback ao usuario:

| Arquivo | Alteracao |
|---------|-----------|
| `src/lib/shipping.ts` | Adicionar retry automatico (1 tentativa extra) quando a requisicao falha, adicionar fallback sem `cache: 'no-store'` que pode causar problemas em alguns navegadores, e melhorar logs |
| `src/components/store/AddressSelector.tsx` | Melhorar mensagem de erro para diferenciar "CEP invalido" vs "erro de rede" |

### Detalhes Tecnicos

**1. Retry na funcao `getCityFromZipCode`** (`src/lib/shipping.ts`)
- Primeira tentativa: fetch normal
- Se falhar (erro de rede/timeout), segunda tentativa apos 500ms sem `cache: 'no-store'`
- Remover `cache: 'no-store'` da primeira tentativa tambem (pode causar problemas em alguns browsers)

**2. Melhor feedback no `AddressSelector`**
- Quando `getCityFromZipCode` retorna `null`, verificar se foi erro de rede vs CEP inexistente
- Exibir mensagem mais especifica: "CEP nao encontrado. Verifique se digitou corretamente." vs "Erro de conexao. Tente novamente."

### Risco
Baixo - sao melhorias de resiliencia que nao alteram o fluxo existente.
