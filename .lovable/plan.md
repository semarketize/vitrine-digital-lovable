
## Correção do Erro de Deploy na Vercel

### Problema Identificado

O arquivo `vercel.json` contém um padrão de `source` inválido na linha 21:

```json
"source": "/(pwa-.*\\.png|favicon\\.(ico|png)|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml)"
```

**Por que está falhando:** A Vercel usa `path-to-regexp` para matching de rotas, que não suporta a sintaxe de alternância (`|`) dentro de grupos como regex tradicional.

### Solução

Separar o header único com regex complexo em múltiplos headers simples, cada um com um padrão válido:

| De (1 regra complexa) | Para (regras simples separadas) |
|----------------------|--------------------------------|
| `/(pwa-.*\.png\|favicon\.(ico\|png)\|...)` | `/pwa-:size.png` |
| | `/favicon.ico` |
| | `/favicon.png` |
| | `/manifest.webmanifest` |
| | `/robots.txt` |
| | `/sitemap.xml` |

### Modificações no `vercel.json`

**Substituir linhas 19-32** (o primeiro bloco de headers) por múltiplos blocos separados:

```json
{
  "source": "/pwa-:size.png",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
},
{
  "source": "/favicon.ico",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
},
{
  "source": "/favicon.png",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
},
{
  "source": "/manifest.webmanifest",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
},
{
  "source": "/robots.txt",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
},
{
  "source": "/sitemap.xml",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
    { "key": "Access-Control-Allow-Origin", "value": "*" }
  ]
}
```

### Resultado Esperado

1. O deploy manual na Vercel funcionará sem erros de validação
2. Todos os arquivos PWA continuarão tendo os headers corretos de cache e CORS
3. O webhook entre GitHub e Vercel voltará a funcionar normalmente após o deploy bem-sucedido

### Arquivo Modificado

| Arquivo | Modificação |
|---------|-------------|
| `vercel.json` | Substituir regex complexo por múltiplos padrões simples válidos |
