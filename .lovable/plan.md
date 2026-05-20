# Varredura do domínio `minhavitrinedigital.com.br`

## O que já validei agora

- **Home (`/`)** carrega normalmente, modal "Selecione a sua cidade" renderiza, footer ok.
- **`/marketplace`** carrega, popup de instalação do PWA aparece corretamente.
- **Network**: chamadas para Supabase (search_history, marketplace_cities, marketing_popups) retornaram **200 OK**.
- **Logs Postgres** (últimas horas): zero erros/fatais.
- **Logs de Edge Functions** (últimas horas): zero respostas ≥400.
- **Auth**: refresh de token funcionando (200).
- **Build/SPA**: `vercel.json` com rewrite correto, headers de segurança presentes, redirect www → root ok.

## Achados (do menor para o maior impacto)

### 1. CSP Report-Only com diretiva ignorada (cosmético, sem impacto funcional)
O console mostra:
> "The Content Security Policy directive `upgrade-insecure-requests` is ignored when delivered in a report-only policy."

A diretiva só funciona em CSP enforcing, não em `Content-Security-Policy-Report-Only`. Solução: remover essa diretiva específica do header report-only em `vercel.json` (já está garantida via HSTS + HTTPS).

### 2. Duplicidade de CSP (potencial conflito futuro)
Existe **CSP enforcing via `<meta http-equiv>` no `index.html`** *e* **CSP-Report-Only via header no `vercel.json`** — com listas diferentes (o meta não permite `googletagmanager`, `connect.facebook.net`, `google-analytics`, `storage.googleapis.com`, fonts.googleapis, etc.). Se algum dia ativarmos analytics/Pixel/fonts via Google, eles serão bloqueados pelo meta. Solução: unificar — manter só o header do Vercel (report-only por enquanto) e remover o `<meta http-equiv="Content-Security-Policy">` do `index.html`, **ou** alinhar as duas listas. Recomendo manter só no `vercel.json`.

### 3. Duas tags `google-site-verification` no `<head>` (não-bloqueante, mas suja)
Há duas meta verifications. Manter apenas a ativa do Search Console que você está usando.

### 4. Cache buster duplo (`html_cache_version` + kill switch via `version.json`)
O `index.html` tem um script de "cache buster" antigo travado em `REQUIRED_VERSION = '2.0.8'` e o `src/lib/killSwitch.ts` faz a mesma função de forma mais robusta via `/version.json`. Manter os dois pode causar reloads desnecessários. Solução: remover o bloco inline do `index.html` e confiar só no kill switch.

### 5. Timeout de 20s no `index.html` mostrando tela "Página demorando para carregar"
Está OK como fallback, mas vale revisar se em conexões 3G de cliente em Vercel o tempo é suficiente. Sugestão: aumentar para 30s ou tornar a mensagem menos alarmante.

### 6. Script externo `cdn.gpteng.co` no CSP do header
O CSP em produção lista `cdn.gpteng.co` (script de dev/preview do Lovable). Em produção pública não precisa — sugiro remover do CSP do Vercel (mantém no preview do Lovable, que tem CSP separado no `index.html`).

### 7. Verificar `version.json` em produção
O kill switch depende de `/version.json` ser servido como JSON. Vou conferir via curl direto em produção (Vercel já exclui arquivos com extensão do rewrite SPA, então deve estar ok). Se vier HTML, kill switch falha silenciosamente e usuários ficam presos em bundle antigo.

## Plano de implementação

1. **Limpar `vercel.json`**: remover `upgrade-insecure-requests` da CSP report-only; remover `cdn.gpteng.co` das directives `script-src` em produção.
2. **Unificar CSP**: remover o `<meta http-equiv="Content-Security-Policy">` do `index.html` (deixar a CSP apenas no header do Vercel).
3. **Limpar `index.html`**: remover o bloco `html_cache_version` (cache buster antigo); manter apenas o kill switch.
4. **Tag de verificação Google**: deixar apenas uma `google-site-verification`.
5. **Validar `version.json`**: testar a URL em produção e confirmar `Content-Type: application/json`.
6. **Re-teste no browser**: navegar pela home, /marketplace, uma loja (`/loja/:slug`), /entrar (cliente) e /para-empresas, com console aberto, confirmando zero erros.

## Detalhes técnicos

- Arquivos tocados: `vercel.json`, `index.html`.
- Sem alterações em RLS, edge functions, banco ou lógica de negócio.
- Risco: baixo — todas mudanças são em headers/HTML estático; rollback trivial.
- Necessário **redeploy na Vercel** após push para mudanças em `vercel.json` e `index.html` surtirem efeito no domínio.

Posso prosseguir e aplicar as 6 correções?
