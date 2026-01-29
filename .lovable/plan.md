
## Diagnóstico Completo: Vitrine não carrega para novos usuários (ERR_CONNECTION_TIMED_OUT)

### Situação Atual

As alterações que fizemos no cache-buster (`index.html`) e nos headers (`vercel.json`) **ainda não foram publicadas** no Lovable e, consequentemente, não chegaram ao Vercel. O deploy automático só ocorre após a publicação no Lovable.

Porém, mesmo depois de publicar, o problema pode persistir porque identificamos **múltiplas causas potenciais**.

### Causas Identificadas

| Causa | Probabilidade | Explicação |
|-------|---------------|-------------|
| Cache-buster agressivo (já corrigido) | Alta | Script fazia reload() imediato para novos usuários |
| Falta de headers de cache no index.html (já corrigido) | Alta | CDN do Vercel podia servir versão antiga/corrompida |
| Service Worker do PWA | Média | O SW pode interceptar requisições antes do app carregar |
| Cold Start do Vercel | Média | Plano gratuito pode ter latência alta na primeira requisição |
| DNS/ISP do usuário | Baixa | Alguns ISPs podem ter problemas específicos com Vercel |
| Problemas de rede intermitentes do Vercel | Baixa | Documentado em fóruns como problema aleatório |

### O que já foi corrigido (aguardando publicação)

**1. index.html - Cache Buster Seguro**
O script agora detecta primeiro acesso e NÃO faz reload:
```javascript
if (!savedVersion) {
  localStorage.setItem('html_cache_version', REQUIRED_VERSION);
  return; // Sai sem reload
}
```

**2. vercel.json - Headers de Cache**
Adicionados headers para evitar cache do CDN no index.html:
```json
{
  "source": "/",
  "headers": [{ "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }]
}
```

### Correções Adicionais Recomendadas

Mesmo com as correções acima, sugiro implementar mais duas otimizações para garantir que o problema seja resolvido definitivamente:

**1. Desabilitar Service Worker para primeira visita**

O PWA registra um Service Worker automaticamente (`vite-plugin-pwa`), que pode interceptar requisições e causar problemas para novos usuários. Sugiro configurar o PWA para ser menos agressivo:

| Arquivo | Modificação |
|---------|-------------|
| `vite.config.ts` | Mudar `injectRegister` de `'script-defer'` para `'inline'` ou `'script'` para melhor controle |

**2. Adicionar fallback de timeout no loader inicial**

Modificar o CSS inicial no `index.html` para mostrar uma mensagem de retry após alguns segundos caso a aplicação não carregue:

| Arquivo | Modificação |
|---------|-------------|
| `index.html` | Adicionar script de fallback com botão de retry |

### Plano de Ação Imediato

**Etapa 1: Publicar as alterações já feitas**
1. Clicar em "Publish" no Lovable
2. Aguardar o deploy automático no Vercel (geralmente 1-2 minutos)

**Etapa 2: Testar com novo usuário**
1. Abrir aba anônima (limpa) em outro dispositivo/rede
2. Acessar `minhavitrinedigital.com.br/store/[slug]`
3. Verificar se carrega

**Etapa 3: Se ainda não funcionar, implementar correções adicionais**
Modificar o PWA e adicionar fallback de timeout.

### Correção Adicional de Fallback (se necessário)

Se após publicar as correções atuais o problema persistir, implementaremos um script de fallback no `index.html` que:

1. Mostra uma mensagem amigável após 10 segundos de loading
2. Oferece um botão de "Tentar novamente" que limpa cache e recarrega
3. Informa ao usuário que pode haver um problema temporário

```html
<script>
  // Fallback timeout - mostra mensagem após 10s
  setTimeout(function() {
    var root = document.getElementById('root');
    if (root && root.children.length <= 1) {
      root.innerHTML = `
        <div style="text-align:center;padding:2rem;">
          <h2>Carregando...</h2>
          <p>Se a página não carregar, tente:</p>
          <button onclick="location.reload(true)">Recarregar</button>
        </div>
      `;
    }
  }, 10000);
</script>
```

### Seção Técnica: Por que isso acontece especificamente no Vercel?

O Vercel usa uma CDN Edge global que pode:
1. **Cachear o index.html** por tempo indeterminado se não houver headers explícitos
2. **Servir de diferentes regiões** com tempos de propagação variáveis
3. **Ter cold starts** no plano gratuito (serverless functions)

No caso do Vitrine Digital, o problema é amplificado porque:
- O PWA registra um Service Worker que pode interferir
- O cache-buster fazia reload() para novos usuários, criando um loop potencial
- Sem headers de cache no index.html, versões antigas podiam ser servidas

### Próximos Passos

1. **Publique as alterações** no Lovable (botão azul "Publish" no canto superior direito)
2. **Aguarde 2-3 minutos** para o deploy no Vercel completar
3. **Teste em aba anônima** de um dispositivo que nunca acessou antes
4. **Relate se funcionou** para decidirmos se precisamos das correções adicionais

Se após a publicação o problema persistir, implementarei as correções de PWA e fallback de timeout.
