

## Adicionar Security Headers completos na aplicação

### O que são Security Headers

São cabeçalhos HTTP que instruem o navegador a aplicar proteções de segurança. Sua aplicação já tem alguns (CSP, X-Frame-Options em algumas rotas), mas estão fragmentados e incompletos. O plano é consolidar e adicionar os que faltam.

### Situação atual vs. proposta

| Header | Atual | Proposta |
|--------|-------|----------|
| `Content-Security-Policy` | ✅ via meta tag no HTML | Mantém (meta tag é suficiente) |
| `X-Content-Type-Options` | ⚠️ Só em algumas rotas | ✅ Global `nosniff` |
| `X-Frame-Options` | ⚠️ Fragmentado (DENY/SAMEORIGIN por rota) | ✅ Global `DENY` (exceto rotas que precisem de iframe) |
| `X-XSS-Protection` | ⚠️ Só em rotas não-admin/store | ✅ Global `0` (desabilitar — browsers modernos usam CSP) |
| `Referrer-Policy` | ❌ Ausente | ✅ `strict-origin-when-cross-origin` |
| `Permissions-Policy` | ❌ Ausente | ✅ Restringe câmera, microfone, geolocation, etc. |
| `Strict-Transport-Security` | ❌ Ausente | ✅ HSTS com `max-age=63072000` |
| `Cross-Origin-Opener-Policy` | ❌ Ausente | ✅ `same-origin` |
| `Cross-Origin-Resource-Policy` | ❌ Ausente | ✅ `same-origin` |

### Alteração

**Arquivo: `vercel.json`**

Consolidar os headers de segurança num bloco global `/(.*)`  em vez de ter regras fragmentadas por rota. A regra global aplicará todos os security headers a todas as páginas. As regras específicas de cache para assets, PWA, etc. permanecem inalteradas.

Headers globais que serão aplicados:
```
X-DNS-Prefetch-Control: on
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=(), usb=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

As regras fragmentadas para `/admin/(.*)`, `/store/(.*)` e `/((?!admin|store).*)` serão removidas pois ficam redundantes com o bloco global.

**Arquivo: `index.html`**
- Remover o header legado `X-XSS-Protection` (obsoleto — CSP já cobre)

### Impacto
- Zero impacto funcional para usuários
- Melhora significativa na pontuação de segurança (SecurityHeaders.com, Mozilla Observatory)
- Geolocation permitida apenas para o próprio domínio (necessário para funcionalidade de localização do marketplace)

