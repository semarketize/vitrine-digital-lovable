
## Diagnóstico: Vitrine não carrega para novos usuários no domínio Vercel

### Problema Identificado

O problema está **confirmado como específico do domínio Vercel** (minhavitrinedigital.com.br):
- ✅ Domínio Lovable (.lovable.app) funciona
- ❌ Domínio Vercel (minhavitrinedigital.com.br) falha para novos usuários
- ✅ Usuários que já acessaram antes funcionam

### Causa Raiz: Script de Cache Buster + Falta de Fallback no Vercel

Identifiquei dois problemas principais:

#### 1. Script de Cache Buster Agressivo (index.html linhas 50-100)

O script que roda **ANTES** do React (no `<head>`) faz o seguinte para TODOS os novos usuários:

```javascript
var REQUIRED_VERSION = '2.0.7';
var savedVersion = localStorage.getItem('html_cache_version');

if (savedVersion !== REQUIRED_VERSION) {
  // Limpa TODOS os Service Workers
  // Limpa TODOS os caches
  // FAZ location.reload(true)
}
```

Para um **novo usuário**:
- `localStorage.getItem('html_cache_version')` retorna `null`
- `null !== '2.0.7'` é verdadeiro
- O script tenta limpar caches inexistentes
- **FAZ RELOAD imediato** antes do React inicializar

Este reload pode causar:
- Loop infinito se houver problema de rede
- Timeout se a conexão for lenta
- Conflito com o Service Worker do PWA tentando se registrar

#### 2. Falta de Headers de Cache no index.html (vercel.json)

O `vercel.json` não define headers de cache para o `index.html`, o que pode causar:
- Vercel servindo versão cacheada antiga
- Conflito entre versões do script de cache buster

### Por que funciona no Lovable mas não no Vercel?

| Aspecto | Lovable | Vercel |
|---------|---------|--------|
| CDN/Edge | Infraestrutura própria, mais consistente | CDN global, pode ter inconsistências |
| Cache HTML | Sem cache agressivo | Pode ter cache de edge |
| Cold Start | Não aplicável (sempre ativo) | Plano gratuito pode ter cold start |
| SSL/TLS | Gerenciado automaticamente | Depende da configuração |

### Solução Proposta

#### Parte 1: Tornar o Cache Buster mais seguro

Modificar o script para:
1. Não fazer reload imediato para novos usuários
2. Apenas salvar a versão se for primeiro acesso
3. Fazer reload apenas se versão mudou (não se estava vazia)

```javascript
(function() {
  var REQUIRED_VERSION = '2.0.7';
  var savedVersion = localStorage.getItem('html_cache_version');
  
  // Primeiro acesso: apenas salva a versão, NÃO faz reload
  if (!savedVersion) {
    localStorage.setItem('html_cache_version', REQUIRED_VERSION);
    return; // Sai sem reload
  }
  
  // Versão mudou: limpa cache e recarrega
  if (savedVersion !== REQUIRED_VERSION) {
    // ... limpeza de cache e reload
  }
})();
```

#### Parte 2: Adicionar headers de cache para index.html no Vercel

Adicionar ao `vercel.json`:
```json
{
  "source": "/",
  "headers": [
    {
      "key": "Cache-Control",
      "value": "no-cache, no-store, must-revalidate"
    }
  ]
},
{
  "source": "/index.html",
  "headers": [
    {
      "key": "Cache-Control", 
      "value": "no-cache, no-store, must-revalidate"
    }
  ]
}
```

### Arquivos a Modificar

| Arquivo | Modificação |
|---------|-------------|
| `index.html` | Tornar script de cache buster seguro para primeiro acesso |
| `vercel.json` | Adicionar headers de cache para index.html |

### Resultado Esperado

1. Novos usuários carregam a página normalmente (sem reload desnecessário)
2. Usuários existentes recebem atualizações de cache quando a versão muda
3. Não há mais conflito entre cache buster e Service Worker
4. Headers de cache garantem que Vercel não serve versão antiga

### Passos Pós-Implementação

1. Publicar no Lovable
2. Fazer novo deploy no Vercel
3. Testar com usuário novo (aba anônima, sem histórico)
4. Verificar que o problema foi resolvido

### Código Completo do Script Corrigido (index.html)

```javascript
(function() {
  var REQUIRED_VERSION = '2.0.7';
  var savedVersion = localStorage.getItem('html_cache_version');
  
  // NOVO: Primeiro acesso - apenas salva a versão sem fazer nada mais
  if (!savedVersion) {
    console.log('[HTML] Primeiro acesso detectado. Salvando versão inicial.');
    localStorage.setItem('html_cache_version', REQUIRED_VERSION);
    return; // Sai imediatamente, deixa o app carregar normalmente
  }
  
  // Versão já existia e é a mesma - nada a fazer
  if (savedVersion === REQUIRED_VERSION) {
    return;
  }
  
  // Versão mudou - precisa limpar cache
  console.log('[HTML] Nova versão detectada! Limpando cache obsoleto...');
  
  var cleanupPromises = [];
  
  if ('serviceWorker' in navigator) {
    cleanupPromises.push(
      navigator.serviceWorker.getRegistrations().then(function(registrations) {
        return Promise.all(registrations.map(function(registration) {
          console.log('[HTML] Removendo SW:', registration.scope);
          return registration.unregister();
        }));
      }).catch(function(e) {
        console.warn('[HTML] Erro ao remover SW:', e);
      })
    );
  }
  
  if ('caches' in window) {
    cleanupPromises.push(
      caches.keys().then(function(names) {
        return Promise.all(names.map(function(name) {
          console.log('[HTML] Deletando cache:', name);
          return caches.delete(name);
        }));
      }).catch(function(e) {
        console.warn('[HTML] Erro ao limpar caches:', e);
      })
    );
  }
  
  Promise.all(cleanupPromises).then(function() {
    console.log('[HTML] Limpeza concluída. Salvando versão e recarregando...');
    localStorage.setItem('html_cache_version', REQUIRED_VERSION);
    location.reload(true);
  }).catch(function() {
    localStorage.setItem('html_cache_version', REQUIRED_VERSION);
    location.reload(true);
  });
})();
```
