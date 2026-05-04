## Plano: refatorar Integrações/Marketize para aparecer corretamente em Configurações

### Problema identificado
- A rota que você acessou, `/admin/negocio/integrations`, está sendo interpretada como uma rota pública de marketplace: `/:city/negocio/:slug`. Por isso aparece “Negócio não encontrado”.
- Existe código de integração em `/admin/integrations`, mas ele ficou fora do fluxo principal que você está usando em **Configurações**.
- A tela de **Configurações da Loja** até tem uma aba/card “Integrações” no código, mas o acesso precisa ficar mais explícito, estável e sem depender de uma rota solta que confunde com marketplace.

### O que vou refatorar

1. **Colocar a integração Marketize diretamente dentro de Configurações**
   - A página `/admin/settings` terá uma aba/seção clara chamada **Integrações**.
   - O card “Integrações” ficará visível na visão geral de Configurações.
   - Ao clicar no card, abrirá a aba interna de Integrações com o conteúdo do Marketize.

2. **Criar suporte direto por URL para a aba de Integrações**
   - `/admin/settings?tab=integrations` abrirá a seção de Integrações automaticamente.
   - Isso facilita linkar direto para o lugar certo sem cair em rota pública de marketplace.
   - Também vou garantir que links do menu/sidebar apontem para essa URL correta.

3. **Corrigir/remover a rota confusa de Integrações fora de Configurações**
   - O menu lateral deixará de apontar para `/admin/integrations` como tela separada.
   - A opção **Integrações** dentro de **Conta > Configurações** apontará para `/admin/settings?tab=integrations`.
   - Se a rota `/admin/integrations` continuar existindo por compatibilidade, ela redirecionará para `/admin/settings?tab=integrations`.
   - Assim, o usuário sempre chega ao mesmo lugar correto.

4. **Melhorar a seção Marketize**
   - Título claro: **Marketize**.
   - Explicação simples do processo.
   - Campo com URL da API e botão copiar.
   - Botão **Gerar API key**.
   - Modal mostrando a chave apenas uma vez com botão **Copiar**.
   - Lista de chaves geradas com prefixo, status, último uso e botão **Revogar**.

5. **Ajustar textos e visibilidade para o lojista encontrar sem dúvida**
   - Na visão geral de Configurações, o card terá texto mais direto, por exemplo: “Marketize e API key”.
   - A aba interna exibirá “Integrações” no cabeçalho e subtítulo “Conecte Marketize e gerencie suas API keys”.
   - A aba também ficará visível no seletor horizontal de Configurações quando a seção estiver aberta.

### Detalhes técnicos
- Alterar `src/pages/admin/Settings.tsx` para ler `tab` da query string e abrir a aba correta.
- Alterar a navegação do menu em `src/pages/admin/AdminLayout.tsx` para usar `/admin/settings?tab=integrations`.
- Ajustar `src/pages/admin/Integrations.tsx` para redirecionar para `/admin/settings?tab=integrations`, ou remover seu uso da navegação.
- Garantir que `SettingsOverview` navegue corretamente para `integrations`.
- Manter o componente `IntegrationsTab` como conteúdo principal da aba, mas ajustar layout/textos se necessário.

### Resultado esperado
Depois da alteração, você conseguirá acessar assim:

```text
Menu lateral > Conta > Configurações > Integrações
```

ou diretamente por:

```text
/admin/settings?tab=integrations
```

E nessa tela terá todo o fluxo para gerar, copiar e revogar a API key da Marketize.